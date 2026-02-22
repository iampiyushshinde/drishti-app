import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  Sparkles, TrendingUp, Target, Lightbulb, 
  Users, Zap, AlertTriangle, ChevronDown, ChevronUp,
  RefreshCw, X, ArrowRight, Layers, Filter,
  Flame, FlaskConical, AlertCircle, Eye, FileText
} from "lucide-react";

// v3.0: New category language for creators
const CATEGORY_CONFIG = {
  hook: { 
    icon: Zap, 
    label: "Angle",  // Changed from "Hook"
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20"
  },
  content: { 
    icon: Target, 
    label: "Format Style",  // Changed from "Content"
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20"
  },
  audience: { 
    icon: Users, 
    label: "Viewer Intent",  // Changed from "Audience"
    color: "text-pink-400",
    bg: "bg-pink-500/10",
    border: "border-pink-500/20"
  },
  opportunity: { 
    icon: Lightbulb, 
    label: "Strategy",  // Changed from "Opportunity"
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
    border: "border-cyan-500/20"
  },
  gap: { 
    icon: Lightbulb, 
    label: "Strategy",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
    border: "border-cyan-500/20"
  },
};

// v3.0: Priority icons
const PRIORITY_ICONS = {
  "Highest ROI Now": Flame,
  "Worth Testing": FlaskConical,
  "Weak / Saturated": AlertCircle,
};

// v3.0: Velocity display
const VELOCITY_DISPLAY = {
  "⬆": { label: "Accelerating", color: "text-green-400" },
  "→": { label: "Stable", color: "text-zinc-400" },
  "⬇": { label: "Fading", color: "text-orange-400" },
  "🆕": { label: "New", color: "text-blue-400" },
};

// Animation variants
const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 }
};

const stagger = {
  animate: { transition: { staggerChildren: 0.05 } }
};

// ==================== META SUMMARY STRIP ====================
function MetaSummaryStrip({ summary, stats }) {
  if (!summary) return null;
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 
                 border border-white/10 rounded-2xl p-6 mb-6"
    >
      <div className="flex items-start gap-4">
        <div className="p-2 bg-white/5 rounded-xl">
          <Sparkles className="w-5 h-5 text-indigo-400" />
        </div>
        <div className="flex-1">
          <h2 className="text-sm font-medium text-white mb-2">Signal Intelligence</h2>
          <p className="text-zinc-300 leading-relaxed">{summary}</p>
          
          {stats?.show_early_stage_note && (
            <div className="mt-3 flex items-center gap-2 text-xs text-amber-400/80">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Most signals are early-stage. Expect confirmation within 2–4 weeks.</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ==================== STRATEGY CLUSTER CARD ====================
function StrategyClusterCard({ cluster, onExpand, onGenerateBrief, onGenerateIdeas }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const priority = cluster.priority || {};
  const PriorityIcon = PRIORITY_ICONS[priority.label] || FlaskConical;
  const velocityInfo = VELOCITY_DISPLAY[cluster.velocity_icon] || VELOCITY_DISPLAY["→"];
  const isMuted = cluster.observation_state?.muted;
  const isAntiSignal = cluster.is_anti_signal;
  
  return (
    <motion.div
      layout
      variants={fadeUp}
      className={`relative rounded-2xl border transition-all duration-300 overflow-hidden
        ${isMuted ? 'opacity-60' : ''}
        ${isAntiSignal 
          ? 'bg-orange-500/5 border-orange-500/20 hover:border-orange-500/40' 
          : 'bg-zinc-900/50 border-white/10 hover:border-white/20'}
      `}
    >
      {/* Collapsed View - Default */}
      <div 
        className="p-5 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {/* Top Row: Title + Priority + Velocity */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <h3 className="text-xs font-mono text-zinc-500 tracking-wider uppercase mb-1">
              {cluster.title}
            </h3>
            <p className="text-sm text-zinc-300">{cluster.subtitle}</p>
          </div>
          
          {/* Priority Badge */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium
            ${priority.bg} ${priority.border} border`}>
            <span>{priority.icon}</span>
            <span className={priority.color}>{priority.label}</span>
          </div>
        </div>
        
        {/* Lift + Velocity Row */}
        <div className="flex items-center gap-4 mb-4">
          <div className={`text-2xl font-bold ${isAntiSignal ? 'text-orange-400' : 'text-emerald-400'}`}>
            {cluster.lift_display}
          </div>
          <div className={`flex items-center gap-1.5 text-sm ${velocityInfo.color}`}>
            <span className="text-lg">{cluster.velocity_icon}</span>
            <span>{velocityInfo.label}</span>
          </div>
        </div>
        
        {/* Recommendation Line */}
        <div className="flex items-center gap-2 text-sm text-zinc-400 bg-white/5 rounded-lg px-3 py-2">
          <ArrowRight className="w-4 h-4 text-indigo-400 flex-shrink-0" />
          <span>{cluster.recommendation}</span>
        </div>
        
        {/* Expand Indicator */}
        <div className="flex items-center justify-center mt-4 pt-3 border-t border-white/5">
          <button className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
            {isExpanded ? (
              <>
                <ChevronUp className="w-4 h-4" />
                <span>Hide details</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                <span>{cluster.member_signals?.length || 1} supporting signals</span>
              </>
            )}
          </button>
        </div>
      </div>
      
      {/* Expanded View */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-white/5"
          >
            <div className="p-5 space-y-4">
              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 bg-white/5 rounded-xl">
                  <div className="text-lg font-bold text-white">{cluster.total_video_count || 0}</div>
                  <div className="text-[10px] text-zinc-500 uppercase">Videos</div>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-xl">
                  <div className="text-lg font-bold text-white">{cluster.total_observations || 1}</div>
                  <div className="text-[10px] text-zinc-500 uppercase">Observations</div>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-xl">
                  <div className="text-lg font-bold text-white">{cluster.categories_included?.length || 1}</div>
                  <div className="text-[10px] text-zinc-500 uppercase">Categories</div>
                </div>
              </div>
              
              {/* Categories Included */}
              <div>
                <div className="text-[10px] text-zinc-500 uppercase tracking-wide mb-2">Categories</div>
                <div className="flex flex-wrap gap-2">
                  {cluster.categories_included?.map(cat => {
                    const config = CATEGORY_CONFIG[cat] || CATEGORY_CONFIG.content;
                    const Icon = config.icon;
                    return (
                      <div key={cat} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg ${config.bg} ${config.border} border`}>
                        <Icon className={`w-3 h-3 ${config.color}`} />
                        <span className={`text-xs ${config.color}`}>{config.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              
              {/* Supporting Signals */}
              <div>
                <div className="text-[10px] text-zinc-500 uppercase tracking-wide mb-2">Supporting Signals</div>
                <div className="space-y-2">
                  {cluster.member_signals?.slice(0, 5).map((signal, idx) => (
                    <div key={idx} className="text-xs text-zinc-400 p-2 bg-white/[0.02] rounded-lg">
                      <span className="text-zinc-300">{signal.statement}</span>
                      {signal.multiplier && (
                        <span className={`ml-2 ${signal.multiplier >= 1 ? 'text-emerald-400' : 'text-orange-400'}`}>
                          {signal.multiplier >= 1 ? '+' : ''}{Math.round((signal.multiplier - 1) * 100)}%
                        </span>
                      )}
                    </div>
                  ))}
                  {(cluster.member_signals?.length || 0) > 5 && (
                    <div className="text-[10px] text-zinc-600 text-center">
                      +{cluster.member_signals.length - 5} more signals
                    </div>
                  )}
                </div>
              </div>
              
              {/* Observation State */}
              {cluster.observation_state && (
                <div className="flex items-center gap-2 text-xs">
                  <Eye className="w-3.5 h-3.5 text-zinc-500" />
                  <span className="text-zinc-500">Status:</span>
                  <span className={cluster.observation_state.muted ? 'text-zinc-600' : 'text-zinc-300'}>
                    {cluster.observation_state.label}
                  </span>
                  {cluster.total_observations < 3 && (
                    <span className="text-amber-400/60 text-[10px]">(Early signal — trend forming)</span>
                  )}
                </div>
              )}
              
              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  className="flex-1 bg-indigo-500/10 border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGenerateIdeas(cluster);
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  Generate Series Ideas
                </Button>
                <Button 
                  size="sm" 
                  variant="outline"
                  className="flex-1 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGenerateBrief(cluster);
                  }}
                >
                  <FileText className="w-3.5 h-3.5 mr-1.5" />
                  Single Video Brief
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ==================== SIGNAL CARD (For All Signals Tab) ====================
function SignalCard({ signal, onClick }) {
  const category = CATEGORY_CONFIG[signal.category] || CATEGORY_CONFIG.content;
  const CategoryIcon = category.icon;
  const obsCount = signal.observation_dates?.length || 1;
  const multiplier = signal.multiplier || 1;
  const isAntiSignal = multiplier < 1;
  
  // Calculate lift
  const liftPct = Math.round((multiplier - 1) * 100);
  const liftDisplay = liftPct > 0 ? `+${liftPct}%` : `${liftPct}%`;
  
  return (
    <motion.div
      variants={fadeUp}
      onClick={() => onClick(signal)}
      className={`p-4 rounded-xl border cursor-pointer transition-all
        ${isAntiSignal 
          ? 'bg-orange-500/5 border-orange-500/10 hover:border-orange-500/30' 
          : 'bg-zinc-900/50 border-white/5 hover:border-white/20'}
      `}
    >
      {/* Category + Lift */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <CategoryIcon className={`w-3.5 h-3.5 ${category.color}`} />
          <span className={`text-[11px] ${category.color}`}>{category.label}</span>
        </div>
        <span className={`text-sm font-bold ${isAntiSignal ? 'text-orange-400' : 'text-emerald-400'}`}>
          {liftDisplay}
        </span>
      </div>
      
      {/* Statement */}
      <p className="text-sm text-zinc-300 mb-2 line-clamp-2">{signal.statement}</p>
      
      {/* Bottom Row */}
      <div className="flex items-center justify-between text-[10px] text-zinc-500">
        <span>{signal.unique_video_count || 1} videos</span>
        <span>{obsCount} obs</span>
        <span>{Math.round((signal.confidence || 0.5) * 100)}% conf</span>
      </div>
    </motion.div>
  );
}

// ==================== CLUSTER SECTION ====================
function ClusterSection({ title, icon: Icon, clusters, color, onGenerateBrief, onGenerateIdeas }) {
  const [showAll, setShowAll] = useState(false);
  
  if (!clusters || clusters.length === 0) return null;
  
  // Limit to 10 clusters initially for performance
  const displayClusters = showAll ? clusters : clusters.slice(0, 10);
  const hasMore = clusters.length > 10;
  
  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <Icon className={`w-5 h-5 ${color}`} />
        <h2 className="text-lg font-medium text-white">{title}</h2>
        <Badge variant="outline" className="text-xs">{clusters.length}</Badge>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {displayClusters.map(cluster => (
          <StrategyClusterCard 
            key={cluster.id} 
            cluster={cluster}
            onGenerateBrief={onGenerateBrief}
            onGenerateIdeas={onGenerateIdeas}
          />
        ))}
      </div>
      {hasMore && !showAll && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-4 w-full py-3 text-sm text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl border border-dashed border-white/10 transition-colors"
        >
          Show {clusters.length - 10} more clusters
        </button>
      )}
    </div>
  );
}

// ==================== MAIN PAGE ====================
export default function SignalsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [clustersData, setClustersData] = useState(null);
  const [allSignals, setAllSignals] = useState([]);
  const [activeTab, setActiveTab] = useState("clusters");
  const [selectedSignal, setSelectedSignal] = useState(null);
  
  // Get user email from localStorage
  const userEmail = localStorage.getItem('userEmail') || '';
  
  const fetchData = useCallback(async () => {
    try {
      const [clustersRes, signalsRes] = await Promise.all([
        axios.get(`${API}/signals/clusters`, {
          headers: { 'X-User-Email': userEmail }
        }),
        axios.get(`${API}/signals`, {
          headers: { 'X-User-Email': userEmail },
          params: { limit: 200 }
        })
      ]);
      
      setClustersData(clustersRes.data);
      setAllSignals(signalsRes.data || []);
    } catch (err) {
      console.error('Failed to fetch signals:', err);
      toast.error('Failed to load signals');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userEmail]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };
  
  const handleGenerateBrief = (cluster) => {
    // Navigate to briefs page with cluster context
    const primarySignal = cluster.primary_signal;
    if (primarySignal) {
      navigate('/app/briefs', { 
        state: { 
          selectedSignal: primarySignal,
          cluster: cluster
        } 
      });
    } else {
      navigate('/app/briefs');
    }
  };
  
  const handleGenerateIdeas = (cluster) => {
    // Navigate to briefs page with "series" mode
    navigate('/app/briefs', { 
      state: { 
        mode: 'series',
        cluster: cluster
      } 
    });
  };
  
  const handleSignalClick = (signal) => {
    setSelectedSignal(signal);
  };
  
  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }
  
  const { meta_summary, clusters_by_priority, stats } = clustersData || {};
  const highestROI = clusters_by_priority?.highest_roi || [];
  const worthTesting = clusters_by_priority?.worth_testing || [];
  const weakSaturated = clusters_by_priority?.weak_saturated || [];
  
  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-white">Patterns</h1>
            <p className="text-zinc-500 text-sm mt-1">
              Strategy insights from your competitive analyses
            </p>
          </div>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-white/5 border-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        
        {/* Meta Summary Strip */}
        <MetaSummaryStrip summary={meta_summary} stats={stats} />
        
        {/* Tabs: Strategy Clusters vs All Signals */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="bg-zinc-900 border border-white/10">
            <TabsTrigger value="clusters" className="data-[state=active]:bg-white/10">
              <Layers className="w-4 h-4 mr-2" />
              Strategy Clusters
              {stats?.total_clusters > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">{stats.total_clusters}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="all" className="data-[state=active]:bg-white/10">
              <Filter className="w-4 h-4 mr-2" />
              All Signals
              {stats?.total_signals > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">{stats.total_signals}</Badge>
              )}
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="clusters" className="mt-6">
            {/* Highest ROI Clusters */}
            <ClusterSection 
              title="Highest ROI Now"
              icon={Flame}
              clusters={highestROI}
              color="text-red-400"
              onGenerateBrief={handleGenerateBrief}
              onGenerateIdeas={handleGenerateIdeas}
            />
            
            {/* Worth Testing Clusters */}
            <ClusterSection 
              title="Worth Testing"
              icon={FlaskConical}
              clusters={worthTesting}
              color="text-blue-400"
              onGenerateBrief={handleGenerateBrief}
              onGenerateIdeas={handleGenerateIdeas}
            />
            
            {/* Weak / Saturated (Anti-Signals) */}
            {weakSaturated.length > 0 && (
              <ClusterSection 
                title="Weak / Saturated"
                icon={AlertCircle}
                clusters={weakSaturated}
                color="text-orange-400"
                onGenerateBrief={handleGenerateBrief}
                onGenerateIdeas={handleGenerateIdeas}
              />
            )}
            
            {/* Empty State */}
            {!highestROI.length && !worthTesting.length && !weakSaturated.length && (
              <div className="text-center py-16">
                <Layers className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-zinc-400 mb-2">No patterns detected yet</h3>
                <p className="text-sm text-zinc-600 mb-6">Run a competitive analysis to discover patterns</p>
                <Button onClick={() => navigate('/app/analysis')}>
                  Run Analysis
                </Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="all" className="mt-6">
            {/* All Signals Grid */}
            <motion.div 
              variants={stagger}
              initial="initial"
              animate="animate"
              className="grid gap-3 md:grid-cols-2 lg:grid-cols-3"
            >
              {allSignals.map(signal => (
                <SignalCard 
                  key={signal.id} 
                  signal={signal}
                  onClick={handleSignalClick}
                />
              ))}
            </motion.div>
            
            {allSignals.length === 0 && (
              <div className="text-center py-16">
                <Target className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-zinc-400 mb-2">No signals yet</h3>
                <p className="text-sm text-zinc-600">Signals appear after running analyses</p>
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
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-zinc-900 border border-white/10 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="sticky top-0 bg-zinc-900 border-b border-white/10 p-5 flex items-start justify-between">
                  <div>
                    <div className="text-xs text-zinc-500 uppercase tracking-wide mb-1">Signal Detail</div>
                    <h2 className="text-lg font-medium text-white">
                      {selectedSignal.statement}
                    </h2>
                  </div>
                  <button 
                    onClick={() => setSelectedSignal(null)}
                    className="p-2 hover:bg-white/5 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-zinc-400" />
                  </button>
                </div>
                
                {/* Modal Body */}
                <div className="p-5 space-y-4">
                  {/* Recommendation - TOP */}
                  {selectedSignal.recommendation && (
                    <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                      <div className="text-xs text-indigo-400 uppercase tracking-wide mb-1">Recommendation</div>
                      <p className="text-zinc-200">{selectedSignal.recommendation}</p>
                    </div>
                  )}
                  
                  {/* Evidence */}
                  {selectedSignal.quantitative_evidence && (
                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                      <div className="text-xs text-emerald-400 uppercase tracking-wide mb-1">Evidence</div>
                      <p className="text-emerald-300">{selectedSignal.quantitative_evidence}</p>
                    </div>
                  )}
                  
                  {/* Stats */}
                  <div className="grid grid-cols-4 gap-3">
                    <div className="text-center p-3 bg-white/5 rounded-xl">
                      <div className="text-lg font-bold text-white">
                        {selectedSignal.multiplier 
                          ? (selectedSignal.multiplier >= 1 ? '+' : '') + Math.round((selectedSignal.multiplier - 1) * 100) + '%'
                          : 'N/A'}
                      </div>
                      <div className="text-[10px] text-zinc-500">Lift</div>
                    </div>
                    <div className="text-center p-3 bg-white/5 rounded-xl">
                      <div className="text-lg font-bold text-white">{selectedSignal.unique_video_count || 1}</div>
                      <div className="text-[10px] text-zinc-500">Videos</div>
                    </div>
                    <div className="text-center p-3 bg-white/5 rounded-xl">
                      <div className="text-lg font-bold text-white">{selectedSignal.observation_dates?.length || 1}</div>
                      <div className="text-[10px] text-zinc-500">Observations</div>
                    </div>
                    <div className="text-center p-3 bg-white/5 rounded-xl">
                      <div className="text-lg font-bold text-white">{Math.round((selectedSignal.confidence || 0.5) * 100)}%</div>
                      <div className="text-[10px] text-zinc-500">Confidence</div>
                    </div>
                  </div>
                  
                  {/* Supporting Videos */}
                  {selectedSignal.supporting_video_titles?.length > 0 && (
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wide mb-2">Supporting Videos</div>
                      <div className="space-y-1">
                        {selectedSignal.supporting_video_titles.slice(0, 5).map((title, idx) => (
                          <div key={idx} className="text-xs text-zinc-400 p-2 bg-white/[0.02] rounded-lg truncate">
                            • {title}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Classification Confidence */}
                  {selectedSignal.tagging_confidence && (
                    <div className="text-xs text-zinc-500">
                      {Math.round(selectedSignal.tagging_confidence * 100)}% classification confidence
                    </div>
                  )}
                </div>
                
                {/* Modal Footer */}
                <div className="sticky bottom-0 bg-zinc-900 border-t border-white/10 p-5 flex gap-3">
                  <Button 
                    className="flex-1 bg-indigo-500 hover:bg-indigo-600"
                    onClick={() => {
                      navigate('/app/briefs', { state: { selectedSignal } });
                    }}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Generate Brief
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
