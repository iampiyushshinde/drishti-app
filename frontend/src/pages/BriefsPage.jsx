import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { FileText, Sparkles, Target, MessageSquare, Lightbulb, Trash2, ChevronRight, Loader2 } from "lucide-react";

export default function BriefsPage() {
  const [briefs, setBriefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedBrief, setSelectedBrief] = useState(null);
  const [config, setConfig] = useState({
    category_focus: "",
    num_briefs: 3,
    format_preference: "both"
  });

  useEffect(() => {
    fetchBriefs();
  }, []);

  const fetchBriefs = async () => {
    try {
      const response = await axios.get(`${API}/briefs`);
      setBriefs(response.data);
    } catch (error) {
      toast.error("Failed to fetch briefs");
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

  if (loading) return <LoadingSpinner text="Loading creative briefs..." />;

  return (
    <div className="space-y-8" data-testid="briefs-page">
      <div className="page-header">
        <h1>Creative Briefs</h1>
        <p>AI-generated video briefs based on competitive intelligence</p>
      </div>

      {/* Generation Config */}
      <Card data-testid="generate-briefs-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" />
            Generate New Briefs
          </CardTitle>
          <CardDescription>
            Create actionable video briefs from your Signal Memory intelligence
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
            disabled={generating}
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
          
          {generating && (
            <p className="text-sm text-muted-foreground mt-3">
              Creating evidence-backed briefs based on your latest Signal Memory...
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
              Run a Signal Memory analysis first, then generate creative briefs
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Brief List */}
          <div className="space-y-4">
            <h2 className="font-heading text-xl font-semibold">Your Briefs</h2>
            <div className="space-y-3">
              {briefs.map((brief) => (
                <Card 
                  key={brief.id} 
                  className={`card-interactive cursor-pointer ${selectedBrief?.id === brief.id ? 'border-primary' : ''}`}
                  onClick={() => setSelectedBrief(brief)}
                  data-testid={`brief-card-${brief.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge 
                            variant={brief.format_type === "short" ? "outline" : "default"}
                            className={brief.format_type === "short" ? "badge-short" : "badge-long"}
                          >
                            {brief.format_type === "short" ? "Short" : "Long-form"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(brief.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="font-medium text-foreground truncate">{brief.topic}</h3>
                        <p className="text-sm text-muted-foreground truncate mt-1">
                          {brief.hook_suggestion}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteBrief(brief.id);
                          }}
                          data-testid={`delete-brief-${brief.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Brief Detail */}
          <div className="lg:sticky lg:top-8">
            {selectedBrief ? (
              <Card data-testid="brief-detail-card">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge 
                        variant={selectedBrief.format_type === "short" ? "outline" : "default"}
                        className={`mb-2 ${selectedBrief.format_type === "short" ? "badge-short" : "badge-long"}`}
                      >
                        {selectedBrief.format_type === "short" ? "Short-form (<60s)" : "Long-form (5-15min)"}
                      </Badge>
                      <CardTitle className="text-xl">{selectedBrief.topic}</CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6 report-content">
                  {/* Target Audience */}
                  <div>
                    <h4 className="font-heading text-sm font-medium flex items-center gap-2 mb-2">
                      <Target className="w-4 h-4 text-primary" />
                      Target Audience
                    </h4>
                    <p className="text-sm text-muted-foreground">{selectedBrief.target_audience}</p>
                  </div>

                  <Separator />

                  {/* Hook Suggestion */}
                  <div>
                    <h4 className="font-heading text-sm font-medium flex items-center gap-2 mb-2">
                      <Lightbulb className="w-4 h-4 text-accent" />
                      Hook Suggestion
                    </h4>
                    <p className="text-sm text-foreground font-medium bg-secondary/50 p-3 rounded-md">
                      "{selectedBrief.hook_suggestion}"
                    </p>
                  </div>

                  <Separator />

                  {/* Core Insight */}
                  <div>
                    <h4 className="font-heading text-sm font-medium mb-2">Core Insight</h4>
                    <p className="text-sm text-muted-foreground">{selectedBrief.core_insight}</p>
                  </div>

                  {/* Narrative Approach */}
                  <div>
                    <h4 className="font-heading text-sm font-medium mb-2">Narrative Approach</h4>
                    <p className="text-sm text-muted-foreground">{selectedBrief.narrative_approach}</p>
                  </div>

                  {/* Tone */}
                  <div>
                    <h4 className="font-heading text-sm font-medium mb-2">Tone</h4>
                    <p className="text-sm text-muted-foreground">{selectedBrief.tone}</p>
                  </div>

                  <Separator />

                  {/* CTA */}
                  <div>
                    <h4 className="font-heading text-sm font-medium flex items-center gap-2 mb-2">
                      <MessageSquare className="w-4 h-4 text-primary" />
                      Call to Action
                    </h4>
                    <p className="text-sm text-muted-foreground">{selectedBrief.cta}</p>
                  </div>

                  {/* Success Metric */}
                  <div>
                    <h4 className="font-heading text-sm font-medium mb-2">Success Metric</h4>
                    <p className="text-sm text-muted-foreground">{selectedBrief.success_metric}</p>
                  </div>

                  <Separator />

                  {/* Why Now */}
                  <div className="p-4 rounded-md bg-primary/10 border border-primary/20">
                    <h4 className="font-heading text-sm font-medium mb-2 text-primary">Why This Should Exist Now</h4>
                    <p className="text-sm text-muted-foreground">{selectedBrief.why_now}</p>
                  </div>

                  {/* Competitor Gap */}
                  <div className="p-4 rounded-md bg-accent/10 border border-accent/20">
                    <h4 className="font-heading text-sm font-medium mb-2 text-accent">Competitor Gap</h4>
                    <p className="text-sm text-muted-foreground">{selectedBrief.competitor_gap}</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="h-full min-h-[400px] flex items-center justify-center">
                <CardContent className="text-center text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Select a brief to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
