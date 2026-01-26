import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Search, Loader2, Target, HelpCircle, Lightbulb, Layers, Clock, TrendingUp, ArrowRight, Sparkles, Compass, Brain } from "lucide-react";

export default function ContentGapsPage() {
  const [analyses, setAnalyses] = useState([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [creatingBrief, setCreatingBrief] = useState(null); // Track which gap is being processed
  const navigate = useNavigate();
  
  // Signal Memory reports for selection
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

  // Create brief from a gap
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
        // Navigate to briefs page to see the new brief
        navigate('/briefs');
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to create brief");
    } finally {
      setCreatingBrief(null);
    }
  };

  const getDemandColor = (demand) => {
    if (demand === 'HIGH') return 'bg-red-500/20 text-red-400 border-red-500/30';
    if (demand === 'MEDIUM') return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  };

  const getFormatBadge = (format) => {
    if (format === 'Short' || format === 'Shorts') return { label: 'Shorts', color: 'bg-purple-500 text-white' };
    if (format === 'Mid') return { label: 'Mid-form', color: 'bg-blue-500 text-white' };
    return { label: 'Long-form', color: 'bg-green-500 text-white' };
  };

  // Parse evidence into bullet points
  const parseEvidence = (evidence) => {
    if (!evidence) return [];
    // Split by common separators and clean up
    const points = evidence
      .split(/[.;]/)
      .map(s => s.trim())
      .filter(s => s.length > 10);
    return points.slice(0, 3);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-6xl mx-auto space-y-6" data-testid="content-gaps-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-heading font-bold flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Content Gap Analysis
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Find opportunities from your Signal Memory reports</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Report Selector */}
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-muted-foreground" />
            <Select value={selectedMemoryId} onValueChange={setSelectedMemoryId}>
              <SelectTrigger className="w-[220px] h-9 text-sm">
                <SelectValue placeholder="Select report to analyze" />
              </SelectTrigger>
              <SelectContent>
                {signalMemories.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.label || `${m.config?.time_window_days}d analysis`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={runAnalysis} disabled={analyzing || !selectedMemoryId}>
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
            {analyzing ? "Analyzing..." : "Find Gaps"}
          </Button>
        </div>
      </div>

      {signalMemories.length === 0 ? (
        <div className="text-center py-20">
          <Brain className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="text-lg font-medium mb-2">No Signal Memory reports yet</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Run a Signal Memory analysis first, then come back to find content gaps
          </p>
          <Button asChild>
            <a href="/signal-memory"><Brain className="w-4 h-4 mr-2" />Go to Signal Memory</a>
          </Button>
        </div>
      ) : analyses.length === 0 ? (
        <div className="text-center py-20">
          <Target className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="text-lg font-medium mb-2">No gap analyses yet</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Select a Signal Memory report above and click &quot;Find Gaps&quot; to discover opportunities
          </p>
          <Button onClick={runAnalysis} disabled={analyzing || !selectedMemoryId}>
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
            Run First Analysis
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Sidebar */}
          <div className="col-span-3 space-y-2">
            {analyses.map((a, i) => (
              <button
                key={a.id}
                onClick={() => setSelectedAnalysis(a)}
                className={`w-full text-left p-3 rounded-lg border text-sm transition-all ${
                  selectedAnalysis?.id === a.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className="font-medium">
                    {new Date(a.analysis_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {i === 0 && <Badge className="text-[9px] px-1 py-0">Latest</Badge>}
                </div>
                {a.signal_memory_label && (
                  <p className="text-xs text-primary mt-1 truncate">
                    From: {a.signal_memory_label}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-0.5">
                  {a.videos_analyzed} videos • {a.comments_analyzed} comments
                </p>
              </button>
            ))}
          </div>

          {/* Main Content */}
          {selectedAnalysis && (
            <div className="col-span-9 space-y-6">
              {/* Summary Stats */}
              <div className="flex items-center gap-4 text-sm">
                {selectedAnalysis.signal_memory_label && (
                  <>
                    <span className="text-primary font-medium">Based on: {selectedAnalysis.signal_memory_label}</span>
                    <span className="text-muted-foreground">•</span>
                  </>
                )}
                <span className="text-muted-foreground">{selectedAnalysis.videos_analyzed} videos</span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">{selectedAnalysis.comments_analyzed} comments</span>
              </div>

              {/* High Demand Gaps */}
              {selectedAnalysis.gaps?.high_demand_gaps?.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-red-500" />
                    <h2 className="font-semibold">High Demand Gaps</h2>
                    <span className="text-xs text-muted-foreground">Topics people want but competitors ignore</span>
                  </div>
                  <div className="space-y-3">
                    {selectedAnalysis.gaps.high_demand_gaps.map((gap, i) => (
                      <div key={i} className="p-4 rounded-lg bg-card border">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            {/* Header with badges */}
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className={getDemandColor(gap.demand_signal)}>{gap.demand_signal} DEMAND</Badge>
                              <Badge className={getFormatBadge(gap.suggested_format).color}>
                                Best as {getFormatBadge(gap.suggested_format).label}
                              </Badge>
                            </div>
                            
                            {/* Title */}
                            <h3 className="font-medium text-base">{gap.topic}</h3>
                            
                            {/* Evidence as bullets */}
                            <div className="mt-3 space-y-1.5">
                              <p className="text-[10px] font-medium text-muted-foreground uppercase">Evidence from comments:</p>
                              <ul className="space-y-1">
                                {parseEvidence(gap.evidence).map((point, j) => (
                                  <li key={j} className="text-sm text-muted-foreground flex items-start gap-2">
                                    <span className="text-primary mt-0.5">•</span>
                                    <span>{point}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            
                            {/* Timing */}
                            {gap.why_now && (
                              <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-500 bg-amber-500/10 px-2 py-1 rounded w-fit">
                                <Clock className="w-3 h-3" />
                                <span className="font-medium">Why now:</span>
                                <span>{gap.why_now}</span>
                              </div>
                            )}
                          </div>
                          
                          {/* Brief button */}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="shrink-0"
                            disabled={creatingBrief === `high_demand-${gap.topic}`}
                            onClick={() => createBriefFromGap('high_demand', gap)}
                          >
                            {creatingBrief === `high_demand-${gap.topic}` ? (
                              <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3 h-3 mr-1.5" />
                            )}
                            {creatingBrief === `high_demand-${gap.topic}` ? 'Creating...' : 'Create Brief'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Format Gaps */}
              {selectedAnalysis.gaps?.format_gaps?.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-500" />
                    <h2 className="font-semibold">Format Gaps</h2>
                    <span className="text-xs text-muted-foreground">Right topic, wrong format</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {selectedAnalysis.gaps.format_gaps.map((gap, i) => (
                      <div key={i} className="p-4 rounded-lg bg-card border">
                        <h3 className="font-medium mb-3">{gap.topic}</h3>
                        
                        {/* Format transition - clear visual */}
                        <div className="flex items-center gap-3 mb-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Currently:</span>
                            <Badge variant="outline" className="text-muted-foreground">
                              {getFormatBadge(gap.current_format).label}
                            </Badge>
                          </div>
                          <ArrowRight className="w-4 h-4 text-primary" />
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Should be:</span>
                            <Badge className={getFormatBadge(gap.opportunity_format).color}>
                              {getFormatBadge(gap.opportunity_format).label}
                            </Badge>
                          </div>
                        </div>
                        
                        {/* Reasoning */}
                        <p className="text-sm text-muted-foreground bg-secondary/50 p-2 rounded">
                          <span className="font-medium text-foreground">Why:</span> {gap.reasoning}
                        </p>
                        
                        {/* Brief button */}
                        <div className="mt-3 flex justify-end">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="shrink-0"
                            disabled={creatingBrief === `format-${gap.topic}`}
                            onClick={() => createBriefFromGap('format', gap)}
                          >
                            {creatingBrief === `format-${gap.topic}` ? (
                              <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3 h-3 mr-1.5" />
                            )}
                            {creatingBrief === `format-${gap.topic}` ? 'Creating...' : 'Create Brief'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Underserved Questions */}
              {selectedAnalysis.gaps?.underserved_questions?.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-amber-500" />
                    <h2 className="font-semibold">Underserved Questions</h2>
                    <span className="text-xs text-muted-foreground">What audiences keep asking</span>
                  </div>
                  <div className="space-y-3">
                    {selectedAnalysis.gaps.underserved_questions.map((q, i) => (
                      <div key={i} className="p-4 rounded-lg bg-card border">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            {/* Question */}
                            <div className="flex items-start gap-2 mb-3">
                              <span className="text-amber-500 font-bold text-lg">&ldquo;</span>
                              <p className="text-base font-medium italic">{q.question}</p>
                              <span className="text-amber-500 font-bold text-lg">&rdquo;</span>
                            </div>
                            
                            {/* Frequency */}
                            <p className="text-xs text-muted-foreground mb-3">
                              <span className="font-medium">Frequency:</span> {q.frequency}
                            </p>
                            
                            {/* Video idea */}
                            <div className="bg-primary/5 border border-primary/20 p-3 rounded">
                              <div className="flex items-center gap-1.5 text-xs text-primary font-medium mb-1">
                                <Lightbulb className="w-3 h-3" />
                                Video Idea
                              </div>
                              <p className="text-sm">{q.video_idea}</p>
                            </div>
                          </div>
                          
                          {/* Brief button */}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="shrink-0"
                            disabled={creatingBrief === `underserved_questions-${q.question}`}
                            onClick={() => createBriefFromGap('underserved_questions', q)}
                          >
                            {creatingBrief === `underserved_questions-${q.question}` ? (
                              <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3 h-3 mr-1.5" />
                            )}
                            {creatingBrief === `underserved_questions-${q.question}` ? 'Creating...' : 'Create Brief'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* White Space Opportunities (formerly Blue Ocean) */}
              {selectedAnalysis.gaps?.blue_ocean_opportunities?.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-green-500" />
                    <h2 className="font-semibold">White Space</h2>
                    <span className="text-xs text-muted-foreground">Unique angles no one is taking</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {selectedAnalysis.gaps.blue_ocean_opportunities.map((opp, i) => (
                      <div key={i} className="p-4 rounded-lg bg-gradient-to-r from-green-500/5 to-emerald-500/5 border border-green-500/20">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            {/* Potential badge */}
                            <Badge className={getDemandColor(opp.potential)} >
                              {opp.potential} POTENTIAL
                            </Badge>
                            
                            {/* Opportunity title */}
                            <h3 className="font-medium text-base mt-2">{opp.opportunity}</h3>
                            
                            {/* Why it's differentiated */}
                            <div className="mt-3 space-y-2">
                              <p className="text-[10px] font-medium text-muted-foreground uppercase">What makes this unique:</p>
                              <p className="text-sm text-muted-foreground">{opp.differentiation}</p>
                            </div>
                          </div>
                          
                          {/* Brief button */}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="shrink-0 border-green-500/30 hover:bg-green-500/10"
                            disabled={creatingBrief === `blue_ocean_opportunities-${opp.opportunity}`}
                            onClick={() => createBriefFromGap('blue_ocean_opportunities', opp)}
                          >
                            {creatingBrief === `blue_ocean_opportunities-${opp.opportunity}` ? (
                              <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3 h-3 mr-1.5" />
                            )}
                            {creatingBrief === `blue_ocean_opportunities-${opp.opportunity}` ? 'Creating...' : 'Create Brief'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state */}
              {(!selectedAnalysis.gaps?.high_demand_gaps?.length && 
                !selectedAnalysis.gaps?.format_gaps?.length && 
                !selectedAnalysis.gaps?.underserved_questions?.length && 
                !selectedAnalysis.gaps?.blue_ocean_opportunities?.length) && (
                <div className="text-center py-12 text-muted-foreground">
                  <Target className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>No significant gaps found in this analysis.</p>
                  <p className="text-sm mt-1">Try running a new analysis with more data.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
