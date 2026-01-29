import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { 
  Sparkles, Filter, TrendingUp, Target, Lightbulb, Clock,
  Users, Layers, Zap, AlertTriangle, CheckCircle2, Archive,
  ChevronRight, RefreshCw, BarChart3, X
} from "lucide-react";

// Signal category icons and colors
const CATEGORY_CONFIG = {
  format: { icon: Layers, color: "text-blue-400 bg-blue-500/10 border-blue-500/30", label: "Format" },
  topic: { icon: Target, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30", label: "Topic" },
  hook: { icon: Zap, color: "text-amber-400 bg-amber-500/10 border-amber-500/30", label: "Hook" },
  timing: { icon: Clock, color: "text-purple-400 bg-purple-500/10 border-purple-500/30", label: "Timing" },
  audience: { icon: Users, color: "text-pink-400 bg-pink-500/10 border-pink-500/30", label: "Audience" },
  competitive: { icon: BarChart3, color: "text-orange-400 bg-orange-500/10 border-orange-500/30", label: "Competitive" },
  gap: { icon: Lightbulb, color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30", label: "Gap" },
};

const STATUS_CONFIG = {
  emerging: { icon: Sparkles, color: "text-amber-400", bgColor: "bg-amber-500/10", label: "Emerging" },
  confirmed: { icon: CheckCircle2, color: "text-green-400", bgColor: "bg-green-500/10", label: "Confirmed" },
  durable: { icon: TrendingUp, color: "text-blue-400", bgColor: "bg-blue-500/10", label: "Durable" },
  declining: { icon: AlertTriangle, color: "text-red-400", bgColor: "bg-red-500/10", label: "Declining" },
  archived: { icon: Archive, color: "text-zinc-400", bgColor: "bg-zinc-500/10", label: "Archived" },
};

const PRIORITY_COLORS = {
  high: "text-red-400 border-red-500/30",
  medium: "text-amber-400 border-amber-500/30",
  low: "text-zinc-400 border-zinc-500/30",
};

function SignalCard({ signal, onClick }) {
  const category = CATEGORY_CONFIG[signal.category] || CATEGORY_CONFIG.topic;
  const status = STATUS_CONFIG[signal.status] || STATUS_CONFIG.emerging;
  const CategoryIcon = category.icon;
  const StatusIcon = status.icon;

  return (
    <div 
      className={`p-4 rounded-xl border bg-white/5 hover:bg-white/8 transition-all cursor-pointer group ${category.color}`}
      onClick={() => onClick(signal)}
      data-testid={`signal-card-${signal.id}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${category.color}`}>
            <CategoryIcon className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium text-zinc-400">{category.label}</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={`text-[10px] ${PRIORITY_COLORS[signal.priority]}`}>
            {signal.priority}
          </Badge>
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${status.bgColor} ${status.color}`}>
            <StatusIcon className="w-3 h-3" />
            <span>{status.label}</span>
          </div>
        </div>
      </div>
      
      <p className="text-white font-medium text-sm leading-relaxed mb-3 line-clamp-2">
        {signal.statement}
      </p>
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs text-zinc-500">
          <span>Confidence: {Math.round(signal.confidence * 100)}%</span>
          <span>Evidence: {signal.evidence_count}x</span>
        </div>
        <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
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
    if (!confirm("Archive this signal?")) return;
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
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div 
        className="bg-[#0a0a0a] border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${category.color}`}>
                <CategoryIcon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-zinc-500">{category.label} Signal</span>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className={`text-xs ${PRIORITY_COLORS[signal.priority]}`}>
                    {signal.priority} priority
                  </Badge>
                  <Badge variant="outline" className="text-xs text-zinc-400 border-zinc-500/30">
                    {signal.domain} / {signal.channel_type}
                  </Badge>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
              <X className="w-5 h-5 text-zinc-400" />
            </button>
          </div>
          
          <h2 className="text-xl font-semibold text-white leading-relaxed">
            {signal.statement}
          </h2>
        </div>
        
        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Evidence Summary */}
          {signal.evidence_summary && (
            <div>
              <h3 className="text-sm font-medium text-zinc-400 mb-2">Evidence</h3>
              <p className="text-zinc-300 text-sm leading-relaxed bg-white/5 p-4 rounded-xl border border-white/5">
                {signal.evidence_summary}
              </p>
            </div>
          )}
          
          {/* Recommendation */}
          {signal.recommendation && (
            <div>
              <h3 className="text-sm font-medium text-zinc-400 mb-2">Recommendation</h3>
              <p className="text-emerald-400 text-sm leading-relaxed bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20">
                {signal.recommendation}
              </p>
            </div>
          )}
          
          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <p className="text-xs text-zinc-500 mb-1">Status</p>
              <div className={`flex items-center gap-2 ${status.color}`}>
                <status.icon className="w-4 h-4" />
                <span className="font-medium">{status.label}</span>
              </div>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <p className="text-xs text-zinc-500 mb-1">Confidence</p>
              <p className="text-white font-semibold">{Math.round(signal.confidence * 100)}%</p>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <p className="text-xs text-zinc-500 mb-1">Evidence Count</p>
              <p className="text-white font-semibold">{signal.evidence_count}x observed</p>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <p className="text-xs text-zinc-500 mb-1">First Observed</p>
              <p className="text-white font-semibold text-sm">
                {new Date(signal.first_observed).toLocaleDateString()}
              </p>
            </div>
          </div>
          
          {/* Status Actions */}
          <div>
            <h3 className="text-sm font-medium text-zinc-400 mb-3">Change Status</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                <Button
                  key={key}
                  variant={signal.status === key ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => handleStatusChange(key)}
                  disabled={updating || signal.status === key}
                  className={signal.status === key ? config.bgColor : ""}
                >
                  <config.icon className="w-3 h-3 mr-1" />
                  {config.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Footer */}
        <div className="p-6 border-t border-white/10 flex justify-between">
          <Button variant="destructive" size="sm" onClick={handleArchive} disabled={updating}>
            <Archive className="w-4 h-4 mr-2" />
            Archive Signal
          </Button>
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
      </div>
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

  // Group signals by category for display
  const groupedSignals = filteredSignals.reduce((acc, signal) => {
    const cat = signal.category || "topic";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(signal);
    return acc;
  }, {});

  if (loading) return <LoadingSpinner text="Loading signals..." />;

  return (
    <div className="space-y-6" data-testid="signals-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Sparkles className="w-7 h-7 text-blue-400" />
            Strategic Signals
          </h1>
          <p className="text-zinc-400 mt-1">
            Compounding insights from your competitive intelligence
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => { fetchSignals(); fetchStats(); }}
          data-testid="refresh-signals-btn"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>
      
      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <p className="text-xs text-zinc-500 mb-1">Total Signals</p>
            <p className="text-2xl font-bold text-white">{stats.total}</p>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
            <p className="text-xs text-amber-400 mb-1">Emerging</p>
            <p className="text-2xl font-bold text-amber-400">{stats.by_status?.emerging || 0}</p>
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
            <p className="text-xs text-green-400 mb-1">Confirmed</p>
            <p className="text-2xl font-bold text-green-400">{stats.by_status?.confirmed || 0}</p>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
            <p className="text-xs text-blue-400 mb-1">Durable</p>
            <p className="text-2xl font-bold text-blue-400">{stats.by_status?.durable || 0}</p>
          </div>
          <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
            <p className="text-xs text-purple-400 mb-1">High Confidence</p>
            <p className="text-2xl font-bold text-purple-400">{stats.high_confidence || 0}</p>
          </div>
        </div>
      )}
      
      {/* Filters */}
      <div className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl">
        <Filter className="w-4 h-4 text-zinc-500" />
        <span className="text-sm text-zinc-400">Filter:</span>
        
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36 bg-white/5 border-white/10">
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
          <SelectTrigger className="w-36 bg-white/5 border-white/10">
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
          <SelectTrigger className="w-36 bg-white/5 border-white/10">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        
        <span className="ml-auto text-sm text-zinc-500">
          {filteredSignals.length} signal{filteredSignals.length !== 1 ? "s" : ""}
        </span>
      </div>
      
      {/* Empty State */}
      {filteredSignals.length === 0 && (
        <div className="text-center py-16 bg-white/5 border border-white/10 rounded-2xl">
          <Sparkles className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-zinc-400 mb-2">No signals yet</h3>
          <p className="text-zinc-500 text-sm max-w-md mx-auto">
            Run a Signal Memory analysis to start extracting strategic signals. 
            Signals compound over time as you analyze more competitive data.
          </p>
        </div>
      )}
      
      {/* Signals Grid - Grouped by Category */}
      {Object.entries(groupedSignals).map(([category, categorySignals]) => {
        const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.topic;
        const CategoryIcon = config.icon;
        
        return (
          <div key={category} className="space-y-4">
            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-lg ${config.color}`}>
                <CategoryIcon className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-semibold text-white">{config.label}</h2>
              <Badge variant="outline" className="text-xs text-zinc-400 border-zinc-500/30">
                {categorySignals.length}
              </Badge>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {categorySignals.map(signal => (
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
