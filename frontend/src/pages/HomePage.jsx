import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Youtube, Brain, FileText, ArrowRight, AlertCircle, Play, Settings, Target, Bell, TrendingUp, Layers, Zap } from "lucide-react";

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showApiWarning, setShowApiWarning] = useState(false);
  const initialLoadComplete = useRef(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [channelsRes, memoriesRes, briefsRes, settingsRes, alertsRes] = await Promise.all([
        axios.get(`${API}/channels`),
        axios.get(`${API}/signal-memory`),
        axios.get(`${API}/briefs`),
        axios.get(`${API}/settings`),
        axios.get(`${API}/alerts/unread-count`).catch(() => ({ data: { count: 0 } }))
      ]);

      const hasKey = settingsRes.data.has_key === true;
      
      setData({
        channels: channelsRes.data.length,
        memories: memoriesRes.data.length,
        briefs: briefsRes.data.length,
        hasApiKey: hasKey,
        latestMemory: memoriesRes.data[0] || null,
        alertCount: alertsRes.data.count || 0
      });
      
      // Only show API warning after initial load is complete and key is missing
      // Use setTimeout to prevent flash during initial render
      if (!initialLoadComplete.current) {
        initialLoadComplete.current = true;
        if (!hasKey) {
          setTimeout(() => setShowApiWarning(true), 100);
        }
      } else {
        setShowApiWarning(!hasKey);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div data-testid="home-page" className="max-w-6xl">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-zinc-500">Competitive intelligence overview</p>
      </div>

      {/* API Key Warning */}
      {showApiWarning && (
        <div className="flex items-center gap-4 p-5 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-8">
          <AlertCircle className="w-6 h-6 text-amber-400 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-medium text-white">YouTube API Key Required</p>
            <p className="text-sm text-zinc-400">Add your key in Settings to start analyzing.</p>
          </div>
          <Button asChild className="bg-white text-black hover:bg-zinc-200">
            <Link to="/app/settings"><Settings className="w-4 h-4 mr-2" />Setup</Link>
          </Button>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: "Channels", value: data?.channels || 0, icon: Youtube, color: "red", link: "/app/channels" },
          { label: "Analyses", value: data?.memories || 0, icon: Brain, color: "blue", link: "/app/signal-memory" },
          { label: "Briefs", value: data?.briefs || 0, icon: FileText, color: "purple", link: "/app/briefs" },
          { label: "Alerts", value: data?.alertCount || 0, icon: Bell, color: "amber", link: "/app/alerts" }
        ].map((stat) => (
          <Link 
            key={stat.label} 
            to={stat.link}
            className="p-5 bg-white/5 border border-white/10 rounded-xl hover:border-white/20 transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <stat.icon className={`w-5 h-5 text-${stat.color}-400`} />
              <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stat.value}</p>
            <p className="text-sm text-zinc-500">{stat.label}</p>
          </Link>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-3 gap-6">
        {/* Latest Analysis - spans 2 cols */}
        <div className="col-span-2 p-6 bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/20 rounded-xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Latest Analysis</h3>
                {data?.latestMemory && (
                  <p className="text-xs text-zinc-500">{data.latestMemory.label}</p>
                )}
              </div>
            </div>
            <Button asChild variant="ghost" className="text-zinc-400 hover:text-white hover:bg-white/10">
              <Link to="/app/signal-memory">
                View all <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>
          </div>
          
          {data?.latestMemory ? (
            <div>
              {data.latestMemory.key_insights?.length > 0 && (
                <div className="space-y-2 mb-4">
                  {data.latestMemory.key_insights.slice(0, 4).map((insight, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-blue-400 mt-0.5">•</span>
                      <span className="text-zinc-300 line-clamp-1">{insight}</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-sm text-zinc-500 line-clamp-2">{data.latestMemory.summary}</p>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-zinc-500 mb-4">No analyses yet. Run your first analysis to get started.</p>
              <Button asChild className="bg-blue-500 hover:bg-blue-600 text-white">
                <Link to="/app/signal-memory">
                  <Play className="w-4 h-4 mr-2" />
                  Run Analysis
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          {/* Signal Memory */}
          <Link 
            to="/app/signal-memory"
            className="block p-5 bg-white/5 border border-white/10 rounded-xl hover:border-blue-500/30 hover:bg-blue-500/5 transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-blue-500/15 flex items-center justify-center">
                <Brain className="w-4 h-4 text-blue-400" />
              </div>
              <h3 className="font-medium text-white">Signal Memory</h3>
            </div>
            <p className="text-sm text-zinc-500 mb-3">Analyze competitor patterns</p>
            <div className="flex items-center text-sm text-blue-400">
              <Play className="w-3 h-3 mr-1.5" />
              Run Analysis
            </div>
          </Link>

          {/* Content Gaps */}
          <Link 
            to="/app/content-gaps"
            className="block p-5 bg-white/5 border border-white/10 rounded-xl hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                <Target className="w-4 h-4 text-emerald-400" />
              </div>
              <h3 className="font-medium text-white">Content Gaps</h3>
            </div>
            <p className="text-sm text-zinc-500 mb-3">Find underserved topics</p>
            <div className="flex items-center text-sm text-emerald-400">
              <ArrowRight className="w-3 h-3 mr-1.5" />
              Explore Gaps
            </div>
          </Link>

          {/* Creative Briefs */}
          <Link 
            to="/app/briefs"
            className="block p-5 bg-white/5 border border-white/10 rounded-xl hover:border-purple-500/30 hover:bg-purple-500/5 transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-purple-500/15 flex items-center justify-center">
                <FileText className="w-4 h-4 text-purple-400" />
              </div>
              <h3 className="font-medium text-white">Creative Briefs</h3>
            </div>
            <p className="text-sm text-zinc-500 mb-3">Generate video ideas</p>
            <div className="flex items-center text-sm text-purple-400">
              <Zap className="w-3 h-3 mr-1.5" />
              Create Brief
            </div>
          </Link>
        </div>
      </div>

      {/* How It Works */}
      <div className="mt-8 p-6 bg-white/5 border border-white/10 rounded-xl">
        <p className="text-xs font-mono tracking-wider uppercase text-zinc-500 mb-5">How it works</p>
        <div className="grid grid-cols-3 gap-8">
          {[
            { num: 1, icon: Layers, title: "Add Channels", desc: "Track competitor YouTube channels" },
            { num: 2, icon: Brain, title: "Run Analysis", desc: "Get insights on what's working" },
            { num: 3, icon: FileText, title: "Generate Briefs", desc: "Create video ideas from intelligence" }
          ].map((step) => (
            <div key={step.num} className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                <span className="text-blue-400 font-bold text-sm">{step.num}</span>
              </div>
              <div>
                <p className="font-medium text-white mb-1">{step.title}</p>
                <p className="text-sm text-zinc-500">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
