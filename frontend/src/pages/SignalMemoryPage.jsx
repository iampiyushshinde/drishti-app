import { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Play, Loader2, Sparkles, ExternalLink, Eye, Clock, TrendingUp, TrendingDown, Minus, X, ArrowRight, Download, FileText, BarChart3, Users, ChevronDown, Filter, Tag, AlertTriangle, Building2, User } from "lucide-react";
import VideoDeepDive from "@/components/VideoDeepDive";
import ReportInsights from "@/components/ReportInsights";

export default function SignalMemoryPage() {
  const [memories, setMemories] = useState([]);
  const [channels, setChannels] = useState([]);
  const [topicOptions, setTopicOptions] = useState([]);
  const [topicWarning, setTopicWarning] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState(null);
  
  // Signal Universe filter for analyses
  const [filterChannelType, setFilterChannelType] = useState("all");
  const [availableChannelTypes, setAvailableChannelTypes] = useState([]);
  
  // Track if initial load is done to prevent duplicate fetches
  const initialLoadDone = useRef(false);
  const pollIntervalRef = useRef(null);
  
  const [config, setConfig] = useState({
    content_scope: "both",
    time_window_days: 30,
    max_videos_per_channel: 30,
    include_transcripts: false,
    include_comments: false,
    channel_ids: [],  // Empty = all channels
    topic_filters: [], // Empty = all topics
    keywords: ""  // Comma-separated keywords
  });
  
  // Selected video for deep dive
  const [selectedVideo, setSelectedVideo] = useState(null);
  
  // Report Insights toggle
  const [showTrends, setShowTrends] = useState(true);

  useEffect(() => {
    // Prevent double fetch in StrictMode
    if (initialLoadDone.current) return;
    initialLoadDone.current = true;
    fetchData(true); // Initial load - auto-detect channel type
  }, []); // Only on mount
  
  // Re-fetch when filter changes (but not on initial load)
  useEffect(() => {
    if (!loading) {
      fetchData(false);
    }
  }, [filterChannelType]); // Re-fetch when filter changes
  
  // Update topics when channel selection changes
  useEffect(() => {
    fetchTopicsForChannels();
  }, [config.channel_ids]);

  const fetchData = async (initialLoad = false) => {
    try {
      const [channelsRes, topicsRes] = await Promise.all([
        axios.get(`${API}/channels`),
        axios.get(`${API}/topic-filters`)
      ]);
      
      const activeChannels = channelsRes.data.filter(c => c.is_active);
      setChannels(activeChannels);
      setTopicOptions(topicsRes.data.topics || []);
      
      // Auto-detect channel type based on current active channels
      // If ALL active channels are creators, default filter to "creator"
      // If ALL active channels are brands, default filter to "brand"
      // If mixed or no channels, default to "all"
      let effectiveFilter = filterChannelType;
      
      if (initialLoad && activeChannels.length > 0) {
        const channelTypes = [...new Set(activeChannels.map(c => c.channel_type).filter(Boolean))];
        if (channelTypes.length === 1) {
          // All channels are the same type - auto-set filter
          effectiveFilter = channelTypes[0];
          setFilterChannelType(effectiveFilter);
        }
      }
      
      // Now fetch memories with the effective filter
      let queryParams = "";
      if (effectiveFilter !== "all") queryParams = `?channel_type=${effectiveFilter}`;
      
      const memoriesRes = await axios.get(`${API}/signal-memory${queryParams}`);
      const fetchedMemories = memoriesRes.data;
      setMemories(fetchedMemories);
      
      // Extract unique channel_types for filter dropdown (fetch all to populate dropdown)
      if (initialLoad) {
        const allMemoriesRes = await axios.get(`${API}/signal-memory`);
        const allMemoryTypes = [...new Set(allMemoriesRes.data.map(m => m.channel_type).filter(Boolean))];
        setAvailableChannelTypes(allMemoryTypes);
      }
      
      if (fetchedMemories.length > 0) setSelectedMemory(fetchedMemories[0]);
    } catch (e) {
      toast.error("Failed to load");
    } finally {
      setLoading(false);
    }
  };
  
  const fetchTopicsForChannels = async () => {
    try {
      const channelIds = config.channel_ids.join(",");
      const res = await axios.get(`${API}/topics-for-channels?channel_ids=${channelIds}`);
      setTopicOptions(res.data.topics || []);
      setTopicWarning(res.data.warning);
      // Clear selected topics if they're no longer available
      if (res.data.topics) {
        const availableIds = new Set(res.data.topics.map(t => t.id));
        setConfig(prev => ({
          ...prev,
          topic_filters: prev.topic_filters.filter(t => availableIds.has(t))
        }));
      }
    } catch (e) {
      console.error("Failed to fetch topics for channels", e);
    }
  };

  // Background job state
  const [analysisJob, setAnalysisJob] = useState(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisMessage, setAnalysisMessage] = useState("");

  // Cleanup polling on unmount - use the ref defined at top
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, []);

  const runAnalysis = async () => {
    // Prevent multiple concurrent analyses
    if (analyzing) {
      toast.info("Analysis already in progress");
      return;
    }
    
    setAnalyzing(true);
    setAnalysisProgress(0);
    setAnalysisMessage("Starting analysis...");
    
    try {
      // Start background job
      const res = await axios.post(`${API}/signal-memory/analyze`, config);
      const jobId = res.data.job_id;
      setAnalysisJob(jobId);
      
      // Clear any existing poll interval
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      
      // Poll for completion
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await axios.get(`${API}/signal-memory/job/${jobId}`);
          const { status, progress, message, result, error } = statusRes.data;
          
          setAnalysisProgress(progress);
          setAnalysisMessage(message);
          
          if (status === "completed" && result) {
            clearInterval(pollInterval);
            pollIntervalRef.current = null;
            // Refresh the list maintaining current filter
            let queryParams = "";
            if (filterChannelType !== "all") queryParams = `?channel_type=${filterChannelType}`;
            const memRes = await axios.get(`${API}/signal-memory${queryParams}`);
            setMemories(memRes.data);
            setSelectedMemory(result);
            setAnalyzing(false);
            setAnalysisJob(null);
            toast.success("Analysis complete!");
          } else if (status === "failed") {
            clearInterval(pollInterval);
            pollIntervalRef.current = null;
            setAnalyzing(false);
            setAnalysisJob(null);
            toast.error(error || "Analysis failed");
          }
        } catch (pollError) {
          console.error("Poll error:", pollError);
          // Don't spam errors - just log
        }
      }, 3000); // Poll every 3 seconds
      
      pollIntervalRef.current = pollInterval;
      
      // Safety timeout after 5 minutes
      setTimeout(() => {
        if (pollIntervalRef.current === pollInterval) {
          clearInterval(pollInterval);
          pollIntervalRef.current = null;
          setPollIntervalRef(null);
        }
        // Silently refresh if still analyzing
        if (analyzing) {
          setAnalyzing(false);
          setAnalysisJob(null);
          fetchData();
        }
      }, 300000);
      
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to start analysis");
      setAnalyzing(false);
      setAnalysisJob(null);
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
    <div className="max-w-6xl" data-testid="signal-memory-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Run Analysis</h1>
          <p className="text-zinc-500 text-sm">Analyze competitor patterns over time</p>
        </div>
        <Button asChild variant="ghost" className="text-zinc-400 hover:text-white hover:bg-white/10">
          <a href="/app/briefs"><Sparkles className="w-4 h-4 mr-1" />Generate Briefs</a>
        </Button>
      </div>

      {/* Controls - Compact responsive line */}
      <div className="flex flex-wrap items-center gap-2 p-3 bg-white/5 border border-white/10 rounded-xl mb-6">
        {/* Channel Selector */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1 px-2 bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white shrink-0">
              <Users className="w-3 h-3" />
              {config.channel_ids.length === 0 
                ? "Channels" 
                : config.channel_ids.length === 1 
                  ? channels.find(c => c.channel_id === config.channel_ids[0])?.brand_name?.slice(0,8) || "1"
                  : `${config.channel_ids.length}`
              }
              <ChevronDown className="w-3 h-3 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-2 bg-[#0A0A0A] border-white/10" align="start">
            <div className="space-y-1">
              <button
                onClick={() => setConfig({...config, channel_ids: []})}
                className={`w-full text-left px-2 py-1.5 rounded text-sm transition-colors ${
                  config.channel_ids.length === 0 ? 'bg-blue-500/20 text-blue-400' : 'text-zinc-300 hover:bg-white/5'
                }`}
              >
                All Channels
              </button>
              <div className="h-px bg-white/10 my-1" />
              {channels.map(ch => (
                <label key={ch.channel_id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/5 cursor-pointer text-zinc-300">
                  <Checkbox
                    checked={config.channel_ids.includes(ch.channel_id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setConfig({...config, channel_ids: [...config.channel_ids, ch.channel_id]});
                      } else {
                        setConfig({...config, channel_ids: config.channel_ids.filter(id => id !== ch.channel_id)});
                      }
                    }}
                  />
                  <span className="text-sm truncate">{ch.brand_name}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Topic Filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={`h-8 text-xs gap-1 px-2 bg-transparent border-white/10 hover:bg-white/5 hover:text-white shrink-0 ${config.topic_filters.length > 0 ? 'text-purple-400 border-purple-500/30' : 'text-zinc-300'}`}>
              <Tag className="w-3 h-3" />
              {config.topic_filters.length === 0 
                ? "Topics" 
                : `${config.topic_filters.length}`
              }
              <ChevronDown className="w-3 h-3 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-2 bg-[#0A0A0A] border-white/10" align="start">
            <div className="space-y-1">
              <button
                onClick={() => setConfig({...config, topic_filters: []})}
                className={`w-full text-left px-2 py-1.5 rounded text-sm transition-colors ${
                  config.topic_filters.length === 0 ? 'bg-purple-500/20 text-purple-400' : 'text-zinc-300 hover:bg-white/5'
                }`}
              >
                All Topics
              </button>
              <div className="h-px bg-white/10 my-1" />
              {topicOptions.map(topic => (
                <label key={topic.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/5 cursor-pointer text-zinc-300">
                  <Checkbox
                    checked={config.topic_filters.includes(topic.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setConfig({...config, topic_filters: [...config.topic_filters, topic.id]});
                      } else {
                        setConfig({...config, topic_filters: config.topic_filters.filter(id => id !== topic.id)});
                      }
                    }}
                  />
                  <span className="text-sm">{topic.label}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        
        <Select value={config.content_scope} onValueChange={(v) => setConfig({...config, content_scope: v})}>
          <SelectTrigger className="w-24 h-8 text-xs bg-transparent border-white/10 text-zinc-300 shrink-0"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-[#0A0A0A] border-white/10">
            <SelectItem value="both">All</SelectItem>
            <SelectItem value="shorts">Shorts</SelectItem>
            <SelectItem value="short_form">Short</SelectItem>
            <SelectItem value="long_form">Long</SelectItem>
          </SelectContent>
        </Select>
        
        <Select value={String(config.time_window_days)} onValueChange={(v) => setConfig({...config, time_window_days: parseInt(v)})}>
          <SelectTrigger className="w-20 h-8 text-xs bg-transparent border-white/10 text-zinc-300 shrink-0"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-[#0A0A0A] border-white/10">
            <SelectItem value="7">7d</SelectItem>
            <SelectItem value="14">14d</SelectItem>
            <SelectItem value="30">30d</SelectItem>
            <SelectItem value="60">60d</SelectItem>
            <SelectItem value="90">90d</SelectItem>
            <SelectItem value="180">180d</SelectItem>
          </SelectContent>
        </Select>

        {/* Keywords Input */}
        <Input
          placeholder="Keywords..."
          value={config.keywords}
          onChange={(e) => setConfig({...config, keywords: e.target.value})}
          className={`w-28 h-8 text-xs bg-transparent border-white/10 placeholder:text-zinc-600 shrink-0 ${config.keywords ? 'text-amber-400 border-amber-500/30' : 'text-zinc-300'}`}
        />

        <div className="h-4 w-px bg-white/10 shrink-0" />

        <div className="flex items-center gap-4 text-xs text-zinc-500 shrink-0">
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-zinc-300">
            <Switch checked={config.include_transcripts} onCheckedChange={(v) => setConfig({...config, include_transcripts: v})} className="scale-[0.6]" />
            <span>Transcripts</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-zinc-300">
            <Switch checked={config.include_comments} onCheckedChange={(v) => setConfig({...config, include_comments: v})} className="scale-[0.6]" />
            <span>Comments</span>
          </label>
        </div>
        
        <Button onClick={runAnalysis} disabled={analyzing} size="sm" className="h-8 px-4 bg-blue-500 hover:bg-blue-600 text-white shrink-0">
          {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          <span className="ml-1.5">{analyzing ? `${analysisProgress}%` : "Run Analysis"}</span>
        </Button>
      </div>
      
      {/* Analysis Progress Banner */}
      {analyzing && (
        <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-blue-400 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {analysisMessage}
            </span>
            <span className="text-xs text-zinc-500">{analysisProgress}%</span>
          </div>
          <div className="w-full h-1.5 bg-blue-500/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 rounded-full transition-all duration-500"
              style={{ width: `${analysisProgress}%` }}
            />
          </div>
          <p className="text-xs text-zinc-500 mt-2">
            You can navigate to other pages while this runs. The analysis will continue in the background.
          </p>
        </div>
      )}
      
      {/* Warning for mixed channel types */}
      {topicWarning && (
        <div className="flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400 text-sm mb-4">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{topicWarning}</span>
        </div>
      )}
      
      {/* Info banner when viewing all analyses */}
      {filterChannelType === "all" && memories.length > 0 && availableChannelTypes.length > 1 && (
        <div className="flex items-center gap-2 p-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg text-zinc-400 text-xs mb-4">
          <Filter className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Showing analyses from all channel types. Use the filter to focus on Brands or Creators only.</span>
        </div>
      )}

      {memories.length === 0 ? (
        <div className="text-center py-20 text-zinc-500">
          <p>No analyses yet. Run your first one above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Sidebar - Reports */}
          <div className="col-span-3 space-y-3">
            {/* Channel Type Filter */}
            <div className="flex items-center gap-2 p-2 bg-white/5 rounded-lg border border-white/10">
              <Filter className="w-3 h-3 text-zinc-500" />
              <Select value={filterChannelType} onValueChange={setFilterChannelType}>
                <SelectTrigger className="flex-1 h-7 bg-transparent border-0 text-xs shadow-none focus:ring-0">
                  <SelectValue placeholder="All Analyses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Analyses</SelectItem>
                  <SelectItem value="brand">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-3 h-3" />
                      Brands Only
                    </div>
                  </SelectItem>
                  <SelectItem value="creator">
                    <div className="flex items-center gap-2">
                      <User className="w-3 h-3" />
                      Creators Only
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Analysis List */}
            {memories.map((m, i) => (
              <button
                key={m.id}
                onClick={() => setSelectedMemory(m)}
                className={`w-full text-left p-3 rounded-xl border text-sm transition-all ${
                  selectedMemory?.id === m.id 
                    ? 'border-blue-500/50 bg-blue-500/10' 
                    : 'border-white/10 hover:border-white/20 bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <Clock className="w-3 h-3 text-zinc-500" />
                  <span className="font-medium text-white">{fmtTime(m.analysis_date)}</span>
                  {i === 0 && <Badge className="text-[9px] px-1.5 py-0 bg-blue-500/20 text-blue-400 border-0">Latest</Badge>}
                  {/* Channel Type Badge */}
                  <Badge className={`text-[9px] px-1.5 py-0 border-0 ml-auto ${
                    m.channel_type === 'creator' 
                      ? 'bg-purple-500/20 text-purple-400' 
                      : 'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {m.channel_type === 'creator' ? (
                      <><User className="w-2.5 h-2.5 mr-1 inline" />Creator</>
                    ) : (
                      <><Building2 className="w-2.5 h-2.5 mr-1 inline" />Brand</>
                    )}
                  </Badge>
                </div>
                <p className="text-xs text-zinc-500 mt-1">{m.label || `${m.config?.time_window_days}d • ${m.raw_videos_count} videos`}</p>
              </button>
            ))}
          </div>

          {/* Main - Selected Report */}
          {selectedMemory && (
            <div className="col-span-9 space-y-6">
              {/* Export Buttons */}
              <div className="flex items-center justify-end gap-2">
                <Button variant="outline" size="sm" onClick={exportMarkdown} className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white">
                  <FileText className="w-3 h-3 mr-1.5" />Export Report
                </Button>
                <Button variant="outline" size="sm" onClick={exportCSV} className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white">
                  <Download className="w-3 h-3 mr-1.5" />Export Data
                </Button>
              </div>

              {/* Top Videos */}
              {selectedMemory.top_videos?.length > 0 && (
                <div>
                  <p className="text-xs font-mono tracking-wider uppercase text-zinc-500 mb-3">TOP VIDEOS <span className="text-zinc-600">(click for deep dive)</span></p>
                  <div className="grid grid-cols-4 gap-3">
                    {selectedMemory.top_videos.slice(0, 8).map((v) => (
                      <button
                        key={v.video_id}
                        onClick={() => setSelectedVideo(v)}
                        className="group text-left"
                      >
                        <div className="relative aspect-video rounded-lg overflow-hidden bg-white/5">
                          <img src={v.thumbnail_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] px-1 rounded">{fmtDur(v.duration_seconds)}</span>
                          <span className={`absolute top-1 left-1 ${getVideoFormat(v.duration_seconds).color} text-white text-[8px] px-1.5 py-0.5 rounded font-medium`}>
                            {getVideoFormat(v.duration_seconds).label}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium mt-1.5 line-clamp-2 text-zinc-300 group-hover:text-white">{v.title}</p>
                        <p className="text-[10px] text-zinc-500 flex items-center gap-1 mt-0.5">
                          <Eye className="w-3 h-3" />{fmt(v.view_count)} • {v.channel_name}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Insights */}
              {selectedMemory.key_insights?.length > 0 && (
                <div className="p-5 bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/20 rounded-xl">
                  <p className="text-xs font-mono tracking-wider uppercase text-blue-400 mb-3">KEY INSIGHTS</p>
                  <ul className="space-y-2">
                    {selectedMemory.key_insights.map((insight, i) => (
                      <li key={i} className="text-sm text-zinc-300 flex items-start gap-2">
                        <span className="text-blue-400 mt-0.5">•</span>
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Report Insights - Charts */}
              {selectedMemory.top_videos?.length > 0 && (
                <div className="border border-white/10 rounded-xl overflow-hidden">
                  <button 
                    onClick={() => setShowTrends(!showTrends)}
                    className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-blue-400" />
                      <span className="text-sm font-medium text-white">Report Insights</span>
                      <Badge className="text-[9px] bg-white/10 text-zinc-400 border-0">{selectedMemory.top_videos.length} videos</Badge>
                    </div>
                    <span className="text-xs text-zinc-500">{showTrends ? 'Hide' : 'Show'}</span>
                  </button>
                  {showTrends && (
                    <div className="p-4 border-t border-white/10">
                      <ReportInsights videos={selectedMemory.top_videos} />
                    </div>
                  )}
                </div>
              )}

              {/* What's Working + Opportunities */}
              <div className="grid grid-cols-2 gap-4">
                {selectedMemory.performance_patterns?.whats_working?.length > 0 && (
                  <div className="p-5 rounded-xl bg-gradient-to-br from-emerald-500/10 to-transparent border border-emerald-500/20">
                    <p className="text-xs font-mono tracking-wider uppercase text-emerald-400 mb-3">WHAT&apos;S WORKING</p>
                    <ul className="space-y-1.5">
                      {selectedMemory.performance_patterns.whats_working.map((item, i) => (
                        <li key={i} className="text-sm text-zinc-400">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedMemory.performance_patterns?.opportunities?.length > 0 && (
                  <div className="p-5 rounded-xl bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20">
                    <p className="text-xs font-mono tracking-wider uppercase text-amber-400 mb-3">OPPORTUNITIES</p>
                    <ul className="space-y-1.5">
                      {selectedMemory.performance_patterns.opportunities.map((item, i) => (
                        <li key={i} className="text-sm text-zinc-400">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Hooks - Bento Grid */}
              <div className="grid grid-cols-2 gap-4">
                {selectedMemory.hook_evolution?.use?.length > 0 && (
                  <div className="p-5 rounded-xl bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/20">
                    <p className="text-xs font-mono tracking-wider uppercase text-blue-400 mb-3">HOOKS TO USE</p>
                    <ul className="space-y-1.5">
                      {selectedMemory.hook_evolution.use.map((item, i) => (
                        <li key={i} className="text-sm text-zinc-400">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedMemory.hook_evolution?.avoid?.length > 0 && (
                  <div className="p-5 rounded-xl bg-gradient-to-br from-red-500/10 to-transparent border border-red-500/20">
                    <p className="text-xs font-mono tracking-wider uppercase text-red-400 mb-3">HOOKS TO AVOID</p>
                    <ul className="space-y-1.5">
                      {selectedMemory.hook_evolution.avoid.map((item, i) => (
                        <li key={i} className="text-sm text-zinc-400">• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Audience Wants - Full width bento */}
              {selectedMemory.audience_signals?.wants?.length > 0 && (
                <div className="p-5 rounded-xl bg-gradient-to-br from-purple-500/10 to-transparent border border-purple-500/20">
                  <p className="text-xs font-mono tracking-wider uppercase text-purple-400 mb-3">AUDIENCE WANTS</p>
                  <ul className="space-y-1.5">
                    {selectedMemory.audience_signals.wants.map((item, i) => (
                      <li key={i} className="text-sm text-zinc-400">• {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Summary */}
              {selectedMemory.summary && (
                <div className="p-5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-xs font-mono tracking-wider uppercase text-zinc-500 mb-3">SUMMARY</p>
                  <p className="text-sm text-zinc-400">{selectedMemory.summary}</p>
                </div>
              )}

              {/* CTA */}
              <div className="flex justify-end gap-3">
                <Button asChild className="bg-blue-500 hover:bg-blue-600 text-white">
                  <a href="/app/briefs"><Sparkles className="w-4 h-4 mr-2" />Generate Briefs from This</a>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Video Deep Dive Modal */}
      {selectedVideo && (
        <VideoDeepDive video={selectedVideo} onClose={() => setSelectedVideo(null)} />
      )}
    </div>
  );
}
