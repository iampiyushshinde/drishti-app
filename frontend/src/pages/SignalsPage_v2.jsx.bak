import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { 
  Sparkles, TrendingUp, Target, Lightbulb, 
  Users, Layers, Zap, AlertTriangle, Bookmark,
  ChevronRight, RefreshCw, X, Copy, ArrowRight, Clock, Loader2
} from "lucide-react";
import { SignalLifecycleSection, SignalSparkline, SignalConfidenceChart } from "@/components/SignalLifecycle";

// Simplified categories - 5 non-redundant categories
const CATEGORY_CONFIG = {
  content: { 
    icon: Target, 
    label: "Content",
    description: "Topics and themes that resonate",
    cardBg: "bg-emerald-500/5",
    cardBorder: "border-emerald-500/10",
    cardHover: "hover:border-emerald-500/30",
    iconBg: "bg-emerald-500/10",
    iconBorder: "border-emerald-500/20",
    text: "text-emerald-400",
    barColor: "bg-emerald-400"
  },
  format: { 
    // Legacy: remap to content styling for backwards compatibility
    icon: Target, 
    label: "Content",
    description: "Video style and production (legacy format)",
    cardBg: "bg-emerald-500/5",
    cardBorder: "border-emerald-500/10",
    cardHover: "hover:border-emerald-500/30",
    iconBg: "bg-emerald-500/10",
    iconBorder: "border-emerald-500/20",
    text: "text-emerald-400",
    barColor: "bg-emerald-400"
  },
  hook: { 
    icon: Zap, 
    label: "Hook",
    description: "Titles and thumbnails",
    cardBg: "bg-amber-500/5",
    cardBorder: "border-amber-500/10",
    cardHover: "hover:border-amber-500/30",
    iconBg: "bg-amber-500/10",
    iconBorder: "border-amber-500/20",
    text: "text-amber-400",
    barColor: "bg-amber-400"
  },
  audience: { 
    icon: Users, 
    label: "Audience",
    description: "Viewer preferences",
    cardBg: "bg-pink-500/5",
    cardBorder: "border-pink-500/10",
    cardHover: "hover:border-pink-500/30",
    iconBg: "bg-pink-500/10",
    iconBorder: "border-pink-500/20",
    text: "text-pink-400",
    barColor: "bg-pink-400"
  },
  opportunity: { 
    icon: Lightbulb, 
    label: "Opportunity",
    description: "Gaps and blue ocean",
    cardBg: "bg-cyan-500/5",
    cardBorder: "border-cyan-500/10",
    cardHover: "hover:border-cyan-500/30",
    iconBg: "bg-cyan-500/10",
    iconBorder: "border-cyan-500/20",
    text: "text-cyan-400",
    barColor: "bg-cyan-400"
  },
  // Legacy category mappings for existing data
  topic: { 
    icon: Target, 
    label: "Content",
    description: "Topics and themes that resonate",
    cardBg: "bg-emerald-500/5",
    cardBorder: "border-emerald-500/10",
    cardHover: "hover:border-emerald-500/30",
    iconBg: "bg-emerald-500/10",
    iconBorder: "border-emerald-500/20",
    text: "text-emerald-400",
    barColor: "bg-emerald-400"
  },
  gap: { 
    icon: Lightbulb, 
    label: "Opportunity",
    description: "Gaps and blue ocean",
    cardBg: "bg-cyan-500/5",
    cardBorder: "border-cyan-500/10",
    cardHover: "hover:border-cyan-500/30",
    iconBg: "bg-cyan-500/10",
    iconBorder: "border-cyan-500/20",
    text: "text-cyan-400",
    barColor: "bg-cyan-400"
  },
  competitive: { 
    icon: TrendingUp, 
    label: "Content",
    description: "Competitor patterns",
    cardBg: "bg-emerald-500/5",
    cardBorder: "border-emerald-500/10",
    cardHover: "hover:border-emerald-500/30",
    iconBg: "bg-emerald-500/10",
    iconBorder: "border-emerald-500/20",
    text: "text-emerald-400",
    barColor: "bg-emerald-400"
  },
  timing: { 
    // Legacy: remap to content styling
    icon: Clock, 
    label: "Content",
    description: "Posting patterns (legacy timing)",
    cardBg: "bg-emerald-500/5",
    cardBorder: "border-emerald-500/10",
    cardHover: "hover:border-emerald-500/30",
    iconBg: "bg-emerald-500/10",
    iconBorder: "border-emerald-500/20",
    text: "text-emerald-400",
    barColor: "bg-emerald-400"
  },
};

// Main 4 categories for display (format was removed - absorbed into content)
const MAIN_CATEGORIES = ['content', 'hook', 'audience', 'opportunity'];

const PRIORITY_CONFIG = {
  high: { label: "Act Now", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
  medium: { label: "Consider", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  low: { label: "Monitor", color: "text-zinc-400", bg: "bg-zinc-500/10", border: "border-zinc-500/20" },
};

// Animation variants
const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: "easeOut" }
};

const stagger = {
  animate: { transition: { staggerChildren: 0.05 } }
};

// Normalize category for legacy data
function normalizeCategory(cat) {
  if (cat === 'topic' || cat === 'competitive') return 'content';
  if (cat === 'gap') return 'opportunity';
  if (cat === 'timing') return 'format';
  return cat;
}

function CategoryBreakdown({ signals }) {
  // Count signals by normalized category
  const categoryCounts = {};
  MAIN_CATEGORIES.forEach(cat => categoryCounts[cat] = 0);
  
  signals.forEach(s => {
    const normalizedCat = normalizeCategory(s.category);
    if (categoryCounts[normalizedCat] !== undefined) {
      categoryCounts[normalizedCat]++;
    }
  });
  
  const maxCount = Math.max(...Object.values(categoryCounts), 1);
  const totalSignals = signals.length;
  
  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-2xl p-5 h-full flex flex-col">
      <h3 className="text-xs font-mono text-zinc-500 tracking-wide uppercase mb-4">
        Signals by Category
      </h3>
      <div className="space-y-4 flex-1">
        {MAIN_CATEGORIES.map(cat => {
          const config = CATEGORY_CONFIG[cat];
          const count = categoryCounts[cat];
          const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
          const Icon = config.icon;
          
          return (
            <div key={cat} className="flex items-center gap-3">
              <div className={`p-1.5 rounded-lg ${config.iconBg}`}>
                <Icon className={`w-3.5 h-3.5 ${config.text}`} />
              </div>
              <span className="text-xs text-zinc-400 w-20">{config.label}</span>
              <div className="flex-1 h-2.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  className={`h-full ${config.barColor} rounded-full`}
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                />
              </div>
              <span className="text-xs font-mono text-zinc-500 w-6 text-right">{count}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 pt-3 border-t border-white/5 text-center">
        <span className="text-[10px] text-zinc-500">Total: {totalSignals} signals across {MAIN_CATEGORIES.length} categories</span>
      </div>
    </div>
  );
}

// Signal Evolution Chart - Shows signal lifecycle progression
function SignalEvolutionChart({ signals }) {
  // Group signals by status for the funnel
  const statusCounts = {
    emerging: signals.filter(s => s.status === 'emerging').length,
    confirmed: signals.filter(s => s.status === 'confirmed').length,
    durable: signals.filter(s => s.status === 'durable').length,
    declining: signals.filter(s => s.status === 'declining').length,
  };
  
  const totalSignals = signals.length;
  const avgConfidence = totalSignals > 0 
    ? Math.round(signals.reduce((sum, s) => sum + (s.confidence || 0.5), 0) / totalSignals * 100) 
    : 0;
  const avgVideoCount = totalSignals > 0
    ? Math.round(signals.reduce((sum, s) => sum + (s.unique_video_count || s.evidence_count || 1), 0) / totalSignals)
    : 0;

  // For the funnel - calculate heights proportionally
  const maxCount = Math.max(statusCounts.emerging, statusCounts.confirmed, statusCounts.durable, 1);
  const getHeight = (count) => count > 0 ? Math.max(16, (count / maxCount) * 48) : 8;

  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-2xl p-5">
      {/* Header */}
      <h3 className="text-xs font-mono text-zinc-500 tracking-wide uppercase mb-4">
        Signal Evolution
      </h3>
      
      {/* Lifecycle Pipeline - Horizontal flow */}
      <div className="flex items-center justify-between gap-1 mb-4">
        {/* Stage 1: Emerging */}
        <div className="flex-1 text-center">
          <motion.div 
            className="mx-auto w-full max-w-[60px] bg-gradient-to-t from-indigo-500/40 to-indigo-500/20 rounded-lg border border-indigo-500/30"
            initial={{ height: 0 }}
            animate={{ height: getHeight(statusCounts.emerging) }}
            transition={{ duration: 0.5 }}
          />
          <div className="mt-2">
            <div className="text-xl font-bold text-indigo-400">{statusCounts.emerging}</div>
            <div className="text-[10px] text-zinc-500">Emerging</div>
            <div className="text-[9px] text-zinc-600">1-2 obs</div>
          </div>
        </div>
        
        {/* Arrow */}
        <ChevronRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
        
        {/* Stage 2: Confirmed */}
        <div className="flex-1 text-center">
          <motion.div 
            className="mx-auto w-full max-w-[60px] bg-gradient-to-t from-emerald-500/40 to-emerald-500/20 rounded-lg border border-emerald-500/30"
            initial={{ height: 0 }}
            animate={{ height: getHeight(statusCounts.confirmed) }}
            transition={{ duration: 0.5, delay: 0.1 }}
          />
          <div className="mt-2">
            <div className="text-xl font-bold text-emerald-400">{statusCounts.confirmed}</div>
            <div className="text-[10px] text-zinc-500">Confirmed</div>
            <div className="text-[9px] text-zinc-600">3-5 obs</div>
          </div>
        </div>
        
        {/* Arrow */}
        <ChevronRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
        
        {/* Stage 3: Durable */}
        <div className="flex-1 text-center">
          <motion.div 
            className="mx-auto w-full max-w-[60px] bg-gradient-to-t from-blue-500/40 to-blue-500/20 rounded-lg border border-blue-500/30"
            initial={{ height: 0 }}
            animate={{ height: getHeight(statusCounts.durable) }}
            transition={{ duration: 0.5, delay: 0.2 }}
          />
          <div className="mt-2">
            <div className="text-xl font-bold text-blue-400">{statusCounts.durable}</div>
            <div className="text-[10px] text-zinc-500">Durable</div>
            <div className="text-[9px] text-zinc-600">6+ obs</div>
          </div>
        </div>
      </div>
      
      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/5">
        <div className="text-center p-2 bg-white/5 rounded-lg">
          <div className="text-base font-bold text-white">{avgConfidence}%</div>
          <div className="text-[10px] text-zinc-500">Avg Confidence</div>
        </div>
        <div className="text-center p-2 bg-white/5 rounded-lg">
          <div className="text-base font-bold text-white">{avgVideoCount}</div>
          <div className="text-[10px] text-zinc-500">Avg Videos</div>
        </div>
      </div>
      
      {/* How to read */}
      <div className="mt-3 p-2 bg-indigo-500/5 rounded-lg border border-indigo-500/10">
        <p className="text-[10px] text-zinc-400 text-center">
          As patterns repeat across analyses, signals progress from Emerging → Confirmed → Durable
        </p>
      </div>
    </div>
  );
}

// Status configuration for visual indicators
const STATUS_CONFIG = {
  emerging: { label: "Emerging", color: "text-zinc-400", dot: "bg-zinc-400" },
  confirmed: { label: "Confirmed", color: "text-emerald-400", dot: "bg-emerald-400" },
  durable: { label: "Durable", color: "text-blue-400", dot: "bg-blue-400", glow: true },
  declining: { label: "Declining", color: "text-red-400", dot: "bg-red-400" },
};

// v2.2: Velocity label configuration
const VELOCITY_CONFIG = {
  trending: { label: "Trending", icon: TrendingUp, color: "text-green-400", bg: "bg-green-500/10" },
  stable: { label: "Stable", icon: null, color: "text-zinc-500", bg: "bg-zinc-500/10" },
  cooling: { label: "Cooling", icon: null, color: "text-orange-400", bg: "bg-orange-500/10" },
};

function SignalCard({ signal, onClick, onSave }) {
  const category = CATEGORY_CONFIG[signal.category] || CATEGORY_CONFIG.content;
  const priority = PRIORITY_CONFIG[signal.priority] || PRIORITY_CONFIG.medium;
  const status = STATUS_CONFIG[signal.status] || STATUS_CONFIG.emerging;
  const velocity = VELOCITY_CONFIG[signal.velocity_label] || VELOCITY_CONFIG.stable;
  const CategoryIcon = category.icon;
  const isSaved = signal.saved;
  const isDurable = signal.status === 'durable';
  const isGap = signal.category === 'gap' || signal.is_gap_signal;

  return (
    <motion.div 
      variants={fadeUp}
      onClick={() => onClick(signal)}
      className={`group relative p-4 bg-zinc-900/50 hover:bg-zinc-900 rounded-xl border border-white/5 hover:border-white/10 transition-all cursor-pointer
        ${isDurable ? 'ring-1 ring-blue-500/30' : ''}
        ${isGap ? 'ring-1 ring-cyan-500/20' : ''}
      `}
      data-testid={`signal-card-${signal.id}`}
    >
      {/* Badge for pattern type */}
      {signal.pattern_type === 'observed' && (
        <div className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
          Data-Backed
        </div>
      )}
      {isDurable && !signal.pattern_type && (
        <div className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30">
          Durable
        </div>
      )}
      {isGap && (
        <div className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
          Gap
        </div>
      )}
      
      {/* Top row: Category + Priority + Velocity */}
      <div className="flex items-center gap-2 mb-3">
        <CategoryIcon className={`w-3.5 h-3.5 ${category.text}`} />
        <span className={`text-[11px] ${category.text}`}>{category.label}</span>
        {/* v2.2: Velocity label */}
        {signal.velocity_label && signal.velocity_label !== 'stable' && (
          <span className={`text-[10px] px-1.5 py-0.5 rounded ${velocity.bg} ${velocity.color}`}>
            {velocity.label === 'Trending' && <TrendingUp className="w-3 h-3 inline mr-0.5" />}
            {velocity.label}
          </span>
        )}
        <span className="ml-auto text-[10px] text-zinc-600">{priority.label}</span>
      </div>
      
      {/* Statement */}
      <p className="text-[13px] text-zinc-200 leading-relaxed mb-2">
        {signal.statement}
      </p>
      
      {/* Quantitative Evidence Preview */}
      {signal.quantitative_evidence && (
        <p className="text-[11px] text-emerald-400/80 mb-3">
          {signal.quantitative_evidence}
        </p>
      )}
      
      {/* Gap Signal specifics */}
      {isGap && signal.competitor_prevalence > 0 && (
        <p className="text-[11px] text-cyan-400/80 mb-3">
          Competitors: {Math.round(signal.competitor_prevalence * 100)}% • You: {Math.round((signal.user_prevalence || 0) * 100)}%
        </p>
      )}
      
      {/* Bottom row: Video count + Observations + Save */}
      <div className="flex items-center justify-between pt-2 border-t border-white/5">
        <div className="flex items-center gap-2 text-[10px] text-zinc-500">
          <span>{signal.unique_video_count || signal.evidence_count || 1} videos</span>
          <span>•</span>
          <span className="text-blue-400">{(signal.observation_dates || []).length || 1} obs</span>
        </div>
        
        <button 
          onClick={(e) => { e.stopPropagation(); onSave(signal); }}
          className={`p-1.5 rounded-md transition-colors
            ${isSaved 
              ? 'text-emerald-400 bg-emerald-500/10' 
              : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
            }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>
    </motion.div>
  );
}

function SignalDetailModal({ signal, onClose, onSave, onDismiss }) {
  const navigate = useNavigate();
  const [copying, setCopying] = useState(false);
  const [generatingSeries, setGeneratingSeries] = useState(false);
  const [creatingBrief, setCreatingBrief] = useState(false);
  const [seriesIdeas, setSeriesIdeas] = useState(null);
  const [confidenceHistory, setConfidenceHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const category = CATEGORY_CONFIG[signal?.category] || CATEGORY_CONFIG.content;
  const status = STATUS_CONFIG[signal?.status] || STATUS_CONFIG.emerging;
  const CategoryIcon = category.icon;
  const isSaved = signal?.saved;
  const isDurable = signal?.status === 'durable';
  const isConfirmed = signal?.status === 'confirmed';
  
  // Fetch confidence history when modal opens
  useEffect(() => {
    if (signal?.id) {
      const fetchHistory = async () => {
        setLoadingHistory(true);
        try {
          const res = await axios.get(`${API}/signals/lifecycle/data`);
          const signalData = res.data?.signals_with_history?.find(s => s.id === signal.id);
          if (signalData?.confidence_history) {
            setConfidenceHistory(signalData.confidence_history);
          }
        } catch (e) {
          console.error("Failed to fetch confidence history:", e);
        } finally {
          setLoadingHistory(false);
        }
      };
      fetchHistory();
    }
  }, [signal?.id]);
  
  if (!signal) return null;

  const copyToClipboard = async (text) => {
    setCopying(true);
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopying(false), 1000);
  };

  const generateSeriesIdeas = async () => {
    setGeneratingSeries(true);
    try {
      const res = await axios.post(`${API}/signals/${signal.id}/generate-series`);
      setSeriesIdeas(res.data);
      toast.success("Series ideas generated!");
    } catch (e) {
      toast.error("Failed to generate series ideas");
    } finally {
      setGeneratingSeries(false);
    }
  };

  const createBriefFromTopic = async (topic) => {
    if (creatingBrief) return; // Prevent multiple clicks
    
    setCreatingBrief(true);
    toast.loading("Creating brief...", { id: "create-brief" });
    
    try {
      const res = await axios.post(`${API}/briefs/generate-from-gap`, {
        gap_type: "signal_based",
        topic: topic.title || signal?.statement || "Signal-Based Content",
        evidence: topic.hook || topic.angle || `Based on signal: ${signal?.statement || 'Pattern identified'}`,
        suggested_format: "Long",
        why_now: signal?.recommendation || null,
        video_idea: topic.title || null,
        differentiation: topic.angle || null
      });
      
      toast.success("Brief created!", { id: "create-brief" });
      
      // Close modal first, then navigate
      onClose();
      
      // Small delay to ensure modal closes before navigation
      setTimeout(() => {
        navigate(`/app/briefs?new=${res.data.id}`);
      }, 100);
      
    } catch (e) {
      console.error("Failed to create brief:", e);
      console.error("Error details:", e.response?.data);
      
      // More detailed error message
      let errorMsg = "Failed to create brief";
      if (e.response?.data?.detail) {
        errorMsg = e.response.data.detail;
      } else if (e.code === 'ECONNABORTED') {
        errorMsg = "Request timed out. The AI is taking too long. Please try again.";
      } else if (!e.response) {
        errorMsg = "Network error. Please check your connection and try again.";
      } else if (e.response?.status === 401) {
        errorMsg = "Session expired. Please refresh the page and log in again.";
      } else if (e.response?.status === 500) {
        errorMsg = "Server error. Please try again in a moment.";
      }
      
      // Log the user email for debugging
      const userEmail = sessionStorage.getItem("drishti_user_email");
      console.log("Brief creation failed for user:", userEmail);
      
      toast.error(errorMsg, { id: "create-brief", duration: 5000 });
      setCreatingBrief(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-[#0a0a0a] border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CategoryIcon className={`w-4 h-4 ${category.text}`} />
              <span className={`text-xs ${category.text}`}>{category.label}</span>
              {signal.pattern_type === 'observed' && (
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/20 text-emerald-400">
                  Data-Backed
                </span>
              )}
              {signal.pattern_type === 'inferred' && (
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/20 text-amber-400">
                  Inferred
                </span>
              )}
              {(isDurable || isConfirmed) && (
                <span className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-medium
                  ${isDurable ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'}
                `}>
                  {status.label}
                </span>
              )}
              {/* v2.2: Velocity label in detail modal */}
              {signal.velocity_label && signal.velocity_label !== 'stable' && (
                <span className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-medium
                  ${signal.velocity_label === 'trending' ? 'bg-green-500/20 text-green-400' : 'bg-orange-500/20 text-orange-400'}
                `}>
                  {signal.velocity_label === 'trending' && <TrendingUp className="w-3 h-3 inline mr-0.5" />}
                  {signal.velocity_label.charAt(0).toUpperCase() + signal.velocity_label.slice(1)}
                </span>
              )}
              {/* v2.2: Gap signal indicator */}
              {(signal.category === 'gap' || signal.is_gap_signal) && (
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-cyan-500/20 text-cyan-400">
                  Competitive Gap
                </span>
              )}
            </div>
            <button onClick={onClose} className="p-1.5 hover:bg-white/5 rounded-lg transition-colors">
              <X className="w-4 h-4 text-zinc-500" />
            </button>
          </div>
          
          <h2 className="text-lg text-white leading-relaxed">
            {signal.statement}
          </h2>
          
          {/* Quantitative Evidence - THE KEY VALIDATION */}
          {signal.quantitative_evidence && (
            <div className="mt-3 px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
              <div className="text-xs text-emerald-400 font-medium">Evidence</div>
              <div className="text-sm text-emerald-300 mt-1">{signal.quantitative_evidence}</div>
            </div>
          )}
          
          {/* v2.2: Gap Signal Details */}
          {(signal.category === 'gap' || signal.is_gap_signal) && signal.competitor_prevalence > 0 && (
            <div className="mt-3 px-3 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-lg">
              <div className="text-xs text-cyan-400 font-medium">Competitive Gap</div>
              <div className="flex items-center gap-4 mt-2">
                <div>
                  <div className="text-lg font-bold text-cyan-300">{Math.round(signal.competitor_prevalence * 100)}%</div>
                  <div className="text-[10px] text-cyan-400/60">Competitors</div>
                </div>
                <div className="text-zinc-600">vs</div>
                <div>
                  <div className="text-lg font-bold text-zinc-400">{Math.round((signal.user_prevalence || 0) * 100)}%</div>
                  <div className="text-[10px] text-zinc-500">You</div>
                </div>
              </div>
            </div>
          )}
          
          <div className="flex items-center gap-4 mt-3 text-xs text-zinc-500">
            <span>{signal.unique_video_count || signal.evidence_count || 1} videos</span>
            <span>•</span>
            <span className="text-blue-400">{(signal.observation_dates || []).length || 1} observations</span>
            <span>•</span>
            <span>{Math.round((signal.confidence || 0.5) * 100)}% confidence</span>
            {signal.sample_size > 0 && (
              <>
                <span>•</span>
                <span>Sample: {signal.sample_size}</span>
              </>
            )}
            {/* v2.2: Velocity score display */}
            {signal.velocity_score && signal.velocity_score !== 0 && (
              <>
                <span>•</span>
                <span className={signal.velocity_score > 0 ? 'text-green-400' : 'text-orange-400'}>
                  {signal.velocity_score > 0 ? '+' : ''}{Math.round(signal.velocity_score * 100)}% velocity
                </span>
              </>
            )}
          </div>
          
          {/* Tagging Confidence - Data Quality Indicator */}
          {signal.tagging_confidence && signal.tagging_confidence < 1 && (
            <div className={`mt-2 text-[10px] px-2 py-1 rounded inline-block
              ${signal.tagging_confidence >= 0.7 ? 'bg-emerald-500/10 text-emerald-400' : 
                signal.tagging_confidence >= 0.5 ? 'bg-amber-500/10 text-amber-400' : 
                'bg-red-500/10 text-red-400'}`}
            >
              Tagging quality: {Math.round(signal.tagging_confidence * 100)}%
              {signal.tagging_confidence < 0.5 && ' (verify manually)'}
            </div>
          )}
          
          {/* Supporting Video Titles - Verifiable Evidence */}
          {signal.supporting_video_titles && signal.supporting_video_titles.length > 0 && (
            <div className="mt-3 p-3 bg-white/[0.02] rounded-lg border border-white/5">
              <div className="text-[10px] text-zinc-500 uppercase tracking-wide mb-2">Supporting Videos (Verify These)</div>
              <div className="space-y-1">
                {signal.supporting_video_titles.slice(0, 3).map((title, idx) => (
                  <div key={idx} className="text-xs text-zinc-400 truncate">• {title}</div>
                ))}
                {signal.supporting_video_titles.length > 3 && (
                  <div className="text-[10px] text-zinc-600">+{signal.supporting_video_titles.length - 3} more</div>
                )}
              </div>
            </div>
          )}
          
          {/* v2.2: External Trend Evidence */}
          {signal.supporting_evidence?.external_trend && (
            <div className="mt-2 text-[10px] px-2 py-1 rounded inline-block bg-purple-500/10 text-purple-400">
              External trend verified via {signal.supporting_evidence.trend_source || 'Google Trends'}
            </div>
          )}
          
          {/* Observation dates detail */}
          {signal.observation_dates && signal.observation_dates.length > 0 && (
            <div className="mt-2 text-[10px] text-zinc-600">
              Observed: {signal.observation_dates.slice(-5).join(', ')}
              {signal.observation_dates.length > 5 && ` (+${signal.observation_dates.length - 5} more)`}
            </div>
          )}
        </div>
        
        {/* Confidence History Chart */}
        {(confidenceHistory && confidenceHistory.length > 0) && (
          <div className="px-6 py-4 border-b border-white/5 bg-white/[0.02]">
            <h3 className="text-[11px] font-medium text-zinc-500 uppercase tracking-wide mb-3">
              Confidence Over Time
            </h3>
            <SignalConfidenceChart history={confidenceHistory} height={100} />
          </div>
        )}
        
        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Recommendation */}
          {signal.recommendation && (
            <div>
              <h3 className="text-[11px] font-medium text-zinc-500 uppercase tracking-wide mb-2">
                Recommendation
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {signal.recommendation}
              </p>
            </div>
          )}
          
          {/* Actions Section - Different based on category */}
          <div className="pt-4 border-t border-white/5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-medium text-zinc-500 uppercase tracking-wide">
                {['content', 'format', 'opportunity'].includes(signal.category?.toLowerCase()) 
                  ? 'Create Content from This Signal'
                  : signal.category?.toLowerCase() === 'hook'
                    ? 'Apply This Hook Pattern'
                    : 'Use This Insight'
                }
              </h3>
            </div>
            
            {/* Content, Opportunity - Can generate series (format absorbed into content) */}
            {['content', 'format', 'opportunity'].includes(signal.category?.toLowerCase()) && (
              <>
                {!seriesIdeas ? (
                  <div className="flex gap-3">
                    <Button
                      onClick={generateSeriesIdeas}
                      disabled={generatingSeries}
                      className="bg-white/5 hover:bg-white/10 text-white border border-white/10"
                    >
                      {generatingSeries ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Layers className="w-4 h-4 mr-2" />
                          Generate Series Ideas
                        </>
                      )}
                    </Button>
                    
                    <Button
                      onClick={() => createBriefFromTopic({ title: signal.statement, hook: signal.recommendation, angle: signal.evidence_summary })}
                      variant="outline"
                      className="border-white/10 text-zinc-400 hover:text-white"
                      disabled={creatingBrief}
                    >
                      {creatingBrief ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4 mr-2" />
                          Single Video Brief
                        </>
                      )}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-zinc-500 mb-3">
                      {seriesIdeas.series_name} • {seriesIdeas.topics?.length || 0} episode ideas
                    </p>
                    {seriesIdeas.topics?.map((topic, i) => (
                      <div key={i} className="flex items-start justify-between p-3 bg-white/5 rounded-lg group">
                        <div className="flex-1 mr-3">
                          <p className="text-sm text-white mb-1">{topic.title}</p>
                          <p className="text-xs text-zinc-500">{topic.hook}</p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => createBriefFromTopic(topic)}
                          disabled={creatingBrief}
                          className="opacity-0 group-hover:opacity-100 transition-opacity bg-white text-black text-xs h-7 disabled:opacity-50"
                        >
                          {creatingBrief ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            "Create Brief"
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            
            {/* Hook signals - Apply to titles/thumbnails */}
            {signal.category?.toLowerCase() === 'hook' && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400 mb-3">
                  Hook patterns help improve your titles and thumbnails. Copy and apply to your next video.
                </p>
                <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-lg">
                  <p className="text-sm text-amber-200 mb-2">💡 How to apply:</p>
                  <ul className="text-xs text-zinc-400 space-y-1">
                    <li>• Use this pattern in your next video title</li>
                    <li>• Apply to thumbnail text/design</li>
                    <li>• Test against your current style</li>
                  </ul>
                </div>
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(signal.statement + "\n\n" + (signal.recommendation || ''));
                    toast.success("Hook pattern copied!");
                  }}
                  className="bg-white/5 hover:bg-white/10 text-white border border-white/10"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Hook Pattern
                </Button>
              </div>
            )}
            
            {/* Audience signals - Strategic insights */}
            {signal.category?.toLowerCase() === 'audience' && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400 mb-3">
                  Audience insights help you understand viewer preferences. Use to guide content strategy.
                </p>
                <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg">
                  <p className="text-sm text-cyan-200 mb-2">🎯 How to use:</p>
                  <ul className="text-xs text-zinc-400 space-y-1">
                    <li>• Tailor content to this preference</li>
                    <li>• Adjust posting schedule if relevant</li>
                    <li>• Consider in your content planning</li>
                  </ul>
                </div>
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText("AUDIENCE INSIGHT:\n" + signal.statement + "\n\nACTION:\n" + (signal.recommendation || ''));
                    toast.success("Insight copied!");
                  }}
                  className="bg-white/5 hover:bg-white/10 text-white border border-white/10"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Insight
                </Button>
              </div>
            )}
          </div>
        </div>
        
        {/* Footer */}
        <div className="p-4 border-t border-white/5 flex items-center justify-between">
          <button 
            onClick={() => onSave(signal)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors
              ${isSaved 
                ? 'text-emerald-400 bg-emerald-500/10' 
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            {isSaved ? 'Saved' : 'Save'}
          </button>
          
          <button 
            onClick={() => onDismiss(signal)}
            className="text-xs text-zinc-500 hover:text-zinc-300"
          >
            Dismiss signal
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function QuickStartGuide({ onDismiss }) {
  return (
    <div className="p-5 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl border border-blue-500/20">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <div className="p-2.5 bg-blue-500/20 rounded-xl">
            <Lightbulb className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white mb-1">How Signals Work</h3>
            <p className="text-sm text-zinc-400 mb-3 max-w-xl">
              Signals are patterns extracted from your competitive analyses. Save useful insights to act on later.
            </p>
            <div className="flex items-center gap-5 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-400" />
                <span className="text-zinc-300"><strong>Act Now</strong> = High impact</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="text-zinc-300"><strong>Consider</strong> = Worth testing</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-zinc-400" />
                <span className="text-zinc-300"><strong>Monitor</strong> = Keep watching</span>
              </div>
            </div>
          </div>
        </div>
        <button onClick={onDismiss} className="text-zinc-500 hover:text-white p-1">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function SignalsPage() {
  const [signals, setSignals] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSignal, setSelectedSignal] = useState(null);
  const [showGuide, setShowGuide] = useState(true);
  
  // Filters
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [showDataBackedOnly, setShowDataBackedOnly] = useState(true);  // NEW: Default to data-backed only
  
  // Domain/Channel-Type Filters (signal universe selection)
  const [filterDomain, setFilterDomain] = useState("all");
  const [filterChannelType, setFilterChannelType] = useState("all");
  const [availableDomains, setAvailableDomains] = useState([]);
  const [availableChannelTypes, setAvailableChannelTypes] = useState([]);

  const fetchSignals = async () => {
    try {
      setLoading(true);
      
      // Build query params for domain/channel_type filtering
      let queryParams = "limit=500";
      if (filterDomain !== "all") queryParams += `&domain=${filterDomain}`;
      if (filterChannelType !== "all") queryParams += `&channel_type=${filterChannelType}`;
      
      // Fetch signals and stats in parallel with timeout
      const [signalsRes, statsRes] = await Promise.all([
        axios.get(`${API}/signals?${queryParams}`, { timeout: 15000 }),
        axios.get(`${API}/signals/stats`, { timeout: 10000 }).catch(() => ({ data: null }))
      ]);
      
      const fetchedSignals = signalsRes.data || [];
      setSignals(fetchedSignals);
      if (statsRes.data) setStats(statsRes.data);
      
      // Extract unique domains and channel_types for filter dropdowns
      const domains = [...new Set(fetchedSignals.map(s => s.domain).filter(Boolean))];
      const channelTypes = [...new Set(fetchedSignals.map(s => s.channel_type).filter(Boolean))];
      
      // Only update available filters if we haven't filtered yet (to show all options)
      if (filterDomain === "all" && filterChannelType === "all") {
        setAvailableDomains(domains);
        setAvailableChannelTypes(channelTypes);
      }
    } catch (e) {
      console.error("Failed to fetch signals:", e);
      // Show error but still allow page to render
      setSignals([]);
      toast.error("Failed to load signals - please refresh");
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API}/signals/stats`);
      setStats(res.data);
    } catch (e) {
      console.error("Failed to fetch stats");
    }
  };

  useEffect(() => {
    fetchSignals();
  }, [filterDomain, filterChannelType]); // Re-fetch when domain/channel_type changes

  const handleSave = async (signal) => {
    const isSaved = signal.status === 'confirmed' || signal.status === 'durable';
    const newStatus = isSaved ? 'emerging' : 'confirmed';
    
    try {
      await axios.patch(`${API}/signals/${signal.id}`, { status: newStatus });
      setSignals(prev => prev.map(s => s.id === signal.id ? { ...s, status: newStatus } : s));
      if (selectedSignal?.id === signal.id) {
        setSelectedSignal({ ...signal, status: newStatus });
      }
      toast.success(isSaved ? "Removed from saved" : "Saved for later");
      fetchStats();
    } catch (e) {
      toast.error("Failed to update");
    }
  };

  const handleDismiss = async (signal) => {
    try {
      await axios.delete(`${API}/signals/${signal.id}`);
      setSignals(prev => prev.filter(s => s.id !== signal.id));
      setSelectedSignal(null);
      toast.success("Dismissed");
      fetchStats();
    } catch (e) {
      toast.error("Failed to dismiss");
    }
  };

  // Apply filters
  let filteredSignals = signals.filter(s => s.status !== 'archived');
  
  // NEW: Filter for data-backed signals only (hide legacy and inferred)
  if (showDataBackedOnly) {
    filteredSignals = filteredSignals.filter(s => s.pattern_type === 'observed');
  }
  
  if (filterCategory !== "all") {
    filteredSignals = filteredSignals.filter(s => {
      const normalized = normalizeCategory(s.category);
      return normalized === filterCategory;
    });
  }
  
  if (filterPriority !== "all") {
    filteredSignals = filteredSignals.filter(s => s.priority === filterPriority);
  }
  
  if (filterStatus !== "all") {
    filteredSignals = filteredSignals.filter(s => s.status === filterStatus);
  }
  
  if (showSavedOnly) {
    filteredSignals = filteredSignals.filter(s => s.saved === true);
  }

  // Count different signal types
  const dataBackedCount = signals.filter(s => s.pattern_type === 'observed').length;
  const inferredCount = signals.filter(s => s.pattern_type === 'inferred').length;
  const legacyCount = signals.filter(s => !s.pattern_type).length;

  // Group by priority for display
  const highPriority = filteredSignals.filter(s => s.priority === 'high');
  const mediumPriority = filteredSignals.filter(s => s.priority === 'medium');
  const lowPriority = filteredSignals.filter(s => s.priority === 'low');
  
  // Status counts
  const emergingCount = signals.filter(s => s.status === 'emerging').length;
  const confirmedCount = signals.filter(s => s.status === 'confirmed').length;
  const durableCount = signals.filter(s => s.status === 'durable').length;
  const savedCount = signals.filter(s => s.saved === true).length;
  const activeSignals = signals.filter(s => s.status !== 'archived');

  if (loading) return <LoadingSpinner text="Loading signals..." />;

  return (
    <div className="max-w-6xl space-y-8" data-testid="signals-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1" style={{ fontFamily: "Manrope, sans-serif" }}>
            Patterns
          </h1>
          <p className="text-zinc-500 text-sm">
            Actionable patterns from your competitive analyses
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => { fetchSignals(); fetchStats(); }}
          className="bg-white/5 border-white/10 hover:bg-white/10"
          data-testid="refresh-signals-btn"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>
      
      {/* Quick Start Guide */}
      {showGuide && activeSignals.length > 0 && (
        <QuickStartGuide onDismiss={() => setShowGuide(false)} />
      )}
      
      {/* Signal Lifecycle Section - Collapsible at top */}
      {activeSignals.length > 0 && (
        <SignalLifecycleSection domain={filterDomain} channelType={filterChannelType} />
      )}
      
      {/* Category Breakdown + Signal Evolution + Stats */}
      {activeSignals.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Category Visualization */}
          <div>
            <CategoryBreakdown signals={activeSignals} />
          </div>
          
          {/* Signal Evolution Chart */}
          <div>
            <SignalEvolutionChart signals={activeSignals} />
          </div>
          
          {/* Priority Stats */}
          <div className="bg-[#0A0A0A] border border-white/10 rounded-2xl p-5">
            <h3 className="text-xs font-mono text-zinc-500 tracking-wide uppercase mb-4">
              By Priority
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-400" />
                  <span className="text-sm text-zinc-300">Act Now</span>
                </div>
                <span className="text-xl font-bold text-red-400">{highPriority.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="text-sm text-zinc-300">Consider</span>
                </div>
                <span className="text-xl font-bold text-amber-400">{mediumPriority.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-zinc-400" />
                  <span className="text-sm text-zinc-300">Monitor</span>
                </div>
                <span className="text-xl font-bold text-zinc-400">{lowPriority.length}</span>
              </div>
              <div className="pt-3 mt-3 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bookmark className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm text-zinc-300">Saved</span>
                  </div>
                  <span className="text-xl font-bold text-emerald-400">{savedCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Simple Filter Tabs */}
      <div className="flex flex-col gap-3">
        {/* Domain/Channel-Type Universe Selector - Primary Filter */}
        {(availableDomains.length > 0 || availableChannelTypes.length > 0) && (
          <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-indigo-500/5 to-transparent border border-indigo-500/10 rounded-xl">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                <Target className="w-3.5 h-3.5 text-indigo-400" />
              </div>
              <span className="text-xs font-medium text-zinc-400">Signal Universe:</span>
            </div>
            
            {/* Domain Filter */}
            <Select value={filterDomain} onValueChange={setFilterDomain}>
              <SelectTrigger className="w-36 h-8 bg-white/5 border-white/10 text-xs rounded-lg">
                <SelectValue placeholder="All Domains" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Domains</SelectItem>
                {availableDomains.map(d => (
                  <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {/* Channel Type Filter */}
            <Select value={filterChannelType} onValueChange={setFilterChannelType}>
              <SelectTrigger className="w-36 h-8 bg-white/5 border-white/10 text-xs rounded-lg">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Brands & Creators</SelectItem>
                <SelectItem value="brand">Brands Only</SelectItem>
                <SelectItem value="creator">Creators Only</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Current selection indicator */}
            {(filterDomain !== "all" || filterChannelType !== "all") ? (
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-[10px] text-indigo-400 px-2 py-1 bg-indigo-500/10 rounded-full">
                  {filterDomain !== "all" ? filterDomain : 'All'} • {filterChannelType !== "all" ? filterChannelType : 'All types'}
                </span>
                <button 
                  onClick={() => { setFilterDomain("all"); setFilterChannelType("all"); }}
                  className="text-zinc-500 hover:text-white p-1"
                  title="Clear universe filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 ml-auto text-[10px] text-zinc-500">
                <span className="px-2 py-1 bg-zinc-800/50 rounded-full">
                  Showing all signal universes
                </span>
              </div>
            )}
          </div>
        )}
        
        {/* Data Quality Toggle */}
        <div className="flex items-center justify-between py-2 px-1 mb-2 bg-zinc-900/50 rounded-lg">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowDataBackedOnly(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-2
                ${showDataBackedOnly
                  ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30' 
                  : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              Data-Backed Only ({dataBackedCount})
            </button>
            <button
              onClick={() => setShowDataBackedOnly(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all
                ${!showDataBackedOnly
                  ? 'bg-zinc-500/20 text-zinc-300 ring-1 ring-zinc-500/30' 
                  : 'bg-white/5 text-zinc-500 hover:bg-white/10'
                }`}
            >
              All Signals ({signals.length})
            </button>
          </div>
          {(inferredCount > 0 || legacyCount > 0) && (
            <div className="text-[10px] text-zinc-500">
              {inferredCount > 0 && <span className="text-amber-400">{inferredCount} inferred</span>}
              {inferredCount > 0 && legacyCount > 0 && <span> · </span>}
              {legacyCount > 0 && <span className="text-zinc-500">{legacyCount} legacy</span>}
            </div>
          )}
        </div>
        
        {/* Secondary Filters Row */}
        <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Quick filter pills */}
          <button
            onClick={() => { setFilterCategory("all"); setFilterPriority("all"); setShowSavedOnly(false); }}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all
              ${filterCategory === "all" && filterPriority === "all" && !showSavedOnly
                ? 'bg-white text-black' 
                : 'bg-white/5 text-zinc-400 hover:bg-white/10'
              }`}
          >
            All ({filteredSignals.length})
          </button>
          
          <button
            onClick={() => { setFilterPriority("high"); setFilterCategory("all"); setShowSavedOnly(false); }}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all
              ${filterPriority === "high" && !showSavedOnly
                ? 'bg-red-500/20 text-red-400 ring-1 ring-red-500/30' 
                : 'bg-white/5 text-zinc-400 hover:bg-white/10'
              }`}
          >
            Act Now ({highPriority.length})
          </button>
          
          <button
            onClick={() => { setFilterPriority("medium"); setFilterCategory("all"); setShowSavedOnly(false); }}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all
              ${filterPriority === "medium" && !showSavedOnly
                ? 'bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/30' 
                : 'bg-white/5 text-zinc-400 hover:bg-white/10'
              }`}
          >
            Consider ({mediumPriority.length})
          </button>
          
          <button
            onClick={() => setShowSavedOnly(!showSavedOnly)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all flex items-center gap-1.5
              ${showSavedOnly
                ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30' 
                : 'bg-white/5 text-zinc-400 hover:bg-white/10'
              }`}
          >
            <Bookmark className={`w-3 h-3 ${showSavedOnly ? 'fill-current' : ''}`} />
            Saved ({savedCount})
          </button>
          
          {/* Category dropdown */}
          <div className="h-5 w-px bg-white/10 mx-1" />
          
          <Select value={filterCategory} onValueChange={(val) => { setFilterCategory(val); setShowSavedOnly(false); }}>
            <SelectTrigger className="w-32 h-8 bg-white/5 border-white/10 text-xs rounded-full">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {MAIN_CATEGORIES.map(key => (
                <SelectItem key={key} value={key}>{CATEGORY_CONFIG[key].label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {/* Status dropdown */}
          <Select value={filterStatus} onValueChange={(val) => { setFilterStatus(val); setShowSavedOnly(false); }}>
            <SelectTrigger className="w-28 h-8 bg-white/5 border-white/10 text-xs rounded-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="emerging">Emerging ({emergingCount})</SelectItem>
              <SelectItem value="confirmed">Confirmed ({confirmedCount})</SelectItem>
              <SelectItem value="durable">Durable ({durableCount})</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <span className="text-xs text-zinc-500">
          {filteredSignals.length} signal{filteredSignals.length !== 1 ? 's' : ''}
        </span>
        </div>
      </div>
      
      {/* Empty State */}
      {filteredSignals.length === 0 && (
        <div className="text-center py-16 bg-[#0A0A0A] border border-white/10 rounded-2xl">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-5">
            <Sparkles className="w-7 h-7 text-blue-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">
            {showSavedOnly ? "No saved patterns" : "No patterns yet"}
          </h3>
          <p className="text-zinc-500 text-sm max-w-md mx-auto mb-6">
            {showSavedOnly 
              ? "Save patterns you want to act on later."
              : "Run an analysis to extract actionable patterns."
            }
          </p>
          {!showSavedOnly && (
            <Button asChild className="bg-white text-black hover:bg-zinc-200 rounded-full px-6">
              <a href="/app/signal-memory">
                Run Analysis
                <ArrowRight className="w-4 h-4 ml-2" />
              </a>
            </Button>
          )}
        </div>
      )}
      
      {/* Signals Grid - Clean flat layout */}
      {filteredSignals.length > 0 && (
        <motion.div 
          key={`${filterCategory}-${filterPriority}-${filterStatus}-${showSavedOnly}`}
          initial="initial"
          animate="animate"
          variants={stagger}
          className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {filteredSignals.map((signal) => (
            <SignalCard 
              key={signal.id} 
              signal={signal} 
              onClick={setSelectedSignal}
              onSave={handleSave}
            />
          ))}
        </motion.div>
      )}
      
      {/* Signal Detail Modal */}
      {selectedSignal && (
        <SignalDetailModal
          signal={selectedSignal}
          onClose={() => setSelectedSignal(null)}
          onSave={handleSave}
          onDismiss={handleDismiss}
        />
      )}
    </div>
  );
}
