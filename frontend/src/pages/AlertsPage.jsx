import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { 
  Bell, RefreshCw, Loader2, ExternalLink, X, TrendingUp, 
  Zap, RotateCcw, BarChart3, TrendingDown, MessageCircle,
  Clock, CheckCheck, Filter
} from "lucide-react";

const ALERT_ICONS = {
  viral_spike: TrendingUp,
  breakout_video: Zap,
  format_shift: RotateCcw,
  ramp_up: BarChart3,
  performance_dip: TrendingDown,
  engagement_anomaly: MessageCircle
};

const ALERT_COLORS = {
  viral_spike: "text-red-400 bg-red-500/10 border-red-500/30",
  breakout_video: "text-amber-400 bg-amber-500/10 border-amber-500/30",
  format_shift: "text-blue-400 bg-blue-500/10 border-blue-500/30",
  ramp_up: "text-green-400 bg-green-500/10 border-green-500/30",
  performance_dip: "text-purple-400 bg-purple-500/10 border-purple-500/30",
  engagement_anomaly: "text-pink-400 bg-pink-500/10 border-pink-500/30"
};

const ALERT_LABELS = {
  viral_spike: "Viral Spike",
  breakout_video: "Breakout Video",
  format_shift: "Format Shift",
  ramp_up: "Ramp Up",
  performance_dip: "Performance Dip",
  engagement_anomaly: "Engagement Anomaly"
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState(null);
  
  // Filters
  const [filterType, setFilterType] = useState("all");
  const [filterSeverity, setFilterSeverity] = useState("all");
  const [filterChannel, setFilterChannel] = useState("all");

  useEffect(() => {
    fetchAlerts();
    fetchLastCheck();
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await axios.get(`${API}/alerts`);
      setAlerts(res.data);
    } catch (e) {
      console.error("Failed to fetch alerts");
    } finally {
      setLoading(false);
    }
  };

  const fetchLastCheck = async () => {
    try {
      const res = await axios.get(`${API}/alerts/check-status`);
      setLastCheck(res.data.last_check);
    } catch (e) {
      console.error("Failed to fetch last check");
    }
  };

  const runCheck = async () => {
    setChecking(true);
    try {
      await axios.post(`${API}/alerts/check-now`);
      toast.success("Alert check started. This may take a minute...");
      
      // Poll for completion
      setTimeout(async () => {
        await fetchAlerts();
        await fetchLastCheck();
        setChecking(false);
        toast.success("Alert check complete!");
      }, 30000);
    } catch (e) {
      toast.error("Failed to start check");
      setChecking(false);
    }
  };

  const dismissAlert = async (alertId) => {
    try {
      await axios.post(`${API}/alerts/${alertId}/dismiss`);
      setAlerts(alerts.filter(a => a.id !== alertId));
      toast.success("Alert dismissed");
      window.dispatchEvent(new Event('alertsChanged'));
    } catch (e) {
      toast.error("Failed to dismiss");
    }
  };

  const markAsRead = async (alertId) => {
    try {
      await axios.post(`${API}/alerts/${alertId}/read`);
      setAlerts(alerts.map(a => a.id === alertId ? {...a, is_read: true} : a));
      window.dispatchEvent(new Event('alertsChanged'));
    } catch (e) {
      console.error("Failed to mark as read");
    }
  };

  const formatTimeAgo = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHrs / 24);
    
    if (diffHrs < 1) return "Just now";
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (loading) return <LoadingSpinner />;

  // Get unique channels for filter
  const uniqueChannels = [...new Set(alerts.map(a => a.channel_name))];

  // Apply filters
  const filteredAlerts = alerts.filter(alert => {
    if (filterType !== "all" && alert.alert_type !== filterType) return false;
    if (filterSeverity !== "all" && alert.severity !== filterSeverity) return false;
    if (filterChannel !== "all" && alert.channel_name !== filterChannel) return false;
    return true;
  });

  const unreadAlerts = filteredAlerts.filter(a => !a.is_read);
  const readAlerts = filteredAlerts.filter(a => a.is_read);

  // Stats from all alerts (not filtered)
  const highPriority = alerts.filter(a => a.severity === "high" && !a.is_read);
  const mediumPriority = alerts.filter(a => a.severity === "medium" && !a.is_read);

  const hasActiveFilters = filterType !== "all" || filterSeverity !== "all" || filterChannel !== "all";

  return (
    <div className="max-w-4xl mx-auto" data-testid="alerts-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Bell className="w-6 h-6" />
            Competitor Alerts
          </h1>
          <p className="text-zinc-500 text-sm">
            {lastCheck ? `Last checked: ${formatTimeAgo(lastCheck)}` : "Never checked"}
          </p>
        </div>
        <Button onClick={runCheck} disabled={checking} className="bg-blue-500 hover:bg-blue-600 text-white">
          {checking ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          {checking ? "Checking..." : "Check Now"}
        </Button>
      </div>

      {/* Filters */}
      {alerts.length > 0 && (
        <div className="flex items-center gap-3 mb-6 p-4 rounded-xl bg-white/5 border border-white/10">
          <Filter className="w-4 h-4 text-zinc-500" />
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[160px] h-9 text-sm bg-transparent border-white/10 text-zinc-300">
              <SelectValue placeholder="Alert Type" />
            </SelectTrigger>
            <SelectContent className="bg-[#0A0A0A] border-white/10">
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="viral_spike">Viral Spike</SelectItem>
              <SelectItem value="breakout_video">Breakout Video</SelectItem>
              <SelectItem value="engagement_anomaly">Engagement Anomaly</SelectItem>
              <SelectItem value="format_shift">Format Shift</SelectItem>
              <SelectItem value="ramp_up">Ramp Up</SelectItem>
              <SelectItem value="performance_dip">Performance Dip</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={filterSeverity} onValueChange={setFilterSeverity}>
            <SelectTrigger className="w-[120px] h-9 text-sm bg-transparent border-white/10 text-zinc-300">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent className="bg-[#0A0A0A] border-white/10">
              <SelectItem value="all">All Severity</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={filterChannel} onValueChange={setFilterChannel}>
            <SelectTrigger className="w-[160px] h-9 text-sm bg-transparent border-white/10 text-zinc-300">
              <SelectValue placeholder="Channel" />
            </SelectTrigger>
            <SelectContent className="bg-[#0A0A0A] border-white/10">
              <SelectItem value="all">All Channels</SelectItem>
              {uniqueChannels.map(ch => (
                <SelectItem key={ch} value={ch}>{ch}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {hasActiveFilters && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-9 text-xs text-zinc-500 hover:text-white hover:bg-white/5"
              onClick={() => { setFilterType("all"); setFilterSeverity("all"); setFilterChannel("all"); }}
            >
              Clear
            </Button>
          )}
          
          <span className="ml-auto text-xs text-zinc-500">
            {filteredAlerts.length} of {alerts.length} alerts
          </span>
        </div>
      )}

      {/* Alert Stats */}
      {alerts.length > 0 && !hasActiveFilters && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="p-5 rounded-xl bg-gradient-to-br from-red-500/10 to-transparent border border-red-500/20">
            <p className="text-3xl font-bold text-red-400">{highPriority.length}</p>
            <p className="text-xs text-zinc-500">High Priority</p>
          </div>
          <div className="p-5 rounded-xl bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20">
            <p className="text-3xl font-bold text-amber-400">{mediumPriority.length}</p>
            <p className="text-xs text-zinc-500">Medium Priority</p>
          </div>
          <div className="p-5 rounded-xl bg-white/5 border border-white/10">
            <p className="text-3xl font-bold text-white">{alerts.length}</p>
            <p className="text-xs text-zinc-500">Total Alerts</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {alerts.length === 0 && (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10">
            <Bell className="w-8 h-8 text-zinc-600" />
          </div>
          <h3 className="font-medium text-white mb-2">No alerts yet</h3>
          <p className="text-sm text-zinc-500 mb-4">
            Run a check to scan your competitors for notable changes
          </p>
          <Button onClick={runCheck} disabled={checking} className="bg-blue-500 hover:bg-blue-600 text-white">
            {checking ? "Checking..." : "Run First Check"}
          </Button>
        </div>
      )}

      {/* No results after filter */}
      {alerts.length > 0 && filteredAlerts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-zinc-500">No alerts match your filters</p>
          <Button 
            variant="link" 
            className="text-blue-400"
            onClick={() => { setFilterType("all"); setFilterSeverity("all"); setFilterChannel("all"); }}
          >
            Clear filters
          </Button>
        </div>
      )}

      {/* Unread Alerts */}
      {unreadAlerts.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="font-medium text-white">New Alerts</h2>
            <Badge className="text-xs bg-red-500 text-white border-0">{unreadAlerts.length}</Badge>
          </div>
          <div className="space-y-3">
            {unreadAlerts.map(alert => {
              const Icon = ALERT_ICONS[alert.alert_type] || Bell;
              const colorClass = ALERT_COLORS[alert.alert_type] || "bg-white/5";
              
              return (
                <div 
                  key={alert.id}
                  className={`p-5 rounded-xl border ${colorClass} relative`}
                  onClick={() => markAsRead(alert.id)}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm text-white">{alert.channel_name}</span>
                        <span className="text-xs text-zinc-600">•</span>
                        <span className="text-xs text-zinc-500">{ALERT_LABELS[alert.alert_type]}</span>
                        <Badge className={`text-[10px] ml-auto border-0 ${alert.severity === "high" ? "bg-red-500/20 text-red-400" : "bg-white/10 text-zinc-400"}`}>
                          {alert.severity}
                        </Badge>
                      </div>
                      <h3 className="font-medium text-sm text-zinc-200">{alert.title}</h3>
                      <p className="text-sm text-zinc-500 mt-1">{alert.description}</p>
                      
                      {alert.video_id && (
                        <a 
                          href={`https://youtube.com/watch?v=${alert.video_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-blue-400 mt-2 hover:underline"
                          onClick={e => e.stopPropagation()}
                        >
                          Watch video <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      
                      <div className="flex items-center gap-1 text-xs text-zinc-600 mt-2">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(alert.created_at)}
                      </div>
                    </div>
                    
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="shrink-0 h-8 w-8 text-zinc-500 hover:text-white hover:bg-white/10"
                      onClick={(e) => { e.stopPropagation(); dismissAlert(alert.id); }}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Read Alerts */}
      {readAlerts.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <CheckCheck className="w-4 h-4 text-zinc-500" />
            <h2 className="font-medium text-zinc-500">Previously Viewed</h2>
          </div>
          <div className="space-y-2 opacity-60">
            {readAlerts.slice(0, 10).map(alert => {
              const Icon = ALERT_ICONS[alert.alert_type] || Bell;
              
              return (
                <div 
                  key={alert.id}
                  className="p-4 rounded-xl border border-white/10 bg-white/5 flex items-center gap-3"
                >
                  <Icon className="w-4 h-4 text-zinc-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate text-zinc-400">
                      <span className="font-medium text-zinc-300">{alert.channel_name}</span>
                      <span className="text-zinc-500"> — {alert.title}</span>
                    </p>
                  </div>
                  <span className="text-xs text-zinc-600 shrink-0">{formatTimeAgo(alert.created_at)}</span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6 shrink-0 text-zinc-600 hover:text-white hover:bg-white/10"
                    onClick={() => dismissAlert(alert.id)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
