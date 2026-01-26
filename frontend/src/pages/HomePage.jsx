import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card } from "@/components/ui/card";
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
    <div data-testid="home-page">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-heading font-bold">Dashboard</h1>
        <p className="text-muted-foreground">YouTube competitive intelligence</p>
      </div>

      {/* API Key Warning */}
      {!data?.hasApiKey && (
        <div className="flex items-center gap-4 p-5 rounded-xl bg-accent/10 border border-accent/30 mb-8">
          <AlertCircle className="w-6 h-6 text-accent flex-shrink-0" />
          <div className="flex-1">
            <p className="font-medium">YouTube API Key Required</p>
            <p className="text-sm text-muted-foreground">Add your key in Settings to start analyzing.</p>
          </div>
          <Button asChild>
            <Link to="/settings"><Settings className="w-4 h-4 mr-2" />Setup</Link>
          </Button>
        </div>
      )}

      {/* Main Content - 3 column grid */}
      <div className="grid grid-cols-3 gap-5">
        {/* Quick Tips - How it works (top left, spans 2 cols) */}
        <Card className="p-6 col-span-2 bg-secondary/30">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">How it works</p>
          <div className="grid grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-primary font-bold text-sm">1</span>
              </div>
              <div>
                <p className="font-medium text-sm">Add Channels</p>
                <p className="text-xs text-muted-foreground">Track competitor YouTube channels</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-primary font-bold text-sm">2</span>
              </div>
              <div>
                <p className="font-medium text-sm">Run Analysis</p>
                <p className="text-xs text-muted-foreground">Get insights on what's working</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-primary font-bold text-sm">3</span>
              </div>
              <div>
                <p className="font-medium text-sm">Generate Briefs</p>
                <p className="text-xs text-muted-foreground">Create video ideas from intelligence</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Latest Analysis (top right, spans 2 rows) */}
        {data?.latestMemory ? (
          <Card className="p-6 row-span-2">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Latest Analysis</p>
              <span className="text-xs text-primary font-medium">{data.latestMemory.label}</span>
            </div>
            
            {data.latestMemory.key_insights?.length > 0 && (
              <div className="mb-5">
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
            
            <p className="text-sm text-muted-foreground line-clamp-4">{data.latestMemory.summary}</p>
            
            <Button asChild variant="link" className="px-0 mt-4">
              <Link to="/signal-memory">
                View full report <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </Card>
        ) : (
          <Card className="p-6 row-span-2 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center mb-4">
              <Brain className="w-7 h-7 text-muted-foreground/50" />
            </div>
            <h3 className="font-medium mb-1">No analyses yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Run your first analysis to get started.</p>
            <Button asChild size="sm">
              <Link to="/signal-memory">
                <Play className="w-3 h-3 mr-1.5" />
                Get Started
              </Link>
            </Button>
          </Card>
        )}

        {/* Signal Memory */}
        <Card className="p-6 hover:border-primary/50 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-heading font-semibold">Signal Memory</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-5">
            Analyze competitor videos. Find what formats, hooks, and themes are working.
          </p>
          <Button asChild className="w-full">
            <Link to="/signal-memory">
              <Play className="w-4 h-4 mr-2" />
              Run Analysis
            </Link>
          </Button>
        </Card>

        {/* Creative Briefs */}
        <Card className="p-6 hover:border-accent/50 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-accent" />
            </div>
            <h3 className="font-heading font-semibold">Creative Briefs</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-5">
            Generate video ideas with hooks, narratives, and competitor gaps.
          </p>
          {/* Generate Briefs button - always accent colored */}
          <Button asChild className="w-full bg-accent text-accent-foreground hover:bg-accent/80">
            <Link to="/briefs">
              Generate Briefs
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </Card>
      </div>

      {/* Stats Row - at bottom */}
      <div className="grid grid-cols-3 gap-5 mt-6">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-4xl font-heading font-bold">{data?.channels || 0}</p>
              <p className="text-sm text-muted-foreground mt-1">Channels</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center">
              <Youtube className="w-6 h-6 text-red-500" />
            </div>
          </div>
          <Button asChild variant="link" size="sm" className="px-0 mt-3">
            <Link to="/channels">Manage <ArrowRight className="w-3 h-3 ml-1" /></Link>
          </Button>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-4xl font-heading font-bold">{data?.memories || 0}</p>
              <p className="text-sm text-muted-foreground mt-1">Analyses</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Brain className="w-6 h-6 text-primary" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-4xl font-heading font-bold">{data?.briefs || 0}</p>
              <p className="text-sm text-muted-foreground mt-1">Briefs</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
              <FileText className="w-6 h-6 text-accent" />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
