import { useEffect, useState } from "react";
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
  ChevronRight, RefreshCw, X, Copy, ArrowRight, Clock, Activity
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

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
    icon: Layers, 
    label: "Format",
    description: "Video style and production",
    cardBg: "bg-blue-500/5",
    cardBorder: "border-blue-500/10",
    cardHover: "hover:border-blue-500/30",
    iconBg: "bg-blue-500/10",
    iconBorder: "border-blue-500/20",
    text: "text-blue-400",
    barColor: "bg-blue-400"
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
    icon: Clock, 
    label: "Format",
    description: "Posting patterns",
    cardBg: "bg-blue-500/5",
    cardBorder: "border-blue-500/10",
    cardHover: "hover:border-blue-500/30",
    iconBg: "bg-blue-500/10",
    iconBorder: "border-blue-500/20",
    text: "text-blue-400",
    barColor: "bg-blue-400"
  },
};

// Main 5 categories for display
const MAIN_CATEGORIES = ['content', 'format', 'hook', 'audience', 'opportunity'];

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
  
  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-2xl p-5">
      <h3 className="text-xs font-mono text-zinc-500 tracking-wide uppercase mb-4">
        Signals by Category
      </h3>
      <div className="space-y-3">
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
              <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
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
  
  // Calculate confidence distribution
  const confidenceRanges = [
    { range: '20-40%', count: signals.filter(s => s.confidence >= 0.2 && s.confidence < 0.4).length, color: '#ef4444' },
    { range: '40-60%', count: signals.filter(s => s.confidence >= 0.4 && s.confidence < 0.6).length, color: '#f59e0b' },
    { range: '60-80%', count: signals.filter(s => s.confidence >= 0.6 && s.confidence < 0.8).length, color: '#22c55e' },
    { range: '80-95%', count: signals.filter(s => s.confidence >= 0.8).length, color: '#3b82f6' },
  ];
  
  // Create evolution data based on evidence count
  const evolutionData = [
    { stage: 'New', signals: signals.filter(s => (s.evidence_count || 1) === 1).length, fill: '#6366f1' },
    { stage: 'Seen 2x', signals: signals.filter(s => (s.evidence_count || 1) === 2).length, fill: '#8b5cf6' },
    { stage: 'Seen 3x', signals: signals.filter(s => (s.evidence_count || 1) === 3).length, fill: '#a855f7' },
    { stage: 'Seen 4x+', signals: signals.filter(s => (s.evidence_count || 1) >= 4).length, fill: '#d946ef' },
  ];
  
  const totalSignals = signals.length;
  const avgConfidence = totalSignals > 0 
    ? Math.round(signals.reduce((sum, s) => sum + (s.confidence || 0.5), 0) / totalSignals * 100) 
    : 0;
  const avgVideoCount = totalSignals > 0
    ? Math.round(signals.reduce((sum, s) => sum + (s.unique_video_count || s.evidence_count || 1), 0) / totalSignals)
    : 0;

  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-mono text-zinc-500 tracking-wide uppercase">
          Signal Evolution
        </h3>
        <div className="flex items-center gap-1 text-xs text-zinc-500">
          <Activity className="w-3 h-3" />
          <span>Pattern strength over time</span>
        </div>
      </div>
      
      {/* Lifecycle Funnel */}
      <div className="mb-5">
        <div className="flex items-end gap-2 h-20">
          {/* Emerging */}
          <div className="flex-1 flex flex-col items-center">
            <motion.div 
              className="w-full bg-gradient-to-t from-indigo-500/30 to-indigo-500/10 rounded-t-lg border border-indigo-500/20"
              initial={{ height: 0 }}
              animate={{ height: statusCounts.emerging > 0 ? Math.max(20, (statusCounts.emerging / totalSignals) * 80) : 0 }}
              transition={{ duration: 0.5 }}
            />
            <span className="text-lg font-bold text-indigo-400 mt-1">{statusCounts.emerging}</span>
            <span className="text-[10px] text-zinc-500">Emerging</span>
          </div>
          
          {/* Arrow */}
          <div className="flex items-center justify-center w-8 pb-8">
            <ChevronRight className="w-4 h-4 text-zinc-600" />
          </div>
          
          {/* Confirmed */}
          <div className="flex-1 flex flex-col items-center">
            <motion.div 
              className="w-full bg-gradient-to-t from-emerald-500/30 to-emerald-500/10 rounded-t-lg border border-emerald-500/20"
              initial={{ height: 0 }}
              animate={{ height: statusCounts.confirmed > 0 ? Math.max(20, (statusCounts.confirmed / totalSignals) * 80) : 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            />
            <span className="text-lg font-bold text-emerald-400 mt-1">{statusCounts.confirmed}</span>
            <span className="text-[10px] text-zinc-500">Confirmed</span>
          </div>
          
          {/* Arrow */}
          <div className="flex items-center justify-center w-8 pb-8">
            <ChevronRight className="w-4 h-4 text-zinc-600" />
          </div>
          
          {/* Durable */}
          <div className="flex-1 flex flex-col items-center">
            <motion.div 
              className="w-full bg-gradient-to-t from-blue-500/30 to-blue-500/10 rounded-t-lg border border-blue-500/20"
              initial={{ height: 0 }}
              animate={{ height: statusCounts.durable > 0 ? Math.max(20, (statusCounts.durable / totalSignals) * 80) : 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            />
            <span className="text-lg font-bold text-blue-400 mt-1">{statusCounts.durable}</span>
            <span className="text-[10px] text-zinc-500">Durable</span>
          </div>
        </div>
      </div>
      
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/5">
        <div className="text-center">
          <div className="text-lg font-bold text-white">{avgConfidence}%</div>
          <div className="text-[10px] text-zinc-500">Avg Confidence</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold text-white">{avgVideoCount}</div>
          <div className="text-[10px] text-zinc-500">Avg Videos/Signal</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold text-white">{evolutionData.filter(d => d.signals > 0).length}/4</div>
          <div className="text-[10px] text-zinc-500">Evidence Depth</div>
        </div>
      </div>
      
      {/* Legend */}
      <div className="mt-4 pt-4 border-t border-white/5">
        <div className="flex items-center justify-center gap-4 text-[10px] text-zinc-500">
          <span>Emerging = 1-2 observations</span>
          <span>•</span>
          <span>Confirmed = 3-5 observations</span>
          <span>•</span>
          <span>Durable = 6+ observations</span>
        </div>
      </div>
    </div>
  );
}

function SignalCard({ signal, onClick, onSave }) {
  const category = CATEGORY_CONFIG[signal.category] || CATEGORY_CONFIG.content;
  const priority = PRIORITY_CONFIG[signal.priority] || PRIORITY_CONFIG.medium;
  const CategoryIcon = category.icon;
  const isSaved = signal.status === 'confirmed' || signal.status === 'durable';

  return (
    <motion.div 
      variants={fadeUp}
      className={`p-5 ${category.cardBg} rounded-xl border ${category.cardBorder} ${category.cardHover} transition-all group`}
      data-testid={`signal-card-${signal.id}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <CategoryIcon className={`w-4 h-4 ${category.text}`} />
          <span className={`text-xs font-medium ${category.text}`}>{category.label}</span>
        </div>
        <Badge className={`text-[10px] ${priority.bg} ${priority.border} ${priority.color} border`}>
          {priority.label}
        </Badge>
      </div>
      
      {/* Statement - the key insight */}
      <p className="text-sm text-white font-medium mb-3 leading-relaxed">
        {signal.statement}
      </p>
      
      {/* Evidence - why this matters */}
      {signal.evidence_summary && (
        <p className="text-xs text-zinc-500 mb-4 line-clamp-2">
          {signal.evidence_summary}
        </p>
      )}
      
      {/* Action buttons */}
      <div className="flex items-center gap-2 pt-3 border-t border-white/5">
        <button 
          onClick={(e) => { e.stopPropagation(); onClick(signal); }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
        >
          See Details
          <ChevronRight className="w-3 h-3" />
        </button>
        
        <button 
          onClick={(e) => { e.stopPropagation(); onSave(signal); }}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors
            ${isSaved 
              ? 'text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20' 
              : 'text-zinc-400 bg-white/5 hover:bg-white/10'
            }`}
        >
          <Bookmark className={`w-3 h-3 ${isSaved ? 'fill-current' : ''}`} />
          {isSaved ? 'Saved' : 'Save'}
        </button>
        
        {/* Show sample size indicator - unique videos is more meaningful than observation count */}
        {(signal.unique_video_count > 1 || signal.evidence_count > 1) && (
          <span className="ml-auto flex items-center gap-1 text-[10px] font-mono text-purple-400">
            <TrendingUp className="w-3 h-3" />
            {signal.unique_video_count > 0 
              ? `${signal.unique_video_count} videos` 
              : `${signal.evidence_count}x seen`
            }
          </span>
        )}
      </div>
    </motion.div>
  );
}

function SignalDetailModal({ signal, onClose, onSave, onDismiss }) {
  const [copying, setCopying] = useState(false);
  const category = CATEGORY_CONFIG[signal?.category] || CATEGORY_CONFIG.content;
  const priority = PRIORITY_CONFIG[signal?.priority] || PRIORITY_CONFIG.medium;
  const CategoryIcon = category.icon;
  const isSaved = signal?.status === 'confirmed' || signal?.status === 'durable';
  
  if (!signal) return null;

  const copyToClipboard = async (text) => {
    setCopying(true);
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopying(false), 1000);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-[#0a0a0a] border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${category.iconBg} border ${category.iconBorder}`}>
                <CategoryIcon className={`w-5 h-5 ${category.text}`} />
              </div>
              <div>
                <span className={`text-sm font-medium ${category.text}`}>{category.label}</span>
                <p className="text-xs text-zinc-500">{category.description}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
              <X className="w-5 h-5 text-zinc-400" />
            </button>
          </div>
          
          {/* Priority badge */}
          <Badge className={`mb-4 ${priority.bg} ${priority.border} ${priority.color} border`}>
            {priority.label}
          </Badge>
          
          <h2 className="text-xl font-semibold text-white leading-relaxed">
            {signal.statement}
          </h2>
        </div>
        
        {/* Content */}
        <div className="p-6 space-y-6">
          {/* WHY THIS MATTERS */}
          {signal.evidence_summary && (
            <div>
              <h3 className="text-xs font-mono text-zinc-500 tracking-wide uppercase mb-3">
                Why This Matters
              </h3>
              <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {signal.evidence_summary}
                </p>
              </div>
            </div>
          )}
          
          {/* WHAT TO DO */}
          {signal.recommendation && (
            <div>
              <h3 className="text-xs font-mono text-zinc-500 tracking-wide uppercase mb-3">
                What To Do
              </h3>
              <div className={`p-4 ${category.cardBg} rounded-xl border ${category.cardBorder}`}>
                <p className="text-sm text-white leading-relaxed mb-3">
                  {signal.recommendation}
                </p>
                <button 
                  onClick={() => copyToClipboard(signal.recommendation)}
                  className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copying ? 'Copied!' : 'Copy recommendation'}
                </button>
              </div>
            </div>
          )}
          
          {/* Quick stats */}
          <div className="flex items-center gap-4 text-xs text-zinc-500">
            <span>Found {new Date(signal.first_observed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
          </div>
        </div>
        
        {/* Footer - Actions */}
        <div className="p-6 border-t border-white/5">
          <p className="text-xs text-zinc-500 mb-4">Is this insight useful?</p>
          <div className="flex items-center gap-3">
            <Button 
              onClick={() => onSave(signal)}
              className={isSaved 
                ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30" 
                : "bg-white text-black hover:bg-zinc-200"
              }
            >
              <Bookmark className={`w-4 h-4 mr-2 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Saved' : 'Save This Insight'}
            </Button>
            
            <Button 
              variant="outline" 
              onClick={() => onDismiss(signal)}
              className="border-white/10 text-zinc-400 hover:text-white hover:border-white/20"
            >
              Not Useful
            </Button>
            
            <Button variant="ghost" onClick={onClose} className="ml-auto">
              Close
            </Button>
          </div>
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
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const fetchSignals = async () => {
    try {
      let url = `${API}/signals?limit=100`;
      // Fetch all and filter locally for better UX
      const res = await axios.get(url);
      setSignals(res.data);
    } catch (e) {
      console.error("Failed to fetch signals");
      toast.error("Failed to load signals");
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
    fetchStats();
  }, []);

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
  
  if (filterCategory !== "all") {
    filteredSignals = filteredSignals.filter(s => {
      const normalized = normalizeCategory(s.category);
      return normalized === filterCategory;
    });
  }
  
  if (filterPriority !== "all") {
    filteredSignals = filteredSignals.filter(s => s.priority === filterPriority);
  }
  
  if (showSavedOnly) {
    filteredSignals = filteredSignals.filter(s => s.status === 'confirmed' || s.status === 'durable');
  }

  // Group by priority for display
  const highPriority = filteredSignals.filter(s => s.priority === 'high');
  const mediumPriority = filteredSignals.filter(s => s.priority === 'medium');
  const lowPriority = filteredSignals.filter(s => s.priority === 'low');
  
  const savedCount = signals.filter(s => s.status === 'confirmed' || s.status === 'durable').length;
  const activeSignals = signals.filter(s => s.status !== 'archived');

  if (loading) return <LoadingSpinner text="Loading signals..." />;

  return (
    <div className="max-w-6xl space-y-6" data-testid="signals-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1" style={{ fontFamily: "Manrope, sans-serif" }}>
            Signals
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
      
      {/* Category Breakdown + Signal Evolution + Stats */}
      {activeSignals.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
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
      
      {/* Filters */}
      <div className="flex items-center gap-3 p-4 bg-[#0A0A0A] border border-white/10 rounded-xl">
        <button
          onClick={() => setShowSavedOnly(!showSavedOnly)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors
            ${showSavedOnly 
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
              : 'bg-white/5 text-zinc-400 border border-white/10 hover:border-white/20'
            }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${showSavedOnly ? 'fill-current' : ''}`} />
          Saved ({savedCount})
        </button>
        
        <div className="h-6 w-px bg-white/10" />
        
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-36 h-9 bg-white/5 border-white/10 text-xs">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {MAIN_CATEGORIES.map(key => (
              <SelectItem key={key} value={key}>{CATEGORY_CONFIG[key].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-32 h-9 bg-white/5 border-white/10 text-xs">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="high">Act Now</SelectItem>
            <SelectItem value="medium">Consider</SelectItem>
            <SelectItem value="low">Monitor</SelectItem>
          </SelectContent>
        </Select>
        
        <span className="ml-auto text-xs font-mono text-zinc-600">
          {filteredSignals.length} signal{filteredSignals.length !== 1 ? 's' : ''}
        </span>
      </div>
      
      {/* Empty State */}
      {filteredSignals.length === 0 && (
        <div className="text-center py-16 bg-[#0A0A0A] border border-white/10 rounded-2xl">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-5">
            <Sparkles className="w-7 h-7 text-blue-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">
            {showSavedOnly ? "No saved signals" : "No signals yet"}
          </h3>
          <p className="text-zinc-500 text-sm max-w-md mx-auto mb-6">
            {showSavedOnly 
              ? "Save signals you want to act on later."
              : "Run a Signal Memory analysis to extract actionable patterns."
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
      
      {/* Signals List - Grouped by Priority */}
      <motion.div 
        initial="initial"
        animate="animate"
        variants={stagger}
        className="space-y-8"
      >
        {/* HIGH PRIORITY - Act Now */}
        {highPriority.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                <AlertTriangle className="w-4 h-4 text-red-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Act Now</h2>
              <span className="text-xs text-zinc-500">High-impact patterns</span>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {highPriority.map((signal) => (
                <SignalCard 
                  key={signal.id} 
                  signal={signal} 
                  onClick={setSelectedSignal}
                  onSave={handleSave}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* MEDIUM PRIORITY - Consider */}
        {mediumPriority.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <Lightbulb className="w-4 h-4 text-amber-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Consider</h2>
              <span className="text-xs text-zinc-500">Worth testing</span>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {mediumPriority.map((signal) => (
                <SignalCard 
                  key={signal.id} 
                  signal={signal} 
                  onClick={setSelectedSignal}
                  onSave={handleSave}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* LOW PRIORITY - Monitor */}
        {lowPriority.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-zinc-500/10 border border-zinc-500/20">
                <Clock className="w-4 h-4 text-zinc-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Monitor</h2>
              <span className="text-xs text-zinc-500">Keep watching</span>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {lowPriority.map((signal) => (
                <SignalCard 
                  key={signal.id} 
                  signal={signal} 
                  onClick={setSelectedSignal}
                  onSave={handleSave}
                />
              ))}
            </div>
          </div>
        )}
      </motion.div>
      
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
