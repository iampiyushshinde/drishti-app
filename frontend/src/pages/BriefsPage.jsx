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
  FileText, Sparkles, Trash2, Loader2, Brain, Download, Copy, 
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
      if (briefsRes.data.length > 0) {
        setSelectedBrief(briefsRes.data[0]);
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
      toast.success(`Generated ${response.data.length} briefs!`);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const deleteBrief = async (briefId, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API}/briefs/${briefId}`);
      const newBriefs = briefs.filter(b => b.id !== briefId);
      setBriefs(newBriefs);
      if (selectedBrief?.id === briefId) {
        setSelectedBrief(newBriefs[0] || null);
      }
      toast.success("Deleted");
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const copyBrief = () => {
    if (!selectedBrief) return;
    const text = `# ${selectedBrief.topic}

**Format:** ${selectedBrief.format_type === 'short' ? 'Short (<60s)' : 'Long-form'}
**Audience:** ${selectedBrief.target_audience}

## Hook
> ${selectedBrief.hook_suggestion}

## Insight
${selectedBrief.core_insight}

## Approach
${selectedBrief.narrative_approach}

## Tone
${selectedBrief.tone}

## CTA
${selectedBrief.cta}

## Why Now
${selectedBrief.why_now}

## Competitor Gap
${selectedBrief.competitor_gap}
`;
    navigator.clipboard.writeText(text);
    toast.success("Copied!");
  };

  const downloadBrief = () => {
    if (!selectedBrief) return;
    const text = `# ${selectedBrief.topic}

**Format:** ${selectedBrief.format_type === 'short' ? 'Short (<60s)' : 'Long-form'}  
**Audience:** ${selectedBrief.target_audience}

---

## Hook Suggestion

> ${selectedBrief.hook_suggestion}

## Core Insight

${selectedBrief.core_insight}

## Narrative Approach

${selectedBrief.narrative_approach}

## Tone

${selectedBrief.tone}

## Call to Action

${selectedBrief.cta}

## Success Metric

${selectedBrief.success_metric}

---

## Why This Should Exist Now

${selectedBrief.why_now}

## Competitor Gap

${selectedBrief.competitor_gap}
`;
    const blob = new Blob([text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brief-${selectedBrief.topic.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 40)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded!");
  };

  if (loading) return <LoadingSpinner text="Loading..." />;

  return (
    <div className="space-y-6" data-testid="briefs-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold">Creative Briefs</h1>
          <p className="text-muted-foreground text-sm">Video ideas based on competitive intelligence</p>
        </div>
        {latestMemory ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Using analysis from {new Date(latestMemory.analysis_date).toLocaleDateString()}</span>
          </div>
        ) : (
          <Button asChild variant="outline" size="sm">
            <a href="/signal-memory">
              <Brain className="w-4 h-4 mr-2" />
              Run Analysis First
            </a>
          </Button>
        )}
      </div>

      {/* Generate Card - Compact */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <Label className="text-xs text-muted-foreground">Category Focus (optional)</Label>
              <Input
                placeholder="e.g., beginner investing, market updates"
                value={config.category_focus}
                onChange={(e) => setConfig({...config, category_focus: e.target.value})}
                className="h-9 mt-1"
                data-testid="category-input"
              />
            </div>
            
            <div className="w-24">
              <Label className="text-xs text-muted-foreground">Count</Label>
              <Select value={String(config.num_briefs)} onValueChange={(v) => setConfig({...config, num_briefs: parseInt(v)})}>
                <SelectTrigger className="h-9 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="5">5</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="w-32">
              <Label className="text-xs text-muted-foreground">Format</Label>
              <Select value={config.format_preference} onValueChange={(v) => setConfig({...config, format_preference: v})}>
                <SelectTrigger className="h-9 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">Any</SelectItem>
                  <SelectItem value="shorts">Shorts</SelectItem>
                  <SelectItem value="long_form">Long</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button onClick={generateBriefs} disabled={generating || !latestMemory} data-testid="generate-btn">
              {generating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
              Generate
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      {briefs.length === 0 ? (
        <Card className="py-16">
          <CardContent className="text-center text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>{latestMemory ? "Generate your first briefs above." : "Run a Signal Memory analysis first."}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Brief List */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">
              {briefs.length} Brief{briefs.length !== 1 ? 's' : ''}
            </p>
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {briefs.map((brief) => (
                <button
                  key={brief.id}
                  onClick={() => setSelectedBrief(brief)}
                  className={`w-full text-left p-3 rounded-md border transition-all group ${
                    selectedBrief?.id === brief.id 
                      ? 'border-primary bg-primary/10' 
                      : 'border-border hover:border-primary/50'
                  }`}
                  data-testid={`brief-item-${brief.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={brief.format_type === 'short' ? 'outline' : 'default'} className="text-[10px] px-1.5">
                          {brief.format_type === 'short' ? 'Short' : 'Long'}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(brief.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium line-clamp-2">{brief.topic}</p>
                    </div>
                    <button
                      onClick={(e) => deleteBrief(brief.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive transition-all"
                      data-testid={`delete-${brief.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Brief Detail */}
          <div className="lg:col-span-2">
            {selectedBrief ? (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge variant={selectedBrief.format_type === 'short' ? 'outline' : 'default'} className="mb-2">
                        {selectedBrief.format_type === 'short' ? 'Short-form' : 'Long-form'}
                      </Badge>
                      <CardTitle className="text-lg leading-tight">{selectedBrief.topic}</CardTitle>
                      <CardDescription className="mt-1">{selectedBrief.target_audience}</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={copyBrief} title="Copy">
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={downloadBrief} title="Download">
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Hook - Highlighted */}
                  <div className="p-4 rounded-md bg-accent/10 border border-accent/20">
                    <p className="text-xs font-semibold text-accent uppercase tracking-wider mb-2">Hook Suggestion</p>
                    <p className="text-sm font-medium">"{selectedBrief.hook_suggestion}"</p>
                  </div>

                  {/* Core Content */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Core Insight</p>
                      <p className="text-sm text-muted-foreground">{selectedBrief.core_insight}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Narrative</p>
                      <p className="text-sm text-muted-foreground">{selectedBrief.narrative_approach}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Tone</p>
                      <p className="text-sm text-muted-foreground">{selectedBrief.tone}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">CTA</p>
                      <p className="text-sm text-muted-foreground">{selectedBrief.cta}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Success Metric</p>
                      <p className="text-sm text-muted-foreground">{selectedBrief.success_metric}</p>
                    </div>
                  </div>

                  <Separator />

                  {/* Strategic Context */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3 rounded-md bg-primary/5 border border-primary/10">
                      <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Why Now</p>
                      <p className="text-sm text-muted-foreground">{selectedBrief.why_now}</p>
                    </div>
                    <div className="p-3 rounded-md bg-secondary">
                      <p className="text-xs font-semibold uppercase tracking-wider mb-1">Competitor Gap</p>
                      <p className="text-sm text-muted-foreground">{selectedBrief.competitor_gap}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="h-[400px] flex items-center justify-center">
                <CardContent className="text-center text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>Select a brief to view</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
