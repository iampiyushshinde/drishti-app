import { useEffect, useState } from "react";
import axios from "axios";
import { API } from "@/App";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area } from "recharts";
import { TrendingUp, BarChart3, Hash, Loader2 } from "lucide-react";

const fmt = (n) => n >= 1e6 ? (n/1e6).toFixed(1)+'M' : n >= 1e3 ? (n/1e3).toFixed(0)+'K' : n;

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border rounded-lg p-2 shadow-lg text-xs">
        <p className="font-medium mb-1">Analysis {label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>
            {p.name}: {typeof p.value === 'number' ? (p.name.includes('%') || p.name.includes('Engagement') ? `${p.value}%` : fmt(p.value)) : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function TrendCharts() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrends();
  }, []);

  const fetchTrends = async () => {
    try {
      const res = await axios.get(`${API}/analytics/trends`);
      setData(res.data);
    } catch (e) {
      console.error("Failed to fetch trends");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!data?.has_data) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>Run at least 2 analyses to see trends</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="trend-charts">
      {/* Header */}
      <div className="flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold">Performance Trends</h3>
        <span className="text-xs text-muted-foreground">(across {data.analysis_count} reports)</span>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Avg Views Over Time */}
        <div className="p-4 rounded-lg bg-secondary/30 border">
          <p className="text-[10px] font-medium text-muted-foreground uppercase mb-3">Avg Views Per Video</p>
          <div className="h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend_data}>
                <defs>
                  <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#888' }} />
                <YAxis tick={{ fontSize: 10, fill: '#888' }} tickFormatter={fmt} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="avg_views" stroke="#3b82f6" fill="url(#viewsGradient)" strokeWidth={2} name="Avg Views" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Format Trends */}
        <div className="p-4 rounded-lg bg-secondary/30 border">
          <p className="text-[10px] font-medium text-muted-foreground uppercase mb-3">Format Distribution</p>
          <div className="h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.format_trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#888' }} />
                <YAxis tick={{ fontSize: 10, fill: '#888' }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                <Bar dataKey="shorts" stackId="a" fill="#a855f7" name="Shorts" />
                <Bar dataKey="mid" stackId="a" fill="#3b82f6" name="Mid" />
                <Bar dataKey="long" stackId="a" fill="#22c55e" name="Long" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Engagement Trend */}
        <div className="p-4 rounded-lg bg-secondary/30 border">
          <p className="text-[10px] font-medium text-muted-foreground uppercase mb-3">Avg Engagement Rate</p>
          <div className="h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.trend_data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#888' }} />
                <YAxis tick={{ fontSize: 10, fill: '#888' }} tickFormatter={(v) => `${v}%`} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="avg_engagement" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b', r: 3 }} name="Engagement %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Velocity Score (Half-life proxy) */}
        <div className="p-4 rounded-lg bg-secondary/30 border">
          <div className="flex items-center gap-2 mb-3">
            <p className="text-[10px] font-medium text-muted-foreground uppercase">Velocity Score</p>
            <span className="text-[9px] text-muted-foreground">(Half-life proxy)</span>
          </div>
          <div className="h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend_data}>
                <defs>
                  <linearGradient id="velocityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#888' }} />
                <YAxis tick={{ fontSize: 10, fill: '#888' }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="velocity_score" stroke="#22c55e" fill="url(#velocityGradient)" strokeWidth={2} name="Velocity" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[9px] text-muted-foreground mt-2">Higher = more evergreen content</p>
        </div>
      </div>

      {/* Top Hooks */}
      {data.top_hooks?.length > 0 && (
        <div className="p-4 rounded-lg bg-secondary/30 border">
          <div className="flex items-center gap-2 mb-3">
            <Hash className="w-4 h-4 text-muted-foreground" />
            <p className="text-[10px] font-medium text-muted-foreground uppercase">Trending Hook Patterns</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.top_hooks.map((h, i) => (
              <div key={i} className="flex items-center gap-1.5 px-2 py-1 bg-primary/10 border border-primary/20 rounded text-xs">
                <span>{h.hook}</span>
                <span className="text-[10px] text-primary font-medium">×{h.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
