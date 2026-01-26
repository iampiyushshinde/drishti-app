import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Play, Loader2, Sparkles, ExternalLink, Eye, Clock, GitCompare, TrendingUp, TrendingDown, Minus, X, ArrowRight, Download, FileText, BarChart3 } from "lucide-react";
import VideoDeepDive from "@/components/VideoDeepDive";
import ReportInsights from "@/components/ReportInsights";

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
  
  // Historical Comparison state
  const [showComparison, setShowComparison] = useState(false);
  const [comparison, setComparison] = useState(null);
  const [loadingComparison, setLoadingComparison] = useState(false);
  
  // Video Deep Dive state
  const [selectedVideo, setSelectedVideo] = useState(null);
  
  // Report Insights toggle
  const [showTrends, setShowTrends] = useState(true);

  useEffect(() => {
    fetchMemories();
  }, []);

  const fetchMemories = async () => {
    try {
      const res = await axios.get(`${API}/signal-memory`);
      setMemories(res.data);
      if (res.data.length > 0) setSelectedMemory(res.data[0]);
    } catch (e) {
      toast.error("Failed to load");
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await axios.post(`${API}/signal-memory/analyze`, config);
      setMemories([res.data, ...memories]);
      setSelectedMemory(res.data);
      toast.success("Done!");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const fetchComparison = async (memoryId) => {
    setLoadingComparison(true);
    try {
      const res = await axios.get(`${API}/signal-memory/compare/${memoryId}`);
      setComparison(res.data);
      setShowComparison(true);
    } catch (e) {
      toast.error("Failed to load comparison");
    } finally {
      setLoadingComparison(false);
    }
  };

  // Export functions
  const exportMarkdown = async () => {
    if (!selectedMemory) return;
    try {
      const res = await axios.get(`${API}/export/signal-memory/${selectedMemory.id}/markdown`);
      const blob = new Blob([res.data.markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.data.filename;
      a.click();
      toast.success("Exported as Markdown");
    } catch (e) {
      toast.error("Export failed");
    }
  };

  const exportCSV = async () => {
    if (!selectedMemory) return;
    try {
      const res = await axios.get(`${API}/export/signal-memory/${selectedMemory.id}/csv`);
      const blob = new Blob([res.data.csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.data.filename;
      a.click();
      toast.success("Exported as CSV");
    } catch (e) {
      toast.error("Export failed");
    }
  };

  const fmt = (n) => n >= 1e6 ? (n/1e6).toFixed(1)+'M' : n >= 1e3 ? (n/1e3).toFixed(0)+'K' : n;
  const fmtDur = (s) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;
  const fmtTime = (d) => new Date(d).toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'});
  
  // Get video format based on duration (YouTube standards)
  const getVideoFormat = (durationSeconds) => {
    if (durationSeconds <= 180) return { label: 'Short', color: 'bg-purple-500' };
    if (durationSeconds < 600) return { label: 'Mid', color: 'bg-blue-500' };
    return { label: 'Long', color: 'bg-green-500' };
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-6xl mx-auto space-y-6" data-testid="signal-memory-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-heading font-bold">Signal Memory</h1>
        <Button asChild variant="ghost" size="sm">
          <a href="/briefs"><Sparkles className="w-4 h-4 mr-1" />Briefs</a>
        </Button>
      </div>

      {/* Controls - Single line */}
      <div className="flex items-center gap-3 p-3 bg-card rounded-lg border">
        <Select value={config.content_scope} onValueChange={(v) => setConfig({...config, content_scope: v})}>
          <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="both">All Formats</SelectItem>
            <SelectItem value="shorts">Shorts (≤3m)</SelectItem>
            <SelectItem value="short_form">Short (3-10m)</SelectItem>
            <SelectItem value="long_form">Long (10m+)</SelectItem>
          </SelectContent>
        </Select>
        
        <Select value={String(config.time_window_days)} onValueChange={(v) => setConfig({...config, time_window_days: parseInt(v)})}>
          <SelectTrigger className="w-24 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7">7 days</SelectItem>
            <SelectItem value="14">14 days</SelectItem>
            <SelectItem value="30">30 days</SelectItem>
            <SelectItem value="60">60 days</SelectItem>
            <SelectItem value="90">90 days</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <Switch checked={config.include_transcripts} onCheckedChange={(v) => setConfig({...config, include_transcripts: v})} className="scale-75" />
            <span>Transcripts</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <Switch checked={config.include_comments} onCheckedChange={(v) => setConfig({...config, include_comments: v})} className="scale-75" />
            <span>Comments</span>
          </label>
        </div>
        
        <Button onClick={runAnalysis} disabled={analyzing} size="sm" className="ml-auto">
          {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          <span className="ml-1.5">{analyzing ? "Analyzing..." : "Run"}</span>
        </Button>
      </div>

      {memories.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p>No analyses yet. Run your first one above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Sidebar - Reports */}
          <div className="col-span-3 space-y-2">
            {memories.map((m, i) => (
              <button
                key={m.id}
                onClick={() => setSelectedMemory(m)}
                className={`w-full text-left p-3 rounded-lg border text-sm transition-all ${
                  selectedMemory?.id === m.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className="font-medium">{fmtTime(m.analysis_date)}</span>
                  {i === 0 && <Badge className="text-[9px] px-1 py-0">Latest</Badge>}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{m.label || `${m.config?.time_window_days}d • ${m.raw_videos_count} videos`}</p>
              </button>
            ))}
          </div>

          {/* Main - Selected Report */}
          {selectedMemory && (
            <div className="col-span-9 space-y-6">
              {/* Export Buttons */}
              <div className="flex items-center justify-end gap-2">
                <Button variant="outline" size="sm" onClick={exportMarkdown}>
                  <FileText className="w-3 h-3 mr-1.5" />Export Report
                </Button>
                <Button variant="outline" size="sm" onClick={exportCSV}>
                  <Download className="w-3 h-3 mr-1.5" />Export Data
                </Button>
              </div>

              {/* Top Videos */}
              {selectedMemory.top_videos?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-3">TOP VIDEOS <span className="text-[10px]">(click for deep dive)</span></p>
                  <div className="grid grid-cols-4 gap-3">
                    {selectedMemory.top_videos.slice(0, 8).map((v) => (
                      <button
                        key={v.video_id}
                        onClick={() => setSelectedVideo(v)}
                        className="group text-left"
                      >
                        <div className="relative aspect-video rounded overflow-hidden bg-secondary">
                          <img src={v.thumbnail_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] px-1 rounded">{fmtDur(v.duration_seconds)}</span>
                          <span className={`absolute top-1 left-1 ${getVideoFormat(v.duration_seconds).color} text-white text-[8px] px-1.5 py-0.5 rounded font-medium`}>
                            {getVideoFormat(v.duration_seconds).label}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium mt-1.5 line-clamp-2 group-hover:text-primary">{v.title}</p>
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Eye className="w-3 h-3" />{fmt(v.view_count)} • {v.channel_name}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Insights */}
              {selectedMemory.key_insights?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">KEY INSIGHTS</p>
                  <ul className="space-y-1.5">
                    {selectedMemory.key_insights.map((insight, i) => (
                      <li key={i} className="text-sm text-foreground flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Report Insights - Charts */}
              {selectedMemory.top_videos?.length > 0 && (
                <div className="border rounded-lg overflow-hidden">
                  <button 
                    onClick={() => setShowTrends(!showTrends)}
                    className="w-full flex items-center justify-between p-3 bg-secondary/30 hover:bg-secondary/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">Report Insights</span>
                      <Badge variant="secondary" className="text-[9px]">{selectedMemory.top_videos.length} videos</Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">{showTrends ? 'Hide' : 'Show'}</span>
                  </button>
                  {showTrends && (
                    <div className="p-4 border-t">
                      <ReportInsights videos={selectedMemory.top_videos} />
                    </div>
                  )}
                </div>
              )}

              {/* What's Working + Opportunities */}
              <div className="grid grid-cols-2 gap-4">
                {selectedMemory.performance_patterns?.whats_working?.length > 0 && (
                  <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/20">
                    <p className="text-xs font-medium text-green-500 mb-2">WHAT&apos;S WORKING</p>
                    <ul className="space-y-1">
                      {selectedMemory.performance_patterns.whats_working.map((item, i) => (
                        <li key={i} className="text-sm text-muted-foreground">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedMemory.performance_patterns?.opportunities?.length > 0 && (
                  <div className="p-4 rounded-lg bg-accent/5 border border-accent/20">
                    <p className="text-xs font-medium text-accent mb-2">OPPORTUNITIES</p>
                    <ul className="space-y-1">
                      {selectedMemory.performance_patterns.opportunities.map((item, i) => (
                        <li key={i} className="text-sm text-muted-foreground">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Hooks - Bento Grid */}
              <div className="grid grid-cols-2 gap-4">
                {selectedMemory.hook_evolution?.use?.length > 0 && (
                  <div className="p-4 rounded-lg bg-blue-500/5 border border-blue-500/20">
                    <p className="text-xs font-medium text-blue-400 mb-2">HOOKS TO USE</p>
                    <ul className="space-y-1">
                      {selectedMemory.hook_evolution.use.map((item, i) => (
                        <li key={i} className="text-sm text-muted-foreground">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedMemory.hook_evolution?.avoid?.length > 0 && (
                  <div className="p-4 rounded-lg bg-red-500/5 border border-red-500/20">
                    <p className="text-xs font-medium text-red-400 mb-2">HOOKS TO AVOID</p>
                    <ul className="space-y-1">
                      {selectedMemory.hook_evolution.avoid.map((item, i) => (
                        <li key={i} className="text-sm text-muted-foreground">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Audience Wants - Full width bento */}
              {selectedMemory.audience_signals?.wants?.length > 0 && (
                <div className="p-4 rounded-lg bg-purple-500/5 border border-purple-500/20">
                  <p className="text-xs font-medium text-purple-400 mb-2">AUDIENCE WANTS</p>
                  <ul className="space-y-1">
                    {selectedMemory.audience_signals.wants.map((item, i) => (
                      <li key={i} className="text-sm text-muted-foreground">• {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Summary */}
              {selectedMemory.summary && (
                <div className="p-4 rounded-lg bg-secondary/50 border">
                  <p className="text-xs font-medium text-muted-foreground mb-2">SUMMARY</p>
                  <p className="text-sm text-muted-foreground">{selectedMemory.summary}</p>
                </div>
              )}

              {/* CTA */}
              <div className="flex justify-end gap-3">
                {memories.length > 1 && (
                  <Button 
                    variant="outline" 
                    onClick={() => fetchComparison(selectedMemory.id)}
                    disabled={loadingComparison}
                    data-testid="compare-btn"
                  >
                    {loadingComparison ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <GitCompare className="w-4 h-4 mr-2" />}
                    Compare with Previous
                  </Button>
                )}
                <Button asChild>
                  <a href="/briefs"><Sparkles className="w-4 h-4 mr-2" />Generate Briefs from This</a>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Historical Comparison Modal */}
      {showComparison && comparison && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" data-testid="comparison-modal">
          <div className="bg-card rounded-xl border shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b bg-secondary/30">
              <div className="flex items-center gap-3">
                <GitCompare className="w-5 h-5 text-primary" />
                <div>
                  <h2 className="font-heading font-bold">Historical Comparison</h2>
                  {comparison.has_comparison ? (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {comparison.previous_label} <ArrowRight className="w-3 h-3 inline mx-1" /> {comparison.current_label}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-0.5">No previous analysis to compare</p>
                  )}
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowComparison(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Modal Content */}
            <div className="p-4 overflow-y-auto max-h-[calc(85vh-80px)] space-y-4">
              {!comparison.has_comparison ? (
                <div className="text-center py-12 text-muted-foreground">
                  <GitCompare className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>{comparison.message || "Run more analyses to see how trends evolve over time."}</p>
                </div>
              ) : (
                <>
                  {/* Time Gap */}
                  {comparison.comparison?.time_gap && (
                    <div className="text-center py-2">
                      <Badge variant="secondary" className="text-xs">{comparison.comparison.time_gap}</Badge>
                    </div>
                  )}

                  {/* What's New */}
                  {comparison.comparison?.whats_new?.length > 0 && (
                    <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/30">
                      <div className="flex items-center gap-2 mb-3">
                        <TrendingUp className="w-4 h-4 text-green-500" />
                        <p className="text-sm font-medium text-green-500">What&apos;s New</p>
                      </div>
                      <ul className="space-y-2">
                        {comparison.comparison.whats_new.map((item, i) => (
                          <li key={i} className="text-sm text-foreground flex items-start gap-2">
                            <span className="text-green-500 mt-1">+</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* What's Fading */}
                  {comparison.comparison?.whats_fading?.length > 0 && (
                    <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                      <div className="flex items-center gap-2 mb-3">
                        <TrendingDown className="w-4 h-4 text-red-500" />
                        <p className="text-sm font-medium text-red-500">What&apos;s Fading</p>
                      </div>
                      <ul className="space-y-2">
                        {comparison.comparison.whats_fading.map((item, i) => (
                          <li key={i} className="text-sm text-foreground flex items-start gap-2">
                            <span className="text-red-500 mt-1">−</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Consistent Winners */}
                  {comparison.comparison?.consistent_winners?.length > 0 && (
                    <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                      <div className="flex items-center gap-2 mb-3">
                        <Minus className="w-4 h-4 text-blue-500" />
                        <p className="text-sm font-medium text-blue-500">Consistent Winners</p>
                      </div>
                      <ul className="space-y-2">
                        {comparison.comparison.consistent_winners.map((item, i) => (
                          <li key={i} className="text-sm text-foreground flex items-start gap-2">
                            <span className="text-blue-500 mt-1">●</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Key Shifts */}
                  {comparison.comparison?.key_shifts?.length > 0 && (
                    <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
                      <div className="flex items-center gap-2 mb-3">
                        <ArrowRight className="w-4 h-4 text-amber-500" />
                        <p className="text-sm font-medium text-amber-500">Key Shifts</p>
                      </div>
                      <ul className="space-y-2">
                        {comparison.comparison.key_shifts.map((item, i) => (
                          <li key={i} className="text-sm text-foreground flex items-start gap-2">
                            <span className="text-amber-500 mt-1">→</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommendation */}
                  {comparison.comparison?.recommendation && (
                    <div className="p-4 rounded-lg bg-primary/10 border border-primary/30">
                      <p className="text-xs font-medium text-primary mb-2">RECOMMENDATION</p>
                      <p className="text-sm text-foreground">{comparison.comparison.recommendation}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Video Deep Dive Modal */}
      {selectedVideo && (
        <VideoDeepDive video={selectedVideo} onClose={() => setSelectedVideo(null)} />
      )}
    </div>
  );
}
