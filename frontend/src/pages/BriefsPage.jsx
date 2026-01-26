import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { 
  FileText, Sparkles, Target, MessageSquare, Lightbulb, Trash2, 
  ChevronRight, Loader2, Brain, ArrowRight, Download, Copy, 
  AlertCircle, Clock, CheckCircle
} from "lucide-react";

export default function BriefsPage() {
  const [briefs, setBriefs] = useState([]);
  const [latestMemory, setLatestMemory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedBrief, setSelectedBrief] = useState(null);
  const [config, setConfig] = useState({
    category_focus: "",
    num_briefs: 3,
    format_preference: "both"
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [briefsRes, memoriesRes] = await Promise.all([
        axios.get(`${API}/briefs`),
        axios.get(`${API}/signal-memory`)
      ]);
      setBriefs(briefsRes.data);
      if (memoriesRes.data.length > 0) {
        setLatestMemory(memoriesRes.data[0]);
      }
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const generateBriefs = async () => {
    setGenerating(true);
    try {
      const payload = {
        num_briefs: config.num_briefs,
        format_preference: config.format_preference === "both" ? null : config.format_preference,
        category_focus: config.category_focus || null
      };
      const response = await axios.post(`${API}/briefs/generate`, payload);
      setBriefs([...response.data, ...briefs]);
      setSelectedBrief(response.data[0]);
      toast.success(`Generated ${response.data.length} creative briefs!`);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Brief generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const deleteBrief = async (briefId) => {
    try {
      await axios.delete(`${API}/briefs/${briefId}`);
      setBriefs(briefs.filter(b => b.id !== briefId));
      if (selectedBrief?.id === briefId) setSelectedBrief(null);
      toast.success("Brief deleted");
    } catch (error) {
      toast.error("Failed to delete brief");
    }
  };

  const copyBriefAsMarkdown = (brief) => {
    const markdown = `# ${brief.topic}

**Format:** ${brief.format_type === 'short' ? 'Short-form (<60s)' : 'Long-form (5-15 min)'}
**Target Audience:** ${brief.target_audience}

## Hook Suggestion
> ${brief.hook_suggestion}

## Core Insight
${brief.core_insight}

## Narrative Approach
${brief.narrative_approach}

## Tone
${brief.tone}

## Call to Action
${brief.cta}

## Success Metric
${brief.success_metric}

---

### Why This Should Exist Now
${brief.why_now}

### Competitor Gap
${brief.competitor_gap}

---
*Generated on ${new Date(brief.created_at).toLocaleDateString()}*
`;
    
    navigator.clipboard.writeText(markdown);
    toast.success("Brief copied as Markdown!");
  };

  const downloadBriefAsMarkdown = (brief) => {
    const markdown = `# ${brief.topic}

**Format:** ${brief.format_type === 'short' ? 'Short-form (<60s)' : 'Long-form (5-15 min)'}  
**Target Audience:** ${brief.target_audience}  
**Created:** ${new Date(brief.created_at).toLocaleDateString()}

---

## Hook Suggestion

> ${brief.hook_suggestion}

---

## Core Insight

${brief.core_insight}

---

## Narrative Approach

${brief.narrative_approach}

---

## Tone & Style

${brief.tone}

---

## Call to Action

${brief.cta}

---

## Success Metric

${brief.success_metric}

---

## Strategic Context

### Why This Should Exist Now

${brief.why_now}

### Competitor Gap

${brief.competitor_gap}

---

*This creative brief was generated based on Signal Memory competitive intelligence analysis.*
`;

    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brief-${brief.topic.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 50)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Brief downloaded as Markdown!");
  };

  if (loading) return <LoadingSpinner text="Loading creative briefs..." />;

  return (
    <div className="space-y-8" data-testid="briefs-page">
      <div className="page-header">
        <h1>Creative Briefs</h1>
        <p>Actionable video briefs based on competitive intelligence</p>
      </div>

      {/* Signal Memory Connection */}
      <Card className={`${latestMemory ? 'bg-secondary/30' : 'bg-destructive/10 border-destructive/30'}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {latestMemory ? (
                <>
                  <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center">
                    <Brain className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      Using intelligence from {new Date(latestMemory.analysis_date).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {latestMemory.raw_videos_count} videos analyzed from {[...new Set(latestMemory.channels_analyzed)].length} channels
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-md bg-destructive/20 flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-destructive" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">No Signal Memory available</p>
                    <p className="text-xs text-muted-foreground">
                      Run a Signal Memory analysis first to generate evidence-based briefs
                    </p>
                  </div>
                </>
              )}
            </div>
            <Button variant="outline" size="sm" asChild>
              <a href="/signal-memory" data-testid="go-to-signal-memory">
                <Brain className="w-3 h-3 mr-1" />
                {latestMemory ? 'View Analysis' : 'Run Analysis'}
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Generation Config */}
      <Card data-testid="generate-briefs-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" />
            Generate New Briefs
          </CardTitle>
          <CardDescription>
            Convert your latest Signal Memory insights into ready-to-execute video briefs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="space-y-2">
              <Label>Category Focus (optional)</Label>
              <Input
                placeholder="e.g., Investment tips, App tutorials"
                value={config.category_focus}
                onChange={(e) => setConfig({...config, category_focus: e.target.value})}
                data-testid="category-focus-input"
              />
              <p className="text-xs text-muted-foreground">Leave empty for general briefs</p>
            </div>
            
            <div className="space-y-2">
              <Label>Number of Briefs</Label>
              <Select 
                value={String(config.num_briefs)} 
                onValueChange={(v) => setConfig({...config, num_briefs: parseInt(v)})}
              >
                <SelectTrigger data-testid="num-briefs-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 brief</SelectItem>
                  <SelectItem value="3">3 briefs</SelectItem>
                  <SelectItem value="5">5 briefs</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Format Preference</Label>
              <Select 
                value={config.format_preference} 
                onValueChange={(v) => setConfig({...config, format_preference: v})}
              >
                <SelectTrigger data-testid="format-preference-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">Mix of formats</SelectItem>
                  <SelectItem value="shorts">Shorts only</SelectItem>
                  <SelectItem value="long_form">Long-form only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <Button 
            onClick={generateBriefs} 
            disabled={generating || !latestMemory}
            className="w-full md:w-auto"
            data-testid="generate-briefs-btn"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating briefs...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Creative Briefs
              </>
            )}
          </Button>
          
          {!latestMemory && (
            <p className="text-sm text-destructive mt-3">
              You need to run a Signal Memory analysis before generating briefs.
            </p>
          )}
          
          {generating && (
            <p className="text-sm text-muted-foreground mt-3">
              Creating evidence-backed briefs from your competitive intelligence...
            </p>
          )}
        </CardContent>
      </Card>

      {/* Briefs List */}
      {briefs.length === 0 ? (
        <Card>
          <CardContent className="empty-state">
            <FileText className="empty-state-icon" />
            <h3 className="text-lg font-medium mb-2">No briefs generated yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {latestMemory 
                ? "Generate your first creative briefs based on the competitive intelligence above"
                : "Run a Signal Memory analysis first, then generate creative briefs"
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Brief List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-semibold">Your Briefs</h2>
              <Badge variant="outline">{briefs.length} brief{briefs.length !== 1 ? 's' : ''}</Badge>
            </div>
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {briefs.map((brief) => (
                <Card 
                  key={brief.id} 
                  className={`card-interactive cursor-pointer transition-all ${selectedBrief?.id === brief.id ? 'border-primary ring-1 ring-primary' : ''}`}
                  onClick={() => setSelectedBrief(brief)}
                  data-testid={`brief-card-${brief.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge 
                            variant={brief.format_type === "short" ? "outline" : "default"}
                            className={brief.format_type === "short" ? "badge-short" : "badge-long"}
                          >
                            {brief.format_type === "short" ? "Short" : "Long"}
                          </Badge>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(brief.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="font-medium text-foreground line-clamp-2">{brief.topic}</h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                          {brief.hook_suggestion}
                        </p>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteBrief(brief.id);
                          }}
                          data-testid={`delete-brief-${brief.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        <ChevronRight className={`w-4 h-4 transition-colors ${selectedBrief?.id === brief.id ? 'text-primary' : 'text-muted-foreground'}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Brief Detail */}
          <div className="lg:sticky lg:top-8 lg:self-start">
            {selectedBrief ? (
              <Card data-testid="brief-detail-card" className="overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge 
                          variant={selectedBrief.format_type === "short" ? "outline" : "default"}
                          className={selectedBrief.format_type === "short" ? "badge-short" : "badge-long"}
                        >
                          {selectedBrief.format_type === "short" ? "Short-form (<60s)" : "Long-form (5-15min)"}
                        </Badge>
                      </div>
                      <CardTitle className="text-xl leading-tight">{selectedBrief.topic}</CardTitle>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyBriefAsMarkdown(selectedBrief)}
                        title="Copy as Markdown"
                        data-testid="copy-brief-btn"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => downloadBriefAsMarkdown(selectedBrief)}
                        title="Download as Markdown"
                        data-testid="download-brief-btn"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-5 report-content max-h-[500px] overflow-y-auto">
                  {/* Target Audience */}
                  <div>
                    <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2 mb-2">
                      <Target className="w-3 h-3" />
                      Target Audience
                    </h4>
                    <p className="text-sm text-foreground">{selectedBrief.target_audience}</p>
                  </div>

                  <Separator />

                  {/* Hook Suggestion */}
                  <div>
                    <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2 mb-2">
                      <Lightbulb className="w-3 h-3 text-accent" />
                      Hook Suggestion
                    </h4>
                    <div className="p-3 rounded-md bg-accent/10 border border-accent/20">
                      <p className="text-sm text-foreground font-medium italic">
                        "{selectedBrief.hook_suggestion}"
                      </p>
                    </div>
                  </div>

                  <Separator />

                  {/* Core Insight */}
                  <div>
                    <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Core Insight
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selectedBrief.core_insight}</p>
                  </div>

                  {/* Narrative Approach */}
                  <div>
                    <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Narrative Approach
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{selectedBrief.narrative_approach}</p>
                  </div>

                  {/* Tone */}
                  <div>
                    <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Tone & Style
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selectedBrief.tone}</p>
                  </div>

                  <Separator />

                  {/* CTA */}
                  <div>
                    <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2 mb-2">
                      <MessageSquare className="w-3 h-3" />
                      Call to Action
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selectedBrief.cta}</p>
                  </div>

                  {/* Success Metric */}
                  <div>
                    <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Success Metric
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selectedBrief.success_metric}</p>
                  </div>

                  <Separator />

                  {/* Strategic Context */}
                  <div className="space-y-4">
                    <h4 className="font-heading text-sm font-semibold">Strategic Context</h4>
                    
                    {/* Why Now */}
                    <div className="p-4 rounded-md bg-primary/10 border border-primary/20">
                      <h5 className="font-heading text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                        Why This Should Exist Now
                      </h5>
                      <p className="text-sm text-muted-foreground leading-relaxed">{selectedBrief.why_now}</p>
                    </div>

                    {/* Competitor Gap */}
                    <div className="p-4 rounded-md bg-secondary border border-border">
                      <h5 className="font-heading text-xs font-semibold uppercase tracking-wider text-foreground mb-2">
                        Competitor Gap
                      </h5>
                      <p className="text-sm text-muted-foreground leading-relaxed">{selectedBrief.competitor_gap}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="h-[400px] flex items-center justify-center">
                <CardContent className="text-center text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">Select a brief to view details</p>
                  <p className="text-sm mt-1">Click any brief from the list</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
