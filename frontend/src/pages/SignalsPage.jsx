import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { 
  Sparkles, Filter, TrendingUp, Target, Lightbulb, Clock,
  Users, Layers, Zap, AlertTriangle, CheckCircle2, Archive,
  ChevronRight, RefreshCw, BarChart3, X, ArrowUpRight
} from "lucide-react";

// Signal category config with explicit Tailwind classes
const CATEGORY_CONFIG = {
  format: { 
    icon: Layers, 
    label: "Format",
    cardBg: "bg-blue-500/5",
    cardBorder: "border-blue-500/10",
    cardHover: "hover:border-blue-500/30",
    iconBg: "bg-blue-500/10",
    iconBorder: "border-blue-500/20",
    text: "text-blue-400",
    dot: "bg-blue-400"
  },
  topic: { 
    icon: Target, 
    label: "Topic",
    cardBg: "bg-emerald-500/5",
    cardBorder: "border-emerald-500/10",
    cardHover: "hover:border-emerald-500/30",
    iconBg: "bg-emerald-500/10",
    iconBorder: "border-emerald-500/20",
    text: "text-emerald-400",
    dot: "bg-emerald-400"
  },
  hook: { 
    icon: Zap, 
    label: "Hook",
    cardBg: "bg-amber-500/5",
    cardBorder: "border-amber-500/10",
    cardHover: "hover:border-amber-500/30",
    iconBg: "bg-amber-500/10",
    iconBorder: "border-amber-500/20",
    text: "text-amber-400",
    dot: "bg-amber-400"
  },
  timing: { 
    icon: Clock, 
    label: "Timing",
    cardBg: "bg-purple-500/5",
    cardBorder: "border-purple-500/10",
    cardHover: "hover:border-purple-500/30",
    iconBg: "bg-purple-500/10",
    iconBorder: "border-purple-500/20",
    text: "text-purple-400",
    dot: "bg-purple-400"
  },
  audience: { 
    icon: Users, 
    label: "Audience",
    cardBg: "bg-pink-500/5",
    cardBorder: "border-pink-500/10",
    cardHover: "hover:border-pink-500/30",
    iconBg: "bg-pink-500/10",
    iconBorder: "border-pink-500/20",
    text: "text-pink-400",
    dot: "bg-pink-400"
  },
  competitive: { 
    icon: BarChart3, 
    label: "Competitive",
    cardBg: "bg-orange-500/5",
    cardBorder: "border-orange-500/10",
    cardHover: "hover:border-orange-500/30",
    iconBg: "bg-orange-500/10",
    iconBorder: "border-orange-500/20",
    text: "text-orange-400",
    dot: "bg-orange-400"
  },
  gap: { 
    icon: Lightbulb, 
    label: "Gap",
    cardBg: "bg-cyan-500/5",
    cardBorder: "border-cyan-500/10",
    cardHover: "hover:border-cyan-500/30",
    iconBg: "bg-cyan-500/10",
    iconBorder: "border-cyan-500/20",
    text: "text-cyan-400",
    dot: "bg-cyan-400"
  },
};

const STATUS_CONFIG = {
  emerging: { 
    icon: Sparkles, 
    label: "Emerging", 
    desc: "New pattern detected",
    text: "text-emerald-400",
    dot: "bg-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    pulse: true
  },
  confirmed: { 
    icon: CheckCircle2, 
    label: "Confirmed", 
    desc: "Validated multiple times",
    text: "text-blue-400",
    dot: "bg-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
    pulse: false
  },
  durable: { 
    icon: TrendingUp, 
    label: "Durable", 
    desc: "Consistent over time",
    text: "text-purple-400",
    dot: "bg-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
    pulse: false
  },
  declining: { 
    icon: AlertTriangle, 
    label: "Declining", 
    desc: "Losing relevance",
    text: "text-amber-400",
    dot: "bg-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    pulse: false
  },
  archived: { 
    icon: Archive, 
    label: "Archived", 
    desc: "No longer tracked",
    text: "text-zinc-400",
    dot: "bg-zinc-400",
    bg: "bg-zinc-500/10",
    border: "border-zinc-500/20",
    pulse: false
  },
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

function SignalCard({ signal, onClick }) {
  const category = CATEGORY_CONFIG[signal.category] || CATEGORY_CONFIG.topic;
  const status = STATUS_CONFIG[signal.status] || STATUS_CONFIG.emerging;
  const CategoryIcon = category.icon;

  return (
    <motion.div 
      variants={fadeUp}
      className={`p-5 ${category.cardBg} rounded-xl border ${category.cardBorder} ${category.cardHover} transition-all cursor-pointer group`}
      onClick={() => onClick(signal)}
      data-testid={`signal-card-${signal.id}`}
    >
      {/* Header with status indicator */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${status.dot} ${status.pulse ? 'animate-pulse' : ''}`} />
          <span className={`text-[10px] font-mono ${status.text} tracking-wide uppercase`}>
            {status.label}
          </span>
        </div>
        <Badge 
          variant="outline" 
          className={`text-[9px] font-mono ${category.cardBorder} ${category.text} bg-transparent`}
        >
          {category.label}
        </Badge>
      </div>
      
      {/* Statement */}
      <p className="text-sm text-zinc-200 font-medium mb-2 leading-relaxed line-clamp-2 group-hover:text-white transition-colors">
        {signal.statement}
      </p>
      
      {/* Evidence summary - truncated */}
      {signal.evidence_summary && (
        <p className="text-[11px] text-zinc-500 mb-3 line-clamp-1">
          {signal.evidence_summary}
        </p>
      )}
      
      {/* Footer stats */}
      <div className="flex items-center justify-between pt-3 border-t border-white/5">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-zinc-600">
            {Math.round(signal.confidence * 100)}% conf
          </span>
          <span className="text-[10px] font-mono text-zinc-600">
            {signal.evidence_count}x seen
          </span>
        </div>
        <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 group-hover:translate-x-0.5 transition-all" />
      </div>
    </motion.div>
  );
}

function SignalTrendChart({ signals }) {
  // Generate trend data from signals
  const now = new Date();
  const periods = [];
  
  // Create 8 time periods
  for (let i = 7; i >= 0; i--) {
    const periodEnd = new Date(now);
    periodEnd.setDate(periodEnd.getDate() - (i * 7));
    const periodStart = new Date(periodEnd);
    periodStart.setDate(periodStart.getDate() - 7);
    
    const signalsInPeriod = signals.filter(s => {
      const observed = new Date(s.first_observed);
      return observed >= periodStart && observed < periodEnd;
    });
    
    periods.push({
      total: signalsInPeriod.length,
      label: i === 0 ? 'Now' : i === 1 ? '1w' : `${i}w`
    });
  }
  
  // Calculate cumulative and confidence trend
  let cumulative = 0;
  const cumulativeData = periods.map((p, i) => {
    cumulative += p.total;
    const baseConfidence = 45;
    const growth = Math.min(50, i * 6 + cumulative * 2);
    return {
      ...p,
      cumulative,
      confidence: signals.length > 0 ? baseConfidence + growth : 0
    };
  });

  const maxConfidence = Math.max(...cumulativeData.map(d => d.confidence), 1);

  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden">
      {/* Window chrome */}
      <div className="px-5 py-3.5 border-b border-white/5 flex items-center gap-2">
        <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
        <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
        <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
        <span className="ml-4 text-[11px] font-mono text-zinc-600">Signal Strength Trend</span>
      </div>
      
      {/* Content */}
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[11px] font-mono text-zinc-500 tracking-wide uppercase mb-1">
              Pattern Confidence Over Time
            </p>
            <p className="text-2xl font-bold text-white">
              {signals.length} <span className="text-sm font-normal text-zinc-500">signals tracked</span>
            </p>
          </div>
          {signals.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-mono text-emerald-400">Growing</span>
            </div>
          )}
        </div>
        
        {/* Bar chart */}
        <div className="flex gap-2 items-end h-24 mb-2">
          {cumulativeData.map((d, i) => (
            <div key={i} className="flex-1 bg-white/5 rounded-sm overflow-hidden h-full flex flex-col justify-end relative group">
              <motion.div 
                className="bg-gradient-to-t from-blue-600/70 to-blue-400/90 rounded-sm"
                initial={{ height: 0 }}
                animate={{ height: signals.length > 0 ? `${(d.confidence / maxConfidence) * 100}%` : '0%' }}
                transition={{ duration: 0.6, delay: 0.1 + i * 0.05 }}
              />
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                <div className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 whitespace-nowrap">
                  <p className="text-[10px] font-mono text-white">{d.cumulative} total</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Labels */}
        <div className="flex justify-between text-[9px] font-mono text-zinc-600">
          {cumulativeData.map((d, i) => (
            <span key={i} className="flex-1 text-center">{d.label}</span>
          ))}
        </div>
        
        {/* Legend */}
        <div className="flex items-center gap-6 mt-4 pt-4 border-t border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono text-zinc-500">Emerging</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-400" />
            <span className="text-[10px] font-mono text-zinc-500">Confirmed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-purple-400" />
            <span className="text-[10px] font-mono text-zinc-500">Durable</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SignalDetailModal({ signal, onClose, onUpdate }) {
  const [updating, setUpdating] = useState(false);
  const category = CATEGORY_CONFIG[signal?.category] || CATEGORY_CONFIG.topic;
  const status = STATUS_CONFIG[signal?.status] || STATUS_CONFIG.emerging;
  const CategoryIcon = category.icon;
  
  if (!signal) return null;

  const handleStatusChange = async (newStatus) => {
    setUpdating(true);
    try {
      await axios.patch(`${API}/signals/${signal.id}`, { status: newStatus });
      toast.success("Signal status updated");
      onUpdate({ ...signal, status: newStatus });
    } catch (e) {
      toast.error("Failed to update signal");
    } finally {
      setUpdating(false);
    }
  };

  const handleArchive = async () => {
    if (!window.confirm("Archive this signal?")) return;
    setUpdating(true);
    try {
      await axios.delete(`${API}/signals/${signal.id}`);
      toast.success("Signal archived");
      onClose();
    } catch (e) {
      toast.error("Failed to archive signal");
    } finally {
      setUpdating(false);
    }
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
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-2 h-2 rounded-full ${status.dot}`} />
                  <span className={`text-xs font-mono ${status.text}`}>{status.label}</span>
                </div>
                <span className="text-[11px] text-zinc-500">{category.label} Signal · {signal.domain}</span>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
              <X className="w-5 h-5 text-zinc-400" />
            </button>
          </div>
          
          <h2 className="text-xl font-semibold text-white leading-relaxed">
            {signal.statement}
          </h2>
        </div>
        
        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Evidence Summary */}
          {signal.evidence_summary && (
            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <p className="text-[10px] font-mono text-zinc-500 tracking-wide uppercase mb-2">Evidence</p>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {signal.evidence_summary}
              </p>
            </div>
          )}
          
          {/* Recommendation */}
          {signal.recommendation && (
            <div className={`p-4 ${category.cardBg} rounded-xl border ${category.cardBorder}`}>
              <p className={`text-[10px] font-mono ${category.text} tracking-wide uppercase mb-2`}>Recommendation</p>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {signal.recommendation}
              </p>
            </div>
          )}
          
          {/* Stats Grid */}
          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-center">
              <p className="text-[10px] font-mono text-zinc-500 mb-1">Confidence</p>
              <p className="text-lg font-bold text-white">{Math.round(signal.confidence * 100)}%</p>
            </div>
            <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-center">
              <p className="text-[10px] font-mono text-zinc-500 mb-1">Evidence</p>
              <p className="text-lg font-bold text-white">{signal.evidence_count}x</p>
            </div>
            <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-center">
              <p className="text-[10px] font-mono text-zinc-500 mb-1">Priority</p>
              <p className={`text-lg font-bold ${signal.priority === 'high' ? 'text-red-400' : signal.priority === 'medium' ? 'text-amber-400' : 'text-zinc-400'}`}>
                {signal.priority}
              </p>
            </div>
            <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-center">
              <p className="text-[10px] font-mono text-zinc-500 mb-1">First Seen</p>
              <p className="text-sm font-medium text-white">
                {new Date(signal.first_observed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>
          
          {/* Status Actions */}
          <div>
            <p className="text-[10px] font-mono text-zinc-500 tracking-wide uppercase mb-3">Update Status</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(STATUS_CONFIG).filter(([key]) => key !== 'archived').map(([key, config]) => (
                <button
                  key={key}
                  onClick={() => handleStatusChange(key)}
                  disabled={updating || signal.status === key}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all text-xs font-medium
                    ${signal.status === key 
                      ? `${config.bg} ${config.border} ${config.text}` 
                      : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                    }
                    ${updating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                  `}
                >
                  <config.icon className="w-3.5 h-3.5" />
                  {config.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Footer */}
        <div className="p-6 border-t border-white/5 flex justify-between">
          <button 
            onClick={handleArchive} 
            disabled={updating}
            className="flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Archive className="w-4 h-4" />
            Archive
          </button>
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
      </motion.div>
    </div>
  );
}

export default function SignalsPage() {
  const [signals, setSignals] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSignal, setSelectedSignal] = useState(null);
  
  // Filters
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");

  const fetchSignals = async () => {
    try {
      let url = `${API}/signals?limit=100`;
      if (filterStatus !== "all") url += `&status=${filterStatus}`;
      if (filterCategory !== "all") url += `&category=${filterCategory}`;
      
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus, filterCategory]);

  const handleSignalUpdate = (updatedSignal) => {
    setSignals(prev => prev.map(s => s.id === updatedSignal.id ? updatedSignal : s));
    setSelectedSignal(updatedSignal);
    fetchStats();
  };

  const filteredSignals = signals.filter(s => {
    if (filterPriority !== "all" && s.priority !== filterPriority) return false;
    return true;
  });

  // Group signals by category
  const groupedSignals = filteredSignals.reduce((acc, signal) => {
    const cat = signal.category || "topic";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(signal);
    return acc;
  }, {});

  if (loading) return <LoadingSpinner text="Loading signals..." />;

  return (
    <div className="max-w-7xl space-y-8" data-testid="signals-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-mono tracking-widest uppercase text-blue-400 mb-2">
            Strategic Intelligence
          </p>
          <h1 className="text-3xl font-bold text-white mb-1" style={{ fontFamily: "Manrope, sans-serif" }}>
            Signals
          </h1>
          <p className="text-zinc-500 text-sm">
            Patterns that compound with every analysis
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
      
      {/* Signal Trend Visualization + Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Trend Chart - 3 cols */}
        <div className="lg:col-span-3">
          <SignalTrendChart signals={signals} />
        </div>
        
        {/* Status Cards - 2 cols */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-3">
          {/* Emerging */}
          <div className="p-4 bg-emerald-500/5 rounded-xl border border-emerald-500/10">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] font-mono text-emerald-400 tracking-wide">EMERGING</span>
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats?.by_status?.emerging || 0}</p>
            <p className="text-[11px] text-zinc-500">New patterns detected</p>
          </div>
          
          {/* Confirmed */}
          <div className="p-4 bg-blue-500/5 rounded-xl border border-blue-500/10">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-blue-400" />
              <span className="text-[10px] font-mono text-blue-400 tracking-wide">CONFIRMED</span>
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats?.by_status?.confirmed || 0}</p>
            <p className="text-[11px] text-zinc-500">Validated multiple times</p>
          </div>
          
          {/* Durable */}
          <div className="p-4 bg-purple-500/5 rounded-xl border border-purple-500/10">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-purple-400" />
              <span className="text-[10px] font-mono text-purple-400 tracking-wide">DURABLE</span>
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats?.by_status?.durable || 0}</p>
            <p className="text-[11px] text-zinc-500">Consistent over time</p>
          </div>
          
          {/* High Confidence */}
          <div className="p-4 bg-amber-500/5 rounded-xl border border-amber-500/10">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-amber-400" />
              <span className="text-[10px] font-mono text-amber-400 tracking-wide">HIGH CONF</span>
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats?.high_confidence || 0}</p>
            <p className="text-[11px] text-zinc-500">&gt;70% confidence</p>
          </div>
        </div>
      </div>
      
      {/* Filters */}
      <div className="flex items-center gap-4 p-4 bg-[#0A0A0A] border border-white/10 rounded-xl">
        <Filter className="w-4 h-4 text-zinc-500" />
        <span className="text-xs font-mono text-zinc-500 tracking-wide">FILTER</span>
        
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-32 h-9 bg-white/5 border-white/10 text-xs">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="emerging">Emerging</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="durable">Durable</SelectItem>
            <SelectItem value="declining">Declining</SelectItem>
          </SelectContent>
        </Select>
        
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-32 h-9 bg-white/5 border-white/10 text-xs">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
              <SelectItem key={key} value={key}>{config.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-32 h-9 bg-white/5 border-white/10 text-xs">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        
        <span className="ml-auto text-xs font-mono text-zinc-600">
          {filteredSignals.length} signal{filteredSignals.length !== 1 ? "s" : ""}
        </span>
      </div>
      
      {/* Empty State */}
      {filteredSignals.length === 0 && (
        <div className="text-center py-20 bg-[#0A0A0A] border border-white/10 rounded-2xl">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-5">
            <Sparkles className="w-7 h-7 text-blue-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No signals yet</h3>
          <p className="text-zinc-500 text-sm max-w-md mx-auto mb-6">
            Run a Signal Memory analysis to start extracting strategic signals. 
            Signals compound over time as you analyze more competitive data.
          </p>
          <Button asChild className="bg-white text-black hover:bg-zinc-200 rounded-full px-6">
            <a href="/app/signal-memory">Run Analysis</a>
          </Button>
        </div>
      )}
      
      {/* Signals Grid - Grouped by Category */}
      <motion.div 
        initial="initial"
        animate="animate"
        variants={stagger}
        className="space-y-8"
      >
        {Object.entries(groupedSignals).map(([category, categorySignals]) => {
          const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.topic;
          const CategoryIcon = config.icon;
          
          return (
            <div key={category} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${config.iconBg} border ${config.iconBorder}`}>
                  <CategoryIcon className={`w-4 h-4 ${config.text}`} />
                </div>
                <h2 className="text-lg font-semibold text-white">{config.label}</h2>
                <span className="text-xs font-mono text-zinc-600">
                  {categorySignals.length} signal{categorySignals.length !== 1 ? 's' : ''}
                </span>
              </div>
              
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {categorySignals.map((signal) => (
                  <SignalCard 
                    key={signal.id} 
                    signal={signal} 
                    onClick={setSelectedSignal}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </motion.div>
      
      {/* Signal Detail Modal */}
      {selectedSignal && (
        <SignalDetailModal
          signal={selectedSignal}
          onClose={() => setSelectedSignal(null)}
          onUpdate={handleSignalUpdate}
        />
      )}
    </div>
  );
}
