import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { 
  Brain, Play, Calendar, Video, TrendingUp, TrendingDown, Users, Lightbulb, 
  Target, Loader2, ArrowRight, ChevronDown, ChevronUp, AlertCircle, 
  MessageSquare, FileText, Sparkles
} from "lucide-react";

export default function SignalMemoryPage() {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [expandedMemory, setExpandedMemory] = useState(null);
  const [config, setConfig] = useState({
    content_scope: "both",
    time_window_days: 30,
    max_videos_per_channel: 20,
    include_transcripts: false,
    include_comments: false
  });

  useEffect(() => {
    fetchMemories();
  }, []);

  const fetchMemories = async () => {
    try {
      const response = await axios.get(`${API}/signal-memory`);
      setMemories(response.data);
      if (response.data.length > 0) {
        setExpandedMemory(response.data[0].id);
      }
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
      setExpandedMemory(response.data.id);
      toast.success("Signal Memory analysis completed!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  // Helper to render any value cleanly
  const renderValue = (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return value.toLocaleString();
    if (Array.isArray(value)) {
      return value.map((item, i) => (
        <span key={i}>{typeof item === 'object' ? renderObject(item) : item}{i < value.length - 1 ? ', ' : ''}</span>
      ));
    }
    if (typeof value === 'object') return renderObject(value);
    return String(value);
  };

  // Helper to render objects as readable text
  const renderObject = (obj) => {
    if (!obj) return null;
    
    // Handle common patterns
    if (obj.title && obj.views) {
      return `"${obj.title}" (${obj.views.toLocaleString()} views)`;
    }
    if (obj.format && obj.evidence) {
      return obj.format;
    }
    if (obj.theme && obj.evidence) {
      return obj.theme;
    }
    if (obj.hook_type || obj.hook_style) {
      return obj.hook_type || obj.hook_style;
    }
    if (obj.channel && obj.why_winning) {
      return obj.channel;
    }
    if (obj.question_cluster) {
      return obj.question_cluster;
    }
    if (obj.gap) {
      return obj.gap;
    }
    if (obj.trigger) {
      return obj.trigger;
    }
    
    // Fallback: extract meaningful text
    const meaningfulKeys = ['name', 'title', 'format', 'theme', 'type', 'description', 'text', 'note'];
    for (const key of meaningfulKeys) {
      if (obj[key] && typeof obj[key] === 'string') {
        return obj[key];
      }
    }
    
    // Last resort: first string value
    for (const val of Object.values(obj)) {
      if (typeof val === 'string' && val.length > 0 && val.length < 200) {
        return val;
      }
    }
    
    return null;
  };

  // Extract insights from complex nested data
  const extractInsights = (data, category) => {
    if (!data) return [];
    
    const insights = [];
    
    const processItem = (item, prefix = '') => {
      if (typeof item === 'string') {
        insights.push({ text: item, detail: null });
      } else if (typeof item === 'object' && item !== null) {
        const mainText = renderObject(item);
        if (mainText) {
          let detail = null;
          
          // Extract supporting details
          if (item.evidence) {
            if (typeof item.evidence === 'string') {
              detail = item.evidence;
            } else if (item.evidence.top_video) {
              detail = `Top: "${item.evidence.top_video}" with ${item.evidence.views?.toLocaleString()} views`;
            } else if (Array.isArray(item.evidence)) {
              detail = item.evidence.map(e => e.title || e.channel || renderObject(e)).filter(Boolean).join(', ');
            }
          }
          if (item.why_it_works) detail = item.why_it_works;
          if (item.observed_effect) detail = item.observed_effect;
          if (item.why_winning) detail = Array.isArray(item.why_winning) ? item.why_winning[0] : item.why_winning;
          if (item.behavioral_proxy) detail = item.behavioral_proxy;
          if (item.inferred_from_titles) detail = `Based on: ${item.inferred_from_titles.slice(0, 2).join(', ')}`;
          
          insights.push({ text: mainText, detail });
        }
      }
    };
    
    if (Array.isArray(data)) {
      data.forEach(item => processItem(item));
    } else if (typeof data === 'object') {
      Object.entries(data).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach(item => processItem(item));
        } else if (typeof value === 'string' && value.length > 10) {
          insights.push({ text: value, detail: null });
        }
      });
    } else if (typeof data === 'string') {
      insights.push({ text: data, detail: null });
    }
    
    return insights.filter(i => i.text && i.text.length > 0);
  };

  const InsightList = ({ title, icon: Icon, items, color = "primary" }) => {
    if (!items || items.length === 0) return null;
    
    return (
      <div className="space-y-3">
        <h4 className={`font-heading text-sm font-semibold flex items-center gap-2 text-${color}`}>
          <Icon className="w-4 h-4" />
          {title}
        </h4>
        <ul className="space-y-3">
          {items.slice(0, 5).map((item, i) => (
            <li key={i} className="pl-4 border-l-2 border-border hover:border-primary transition-colors">
              <p className="text-sm text-foreground font-medium">{item.text}</p>
              {item.detail && (
                <p className="text-xs text-muted-foreground mt-1">{item.detail}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  };

  if (loading) return <LoadingSpinner text="Loading signal memories..." />;

  return (
    <div className="space-y-8" data-testid="signal-memory-page">
      {/* Header with explanation */}
      <div className="page-header">
        <h1>Signal Memory</h1>
        <p>Build cumulative competitive intelligence over time</p>
      </div>

      {/* Flow explanation */}
      <Card className="bg-secondary/30 border-dashed">
        <CardContent className="p-4">
          <div className="flex items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-primary font-bold">1</span>
              </div>
              <span className="text-muted-foreground">Run Analysis</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-primary font-bold">2</span>
              </div>
              <span className="text-muted-foreground">Review Insights</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                <span className="text-accent font-bold">3</span>
              </div>
              <span className="text-muted-foreground">Generate Briefs</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <Button variant="outline" size="sm" asChild className="flex-shrink-0">
              <a href="/briefs" data-testid="go-to-briefs-btn">
                <Sparkles className="w-3 h-3 mr-1" />
                Go to Briefs
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Analysis Configuration */}
      <Card data-testid="analysis-config-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            Run New Analysis
          </CardTitle>
          <CardDescription>
            Each analysis captures a snapshot of competitor activity. Run monthly to track changes over time.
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

          {/* Enhanced Analysis Options */}
          <div className="flex flex-wrap gap-6 mb-6 p-4 rounded-md bg-secondary/50">
            <div className="flex items-center gap-3">
              <Switch
                id="transcripts"
                checked={config.include_transcripts}
                onCheckedChange={(v) => setConfig({...config, include_transcripts: v})}
                data-testid="include-transcripts-switch"
              />
              <Label htmlFor="transcripts" className="cursor-pointer">
                <span className="font-medium">Include Transcripts</span>
                <span className="text-xs text-muted-foreground block">Analyze video content & talking points</span>
              </Label>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="comments"
                checked={config.include_comments}
                onCheckedChange={(v) => setConfig({...config, include_comments: v})}
                data-testid="include-comments-switch"
              />
              <Label htmlFor="comments" className="cursor-pointer">
                <span className="font-medium">Include Comments</span>
                <span className="text-xs text-muted-foreground block">Analyze audience sentiment & questions</span>
              </Label>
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
              This may take 1-2 minutes. Fetching videos and running AI analysis...
            </p>
          )}
        </CardContent>
      </Card>

      {/* Info about multiple analyses */}
      {memories.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-md bg-primary/10 border border-primary/20">
          <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-foreground">How Signal Memory works</p>
            <p className="text-muted-foreground mt-1">
              Each analysis is a <strong>snapshot</strong> of competitor activity for that time period. 
              Running multiple analyses lets you track <strong>changes over time</strong>. 
              The latest analysis is used when generating Creative Briefs.
            </p>
          </div>
        </div>
      )}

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
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-semibold">Intelligence Reports</h2>
            <Badge variant="outline">{memories.length} report{memories.length !== 1 ? 's' : ''}</Badge>
          </div>
          
          <div className="space-y-4">
            {memories.map((memory, index) => {
              const isExpanded = expandedMemory === memory.id;
              const isLatest = index === 0;
              
              // Extract insights from nested data
              const gainingMomentum = extractInsights(memory.performance_patterns?.formats_gaining_momentum);
              const losingTraction = extractInsights(memory.performance_patterns?.formats_losing_traction);
              const topThemes = extractInsights(memory.performance_patterns?.top_performing_themes);
              const dominantHooks = extractInsights(memory.hook_evolution?.dominant_hook_types);
              const emergingHooks = extractInsights(memory.hook_evolution?.emerging_hook_styles);
              const fatiguedHooks = extractInsights(memory.hook_evolution?.fatigued_hooks);
              const questions = extractInsights(memory.audience_signals?.common_questions);
              const trustGaps = extractInsights(memory.audience_signals?.trust_gaps);
              const emotionalTriggers = extractInsights(memory.audience_signals?.emotional_triggers);
              const leaders = extractInsights(memory.competitive_positioning?.leaders);
              const rising = extractInsights(memory.competitive_positioning?.rising_players);
              const stagnating = extractInsights(memory.competitive_positioning?.stagnating_channels);
              
              return (
                <Card 
                  key={memory.id} 
                  className={`overflow-hidden transition-all ${isLatest ? 'border-primary/50' : ''}`}
                  data-testid={`memory-report-${memory.id}`}
                >
                  {/* Header - Always visible */}
                  <div 
                    className="px-6 py-4 cursor-pointer hover:bg-secondary/30 transition-colors"
                    onClick={() => setExpandedMemory(isExpanded ? null : memory.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-md flex items-center justify-center ${isLatest ? 'bg-primary/20' : 'bg-secondary'}`}>
                          <Brain className={`w-5 h-5 ${isLatest ? 'text-primary' : 'text-muted-foreground'}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium text-foreground">
                              {new Date(memory.analysis_date).toLocaleDateString('en-US', {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </h3>
                            {isLatest && <Badge>Latest</Badge>}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {memory.config?.time_window_days || 30} days
                            </span>
                            <span className="flex items-center gap-1">
                              <Video className="w-3 h-3" />
                              {memory.raw_videos_count} videos
                            </span>
                            <span className="flex items-center gap-1">
                              <Target className="w-3 h-3" />
                              {memory.channels_analyzed?.length || 0} channels
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {isLatest && (
                          <Button variant="outline" size="sm" asChild onClick={(e) => e.stopPropagation()}>
                            <a href="/briefs" data-testid="generate-briefs-from-memory">
                              <Sparkles className="w-3 h-3 mr-1" />
                              Generate Briefs
                            </a>
                          </Button>
                        )}
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Expanded Content */}
                  {isExpanded && (
                    <div className="px-6 pb-6 space-y-6 border-t border-border pt-6">
                      {/* Executive Summary */}
                      <div className="p-4 rounded-md bg-secondary/50">
                        <h4 className="font-heading text-sm font-semibold mb-3">Executive Summary</h4>
                        <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                          {memory.summary}
                        </p>
                      </div>
                      
                      {/* Channels Analyzed */}
                      <div className="flex flex-wrap gap-2">
                        <span className="text-sm text-muted-foreground">Channels:</span>
                        {[...new Set(memory.channels_analyzed)]?.map((ch, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{ch}</Badge>
                        ))}
                      </div>
                      
                      <Separator />
                      
                      {/* Performance Patterns */}
                      <div className="space-y-6">
                        <h3 className="font-heading text-lg font-semibold flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-primary" />
                          Performance Patterns
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <InsightList 
                            title="Formats Gaining Momentum" 
                            icon={TrendingUp} 
                            items={gainingMomentum}
                            color="green-500"
                          />
                          <InsightList 
                            title="Formats Losing Traction" 
                            icon={TrendingDown} 
                            items={losingTraction}
                            color="red-500"
                          />
                        </div>
                        
                        <InsightList 
                          title="Top Performing Themes" 
                          icon={Target} 
                          items={topThemes}
                        />
                        
                        {memory.performance_patterns?.shorts_vs_longform_effectiveness && (
                          <div className="p-4 rounded-md bg-card border border-border">
                            <h4 className="font-heading text-sm font-semibold mb-2">Shorts vs Long-form</h4>
                            <p className="text-sm text-muted-foreground">
                              {memory.performance_patterns.shorts_vs_longform_effectiveness}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <Separator />
                      
                      {/* Hook Evolution */}
                      <div className="space-y-6">
                        <h3 className="font-heading text-lg font-semibold flex items-center gap-2">
                          <Lightbulb className="w-5 h-5 text-accent" />
                          Hook & Title Strategies
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <InsightList 
                            title="Dominant Hooks" 
                            icon={Lightbulb} 
                            items={dominantHooks}
                          />
                          <InsightList 
                            title="Emerging Styles" 
                            icon={TrendingUp} 
                            items={emergingHooks}
                            color="green-500"
                          />
                          <InsightList 
                            title="Fatigued Hooks" 
                            icon={TrendingDown} 
                            items={fatiguedHooks}
                            color="orange-500"
                          />
                        </div>
                      </div>
                      
                      <Separator />
                      
                      {/* Audience Signals */}
                      <div className="space-y-6">
                        <h3 className="font-heading text-lg font-semibold flex items-center gap-2">
                          <Users className="w-5 h-5 text-primary" />
                          Audience Signals
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <InsightList 
                            title="Common Questions" 
                            icon={MessageSquare} 
                            items={questions}
                          />
                          <InsightList 
                            title="Trust Gaps" 
                            icon={AlertCircle} 
                            items={trustGaps}
                            color="orange-500"
                          />
                          <InsightList 
                            title="Emotional Triggers" 
                            icon={Target} 
                            items={emotionalTriggers}
                          />
                        </div>
                      </div>
                      
                      <Separator />
                      
                      {/* Competitive Positioning */}
                      <div className="space-y-6">
                        <h3 className="font-heading text-lg font-semibold flex items-center gap-2">
                          <Target className="w-5 h-5 text-destructive" />
                          Competitive Positioning
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <InsightList 
                            title="Leaders" 
                            icon={TrendingUp} 
                            items={leaders}
                            color="green-500"
                          />
                          <InsightList 
                            title="Rising Players" 
                            icon={Sparkles} 
                            items={rising}
                            color="blue-500"
                          />
                          <InsightList 
                            title="Stagnating" 
                            icon={TrendingDown} 
                            items={stagnating}
                            color="muted-foreground"
                          />
                        </div>
                      </div>
                      
                      {/* Action prompt */}
                      {isLatest && (
                        <>
                          <Separator />
                          <div className="flex items-center justify-between p-4 rounded-md bg-accent/10 border border-accent/20">
                            <div>
                              <h4 className="font-heading text-sm font-semibold text-accent">Ready to create content?</h4>
                              <p className="text-sm text-muted-foreground">
                                Use these insights to generate actionable creative briefs
                              </p>
                            </div>
                            <Button asChild data-testid="cta-generate-briefs">
                              <a href="/briefs">
                                <FileText className="w-4 h-4 mr-2" />
                                Generate Creative Briefs
                              </a>
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
