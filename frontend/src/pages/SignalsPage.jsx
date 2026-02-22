import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { 
  Sparkles, TrendingUp, Target, Lightbulb, 
  Users, Zap, ChevronDown, ChevronUp,
  RefreshCw, X, Layers, Filter,
  FileText, Play, Eye, BarChart3, Trash2, AlertTriangle, ArrowUp, ArrowRight, ArrowDown, Activity
} from "lucide-react";

// ==================== MINI TREND CHART ====================
// Simple sparkline showing signal observation trend over last 5 data points
function MiniTrendChart({ data, height = 20, color = 'zinc' }) {
  // If no data, show placeholder bars
  const displayData = data && data.length > 0 ? data : [1, 1, 2, 2, 3];
  
  // Normalize data to fit within height
  const max = Math.max(...displayData, 1);
  const min = 0;
  const range = max - min || 1;
  
  const colorMap = {
    emerald: { active: 'bg-emerald-400', inactive: 'bg-emerald-400/30' },
    orange: { active: 'bg-orange-400', inactive: 'bg-orange-400/30' },
    zinc: { active: 'bg-zinc-400', inactive: 'bg-zinc-600' },
    amber: { active: 'bg-amber-400', inactive: 'bg-amber-400/30' }
  };
  
  const colors = colorMap[color] || colorMap.zinc;
  
  return (
    <div className="flex items-end gap-0.5" style={{ height }}>
      {displayData.slice(-5).map((val, i) => {
        const normalized = ((val - min) / range);
        const barHeight = Math.max(3, normalized * height);
        const isLast = i === displayData.slice(-5).length - 1;
        return (
          <div
            key={i}
            className={`w-1 rounded-sm transition-all ${isLast ? colors.active : colors.inactive}`}
            style={{ height: barHeight }}
          />
        );
      })}
    </div>
  );
}

// ==================== STRATEGY CLUSTER CARD ====================
function StrategyClusterCard({ cluster, onGenerateBrief, rank = 0 }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const decision = cluster.decision || {};
  const lifecycle = cluster.lifecycle || {};
  const isWeak = cluster.is_weak;
  const isMuted = cluster.total_observations < 2;
  const isTopPick = rank === 1;  // First cluster is top pick
  
  return (
    <div
      className={`rounded-2xl border transition-all duration-300 overflow-hidden
        ${isMuted ? 'opacity-70' : ''}
        ${isTopPick
          ? 'bg-gradient-to-br from-amber-500/10 to-orange-500/5 border-amber-500/40 ring-1 ring-amber-500/20' 
          : isWeak 
            ? 'bg-orange-500/5 border-orange-500/20' 
            : 'bg-zinc-900/50 border-white/10 hover:border-white/20'}
      `}
    >
      {/* TOP PICK Badge */}
      {isTopPick && (
        <div className="bg-gradient-to-r from-amber-500/20 to-orange-500/10 px-4 py-2 border-b border-amber-500/20">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 text-xs font-bold uppercase tracking-wide">🏆 Top Pick</span>
            <span className="text-amber-400/60 text-xs">Strongest signal from your analysis</span>
          </div>
        </div>
      )}
      
      {/* Main Card Content */}
      <div className="p-5">
        {/* Decision Badge - Top Right */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1">
            {/* Title - Action-first, creator language */}
            <h3 className={`text-base font-medium mb-1 ${isTopPick ? 'text-amber-100' : 'text-white'}`}>
              {cluster.title}
            </h3>
            {/* Subtitle - Viewer intent */}
            {cluster.subtitle && (
              <p className="text-sm text-zinc-400">{cluster.subtitle}</p>
            )}
          </div>
          
          {/* Decision Label */}
          <div className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap
            ${decision.bg} ${decision.border} border`}>
            <span className={decision.color}>{decision.label}</span>
          </div>
        </div>
        
        {/* Performance + Lifecycle + Evolution Row */}
        <div className="flex items-center gap-4 mb-4 flex-wrap">
          {/* Performance in plain English */}
          <div className={`text-sm font-medium ${isTopPick ? 'text-amber-300' : isWeak ? 'text-orange-400' : 'text-emerald-400'}`}>
            {cluster.performance}
          </div>
          
          {/* Lifecycle indicator */}
          <div className={`flex items-center gap-1.5 text-sm ${lifecycle.color}`}>
            <span className="text-base">{lifecycle.icon}</span>
            <span>{lifecycle.label}</span>
          </div>
          
          {/* Visual Evolution Mini-Chart */}
          {cluster.total_observations >= 1 && (
            <div className="flex items-center gap-2 px-2 py-1 bg-white/5 rounded-lg">
              <MiniTrendChart 
                data={cluster.observation_trend || [cluster.total_observations]} 
                color={cluster.velocity_label === 'trending' ? 'emerald' : cluster.velocity_label === 'cooling' ? 'orange' : 'zinc'}
              />
              <div className="text-xs text-zinc-500">
                {cluster.total_observations} obs
                {cluster.velocity_label === 'trending' && <span className="text-emerald-400 ml-1">↑</span>}
                {cluster.velocity_label === 'cooling' && <span className="text-orange-400 ml-1">↓</span>}
              </div>
            </div>
          )}
              ) : cluster.velocity_label === 'cooling' ? (
                <><ArrowDown className="w-3 h-3 text-orange-400" /><span className="text-orange-400">Fading</span></>
              ) : (
                <><ArrowRight className="w-3 h-3" /><span>Stable</span></>
              )}
              <span className="text-zinc-600 ml-1">({cluster.total_observations} obs)</span>
            </div>
          )}
        </div>
        
        {/* Lifecycle explanation */}
        {lifecycle.explanation && (
          <p className="text-xs text-zinc-500 mb-4">{lifecycle.explanation}</p>
        )}
        
        {/* Recommendation */}
        <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl mb-4">
          <p className="text-sm text-indigo-300">{cluster.recommendation}</p>
        </div>
        
        {/* Primary CTA */}
        <Button 
          className="w-full bg-white/10 hover:bg-white/20 text-white border-0"
          onClick={(e) => {
            e.stopPropagation();
            onGenerateBrief(cluster);
          }}
        >
          <FileText className="w-4 h-4 mr-2" />
          Generate Video Brief
        </Button>
        
        {/* Expand toggle */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full mt-3 pt-3 border-t border-white/5 flex items-center justify-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          {isExpanded ? (
            <>
              <ChevronUp className="w-4 h-4" />
              Hide details
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              {cluster.member_signals?.length || 1} merged signals • {cluster.total_video_count || 0} videos
            </>
          )}
        </button>
      </div>
      
      {/* Expanded Details */}
      {isExpanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-white/5 pt-4">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-2 bg-white/5 rounded-lg">
              <div className="text-lg font-bold text-white">{cluster.total_video_count || 0}</div>
              <div className="text-[10px] text-zinc-500 uppercase">Videos</div>
            </div>
            <div className="p-2 bg-white/5 rounded-lg">
              <div className="text-lg font-bold text-white">{cluster.total_observations || 1}</div>
              <div className="text-[10px] text-zinc-500 uppercase">Observations</div>
            </div>
            <div className="p-2 bg-white/5 rounded-lg">
              <div className="text-lg font-bold text-white">{cluster.member_signals?.length || 1}</div>
              <div className="text-[10px] text-zinc-500 uppercase">Merged Signals</div>
            </div>
          </div>
          
          {/* What's merged */}
          <div>
            <div className="text-[10px] text-zinc-500 uppercase mb-2">This cluster combines:</div>
            <div className="flex flex-wrap gap-2">
              {cluster.hooks?.length > 0 && (
                <span className="px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-400">
                  Angles: {cluster.hooks.join(", ")}
                </span>
              )}
              {cluster.content_types?.length > 0 && (
                <span className="px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded text-xs text-emerald-400">
                  Format: {cluster.content_types.join(", ")}
                </span>
              )}
              {cluster.audiences?.length > 0 && (
                <span className="px-2 py-1 bg-pink-500/10 border border-pink-500/20 rounded text-xs text-pink-400">
                  Intent: {cluster.audiences.join(", ")}
                </span>
              )}
            </div>
          </div>
          
          {/* Supporting videos */}
          {cluster.supporting_videos?.length > 0 && (
            <div>
              <div className="text-[10px] text-zinc-500 uppercase mb-2">Winning videos (verify these)</div>
              <div className="space-y-1">
                {cluster.supporting_videos.slice(0, 3).map((v, i) => (
                  <div key={i} className="text-xs text-zinc-400 truncate">• {v}</div>
                ))}
                {cluster.supporting_videos.length > 3 && (
                  <div className="text-[10px] text-zinc-600">+{cluster.supporting_videos.length - 3} more</div>
                )}
              </div>
            </div>
          )}
          
          {/* Confidence note */}
          {cluster.total_observations < 3 && (
            <div className="text-xs text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2">
              High performance, early data — confidence will stabilize with more observations
            </div>
          )}
          
          {/* Secondary CTA */}
          <Button 
            variant="outline"
            size="sm"
            className="w-full bg-transparent border-white/10 text-zinc-400 hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              onGenerateBrief(cluster, 'series');
            }}
          >
            <Play className="w-3.5 h-3.5 mr-2" />
            Generate Series Ideas
          </Button>
        </div>
      )}
    </div>
  );
}

// ==================== SIGNAL CARD (All Signals Tab) ====================
function SignalCard({ signal, onClick }) {
  const multiplier = signal.multiplier || 1;
  const isWeak = multiplier < 1;
  const liftPct = Math.round((multiplier - 1) * 100);
  
  // Plain English performance
  let performance = "Performs at average";
  if (liftPct >= 30) performance = `+${liftPct}% above average`;
  else if (liftPct > 0) performance = `+${liftPct}% above average`;
  else if (liftPct < 0) performance = `${liftPct}% below average`;
  
  return (
    <div
      onClick={() => onClick(signal)}
      className={`p-4 rounded-xl border cursor-pointer transition-all
        ${isWeak 
          ? 'bg-orange-500/5 border-orange-500/10 hover:border-orange-500/30' 
          : 'bg-zinc-900/50 border-white/5 hover:border-white/20'}
      `}
    >
      <p className="text-sm text-zinc-300 mb-2 line-clamp-2">{signal.statement}</p>
      <div className="flex items-center justify-between text-xs">
        <span className={isWeak ? 'text-orange-400' : 'text-emerald-400'}>{performance}</span>
        <span className="text-zinc-500">{signal.observation_dates?.length || 1} obs</span>
      </div>
    </div>
  );
}

// ==================== CLUSTER SECTION ====================
function ClusterSection({ title, subtitle, clusters, onGenerateBrief, startRank = 1 }) {
  const [showAll, setShowAll] = useState(false);
  
  if (!clusters || clusters.length === 0) return null;
  
  const displayClusters = showAll ? clusters : clusters.slice(0, 6);
  const hasMore = clusters.length > 6;
  
  return (
    <div className="mb-10">
      <div className="mb-4">
        <h2 className="text-lg font-medium text-white">{title}</h2>
        {subtitle && <p className="text-sm text-zinc-500 mt-1">{subtitle}</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {displayClusters.map((cluster, idx) => (
          <StrategyClusterCard 
            key={cluster.id} 
            cluster={cluster}
            onGenerateBrief={onGenerateBrief}
            rank={startRank + idx}  // Pass rank for highlighting top pick
          />
        ))}
      </div>
      {hasMore && !showAll && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-4 w-full py-3 text-sm text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl border border-dashed border-white/10 transition-colors"
        >
          Show {clusters.length - 6} more strategies
        </button>
      )}
    </div>
  );
}

// ==================== META SUMMARY ====================
function MetaSummary({ summary, stats, clusters }) {
  if (!summary) return null;
  
  // Calculate simple stats for display
  const totalClusters = clusters?.length || 0;
  const avgMultiplier = clusters?.length > 0 
    ? clusters.reduce((sum, c) => sum + (c.max_multiplier || 1), 0) / clusters.length 
    : 1;
  const avgLift = Math.round((avgMultiplier - 1) * 100);
  const topCluster = clusters?.[0];
  const topLift = topCluster ? Math.round((topCluster.max_multiplier - 1) * 100) : 0;
  
  return (
    <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 
                    border border-white/10 rounded-2xl p-6 mb-8">
      <div className="flex items-start gap-4">
        <div className="p-2 bg-white/5 rounded-xl">
          <Sparkles className="w-5 h-5 text-indigo-400" />
        </div>
        <div className="flex-1">
          <h2 className="text-sm font-medium text-white mb-2">What's working</h2>
          <p className="text-zinc-300 leading-relaxed mb-4">{summary}</p>
          
          {/* Quick Stats Row */}
          {totalClusters > 0 && (
            <div className="flex items-center gap-6 pt-4 border-t border-white/5">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <div className="text-xs">
                  <span className="text-white font-medium">{totalClusters}</span>
                  <span className="text-zinc-500 ml-1">actionable patterns</span>
                </div>
              </div>
              
              {topLift > 0 && (
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <div className="text-xs">
                    <span className="text-amber-300 font-medium">+{topLift}%</span>
                    <span className="text-zinc-500 ml-1">top performer</span>
                  </div>
                </div>
              )}
              
              {avgLift > 0 && (
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-400" />
                  <div className="text-xs">
                    <span className="text-white font-medium">+{avgLift}%</span>
                    <span className="text-zinc-500 ml-1">avg lift</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== MAIN PAGE ====================
export default function SignalsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState(null);
  const [allSignals, setAllSignals] = useState([]);
  const [activeTab, setActiveTab] = useState("clusters");
  const [selectedSignal, setSelectedSignal] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [domainFilter, setDomainFilter] = useState("all");
  const [availableDomains, setAvailableDomains] = useState([]);
  
  const userEmail = localStorage.getItem('userEmail') || '';
  
  const fetchData = useCallback(async (domain = null) => {
    try {
      const params = domain && domain !== "all" ? { domain } : {};
      
      const [clustersRes, signalsRes] = await Promise.all([
        axios.get(`${API}/signals/clusters`, {
          headers: { 'X-User-Email': userEmail },
          params
        }),
        axios.get(`${API}/signals`, {
          headers: { 'X-User-Email': userEmail },
          params: { limit: 200, ...params }
        })
      ]);
      
      setData(clustersRes.data);
      setAllSignals(signalsRes.data || []);
      
      // Extract unique domains from signals for filter
      const domains = [...new Set((signalsRes.data || []).map(s => s.domain).filter(Boolean))];
      setAvailableDomains(domains);
    } catch (err) {
      console.error('Failed to fetch:', err);
      toast.error('Failed to load patterns');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userEmail]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Refetch when domain filter changes
  useEffect(() => {
    if (!loading) {
      setRefreshing(true);
      fetchData(domainFilter);
    }
  }, [domainFilter]);
  
  const handleGenerateBrief = (cluster, mode = 'single') => {
    // Pass full context for auto-generation
    navigate('/app/briefs', { 
      state: { 
        cluster,
        mode,
        fromSignals: true,
        autoGenerate: true,  // Signal to auto-start
        briefContext: {
          topic: cluster.title,
          hooks: cluster.hooks || [],
          content_types: cluster.content_types || [],
          audiences: cluster.audiences || [],
          recommendation: cluster.recommendation,
          format_context: cluster.format_context
        }
      } 
    });
  };
  
  const handleClearAllPatterns = async () => {
    setClearing(true);
    try {
      const response = await axios.delete(`${API}/signals`, {
        headers: { 'X-User-Email': userEmail },
        params: { hard_delete: true }
      });
      
      toast.success(`Cleared ${response.data.deleted_count} patterns`);
      setShowClearConfirm(false);
      
      // Refresh data
      await fetchData();
    } catch (err) {
      console.error('Failed to clear patterns:', err);
      toast.error('Failed to clear patterns');
    } finally {
      setClearing(false);
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }
  
  const { meta_summary, clusters_by_decision, stats } = data || {};
  const highestROI = clusters_by_decision?.highest_roi || [];
  const worthTesting = clusters_by_decision?.worth_testing || [];
  const weak = clusters_by_decision?.weak || [];
  
  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Patterns</h1>
            <p className="text-zinc-500 text-sm mt-1">
              Actionable strategies from your competitive analysis
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Domain Filter */}
            {availableDomains.length > 1 && (
              <Select value={domainFilter} onValueChange={setDomainFilter}>
                <SelectTrigger className="w-32 h-8 text-xs bg-transparent border-white/10 text-zinc-300">
                  <SelectValue placeholder="All domains" />
                </SelectTrigger>
                <SelectContent className="bg-[#0A0A0A] border-white/10">
                  <SelectItem value="all">All domains</SelectItem>
                  {availableDomains.map(d => (
                    <SelectItem key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            
            {stats?.total_signals > 0 && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowClearConfirm(true)}
                className="bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20 hover:text-red-300"
                data-testid="clear-patterns-btn"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear All
              </Button>
            )}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => { setRefreshing(true); fetchData(domainFilter); }}
              disabled={refreshing}
              className="bg-white/5 border-white/10"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
        
        {/* Meta Summary */}
        <MetaSummary summary={meta_summary} stats={stats} clusters={[...highestROI, ...worthTesting]} />
        
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-zinc-900 border border-white/10 mb-6">
            <TabsTrigger value="clusters" className="data-[state=active]:bg-white/10">
              <Layers className="w-4 h-4 mr-2" />
              Strategy Clusters
              {stats?.total_clusters > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">{stats.total_clusters}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="all" className="data-[state=active]:bg-white/10">
              <Filter className="w-4 h-4 mr-2" />
              Raw Signals
              {stats?.total_signals > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">{stats.total_signals}</Badge>
              )}
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="clusters">
            {/* Highest ROI */}
            <ClusterSection 
              title="Highest ROI Now"
              subtitle="Scale these — strong performance, confirmed patterns"
              clusters={highestROI}
              onGenerateBrief={handleGenerateBrief}
            />
            
            {/* Worth Testing */}
            <ClusterSection 
              title="Worth Testing"
              subtitle="Promising patterns — test 2–3 videos to confirm"
              clusters={worthTesting}
              onGenerateBrief={handleGenerateBrief}
            />
            
            {/* Weak / Skip */}
            {weak.length > 0 && (
              <ClusterSection 
                title="Weak / Saturated"
                subtitle="Skip for now — these are underperforming"
                clusters={weak}
                onGenerateBrief={handleGenerateBrief}
              />
            )}
            
            {/* Empty State */}
            {!highestROI.length && !worthTesting.length && !weak.length && (
              <div className="text-center py-16">
                <Layers className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-zinc-400 mb-2">No patterns yet</h3>
                <p className="text-sm text-zinc-600 mb-6">Run an analysis to discover what's working</p>
                <Button onClick={() => navigate('/app/analysis')}>
                  Run Analysis
                </Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="all">
            <p className="text-xs text-zinc-500 mb-4">
              Raw signals (unsynthesized) — for power users who want granular detail
            </p>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {allSignals.map(signal => (
                <SignalCard 
                  key={signal.id} 
                  signal={signal}
                  onClick={setSelectedSignal}
                />
              ))}
            </div>
            
            {allSignals.length === 0 && (
              <div className="text-center py-16">
                <Target className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-zinc-400">No signals yet</h3>
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        {/* Signal Detail Modal */}
        <AnimatePresence>
          {selectedSignal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
              onClick={() => setSelectedSignal(null)}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                className="bg-zinc-900 border border-white/10 rounded-2xl max-w-xl w-full max-h-[80vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
              >
                <div className="p-5">
                  <div className="flex justify-between items-start mb-4">
                    <h2 className="text-lg font-medium text-white pr-4">{selectedSignal.statement}</h2>
                    <button onClick={() => setSelectedSignal(null)} className="p-1 hover:bg-white/5 rounded">
                      <X className="w-5 h-5 text-zinc-400" />
                    </button>
                  </div>
                  
                  {/* Recommendation at TOP */}
                  {selectedSignal.recommendation && (
                    <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl mb-4">
                      <div className="text-xs text-indigo-400 uppercase mb-1">Recommendation</div>
                      <p className="text-sm text-white">{selectedSignal.recommendation}</p>
                    </div>
                  )}
                  
                  {/* Evidence */}
                  {selectedSignal.quantitative_evidence && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl mb-4">
                      <div className="text-xs text-emerald-400 uppercase mb-1">Evidence</div>
                      <p className="text-sm text-emerald-300">{selectedSignal.quantitative_evidence}</p>
                    </div>
                  )}
                  
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="text-center p-2 bg-white/5 rounded-lg">
                      <div className="text-lg font-bold text-white">
                        {selectedSignal.multiplier 
                          ? `${selectedSignal.multiplier >= 1 ? '+' : ''}${Math.round((selectedSignal.multiplier - 1) * 100)}%`
                          : 'N/A'}
                      </div>
                      <div className="text-[10px] text-zinc-500">vs Average</div>
                    </div>
                    <div className="text-center p-2 bg-white/5 rounded-lg">
                      <div className="text-lg font-bold text-white">{selectedSignal.unique_video_count || 1}</div>
                      <div className="text-[10px] text-zinc-500">Videos</div>
                    </div>
                    <div className="text-center p-2 bg-white/5 rounded-lg">
                      <div className="text-lg font-bold text-white">{selectedSignal.observation_dates?.length || 1}</div>
                      <div className="text-[10px] text-zinc-500">Observations</div>
                    </div>
                  </div>
                  
                  {/* Supporting Videos */}
                  {selectedSignal.supporting_video_titles?.length > 0 && (
                    <div className="mb-4">
                      <div className="text-[10px] text-zinc-500 uppercase mb-2">Supporting Videos (verify)</div>
                      <div className="space-y-1">
                        {selectedSignal.supporting_video_titles.slice(0, 4).map((t, i) => (
                          <div key={i} className="text-xs text-zinc-400 truncate">• {t}</div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Confidence */}
                  <div className="text-xs text-zinc-500 mb-4">
                    {selectedSignal.tagging_confidence 
                      ? `${Math.round(selectedSignal.tagging_confidence * 100)}% classification confidence`
                      : ''}
                  </div>
                  
                  {/* CTA */}
                  <Button 
                    className="w-full"
                    onClick={() => navigate('/app/briefs', { state: { selectedSignal } })}
                  >
                    Generate Brief
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Clear All Confirmation Modal */}
        <AnimatePresence>
          {showClearConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
              onClick={() => !clearing && setShowClearConfirm(false)}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                className="bg-zinc-900 border border-red-500/30 rounded-2xl max-w-md w-full"
                onClick={e => e.stopPropagation()}
              >
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-red-500/10 rounded-full">
                      <AlertTriangle className="w-6 h-6 text-red-400" />
                    </div>
                    <div>
                      <h2 className="text-lg font-medium text-white">Clear All Patterns?</h2>
                      <p className="text-sm text-zinc-400">This action cannot be undone</p>
                    </div>
                  </div>
                  
                  <p className="text-sm text-zinc-400 mb-6">
                    This will permanently delete <span className="text-white font-medium">{stats?.total_signals || 0} patterns</span> from your account. 
                    You'll need to run new analyses to generate fresh insights.
                  </p>
                  
                  <div className="flex gap-3">
                    <Button 
                      variant="outline"
                      className="flex-1 bg-white/5 border-white/10"
                      onClick={() => setShowClearConfirm(false)}
                      disabled={clearing}
                    >
                      Cancel
                    </Button>
                    <Button 
                      className="flex-1 bg-red-500 hover:bg-red-600 text-white"
                      onClick={handleClearAllPatterns}
                      disabled={clearing}
                      data-testid="confirm-clear-btn"
                    >
                      {clearing ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Clearing...
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-4 h-4 mr-2" />
                          Clear All
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
