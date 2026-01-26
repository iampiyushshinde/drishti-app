import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Brain, Play, Calendar, Video, TrendingUp, Users, Lightbulb, Target, Loader2 } from "lucide-react";

export default function SignalMemoryPage() {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [config, setConfig] = useState({
    content_scope: "both",
    time_window_days: 30,
    max_videos_per_channel: 20
  });

  useEffect(() => {
    fetchMemories();
  }, []);

  const fetchMemories = async () => {
    try {
      const response = await axios.get(`${API}/signal-memory`);
      setMemories(response.data);
    } catch (error) {
      toast.error("Failed to fetch signal memories");
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const response = await axios.post(`${API}/signal-memory/analyze`, config);
      setMemories([response.data, ...memories]);
      toast.success("Signal Memory analysis completed!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const renderListSection = (title, items, icon) => {
    if (!items || (Array.isArray(items) && items.length === 0)) return null;
    
    const Icon = icon;
    return (
      <div className="space-y-2">
        <h4 className="font-heading text-sm font-medium flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" />
          {title}
        </h4>
        {Array.isArray(items) ? (
          <ul className="space-y-1">
            {items.map((item, i) => (
              <li key={i} className="text-sm text-muted-foreground pl-6 relative before:content-['•'] before:absolute before:left-2 before:text-primary">
                {typeof item === 'string' ? item : JSON.stringify(item)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground pl-6">{items}</p>
        )}
      </div>
    );
  };

  if (loading) return <LoadingSpinner text="Loading signal memories..." />;

  return (
    <div className="space-y-8" data-testid="signal-memory-page">
      <div className="page-header">
        <h1>Signal Memory</h1>
        <p>Monthly competitive intelligence analysis</p>
      </div>

      {/* Analysis Configuration */}
      <Card data-testid="analysis-config-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            Run New Analysis
          </CardTitle>
          <CardDescription>
            Configure and run Signal Memory analysis on competitor content
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="space-y-2">
              <Label>Content Scope</Label>
              <Select 
                value={config.content_scope} 
                onValueChange={(v) => setConfig({...config, content_scope: v})}
              >
                <SelectTrigger data-testid="content-scope-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">Shorts & Long-form</SelectItem>
                  <SelectItem value="shorts">Shorts Only</SelectItem>
                  <SelectItem value="long_form">Long-form Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Time Window</Label>
              <Select 
                value={String(config.time_window_days)} 
                onValueChange={(v) => setConfig({...config, time_window_days: parseInt(v)})}
              >
                <SelectTrigger data-testid="time-window-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="14">Last 14 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="60">Last 60 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Videos per Channel</Label>
              <Select 
                value={String(config.max_videos_per_channel)} 
                onValueChange={(v) => setConfig({...config, max_videos_per_channel: parseInt(v)})}
              >
                <SelectTrigger data-testid="videos-per-channel-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 videos</SelectItem>
                  <SelectItem value="20">20 videos</SelectItem>
                  <SelectItem value="30">30 videos</SelectItem>
                  <SelectItem value="50">50 videos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <Button 
            onClick={runAnalysis} 
            disabled={analyzing}
            className="w-full md:w-auto"
            data-testid="run-analysis-btn"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing competitor content...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Signal Memory Analysis
              </>
            )}
          </Button>
          
          {analyzing && (
            <p className="text-sm text-muted-foreground mt-3">
              This may take 1-2 minutes. We're fetching videos and running AI analysis.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Signal Memory Reports */}
      {memories.length === 0 ? (
        <Card>
          <CardContent className="empty-state">
            <Brain className="empty-state-icon" />
            <h3 className="text-lg font-medium mb-2">No Signal Memories yet</h3>
            <p className="text-sm text-muted-foreground">
              Run your first analysis to generate competitive intelligence
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <h2 className="font-heading text-xl font-semibold">Intelligence Reports</h2>
          
          <Accordion type="single" collapsible className="space-y-4">
            {memories.map((memory, index) => (
              <AccordionItem 
                key={memory.id} 
                value={memory.id}
                className="border border-border rounded-lg overflow-hidden bg-card"
                data-testid={`memory-report-${memory.id}`}
              >
                <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-secondary/50">
                  <div className="flex items-center justify-between w-full pr-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center">
                        <Brain className="w-5 h-5 text-primary" />
                      </div>
                      <div className="text-left">
                        <h3 className="font-medium text-foreground">
                          {new Date(memory.analysis_date).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </h3>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {memory.config?.time_window_days || 30} days
                          </span>
                          <span className="flex items-center gap-1">
                            <Video className="w-3 h-3" />
                            {memory.raw_videos_count} videos
                          </span>
                        </div>
                      </div>
                    </div>
                    {index === 0 && (
                      <Badge variant="default" className="mr-4">Latest</Badge>
                    )}
                  </div>
                </AccordionTrigger>
                
                <AccordionContent className="px-6 pb-6">
                  <div className="space-y-6 report-content">
                    {/* Summary */}
                    <div className="p-4 rounded-md bg-secondary/50 border border-border">
                      <h4 className="font-heading text-sm font-medium mb-2">Executive Summary</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {memory.summary}
                      </p>
                    </div>
                    
                    {/* Channels Analyzed */}
                    <div className="flex flex-wrap gap-2">
                      <span className="text-sm text-muted-foreground">Channels analyzed:</span>
                      {memory.channels_analyzed?.map((ch, i) => (
                        <Badge key={i} variant="outline" className="text-xs">{ch}</Badge>
                      ))}
                    </div>
                    
                    {/* Performance Patterns */}
                    {memory.performance_patterns && Object.keys(memory.performance_patterns).length > 0 && (
                      <div className="report-section">
                        <h3 className="font-heading text-lg font-semibold flex items-center gap-2 mb-4">
                          <TrendingUp className="w-5 h-5 text-primary" />
                          Performance Patterns
                        </h3>
                        <div className="space-y-4">
                          {renderListSection("Formats Gaining Momentum", memory.performance_patterns.formats_gaining_momentum, TrendingUp)}
                          {renderListSection("Formats Losing Traction", memory.performance_patterns.formats_losing_traction, TrendingUp)}
                          {memory.performance_patterns.shorts_vs_longform_effectiveness && (
                            <div className="space-y-2">
                              <h4 className="font-heading text-sm font-medium">Shorts vs Long-form</h4>
                              <p className="text-sm text-muted-foreground pl-6">
                                {memory.performance_patterns.shorts_vs_longform_effectiveness}
                              </p>
                            </div>
                          )}
                          {renderListSection("Top Performing Themes", memory.performance_patterns.top_performing_themes, TrendingUp)}
                        </div>
                      </div>
                    )}
                    
                    {/* Hook Evolution */}
                    {memory.hook_evolution && Object.keys(memory.hook_evolution).length > 0 && (
                      <div className="report-section">
                        <h3 className="font-heading text-lg font-semibold flex items-center gap-2 mb-4">
                          <Lightbulb className="w-5 h-5 text-accent" />
                          Hook & Narrative Evolution
                        </h3>
                        <div className="space-y-4">
                          {renderListSection("Dominant Hook Types", memory.hook_evolution.dominant_hook_types, Lightbulb)}
                          {renderListSection("Emerging Hook Styles", memory.hook_evolution.emerging_hook_styles, Lightbulb)}
                          {renderListSection("Fatigued Hooks", memory.hook_evolution.fatigued_hooks, Lightbulb)}
                        </div>
                      </div>
                    )}
                    
                    {/* Audience Signals */}
                    {memory.audience_signals && Object.keys(memory.audience_signals).length > 0 && (
                      <div className="report-section">
                        <h3 className="font-heading text-lg font-semibold flex items-center gap-2 mb-4">
                          <Users className="w-5 h-5 text-primary" />
                          Audience Signals
                        </h3>
                        <div className="space-y-4">
                          {renderListSection("Common Questions", memory.audience_signals.common_questions, Users)}
                          {renderListSection("Trust Gaps", memory.audience_signals.trust_gaps, Users)}
                          {renderListSection("Emotional Triggers", memory.audience_signals.emotional_triggers, Users)}
                        </div>
                      </div>
                    )}
                    
                    {/* Competitive Positioning */}
                    {memory.competitive_positioning && Object.keys(memory.competitive_positioning).length > 0 && (
                      <div className="report-section">
                        <h3 className="font-heading text-lg font-semibold flex items-center gap-2 mb-4">
                          <Target className="w-5 h-5 text-destructive" />
                          Competitive Positioning
                        </h3>
                        <div className="space-y-4">
                          {renderListSection("Leaders", memory.competitive_positioning.leaders, Target)}
                          {renderListSection("Rising Players", memory.competitive_positioning.rising_players, Target)}
                          {renderListSection("Stagnating Channels", memory.competitive_positioning.stagnating_channels, Target)}
                        </div>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )}
    </div>
  );
}
