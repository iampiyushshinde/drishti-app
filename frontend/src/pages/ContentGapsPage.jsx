import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Search, Loader2, Target, HelpCircle, Lightbulb, Layers, Clock, TrendingUp, ChevronRight, Sparkles } from "lucide-react";

export default function ContentGapsPage() {
  const [analyses, setAnalyses] = useState([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    fetchAnalyses();
  }, []);

  const fetchAnalyses = async () => {
    try {
      const res = await axios.get(`${API}/content-gaps`);
      setAnalyses(res.data);
      if (res.data.length > 0) setSelectedAnalysis(res.data[0]);
    } catch (e) {
      console.error("Failed to fetch analyses");
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await axios.post(`${API}/analyze-content-gaps`, {});
      if (res.data.success) {
        setAnalyses([res.data, ...analyses]);
        setSelectedAnalysis(res.data);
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

  const getDemandColor = (demand) => {
    if (demand === 'HIGH') return 'bg-red-500/20 text-red-400 border-red-500/30';
    if (demand === 'MEDIUM') return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  };

  const getFormatColor = (format) => {
    if (format === 'Short') return 'bg-purple-500/20 text-purple-400';
    if (format === 'Mid') return 'bg-blue-500/20 text-blue-400';
    return 'bg-green-500/20 text-green-400';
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
          <p className="text-sm text-muted-foreground mt-1">Find blue ocean opportunities your competitors missed</p>
        </div>
        <Button onClick={runAnalysis} disabled={analyzing}>
          {analyzing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
          {analyzing ? "Analyzing..." : "Find Gaps"}
        </Button>
      </div>

      {analyses.length === 0 ? (
        <div className="text-center py-20">
          <Target className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="text-lg font-medium mb-2">No gap analyses yet</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Analyze competitor videos and comments to find content opportunities
          </p>
          <Button onClick={runAnalysis} disabled={analyzing}>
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
                    {new Date(a.analysis_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                  {i === 0 && <Badge className="text-[9px] px-1 py-0">Latest</Badge>}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {a.videos_analyzed} videos • {a.comments_analyzed} comments
                </p>
              </button>
            ))}
          </div>

          {/* Main Content */}
          {selectedAnalysis && (
            <div className="col-span-9 space-y-6">
              {/* Summary Stats */}
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>{selectedAnalysis.videos_analyzed} videos analyzed</span>
                <span>•</span>
                <span>{selectedAnalysis.comments_analyzed} comments scanned</span>
                <span>•</span>
                <span>{selectedAnalysis.channels_analyzed?.length || 0} channels</span>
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
                      <div key={i} className="p-4 rounded-lg bg-red-500/5 border border-red-500/20">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className={getDemandColor(gap.demand_signal)}>{gap.demand_signal}</Badge>
                              <Badge className={getFormatColor(gap.suggested_format)}>{gap.suggested_format}</Badge>
                            </div>
                            <h3 className="font-medium">{gap.topic}</h3>
                            <p className="text-sm text-muted-foreground mt-1">{gap.evidence}</p>
                            {gap.why_now && (
                              <p className="text-xs text-amber-500 mt-2 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {gap.why_now}
                              </p>
                            )}
                          </div>
                          <Button size="sm" variant="ghost" asChild>
                            <a href="/briefs"><Sparkles className="w-3 h-3 mr-1" />Brief</a>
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
                    <span className="text-xs text-muted-foreground">Topics in wrong format</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedAnalysis.gaps.format_gaps.map((gap, i) => (
                      <div key={i} className="p-4 rounded-lg bg-blue-500/5 border border-blue-500/20">
                        <h3 className="font-medium text-sm">{gap.topic}</h3>
                        <div className="flex items-center gap-2 mt-2 text-xs">
                          <Badge variant="outline" className="text-muted-foreground">{gap.current_format}</Badge>
                          <ChevronRight className="w-3 h-3 text-muted-foreground" />
                          <Badge className={getFormatColor(gap.opportunity_format)}>{gap.opportunity_format}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">{gap.reasoning}</p>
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
                  <div className="space-y-2">
                    {selectedAnalysis.gaps.underserved_questions.map((q, i) => (
                      <div key={i} className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
                        <div className="flex items-start gap-3">
                          <span className="text-amber-500 font-bold">Q:</span>
                          <div className="flex-1">
                            <p className="text-sm font-medium">{q.question}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Frequency: {q.frequency}
                            </p>
                            <p className="text-xs text-primary mt-1 flex items-center gap-1">
                              <Lightbulb className="w-3 h-3" /> Video idea: {q.video_idea}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Blue Ocean Opportunities */}
              {selectedAnalysis.gaps?.blue_ocean_opportunities?.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-green-500" />
                    <h2 className="font-semibold">Blue Ocean Opportunities</h2>
                    <span className="text-xs text-muted-foreground">Unique angles no one is taking</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {selectedAnalysis.gaps.blue_ocean_opportunities.map((opp, i) => (
                      <div key={i} className="p-4 rounded-lg bg-green-500/5 border border-green-500/20">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge className={getDemandColor(opp.potential)}>{opp.potential} POTENTIAL</Badge>
                            </div>
                            <h3 className="font-medium">{opp.opportunity}</h3>
                            <p className="text-sm text-muted-foreground mt-1">{opp.differentiation}</p>
                          </div>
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
