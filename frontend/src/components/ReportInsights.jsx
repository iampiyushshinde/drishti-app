import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis } from "recharts";
import { BarChart3, PieChartIcon, TrendingUp, Users, Zap } from "lucide-react";

const fmt = (n) => n >= 1e6 ? (n/1e6).toFixed(1)+'M' : n >= 1e3 ? (n/1e3).toFixed(0)+'K' : n;

const COLORS = {
  short: '#a855f7',  // Purple
  mid: '#3b82f6',    // Blue
  long: '#22c55e',   // Green
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border rounded-lg p-2 shadow-lg text-xs">
        <p className="font-medium mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color || '#888' }}>
            {p.name}: {typeof p.value === 'number' ? fmt(p.value) : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const ScatterTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-card border rounded-lg p-2 shadow-lg text-xs max-w-[200px]">
        <p className="font-medium mb-1 line-clamp-2">{data.title}</p>
        <p className="text-muted-foreground">Views: {fmt(data.views)}</p>
        <p className="text-muted-foreground">Engagement: {data.engagement.toFixed(2)}%</p>
      </div>
    );
  }
  return null;
};

export default function ReportInsights({ videos }) {
  const insights = useMemo(() => {
    if (!videos || videos.length === 0) return null;

    // 1. Views Distribution - bucket videos by view ranges
    const viewBuckets = [
      { range: '0-10K', min: 0, max: 10000, count: 0 },
      { range: '10K-50K', min: 10000, max: 50000, count: 0 },
      { range: '50K-100K', min: 50000, max: 100000, count: 0 },
      { range: '100K-500K', min: 100000, max: 500000, count: 0 },
      { range: '500K-1M', min: 500000, max: 1000000, count: 0 },
      { range: '1M+', min: 1000000, max: Infinity, count: 0 },
    ];
    
    videos.forEach(v => {
      const views = v.view_count || 0;
      const bucket = viewBuckets.find(b => views >= b.min && views < b.max);
      if (bucket) bucket.count++;
    });

    // 2. Format Breakdown
    const formatCounts = { short: 0, mid: 0, long: 0 };
    videos.forEach(v => {
      const dur = v.duration_seconds || 0;
      if (dur <= 180) formatCounts.short++;
      else if (dur < 600) formatCounts.mid++;
      else formatCounts.long++;
    });
    
    const formatData = [
      { name: 'Shorts (≤3m)', value: formatCounts.short, color: COLORS.short },
      { name: 'Mid (3-10m)', value: formatCounts.mid, color: COLORS.mid },
      { name: 'Long (10m+)', value: formatCounts.long, color: COLORS.long },
    ].filter(f => f.value > 0);
    
    // Check if single format (all videos same type)
    const isSingleFormat = formatData.length === 1;
    const dominantFormat = isSingleFormat ? (formatCounts.short > 0 ? 'short' : formatCounts.mid > 0 ? 'mid' : 'long') : null;
    
    // 2b. Duration Spread (for single-format reports)
    let durationSpread = [];
    if (isSingleFormat) {
      if (dominantFormat === 'short') {
        // Shorts: 0-1m, 1-2m, 2-3m
        const buckets = [
          { range: '0-1m', min: 0, max: 60, count: 0 },
          { range: '1-2m', min: 60, max: 120, count: 0 },
          { range: '2-3m', min: 120, max: 180, count: 0 },
        ];
        videos.forEach(v => {
          const dur = v.duration_seconds || 0;
          const b = buckets.find(b => dur >= b.min && dur < b.max);
          if (b) b.count++;
        });
        durationSpread = buckets.filter(b => b.count > 0);
      } else if (dominantFormat === 'mid') {
        // Mid: 3-5m, 5-7m, 7-10m
        const buckets = [
          { range: '3-5m', min: 180, max: 300, count: 0 },
          { range: '5-7m', min: 300, max: 420, count: 0 },
          { range: '7-10m', min: 420, max: 600, count: 0 },
        ];
        videos.forEach(v => {
          const dur = v.duration_seconds || 0;
          const b = buckets.find(b => dur >= b.min && dur < b.max);
          if (b) b.count++;
        });
        durationSpread = buckets.filter(b => b.count > 0);
      } else {
        // Long: 10-15m, 15-20m, 20-30m, 30m+
        const buckets = [
          { range: '10-15m', min: 600, max: 900, count: 0 },
          { range: '15-20m', min: 900, max: 1200, count: 0 },
          { range: '20-30m', min: 1200, max: 1800, count: 0 },
          { range: '30m+', min: 1800, max: Infinity, count: 0 },
        ];
        videos.forEach(v => {
          const dur = v.duration_seconds || 0;
          const b = buckets.find(b => dur >= b.min && dur < b.max);
          if (b) b.count++;
        });
        durationSpread = buckets.filter(b => b.count > 0);
      }
    }

    // 3. Velocity by Format (avg views/day by format)
    const now = new Date();
    const velocityByFormat = { short: [], mid: [], long: [] };
    videos.forEach(v => {
      const dur = v.duration_seconds || 0;
      const format = dur <= 180 ? 'short' : dur < 600 ? 'mid' : 'long';
      
      try {
        const pubDate = new Date(v.published_at);
        const daysOld = Math.max(1, Math.floor((now - pubDate) / (1000 * 60 * 60 * 24)));
        const vpd = (v.view_count || 0) / daysOld;
        velocityByFormat[format].push(vpd);
      } catch (e) {
        // Skip invalid dates
      }
    });

    const velocityData = [
      { 
        format: 'Shorts', 
        velocity: Math.round(velocityByFormat.short.reduce((a, b) => a + b, 0) / Math.max(velocityByFormat.short.length, 1)),
        fill: COLORS.short
      },
      { 
        format: 'Mid', 
        velocity: Math.round(velocityByFormat.mid.reduce((a, b) => a + b, 0) / Math.max(velocityByFormat.mid.length, 1)),
        fill: COLORS.mid
      },
      { 
        format: 'Long', 
        velocity: Math.round(velocityByFormat.long.reduce((a, b) => a + b, 0) / Math.max(velocityByFormat.long.length, 1)),
        fill: COLORS.long
      },
    ].filter(f => f.velocity > 0);

    // 4. Top Channels
    const channelViews = {};
    videos.forEach(v => {
      const ch = v.channel_name || 'Unknown';
      channelViews[ch] = (channelViews[ch] || 0) + (v.view_count || 0);
    });
    
    const topChannels = Object.entries(channelViews)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, views]) => ({ name: name.length > 15 ? name.slice(0, 15) + '...' : name, views }));

    // 5. Engagement vs Views scatter
    const scatterData = videos.slice(0, 20).map(v => ({
      views: v.view_count || 0,
      engagement: ((v.like_count || 0) + (v.comment_count || 0)) / Math.max(v.view_count, 1) * 100,
      title: v.title?.slice(0, 30) + '...',
    }));

    return {
      viewBuckets: viewBuckets.filter(b => b.count > 0),
      formatData,
      velocityData,
      topChannels,
      scatterData,
      totalVideos: videos.length,
      avgViews: Math.round(videos.reduce((a, v) => a + (v.view_count || 0), 0) / videos.length),
      isSingleFormat,
      dominantFormat,
      durationSpread,
    };
  }, [videos]);

  if (!insights) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>No video data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="report-insights">
      {/* Header Stats */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold">Report Insights</h3>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>{insights.totalVideos} videos</span>
          <span>Avg: {fmt(insights.avgViews)} views</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Views Distribution */}
        <div className="p-4 rounded-lg bg-secondary/30 border">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-3.5 h-3.5 text-muted-foreground" />
            <p className="text-[10px] font-medium text-muted-foreground uppercase">Views Distribution</p>
          </div>
          <div className="h-[140px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.viewBuckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="range" tick={{ fontSize: 9, fill: '#888' }} />
                <YAxis tick={{ fontSize: 9, fill: '#888' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Videos" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Format Breakdown OR Duration Spread */}
        {insights.isSingleFormat ? (
          // Duration Spread for single-format reports
          <div className="p-4 rounded-lg bg-secondary/30 border">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-3.5 h-3.5 text-muted-foreground" />
              <p className="text-[10px] font-medium text-muted-foreground uppercase">Duration Spread</p>
              <span className="text-[9px] text-muted-foreground">
                ({insights.dominantFormat === 'short' ? 'Shorts' : insights.dominantFormat === 'mid' ? 'Mid-form' : 'Long-form'})
              </span>
            </div>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights.durationSpread}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="range" tick={{ fontSize: 9, fill: '#888' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#888' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar 
                    dataKey="count" 
                    fill={insights.dominantFormat === 'short' ? COLORS.short : insights.dominantFormat === 'mid' ? COLORS.mid : COLORS.long} 
                    radius={[4, 4, 0, 0]} 
                    name="Videos" 
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          // Format Breakdown for mixed-format reports
          <div className="p-4 rounded-lg bg-secondary/30 border">
            <div className="flex items-center gap-2 mb-3">
              <PieChartIcon className="w-3.5 h-3.5 text-muted-foreground" />
              <p className="text-[10px] font-medium text-muted-foreground uppercase">Format Breakdown</p>
            </div>
            <div className="h-[140px] flex items-center">
              <div className="w-1/2 h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={insights.formatData}
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={50}
                      dataKey="value"
                    >
                      {insights.formatData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-1/2 space-y-2">
                {insights.formatData.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: f.color }} />
                    <span className="text-muted-foreground">{f.name}</span>
                    <span className="font-medium ml-auto">{f.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Velocity by Format - only show for mixed format reports */}
        {!insights.isSingleFormat && (
          <div className="p-4 rounded-lg bg-secondary/30 border">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-3.5 h-3.5 text-muted-foreground" />
              <p className="text-[10px] font-medium text-muted-foreground uppercase">Velocity by Format</p>
              <span className="text-[9px] text-muted-foreground">(views/day)</span>
            </div>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights.velocityData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis type="number" tick={{ fontSize: 9, fill: '#888' }} tickFormatter={fmt} />
                  <YAxis type="category" dataKey="format" tick={{ fontSize: 10, fill: '#888' }} width={50} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="velocity" radius={[0, 4, 4, 0]} name="Views/Day">
                    {insights.velocityData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[9px] text-muted-foreground mt-1">Higher = faster viral pickup</p>
          </div>
        )}

        {/* Top Channels */}
        <div className="p-4 rounded-lg bg-secondary/30 border">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-3.5 h-3.5 text-muted-foreground" />
            <p className="text-[10px] font-medium text-muted-foreground uppercase">Top Channels</p>
          </div>
          <div className="h-[140px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.topChannels} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis type="number" tick={{ fontSize: 9, fill: '#888' }} tickFormatter={fmt} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#888' }} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="views" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Total Views" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Engagement vs Views Scatter - Full Width */}
      <div className="p-4 rounded-lg bg-secondary/30 border">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
          <p className="text-[10px] font-medium text-muted-foreground uppercase">Engagement vs Views</p>
          <span className="text-[9px] text-muted-foreground">(find high-engagement gems)</span>
        </div>
        <div className="h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis type="number" dataKey="views" name="Views" tick={{ fontSize: 9, fill: '#888' }} tickFormatter={fmt} />
              <YAxis type="number" dataKey="engagement" name="Engagement %" tick={{ fontSize: 9, fill: '#888' }} tickFormatter={(v) => `${v.toFixed(1)}%`} />
              <ZAxis range={[50, 50]} />
              <Tooltip 
                cursor={{ strokeDasharray: '3 3' }}
                content={ScatterTooltip}
              />
              <Scatter data={insights.scatterData} fill="#22c55e" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className="text-[9px] text-muted-foreground mt-1">Top-right = high views + high engagement (viral potential)</p>
      </div>
    </div>
  );
}
