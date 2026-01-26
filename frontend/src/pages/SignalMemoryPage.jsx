import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { 
  Brain, Play, Calendar, Video, Eye, ThumbsUp, MessageSquare,
  Loader2, Sparkles, ExternalLink, Clock
} from "lucide-react";

export default function SignalMemoryPage() {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [config, setConfig] = useState({
    content_scope: "both",
    time_window_days: 30,
    max_videos_per_channel: 30,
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
        setSelectedMemory(response.data[0]);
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
      setSelectedMemory(response.data);
      toast.success("Analysis complete!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const formatViews = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num;
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Extract simple string insights from nested data
  const getInsights = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) {
      return data.map(item => {
        if (typeof item === 'string') return item;
        // Extract main text from objects
        return item.format || item.theme || item.hook_type || item.hook_style || 
               item.insight || item.question_cluster || item.gap || item.trigger ||
               item.channel || (typeof item === 'object' ? Object.values(item).find(v => typeof v === 'string') : null);
      }).filter(Boolean).slice(0, 5);
    }
    if (typeof data === 'string') return [data];
    return [];
  };

  if (loading) return <LoadingSpinner text="Loading..." />;

  return (
    <div className="space-y-6" data-testid="signal-memory-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold">Signal Memory</h1>
          <p className="text-muted-foreground text-sm">Competitive intelligence from YouTube</p>
        </div>
        <Button asChild variant="outline" data-testid="go-to-briefs">
          <a href="/briefs">
            <Sparkles className="w-4 h-4 mr-2" />
            Generate Briefs
          </a>
        </Button>
      </div>

      {/* Run Analysis Card - Compact */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[120px]">
              <Label className="text-xs text-muted-foreground">Content</Label>
              <Select value={config.content_scope} onValueChange={(v) => setConfig({...config, content_scope: v})}>
                <SelectTrigger className="h-9 mt-1" data-testid="content-scope-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">All</SelectItem>
                  <SelectItem value="shorts">Shorts</SelectItem>
                  <SelectItem value="long_form">Long-form</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex-1 min-w-[120px]">
              <Label className="text-xs text-muted-foreground">Period</Label>
              <Select value={String(config.time_window_days)} onValueChange={(v) => setConfig({...config, time_window_days: parseInt(v)})}>
                <SelectTrigger className="h-9 mt-1" data-testid="time-window-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 days</SelectItem>
                  <SelectItem value="14">14 days</SelectItem>
                  <SelectItem value="30">30 days</SelectItem>
                  <SelectItem value="60">60 days</SelectItem>
                  <SelectItem value="90">90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-4 px-3 py-2 bg-secondary/50 rounded-md">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={config.include_transcripts}
                  onCheckedChange={(v) => setConfig({...config, include_transcripts: v})}
                  className="scale-75"
                />
                <span className="text-xs">Transcripts</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={config.include_comments}
                  onCheckedChange={(v) => setConfig({...config, include_comments: v})}
                  className="scale-75"
                />
                <span className="text-xs">Comments</span>
              </label>
            </div>
            
            <Button onClick={runAnalysis} disabled={analyzing} data-testid="run-analysis-btn">
              {analyzing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}
              {analyzing ? "Analyzing..." : "Run Analysis"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      {memories.length === 0 ? (
        <Card className="py-16">
          <CardContent className="text-center text-muted-foreground">
            <Brain className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No analyses yet. Run your first analysis above.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Report List - Sidebar */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">Reports</p>
            {memories.map((memory, idx) => (
              <button
                key={memory.id}
                onClick={() => setSelectedMemory(memory)}
                className={`w-full text-left p-3 rounded-md border transition-all ${
                  selectedMemory?.id === memory.id 
                    ? 'border-primary bg-primary/10' 
                    : 'border-border hover:border-primary/50 hover:bg-secondary/50'
                }`}
                data-testid={`memory-item-${memory.id}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {new Date(memory.analysis_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                  {idx === 0 && <Badge variant="default" className="text-[10px] px-1.5 py-0">Latest</Badge>}
                </div>
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                  <span>{memory.config?.time_window_days}d</span>
                  <span>•</span>
                  <span>{memory.raw_videos_count} videos</span>
                </div>
              </button>
            ))}
          </div>

          {/* Report Detail */}
          {selectedMemory && (
            <div className="lg:col-span-3 space-y-6">
              {/* Top Videos Grid */}
              {selectedMemory.top_videos?.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Video className="w-4 h-4" />
                      Top Performing Videos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {selectedMemory.top_videos.slice(0, 8).map((video) => (
                        <a
                          key={video.video_id}
                          href={`https://youtube.com/watch?v=${video.video_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group block"
                          data-testid={`video-${video.video_id}`}
                        >
                          <div className="relative aspect-video rounded-md overflow-hidden bg-secondary">
                            <img 
                              src={video.thumbnail_url} 
                              alt={video.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1 rounded">
                              {formatDuration(video.duration_seconds)}
                            </div>
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                              <ExternalLink className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                          <div className="mt-2">
                            <p className="text-xs font-medium line-clamp-2 group-hover:text-primary transition-colors">
                              {video.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                              <span>{video.channel_name}</span>
                              <span>•</span>
                              <span className="flex items-center gap-0.5">
                                <Eye className="w-3 h-3" />
                                {formatViews(video.view_count)}
                              </span>
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Insights Tabs */}
              <Card>
                <Tabs defaultValue="summary" className="w-full">
                  <CardHeader className="pb-0">
                    <TabsList className="w-full justify-start h-auto p-1 bg-secondary/50">
                      <TabsTrigger value="summary" className="text-xs">Summary</TabsTrigger>
                      <TabsTrigger value="patterns" className="text-xs">What's Working</TabsTrigger>
                      <TabsTrigger value="hooks" className="text-xs">Hooks</TabsTrigger>
                      <TabsTrigger value="audience" className="text-xs">Audience</TabsTrigger>
                    </TabsList>
                  </CardHeader>
                  
                  <CardContent className="pt-4">
                    <TabsContent value="summary" className="mt-0">
                      <div className="prose prose-sm prose-invert max-w-none">
                        <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                          {selectedMemory.summary}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border">
                        {[...new Set(selectedMemory.channels_analyzed)].map((ch, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{ch}</Badge>
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="patterns" className="mt-0 space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold text-green-500 uppercase tracking-wider mb-2">Gaining Momentum</h4>
                        <ul className="space-y-2">
                          {getInsights(selectedMemory.performance_patterns?.formats_gaining_momentum).map((item, i) => (
                            <li key={i} className="text-sm text-muted-foreground pl-3 border-l-2 border-green-500/50">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider mb-2">Top Themes</h4>
                        <ul className="space-y-2">
                          {getInsights(selectedMemory.performance_patterns?.top_performing_themes).map((item, i) => (
                            <li key={i} className="text-sm text-muted-foreground pl-3 border-l-2 border-primary/50">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {selectedMemory.performance_patterns?.shorts_vs_longform_effectiveness && (
                        <div className="p-3 rounded-md bg-secondary/50 text-sm text-muted-foreground">
                          <span className="font-medium text-foreground">Shorts vs Long-form: </span>
                          {selectedMemory.performance_patterns.shorts_vs_longform_effectiveness}
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="hooks" className="mt-0 space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider mb-2">Dominant Hooks</h4>
                        <ul className="space-y-2">
                          {getInsights(selectedMemory.hook_evolution?.dominant_hook_types).map((item, i) => (
                            <li key={i} className="text-sm text-muted-foreground pl-3 border-l-2 border-primary/50">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-2">Emerging</h4>
                        <ul className="space-y-2">
                          {getInsights(selectedMemory.hook_evolution?.emerging_hook_styles).map((item, i) => (
                            <li key={i} className="text-sm text-muted-foreground pl-3 border-l-2 border-accent/50">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="audience" className="mt-0 space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider mb-2">Common Questions</h4>
                        <ul className="space-y-2">
                          {getInsights(selectedMemory.audience_signals?.common_questions).map((item, i) => (
                            <li key={i} className="text-sm text-muted-foreground pl-3 border-l-2 border-primary/50">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-orange-500 uppercase tracking-wider mb-2">Trust Gaps</h4>
                        <ul className="space-y-2">
                          {getInsights(selectedMemory.audience_signals?.trust_gaps).map((item, i) => (
                            <li key={i} className="text-sm text-muted-foreground pl-3 border-l-2 border-orange-500/50">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </TabsContent>
                  </CardContent>
                </Tabs>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
