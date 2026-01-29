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
  Users, Layers, Zap, AlertTriangle, CheckCircle2, Bookmark,
  ChevronRight, RefreshCw, BarChart3, X, Copy, ExternalLink,
  ThumbsUp, ThumbsDown, ArrowRight
} from "lucide-react";

// Signal category config with explicit Tailwind classes
const CATEGORY_CONFIG = {
  format: { 
    icon: Layers, 
    label: "Format",
    description: "Video length, style, production patterns",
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
    description: "Content subjects that resonate",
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
    description: "Title and thumbnail patterns",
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
    description: "Posting schedule patterns",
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
    description: "What viewers want and need",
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
    description: "Competitor behavior insights",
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
    label: "Opportunity",
    description: "Underserved content gaps",
    cardBg: "bg-cyan-500/5",
    cardBorder: "border-cyan-500/10",
    cardHover: "hover:border-cyan-500/30",
    iconBg: "bg-cyan-500/10",
    iconBorder: "border-cyan-500/20",
    text: "text-cyan-400",
    dot: "bg-cyan-400"
  },
};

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

function SignalCard({ signal, onClick, onSave }) {
  const category = CATEGORY_CONFIG[signal.category] || CATEGORY_CONFIG.topic;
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
      </div>
    </motion.div>
  );
}

function SignalDetailModal({ signal, onClose, onSave, onDismiss }) {
  const [copying, setCopying] = useState(false);
  const category = CATEGORY_CONFIG[signal?.category] || CATEGORY_CONFIG.topic;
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
            <span>Confidence: {Math.round(signal.confidence * 100)}%</span>
            <span>•</span>
            <span>Seen {signal.evidence_count}x in analyses</span>
            <span>•</span>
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
              {isSaved ? 'Saved to Use Later' : 'Save This Insight'}
            </Button>
            
            <Button 
              variant="outline" 
              onClick={() => onDismiss(signal)}
              className="border-white/10 text-zinc-400 hover:text-white hover:border-white/20"
            >
              <ThumbsDown className="w-4 h-4 mr-2" />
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
    <div className="p-6 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl border border-blue-500/20 mb-8">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-blue-500/20 rounded-xl">
            <Lightbulb className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">How Signals Work</h3>
            <p className="text-sm text-zinc-400 mb-4 max-w-2xl">
              Signals are patterns extracted from your competitive analyses. Each time you run Signal Memory, 
              the AI identifies what's working in your competitors' content and surfaces actionable insights.
            </p>
            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-400" />
                <span className="text-zinc-300"><strong>Act Now</strong> = High impact, do this</span>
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
        <button onClick={onDismiss} className="text-zinc-500 hover:text-white">
          <X className="w-5 h-5" />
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
      if (filterCategory !== "all") url += `&category=${filterCategory}`;
      // Don't filter by status on server - we'll filter saved locally
      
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
  }, [filterCategory]);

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
      toast.success("Dismissed - won't show again");
      fetchStats();
    } catch (e) {
      toast.error("Failed to dismiss");
    }
  };

  // Apply filters
  let filteredSignals = signals.filter(s => s.status !== 'archived');
  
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
            Actionable insights from your competitive analyses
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
      {showGuide && signals.length > 0 && (
        <QuickStartGuide onDismiss={() => setShowGuide(false)} />
      )}
      
      {/* Stats Bar */}
      <div className="flex items-center gap-4 p-4 bg-[#0A0A0A] border border-white/10 rounded-xl">
        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-white">{filteredSignals.length}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Total</p>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <div className="text-center">
            <p className="text-2xl font-bold text-red-400">{highPriority.length}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Act Now</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-amber-400">{mediumPriority.length}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Consider</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-zinc-400">{lowPriority.length}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Monitor</p>
          </div>
        </div>
        
        <div className="ml-auto flex items-center gap-3">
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
          
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-36 h-9 bg-white/5 border-white/10 text-xs">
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
              <SelectItem value="high">Act Now</SelectItem>
              <SelectItem value="medium">Consider</SelectItem>
              <SelectItem value="low">Monitor</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {/* Empty State */}
      {filteredSignals.length === 0 && (
        <div className="text-center py-16 bg-[#0A0A0A] border border-white/10 rounded-2xl">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-5">
            <Sparkles className="w-7 h-7 text-blue-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">
            {showSavedOnly ? "No saved signals yet" : "No signals yet"}
          </h3>
          <p className="text-zinc-500 text-sm max-w-md mx-auto mb-6">
            {showSavedOnly 
              ? "Save signals you want to act on later by clicking the Save button on any insight."
              : "Run a Signal Memory analysis to extract actionable insights from your competitors' content."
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
              <span className="text-xs text-zinc-500">
                High-impact patterns to implement
              </span>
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
              <span className="text-xs text-zinc-500">
                Worth testing in your content
              </span>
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
              <span className="text-xs text-zinc-500">
                Keep an eye on these trends
              </span>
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
