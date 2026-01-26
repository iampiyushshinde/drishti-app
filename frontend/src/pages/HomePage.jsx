import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Youtube, Brain, FileText, ArrowRight, AlertCircle, Play, Settings } from "lucide-react";

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [channelsRes, memoriesRes, briefsRes, settingsRes] = await Promise.all([
        axios.get(`${API}/channels`),
        axios.get(`${API}/signal-memory`),
        axios.get(`${API}/briefs`),
        axios.get(`${API}/settings`)
      ]);

      setData({
        channels: channelsRes.data.length,
        memories: memoriesRes.data.length,
        briefs: briefsRes.data.length,
        hasApiKey: settingsRes.data.has_key,
        latestMemory: memoriesRes.data[0] || null
      });
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6" data-testid="home-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-heading font-bold">Dashboard</h1>
        <p className="text-muted-foreground">YouTube competitive intelligence</p>
      </div>

      {/* API Key Warning */}
      {!data?.hasApiKey && (
        <div className="flex items-center gap-4 p-5 rounded-xl bg-accent/10 border border-accent/30">
          <AlertCircle className="w-6 h-6 text-accent flex-shrink-0" />
          <div className="flex-1">
            <p className="font-medium">YouTube API Key Required</p>
            <p className="text-sm text-muted-foreground">Add your key in Settings to start analyzing competitor content.</p>
          </div>
          <Button asChild>
            <Link to="/settings"><Settings className="w-4 h-4 mr-2" />Setup</Link>
          </Button>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-3 gap-6">
        {/* Stats - Left Column */}
        <div className="space-y-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-4xl font-heading font-bold">{data?.channels || 0}</p>
                <p className="text-sm text-muted-foreground mt-1">Channels Tracked</p>
              </div>
              <div className="w-14 h-14 rounded-xl bg-red-500/10 flex items-center justify-center">
                <Youtube className="w-7 h-7 text-red-500" />
              </div>
            </div>
            <Button asChild variant="ghost" size="sm" className="mt-4 w-full justify-start px-0">
              <Link to="/channels">Manage channels <ArrowRight className="w-4 h-4 ml-auto" /></Link>
            </Button>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-4xl font-heading font-bold">{data?.memories || 0}</p>
                <p className="text-sm text-muted-foreground mt-1">Analyses Run</p>
              </div>
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                <Brain className="w-7 h-7 text-primary" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-4xl font-heading font-bold">{data?.briefs || 0}</p>
                <p className="text-sm text-muted-foreground mt-1">Briefs Created</p>
              </div>
              <div className="w-14 h-14 rounded-xl bg-accent/10 flex items-center justify-center">
                <FileText className="w-7 h-7 text-accent" />
              </div>
            </div>
          </Card>
        </div>

        {/* Actions - Middle Column */}
        <div className="space-y-4">
          <Card className="p-6 h-[calc(50%-8px)] flex flex-col hover:border-primary/50 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Brain className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-heading font-semibold">Signal Memory</h3>
            </div>
            <p className="text-sm text-muted-foreground flex-1">
              Analyze competitor videos. Discover what formats, hooks, and themes are working right now.
            </p>
            <Button asChild className="w-full mt-4">
              <Link to="/signal-memory">
                <Play className="w-4 h-4 mr-2" />
                Run Analysis
              </Link>
            </Button>
          </Card>

          <Card className="p-6 h-[calc(50%-8px)] flex flex-col hover:border-accent/50 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-heading font-semibold">Creative Briefs</h3>
            </div>
            <p className="text-sm text-muted-foreground flex-1">
              Generate video ideas with hooks, narratives, and competitor gaps based on your intelligence.
            </p>
            <Button asChild variant="outline" className="w-full mt-4">
              <Link to="/briefs">
                Generate Briefs
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </Card>
        </div>

        {/* Latest Analysis - Right Column */}
        <div>
          {data?.latestMemory ? (
            <Card className="p-6 h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Latest Analysis</p>
                <span className="text-xs text-primary font-medium">{data.latestMemory.label}</span>
              </div>
              
              {data.latestMemory.key_insights?.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Key Insights</p>
                  <ul className="space-y-2">
                    {data.latestMemory.key_insights.slice(0, 3).map((insight, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <span className="text-primary mt-0.5">•</span>
                        <span className="line-clamp-2">{insight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              <p className="text-sm text-muted-foreground line-clamp-4 flex-1">{data.latestMemory.summary}</p>
              
              <Button asChild variant="link" className="px-0 mt-4 justify-start">
                <Link to="/signal-memory">
                  View full report <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>
            </Card>
          ) : (
            <Card className="p-6 h-full flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                <Brain className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <h3 className="font-medium mb-2">No analyses yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Run your first Signal Memory analysis to get started.</p>
              <Button asChild>
                <Link to="/signal-memory">
                  <Play className="w-4 h-4 mr-2" />
                  Get Started
                </Link>
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
