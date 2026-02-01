import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { API } from "@/App";
import { 
  ChevronDown, ChevronUp, TrendingUp, TrendingDown, 
  Minus, AlertTriangle, Activity, ArrowRight, Info
} from "lucide-react";
import { Button } from "@/components/ui/button";

// Status colors consistent with the app
const STATUS_COLORS = {
  emerging: { 
    bg: "bg-indigo-500/20", 
    border: "border-indigo-500/30", 
    text: "text-indigo-400",
    fill: "#818cf8"
  },
  confirmed: { 
    bg: "bg-emerald-500/20", 
    border: "border-emerald-500/30", 
    text: "text-emerald-400",
    fill: "#34d399"
  },
  durable: { 
    bg: "bg-blue-500/20", 
    border: "border-blue-500/30", 
    text: "text-blue-400",
    fill: "#60a5fa"
  },
  declining: { 
    bg: "bg-red-500/20", 
    border: "border-red-500/30", 
    text: "text-red-400",
    fill: "#f87171"
  },
  archived: { 
    bg: "bg-zinc-500/20", 
    border: "border-zinc-500/30", 
    text: "text-zinc-400",
    fill: "#71717a"
  }
};

// Mini sparkline component for signal cards
export function SignalSparkline({ history, height = 24, width = 80 }) {
  if (!history || history.length < 2) {
    return (
      <div 
        className="flex items-center justify-center text-zinc-600"
        style={{ width, height }}
      >
        <Minus className="w-3 h-3" />
      </div>
    );
  }

  // Calculate path
  const points = history.map((h, i) => ({
    x: (i / (history.length - 1)) * width,
    y: height - (h.confidence * height),
    source: h.source
  }));

  // Create SVG path
  const pathD = points.map((p, i) => 
    `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
  ).join(' ');

  // Determine trend
  const firstConf = history[0]?.confidence || 0.5;
  const lastConf = history[history.length - 1]?.confidence || 0.5;
  const trend = lastConf - firstConf;
  const trendColor = trend > 0.05 ? "#34d399" : trend < -0.05 ? "#f87171" : "#71717a";

  // Check if any points are estimated
  const hasEstimated = history.some(h => h.source === 'estimated');

  return (
    <div className="relative group" style={{ width, height }}>
      <svg width={width} height={height} className="overflow-visible">
        {/* Background grid line */}
        <line 
          x1={0} y1={height * 0.5} 
          x2={width} y2={height * 0.5} 
          stroke="rgba(255,255,255,0.05)" 
          strokeWidth={1}
        />
        
        {/* Confidence path */}
        <path
          d={pathD}
          fill="none"
          stroke={trendColor}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={hasEstimated ? "3 2" : "none"}
          className="transition-all"
        />
        
        {/* End point dot */}
        <circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r={2.5}
          fill={trendColor}
        />
      </svg>
      
      {/* Estimated indicator */}
      {hasEstimated && (
        <div className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500/50 border border-amber-500/30" 
          title="Contains estimated data" 
        />
      )}
    </div>
  );
}

// Expanded line chart for signal detail view
export function SignalConfidenceChart({ history, height = 120 }) {
  if (!history || history.length === 0) {
    return (
      <div className="flex items-center justify-center h-24 text-zinc-500 text-sm">
        No confidence history available
      </div>
    );
  }

  const width = 300;
  const padding = { top: 10, right: 10, bottom: 25, left: 35 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Calculate points
  const points = history.map((h, i) => ({
    x: padding.left + (i / Math.max(history.length - 1, 1)) * chartWidth,
    y: padding.top + chartHeight - (h.confidence * chartHeight),
    confidence: h.confidence,
    status: h.status,
    date: h.date,
    source: h.source
  }));

  // Create path
  const pathD = points.map((p, i) => 
    `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
  ).join(' ');

  // Area fill path
  const areaD = pathD + ` L ${points[points.length - 1].x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`;

  return (
    <div className="relative">
      <svg width={width} height={height} className="overflow-visible">
        {/* Y-axis labels */}
        {[0, 0.5, 1].map(val => (
          <g key={val}>
            <line
              x1={padding.left}
              y1={padding.top + chartHeight - (val * chartHeight)}
              x2={width - padding.right}
              y2={padding.top + chartHeight - (val * chartHeight)}
              stroke="rgba(255,255,255,0.05)"
              strokeWidth={1}
            />
            <text
              x={padding.left - 5}
              y={padding.top + chartHeight - (val * chartHeight) + 3}
              fill="#71717a"
              fontSize={9}
              textAnchor="end"
            >
              {Math.round(val * 100)}%
            </text>
          </g>
        ))}

        {/* Gradient fill */}
        <defs>
          <linearGradient id="confidenceGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* Area fill */}
        <path d={areaD} fill="url(#confidenceGradient)" />

        {/* Confidence line */}
        <path
          d={pathD}
          fill="none"
          stroke="#818cf8"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {points.map((p, i) => (
          <g key={i}>
            {/* Point circle */}
            <circle
              cx={p.x}
              cy={p.y}
              r={4}
              fill={p.source === 'tracked' ? '#818cf8' : 'transparent'}
              stroke="#818cf8"
              strokeWidth={2}
              strokeDasharray={p.source === 'estimated' ? '2 1' : 'none'}
              className="cursor-pointer"
            />
            
            {/* Date label (show for first, last, and every few points) */}
            {(i === 0 || i === points.length - 1 || (history.length > 5 && i === Math.floor(history.length / 2))) && (
              <text
                x={p.x}
                y={height - 5}
                fill="#71717a"
                fontSize={8}
                textAnchor="middle"
              >
                {p.date?.slice(5) || ''}
              </text>
            )}
          </g>
        ))}
      </svg>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-zinc-500">
        <div className="flex items-center gap-1">
          <div className="w-3 h-0.5 bg-indigo-400 rounded" />
          <span>Tracked</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-0.5 bg-indigo-400 rounded border-dashed" style={{ borderStyle: 'dashed' }} />
          <span>Estimated</span>
        </div>
      </div>
    </div>
  );
}

// Aggregate flow visualization
function AggregateFlowChart({ flowData, statusDistribution }) {
  const statuses = ['emerging', 'confirmed', 'durable', 'declining'];
  const total = Object.values(statusDistribution).reduce((a, b) => a + b, 0) || 1;

  // Calculate flow arrows
  const transitions = flowData.filter(f => f.type === 'transition');
  const stableData = flowData.filter(f => f.type === 'stable');

  return (
    <div className="space-y-4">
      {/* Status buckets with flow arrows */}
      <div className="flex items-center justify-between gap-2">
        {statuses.map((status, idx) => {
          const count = statusDistribution[status] || 0;
          const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
          const config = STATUS_COLORS[status];
          
          // Find transitions TO this status
          const incomingTransitions = transitions.filter(t => t.target === status);
          const outgoingTransitions = transitions.filter(t => t.source === status);
          const stableCount = stableData.find(s => s.status === status)?.count || 0;

          return (
            <div key={status} className="flex-1 relative">
              {/* Arrow to next status */}
              {idx < statuses.length - 1 && (
                <div className="absolute -right-3 top-1/2 -translate-y-1/2 z-10">
                  <ArrowRight className="w-4 h-4 text-zinc-700" />
                </div>
              )}
              
              <motion.div
                className={`p-3 rounded-xl border ${config.border} ${config.bg} text-center relative overflow-hidden`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
              >
                {/* Background glow for active states */}
                {count > 0 && (
                  <div 
                    className="absolute inset-0 opacity-20"
                    style={{ 
                      background: `radial-gradient(circle at center, ${config.fill} 0%, transparent 70%)` 
                    }}
                  />
                )}
                
                <div className={`text-2xl font-bold ${config.text} relative z-10`}>
                  {count}
                </div>
                <div className="text-[10px] text-zinc-500 capitalize relative z-10">
                  {status}
                </div>
                <div className="text-[9px] text-zinc-600 relative z-10">
                  {percentage}%
                </div>
                
                {/* Flow indicators */}
                {(incomingTransitions.length > 0 || outgoingTransitions.length > 0) && (
                  <div className="mt-2 pt-2 border-t border-white/5 relative z-10">
                    {incomingTransitions.map((t, i) => (
                      <div key={i} className="text-[8px] text-emerald-400 flex items-center justify-center gap-1">
                        <TrendingUp className="w-2 h-2" />
                        +{t.count} from {t.source}
                      </div>
                    ))}
                    {outgoingTransitions.filter(t => t.target === 'declining').map((t, i) => (
                      <div key={i} className="text-[8px] text-red-400 flex items-center justify-center gap-1">
                        <TrendingDown className="w-2 h-2" />
                        -{t.count} fading
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* Flow summary */}
      <div className="flex items-center justify-center gap-6 text-[10px] text-zinc-500">
        <div className="flex items-center gap-1">
          <TrendingUp className="w-3 h-3 text-emerald-400" />
          <span>
            {transitions.filter(t => ['confirmed', 'durable'].includes(t.target)).reduce((a, t) => a + t.count, 0)} maturing
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Minus className="w-3 h-3 text-zinc-400" />
          <span>
            {stableData.reduce((a, s) => a + s.count, 0)} stable
          </span>
        </div>
        <div className="flex items-center gap-1">
          <TrendingDown className="w-3 h-3 text-red-400" />
          <span>
            {transitions.filter(t => t.target === 'declining').reduce((a, t) => a + t.count, 0)} fading
          </span>
        </div>
      </div>
    </div>
  );
}

// Main Lifecycle Section Component
export function SignalLifecycleSection({ domain = null, channelType = null }) {
  const [isOpen, setIsOpen] = useState(true);
  const [lifecycleData, setLifecycleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchLifecycleData = async () => {
      try {
        setLoading(true);
        let queryParams = [];
        if (domain && domain !== "all") queryParams.push(`domain=${domain}`);
        if (channelType && channelType !== "all") queryParams.push(`channel_type=${channelType}`);
        const queryString = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';
        const res = await axios.get(`${API}/signals/lifecycle/data${queryString}`);
        setLifecycleData(res.data);
      } catch (e) {
        console.error("Failed to fetch lifecycle data:", e);
        setError("Failed to load lifecycle data");
      } finally {
        setLoading(false);
      }
    };

    fetchLifecycleData();
  }, [domain, channelType]);

  if (loading) {
    return (
      <div className="bg-[#0A0A0A] border border-white/10 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <Activity className="w-4 h-4 text-indigo-400 animate-pulse" />
          <span className="text-sm text-zinc-400">Loading confidence lifecycle...</span>
        </div>
      </div>
    );
  }

  if (error || !lifecycleData) {
    return null; // Silently fail - this is an enhancement feature
  }

  const { aggregate_flow, status_distribution, summary } = lifecycleData;

  return (
    <motion.div
      className="bg-gradient-to-br from-[#0A0A0A] to-[#0D0D15] border border-white/10 rounded-2xl overflow-hidden"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Header - Always visible */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-medium text-white">Signal Confidence Lifecycle</h3>
            <p className="text-xs text-zinc-500">
              {summary.total_signals} signals tracked • {summary.with_tracked_history} with live history
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Quick health indicator */}
          <div className="hidden sm:flex items-center gap-2 text-xs">
            <span className="text-emerald-400">
              {aggregate_flow.filter(f => f.type === 'transition' && ['confirmed', 'durable'].includes(f.target)).reduce((a, t) => a + t.count, 0)} ↑
            </span>
            <span className="text-red-400">
              {aggregate_flow.filter(f => f.type === 'transition' && f.target === 'declining').reduce((a, t) => a + t.count, 0)} ↓
            </span>
          </div>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-zinc-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-500" />
          )}
        </div>
      </button>

      {/* Collapsible content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4">
              {/* Divider */}
              <div className="border-t border-white/5" />

              {/* Aggregate Flow Chart */}
              <AggregateFlowChart 
                flowData={aggregate_flow} 
                statusDistribution={status_distribution}
              />

              {/* Data source indicator */}
              {summary.with_estimated_history > 0 && (
                <div className="flex items-center justify-center gap-2 p-2 bg-amber-500/5 rounded-lg border border-amber-500/10">
                  <Info className="w-3 h-3 text-amber-400" />
                  <span className="text-[10px] text-amber-400/80">
                    {summary.with_estimated_history} signals have estimated history (synthesized from observation dates)
                  </span>
                </div>
              )}

              {/* Interpretation guide */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                  <TrendingUp className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                  <div className="text-[10px] text-zinc-400">Maturing</div>
                  <div className="text-[9px] text-zinc-600">Safe to act on</div>
                </div>
                <div className="p-2 rounded-lg bg-zinc-500/5 border border-zinc-500/10">
                  <Minus className="w-4 h-4 text-zinc-400 mx-auto mb-1" />
                  <div className="text-[10px] text-zinc-400">Stable</div>
                  <div className="text-[9px] text-zinc-600">Needs more data</div>
                </div>
                <div className="p-2 rounded-lg bg-red-500/5 border border-red-500/10">
                  <TrendingDown className="w-4 h-4 text-red-400 mx-auto mb-1" />
                  <div className="text-[10px] text-zinc-400">Fading</div>
                  <div className="text-[9px] text-zinc-600">Deprioritize</div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default SignalLifecycleSection;
