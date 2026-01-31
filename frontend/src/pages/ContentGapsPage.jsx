import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Search, Loader2, Clock, Sparkles, ChevronDown, ChevronUp, Brain, TrendingUp, Layers, HelpCircle, Compass } from "lucide-react";

export default function ContentGapsPage() {
  const [analyses, setAnalyses] = useState([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [creatingBrief, setCreatingBrief] = useState(null);
  const [expandedCards, setExpandedCards] = useState({});
  const navigate = useNavigate();
  
  const [signalMemories, setSignalMemories] = useState([]);
  const [selectedMemoryId, setSelectedMemoryId] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [gapsRes, memoriesRes] = await Promise.all([
        axios.get(`${API}/content-gaps`),
        axios.get(`${API}/signal-memory`)
      ]);
      setAnalyses(gapsRes.data);
      setSignalMemories(memoriesRes.data);
      if (gapsRes.data.length > 0) setSelectedAnalysis(gapsRes.data[0]);
      if (memoriesRes.data.length > 0) setSelectedMemoryId(memoriesRes.data[0].id);
    } catch (e) {
      console.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async () => {
    if (!selectedMemoryId) {
      toast.error("Please select a Signal Memory report first");
      return;
    }
    
    setAnalyzing(true);
    try {
      const res = await axios.post(`${API}/analyze-content-gaps`, {
        signal_memory_id: selectedMemoryId
      });
      if (res.data.success) {
        const newAnalysis = {
          ...res.data,
          analysis_date: new Date().toISOString(),
          signal_memory_label: res.data.signal_memory_label
        };
        setAnalyses([newAnalysis, ...analyses]);
        setSelectedAnalysis(newAnalysis);
        toast.success("Gap analysis complete!");
      } else {
        toast.error(res.data.message || "Analysis failed");
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const createBriefFromGap = async (gapType, gap) => {
    const gapKey = `${gapType}-${gap.topic || gap.question || gap.opportunity}`;
    setCreatingBrief(gapKey);
    
    try {
      const payload = {
        gap_type: gapType,
        topic: gap.topic || gap.question || gap.opportunity,
        evidence: gap.evidence || gap.differentiation || null,
        suggested_format: gap.suggested_format || gap.opportunity_format || 'Long',
        why_now: gap.why_now || null,
        video_idea: gap.video_idea || null,
        differentiation: gap.differentiation || null
      };
      
      const res = await axios.post(`${API}/briefs/generate-from-gap`, payload);
      
      if (res.data && res.data.id) {
        toast.success(`Brief created: "${res.data.topic}"`);
        // Navigate with the new brief ID so it appears in "Just Created"
        navigate(`/briefs?new=${res.data.id}`);
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to create brief");
    } finally {
      setCreatingBrief(null);
    }
  };

  const toggleExpand = (key) => {
    setExpandedCards(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const formatLabel = (format) => {
    if (format === 'Short' || format === 'Shorts') return 'Shorts';
    if (format === 'Mid') return 'Mid-form';
    return 'Long-form';
  };

  if (loading) return <LoadingSpinner />;

  // Section config - now with data requirements
  const sections = [
    { 
      key: 'high_demand_gaps', 
      title: 'High Demand', 
      subtitle: 'Topics with proven audience interest',
      icon: TrendingUp,
      color: 'text-red-400',
      bg: 'bg-red-500/10',
      border: 'border-red-500/20',
      requires: 'comments',
      minRequired: 10
    },
    { 
      key: 'format_gaps', 
      title: 'Format Gaps', 
      subtitle: 'Right topic, wrong format',
      icon: Layers,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
      requires: 'videos',
      minRequired: 10
    },
    { 
      key: 'underserved_questions', 
      title: 'Underserved Questions', 
      subtitle: 'What audiences keep asking',
      icon: HelpCircle,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
      requires: 'comments',
      minRequired: 10
    },
    { 
      key: 'white_space_opportunities', 
      title: 'White Space', 
      subtitle: 'Angles no one is taking',
      icon: Compass,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
      requires: 'videos',
      minRequired: 3
    }
  ];

  return (
    <div className="max-w-5xl mx-auto" data-testid="content-gaps-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Content Gaps</h1>
          <p className="text-zinc-500 text-sm">Opportunities from your competitor analysis</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedMemoryId} onValueChange={setSelectedMemoryId}>
            <SelectTrigger className="w-[240px] h-9 text-sm bg-transparent border-white/10 text-zinc-300">
              <SelectValue placeholder="Select analysis" />
            </SelectTrigger>
            <SelectContent className="bg-[#0A0A0A] border-white/10 max-h-[300px]">
              {signalMemories.map((m, i) => (
                <SelectItem key={m.id} value={m.id} className="text-sm">
                  <span className="flex items-center gap-2">
                    {i === 0 && <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">Latest</span>}
                    {m.label || `${m.config?.time_window_days}d analysis`}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button 
            onClick={runAnalysis} 
            disabled={analyzing || !selectedMemoryId} 
            size="sm"
            className="bg-blue-500 hover:bg-blue-600 text-white"
          >
            {analyzing ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <Search className="w-3 h-3 mr-1.5" />}
            {analyzing ? "Analyzing..." : "Find Gaps"}
          </Button>
        </div>
      </div>

      {signalMemories.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-zinc-500 mb-4">Run a Signal Memory analysis first</p>
          <Button variant="outline" size="sm" asChild className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white">
            <a href="/app/signal-memory">Go to Signal Memory</a>
          </Button>
        </div>
      ) : analyses.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-zinc-500 mb-4">No gap analyses yet</p>
          <Button onClick={runAnalysis} disabled={analyzing} size="sm" className="bg-blue-500 hover:bg-blue-600 text-white">
            {analyzing ? "Analyzing..." : "Run First Analysis"}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Sidebar */}
          <div className="col-span-3">
            <p className="text-xs font-mono tracking-wider uppercase text-zinc-500 mb-3">History</p>
            <div className="space-y-1">
              {analyses.slice(0, 10).map((a, i) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedAnalysis(a)}
                  className={`w-full text-left py-2.5 px-3 rounded-xl text-sm transition-colors ${
                    selectedAnalysis?.id === a.id 
                      ? 'bg-blue-500/10 border border-blue-500/50' 
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Clock className="w-3 h-3 text-zinc-500" />
                    <span className="text-zinc-300">
                      {new Date(a.analysis_date).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  {a.signal_memory_label && (
                    <p className="text-[10px] text-zinc-600 mt-1 truncate pl-5">
                      {a.signal_memory_label}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="col-span-9 space-y-8">
            {selectedAnalysis && (
              <>
                {/* Stats */}
                <div className="flex items-center gap-3 text-xs text-zinc-500 pb-4 border-b border-white/10">
                  <span>{selectedAnalysis.videos_analyzed} videos</span>
                  <span>•</span>
                  <span className={selectedAnalysis.comments_analyzed === 0 ? 'text-amber-500' : ''}>
                    {selectedAnalysis.comments_analyzed} comments
                    {selectedAnalysis.comments_analyzed === 0 && ' (questions unavailable)'}
                  </span>
                  {selectedAnalysis.signal_memory_label && (
                    <>
                      <span>•</span>
                      <span className="text-blue-400">{selectedAnalysis.signal_memory_label}</span>
                    </>
                  )}
                </div>

                {/* Sections */}
                {sections.map(section => {
                  // Handle both old (blue_ocean_opportunities) and new (white_space_opportunities) keys
                  let gaps = selectedAnalysis.gaps?.[section.key] || [];
                  if (section.key === 'white_space_opportunities' && gaps.length === 0) {
                    gaps = selectedAnalysis.gaps?.['blue_ocean_opportunities'] || [];
                  }
                  
                  const videosAnalyzed = selectedAnalysis.videos_analyzed || 0;
                  const commentsAnalyzed = selectedAnalysis.comments_analyzed || 0;
                  
                  // Determine if this section has enough data
                  const hasEnoughData = section.requires === 'comments' 
                    ? commentsAnalyzed >= section.minRequired
                    : videosAnalyzed >= section.minRequired;
                  
                  // Show insufficient data message
                  if (!hasEnoughData) {
                    const needed = section.requires === 'comments' 
                      ? `${section.minRequired}+ comments (have ${commentsAnalyzed})`
                      : `${section.minRequired}+ videos (have ${videosAnalyzed})`;
                    
                    return (
                      <div key={section.key} className="opacity-50">
                        <div className={`flex items-center gap-3 mb-4 py-3 px-4 rounded-xl ${section.bg} border ${section.border}`}>
                          <section.icon className={`w-5 h-5 ${section.color}`} />
                          <div>
                            <h2 className={`font-semibold ${section.color}`}>{section.title}</h2>
                            <p className="text-xs text-zinc-500">Requires {needed}</p>
                          </div>
                          <span className="ml-auto text-xs text-amber-500">Insufficient data</span>
                        </div>
                      </div>
                    );
                  }
                  
                  if (gaps.length === 0) return null;
                  
                  const Icon = section.icon;
                  
                  return (
                    <div key={section.key}>
                      {/* Section Header */}
                      <div className={`flex items-center gap-3 mb-4 py-3 px-4 rounded-xl ${section.bg} border ${section.border}`}>
                        <Icon className={`w-5 h-5 ${section.color}`} />
                        <div>
                          <h2 className={`font-semibold ${section.color}`}>{section.title}</h2>
                          <p className="text-xs text-zinc-500">{section.subtitle}</p>
                        </div>
                        <span className="ml-auto text-xs text-zinc-500">{gaps.length} found</span>
                      </div>
                      
                      {/* Gap Cards */}
                      <div className="space-y-3">
                        {gaps.map((gap, i) => {
                          const gapKey = `${section.key}-${i}`;
                          const isExpanded = expandedCards[gapKey];
                          const topic = gap.topic || gap.question || gap.opportunity;
                          const isCreating = creatingBrief === `${section.key}-${topic}`;
                          
                          return (
                            <div 
                              key={gapKey}
                              className="border border-white/10 rounded-xl p-4 bg-white/5"
                            >
                              {/* Card Header */}
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  {/* Format tag */}
                                  {(gap.suggested_format || gap.opportunity_format) && section.key !== 'format_gaps' && (
                                    <span className={`inline-block text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded ${
                                      (gap.suggested_format || gap.opportunity_format) === 'Short' || (gap.suggested_format || gap.opportunity_format) === 'Shorts'
                                        ? 'bg-purple-500/20 text-purple-400'
                                        : (gap.suggested_format || gap.opportunity_format) === 'Mid'
                                          ? 'bg-blue-500/20 text-blue-400'
                                          : 'bg-green-500/20 text-green-400'
                                    }`}>
                                      {formatLabel(gap.suggested_format || gap.opportunity_format)}
                                    </span>
                                  )}
                                  
                                  {/* Title */}
                                  <h3 className="font-medium text-sm mt-1.5 text-zinc-200">{topic}</h3>
                                  
                                  {/* Format Gap specific */}
                                  {section.key === 'format_gaps' && (gap.current_format || gap.opportunity_format) && (
                                    <div className="flex items-center gap-2 mt-2">
                                      <span className={`inline-block text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded ${
                                        gap.current_format === 'Short' || gap.current_format === 'Shorts'
                                          ? 'bg-purple-500/10 text-purple-400/70 line-through'
                                          : gap.current_format === 'Mid'
                                            ? 'bg-blue-500/10 text-blue-400/70 line-through'
                                            : 'bg-green-500/10 text-green-400/70 line-through'
                                      }`}>
                                        {formatLabel(gap.current_format)}
                                      </span>
                                      <span className="text-zinc-600">→</span>
                                      <span className={`inline-block text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded ${
                                        gap.opportunity_format === 'Short' || gap.opportunity_format === 'Shorts'
                                          ? 'bg-purple-500/20 text-purple-400'
                                          : gap.opportunity_format === 'Mid'
                                            ? 'bg-blue-500/20 text-blue-400'
                                            : 'bg-green-500/20 text-green-400'
                                      }`}>
                                        {formatLabel(gap.opportunity_format)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                                
                                {/* Brief Button */}
                                <Button 
                                  size="sm" 
                                  className="h-7 text-xs shrink-0 bg-blue-500 hover:bg-blue-600 text-white"
                                  disabled={isCreating}
                                  onClick={() => createBriefFromGap(section.key, gap)}
                                >
                                  {isCreating ? (
                                    <Loader2 className="w-3 h-3 animate-spin mr-1" />
                                  ) : (
                                    <Sparkles className="w-3 h-3 mr-1" />
                                  )}
                                  {isCreating ? 'Creating...' : 'Create Brief'}
                                </Button>
                              </div>
                              
                              {/* Expandable Details */}
                              {(gap.evidence || gap.why_now || gap.video_idea || gap.reasoning || gap.differentiation || gap.frequency) && (
                                <>
                                  <button 
                                    onClick={() => toggleExpand(gapKey)}
                                    className={`mt-3 text-xs font-medium flex items-center gap-1 px-2 py-1 rounded transition-colors ${
                                      isExpanded 
                                        ? 'text-blue-400 bg-blue-500/10' 
                                        : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
                                    }`}
                                  >
                                    {isExpanded ? (
                                      <>Hide Details <ChevronUp className="w-3 h-3" /></>
                                    ) : (
                                      <>Show Details <ChevronDown className="w-3 h-3" /></>
                                    )}
                                  </button>
                                  
                                  {isExpanded && (
                                    <div className="mt-3 pt-3 border-t border-white/10 text-xs text-zinc-500 space-y-2">
                                      {gap.evidence && (
                                        <p><span className="text-zinc-300 font-medium">Evidence:</span> {gap.evidence}</p>
                                      )}
                                      {gap.why_now && (
                                        <p><span className="text-zinc-300 font-medium">Why now:</span> {gap.why_now}</p>
                                      )}
                                      {gap.video_idea && (
                                        <p><span className="text-zinc-300 font-medium">Video idea:</span> {gap.video_idea}</p>
                                      )}
                                      {gap.reasoning && (
                                        <p><span className="text-zinc-300 font-medium">Reasoning:</span> {gap.reasoning}</p>
                                      )}
                                      {gap.differentiation && (
                                        <p><span className="text-zinc-300 font-medium">What makes it unique:</span> {gap.differentiation}</p>
                                      )}
                                      {gap.frequency && (
                                        <p><span className="text-zinc-300 font-medium">Frequency:</span> {gap.frequency}</p>
                                      )}
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* Empty state */}
                {!sections.some(s => (selectedAnalysis.gaps?.[s.key] || []).length > 0) && (
                  <div className="text-center py-12 text-zinc-500 text-sm">
                    No gaps found in this analysis.
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
