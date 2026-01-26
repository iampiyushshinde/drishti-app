import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Search, Loader2, Clock, Sparkles, ChevronDown, ChevronUp, Brain } from "lucide-react";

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
        navigate('/briefs');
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

  // Combine all gaps into a single list for cleaner display
  const getAllGaps = () => {
    if (!selectedAnalysis?.gaps) return [];
    
    const gaps = [];
    
    (selectedAnalysis.gaps.high_demand_gaps || []).forEach((g, i) => {
      gaps.push({ ...g, type: 'demand', key: `demand-${i}`, label: 'High Demand' });
    });
    
    (selectedAnalysis.gaps.format_gaps || []).forEach((g, i) => {
      gaps.push({ ...g, type: 'format', key: `format-${i}`, label: 'Format Gap' });
    });
    
    (selectedAnalysis.gaps.underserved_questions || []).forEach((g, i) => {
      gaps.push({ 
        ...g, 
        type: 'question', 
        key: `question-${i}`, 
        label: 'Underserved Question',
        topic: g.question 
      });
    });
    
    (selectedAnalysis.gaps.blue_ocean_opportunities || []).forEach((g, i) => {
      gaps.push({ 
        ...g, 
        type: 'whitespace', 
        key: `whitespace-${i}`, 
        label: 'White Space',
        topic: g.opportunity 
      });
    });
    
    return gaps;
  };

  const allGaps = getAllGaps();

  return (
    <div className="max-w-4xl mx-auto" data-testid="content-gaps-page">
      {/* Header - Simple */}
      <div className="mb-8">
        <h1 className="text-lg font-medium mb-1">Content Gaps</h1>
        <p className="text-sm text-muted-foreground">Opportunities from your competitor analysis</p>
      </div>

      {/* Controls - Compact */}
      <div className="flex items-center gap-3 mb-8 pb-6 border-b border-border">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Brain className="w-4 h-4" />
          <span>Source:</span>
        </div>
        <Select value={selectedMemoryId} onValueChange={setSelectedMemoryId}>
          <SelectTrigger className="w-[200px] h-8 text-sm bg-transparent border-border">
            <SelectValue placeholder="Select report" />
          </SelectTrigger>
          <SelectContent>
            {signalMemories.map((m) => (
              <SelectItem key={m.id} value={m.id} className="text-sm">
                {m.label || `${m.config?.time_window_days}d analysis`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button 
          onClick={runAnalysis} 
          disabled={analyzing || !selectedMemoryId} 
          size="sm"
          variant="outline"
          className="ml-auto"
        >
          {analyzing ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <Search className="w-3 h-3 mr-1.5" />}
          {analyzing ? "Analyzing..." : "Find Gaps"}
        </Button>
      </div>

      {signalMemories.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground mb-4">Run a Signal Memory analysis first</p>
          <Button variant="outline" size="sm" asChild>
            <a href="/signal-memory">Go to Signal Memory</a>
          </Button>
        </div>
      ) : analyses.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground mb-4">No gap analyses yet</p>
          <Button onClick={runAnalysis} disabled={analyzing} size="sm" variant="outline">
            {analyzing ? "Analyzing..." : "Run First Analysis"}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-8">
          {/* Sidebar - Minimal */}
          <div className="col-span-3">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">History</p>
            <div className="space-y-1">
              {analyses.slice(0, 8).map((a, i) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedAnalysis(a)}
                  className={`w-full text-left py-2 px-3 rounded text-sm transition-colors ${
                    selectedAnalysis?.id === a.id 
                      ? 'bg-secondary text-foreground' 
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Clock className="w-3 h-3 opacity-50" />
                    <span>
                      {new Date(a.analysis_date).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </span>
                    {i === 0 && <span className="text-[10px] text-primary">Latest</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Main Content - Clean List */}
          <div className="col-span-9">
            {selectedAnalysis && (
              <>
                {/* Stats - Subtle */}
                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-6">
                  <span>{selectedAnalysis.videos_analyzed} videos</span>
                  <span>•</span>
                  <span>{selectedAnalysis.comments_analyzed} comments</span>
                  {selectedAnalysis.signal_memory_label && (
                    <>
                      <span>•</span>
                      <span className="text-primary/70">{selectedAnalysis.signal_memory_label}</span>
                    </>
                  )}
                </div>

                {/* Gap List - Simple Cards */}
                {allGaps.length > 0 ? (
                  <div className="space-y-3">
                    {allGaps.map((gap) => {
                      const isExpanded = expandedCards[gap.key];
                      const isCreating = creatingBrief === `${gap.type}-${gap.topic}`;
                      
                      return (
                        <div 
                          key={gap.key}
                          className="group border border-border rounded-lg p-4 hover:border-border/80 transition-colors"
                        >
                          {/* Header Row */}
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              {/* Type Label */}
                              <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
                                {gap.label}
                                {gap.suggested_format && ` · ${formatLabel(gap.suggested_format)}`}
                                {gap.opportunity_format && ` · ${formatLabel(gap.opportunity_format)}`}
                                {gap.demand_signal && ` · ${gap.demand_signal.toLowerCase()} demand`}
                              </span>
                              
                              {/* Title */}
                              <h3 className="font-medium mt-1 text-sm leading-snug">
                                {gap.topic}
                              </h3>
                            </div>
                            
                            {/* Create Brief Button */}
                            <Button 
                              size="sm" 
                              variant="ghost"
                              className="opacity-0 group-hover:opacity-100 transition-opacity h-7 text-xs"
                              disabled={isCreating}
                              onClick={() => createBriefFromGap(gap.type, gap)}
                            >
                              {isCreating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <>
                                  <Sparkles className="w-3 h-3 mr-1" />
                                  Brief
                                </>
                              )}
                            </Button>
                          </div>
                          
                          {/* Expandable Details */}
                          {(gap.evidence || gap.why_now || gap.video_idea || gap.reasoning || gap.differentiation) && (
                            <>
                              <button 
                                onClick={() => toggleExpand(gap.key)}
                                className="mt-3 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                              >
                                {isExpanded ? (
                                  <>Less <ChevronUp className="w-3 h-3" /></>
                                ) : (
                                  <>More <ChevronDown className="w-3 h-3" /></>
                                )}
                              </button>
                              
                              {isExpanded && (
                                <div className="mt-3 pt-3 border-t border-border/50 text-sm text-muted-foreground space-y-2">
                                  {gap.evidence && (
                                    <p><span className="text-foreground/70">Evidence:</span> {gap.evidence}</p>
                                  )}
                                  {gap.why_now && (
                                    <p><span className="text-foreground/70">Why now:</span> {gap.why_now}</p>
                                  )}
                                  {gap.video_idea && (
                                    <p><span className="text-foreground/70">Video idea:</span> {gap.video_idea}</p>
                                  )}
                                  {gap.reasoning && (
                                    <p><span className="text-foreground/70">Reasoning:</span> {gap.reasoning}</p>
                                  )}
                                  {gap.differentiation && (
                                    <p><span className="text-foreground/70">Differentiation:</span> {gap.differentiation}</p>
                                  )}
                                  {gap.frequency && (
                                    <p><span className="text-foreground/70">Frequency:</span> {gap.frequency}</p>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground text-sm">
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
