import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Search, Loader2, Clock, ChevronDown, ChevronUp, TrendingUp, HelpCircle, FileText } from "lucide-react";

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
      // Handle evidence - could be string or array
      let evidenceStr = null;
      if (gap.evidence) {
        evidenceStr = Array.isArray(gap.evidence) 
          ? gap.evidence.join(' | ') 
          : gap.evidence;
      } else if (gap.differentiation) {
        evidenceStr = gap.differentiation;
      }
      
      const payload = {
        gap_type: gapType,
        topic: gap.topic || gap.question || gap.opportunity || "Content Gap Opportunity",
        evidence: evidenceStr,
        suggested_format: gap.suggested_format || gap.opportunity_format || 'Long',
        why_now: gap.why_now || null,
        video_idea: gap.video_idea || null,
        differentiation: gap.differentiation || null
      };
      
      const res = await axios.post(`${API}/briefs/generate-from-gap`, payload);
      
      if (res.data && res.data.id) {
        toast.success(`Brief created: "${res.data.topic}"`);
        // Navigate with the new brief ID so it appears in "Just Created"
        navigate(`/app/briefs?new=${res.data.id}`);
      }
    } catch (e) {
      // Handle Pydantic validation errors (detail is an array of objects)
      const detail = e.response?.data?.detail;
      const errorMsg = typeof detail === 'string' 
        ? detail 
        : Array.isArray(detail) 
          ? detail.map(d => d.msg || d).join(', ')
          : "Failed to create brief";
      toast.error(errorMsg);
    } finally {
      setCreatingBrief(null);
    }
  };

  if (loading) return <LoadingSpinner />;

  // Section config - NARROWED SCOPE: Only absence-based, comment-driven insights
  // Format Gaps and White Space moved to Signals page
  const sections = [
    { 
      key: 'unanswered_questions', 
      title: 'Unanswered Questions', 
      subtitle: 'Actual questions from comments that no video addresses',
      icon: HelpCircle,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20'
    },
    { 
      key: 'unmet_demand', 
      title: 'Unmet Demand', 
      subtitle: 'Topics people keep asking about but videos don\'t cover',
      icon: TrendingUp,
      color: 'text-red-400',
      bg: 'bg-red-500/10',
      border: 'border-red-500/20'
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
                  <span className={selectedAnalysis.comments_analyzed === 0 || !selectedAnalysis.comments_were_collected ? 'text-amber-500' : ''}>
                    {selectedAnalysis.comments_were_collected === false 
                      ? 'Comments not collected' 
                      : `${selectedAnalysis.comments_analyzed} comments`}
                  </span>
                  {selectedAnalysis.signal_memory_label && (
                    <>
                      <span>•</span>
                      <span className="text-blue-400">{selectedAnalysis.signal_memory_label}</span>
                    </>
                  )}
                </div>

                {/* Sections */}
                {/* Check if insufficient data */}
                {selectedAnalysis.insufficient_data ? (
                  <div className="text-center py-12 px-6">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-500/10 flex items-center justify-center">
                      <HelpCircle className="w-8 h-8 text-amber-500" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">Insufficient Comment Data</h3>
                    
                    {/* Show specific reason */}
                    {selectedAnalysis.comments_were_collected === false ? (
                      <>
                        <p className="text-zinc-400 mb-4 max-w-md mx-auto">
                          The Signal Memory analysis was run <strong className="text-amber-400">without "Comments" enabled</strong>.
                        </p>
                        <p className="text-sm text-zinc-500 mb-4">
                          Content Gaps requires comment data to identify unanswered questions and unmet demand.
                        </p>
                        <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg text-left max-w-md mx-auto">
                          <p className="text-sm text-amber-400 font-medium mb-2">To fix this:</p>
                          <ol className="text-xs text-zinc-400 space-y-1">
                            <li>1. Go to Signal Memory</li>
                            <li>2. <strong className="text-white">Enable "Comments" toggle</strong></li>
                            <li>3. Re-run the analysis</li>
                            <li>4. Return here to find gaps</li>
                          </ol>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-zinc-400 mb-4 max-w-md mx-auto">
                          Only {selectedAnalysis.comments_analyzed} comments found. 
                          Need at least {selectedAnalysis.min_comments_required || 10} comments.
                        </p>
                        <p className="text-sm text-zinc-500">
                          Try running Signal Memory on videos with more engagement.
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    {sections.map(section => {
                      const gaps = selectedAnalysis.gaps?.[section.key] || [];
                      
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
                          <div className="space-y-3 mb-6">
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
                                      <h3 className="font-medium text-white mb-2">{topic}</h3>
                                      
                                      {/* Evidence */}
                                      {(gap.evidence || gap.similar_comments) && (
                                        <p className="text-sm text-zinc-400 italic border-l-2 border-amber-500/50 pl-3 mb-2">
                                          "{gap.evidence || gap.similar_comments}"
                                        </p>
                                      )}
                                      
                                      {/* Frequency/Count */}
                                      {(gap.frequency || gap.comment_count) && (
                                        <span className="text-xs text-zinc-500">
                                          Frequency: {gap.frequency || gap.comment_count}
                                        </span>
                                      )}
                                    </div>
                                    
                                    {/* Actions */}
                                    <div className="flex items-center gap-2">
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setExpandedCards(prev => ({...prev, [gapKey]: !isExpanded}))}
                                        className="text-zinc-400 hover:text-white"
                                      >
                                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                      </Button>
                                    </div>
                                  </div>
                                  
                                  {/* Expanded Content */}
                                  {isExpanded && (
                                    <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                                      {gap.video_idea && (
                                        <div>
                                          <span className="text-xs font-medium text-zinc-500 uppercase">Video Idea</span>
                                          <p className="text-sm text-zinc-300 mt-1">{gap.video_idea}</p>
                                        </div>
                                      )}
                                      {gap.gap_description && (
                                        <div>
                                          <span className="text-xs font-medium text-zinc-500 uppercase">What's Missing</span>
                                          <p className="text-sm text-zinc-300 mt-1">{gap.gap_description}</p>
                                        </div>
                                      )}
                                      {gap.current_coverage && (
                                        <div>
                                          <span className="text-xs font-medium text-zinc-500 uppercase">Current Coverage</span>
                                          <p className="text-sm text-zinc-300 mt-1">{gap.current_coverage}</p>
                                        </div>
                                      )}
                                      
                                      {/* Create Brief Button */}
                                      <Button
                                        size="sm"
                                        onClick={() => createBriefFromGap(section.key, gap)}
                                        disabled={isCreating}
                                        className="bg-blue-500 hover:bg-blue-600 text-white mt-2"
                                      >
                                        {isCreating ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <FileText className="w-3 h-3 mr-1.5" />}
                                        Create Brief
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                    
                    {/* No gaps found message */}
                    {sections.every(s => (selectedAnalysis.gaps?.[s.key] || []).length === 0) && (
                      <div className="text-center py-12 text-zinc-500">
                        <p>No content gaps found in this analysis.</p>
                        <p className="text-sm mt-2">The comments don't reveal any unanswered questions or unmet demand.</p>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
