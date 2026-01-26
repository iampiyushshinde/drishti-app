import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Youtube, Brain, FileText, ArrowRight, AlertCircle, Play } from "lucide-react";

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
    <div className="max-w-4xl mx-auto space-y-6" data-testid="home-page">
      {/* Header */}
      <div>
        <h1 className="text-xl font-heading font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm">YouTube competitive intelligence</p>
      </div>

      {/* API Key Warning */}
      {!data?.hasApiKey && (
        <div className="flex items-center gap-4 p-4 rounded-lg bg-accent/10 border border-accent/30">
          <AlertCircle className="w-5 h-5 text-accent flex-shrink-0" />
          <div className="flex-1">
            <p className="font-medium text-sm">YouTube API Key Required</p>
            <p className="text-xs text-muted-foreground">Add your key in Settings to start analyzing.</p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/settings">Setup</Link>
          </Button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-2xl font-heading font-bold">{data?.channels || 0}</p>
              <p className="text-xs text-muted-foreground">Channels</p>
            </div>
            <Youtube className="w-6 h-6 text-muted-foreground/30" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-2xl font-heading font-bold">{data?.memories || 0}</p>
              <p className="text-xs text-muted-foreground">Analyses</p>
            </div>
            <Brain className="w-6 h-6 text-muted-foreground/30" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-2xl font-heading font-bold">{data?.briefs || 0}</p>
              <p className="text-xs text-muted-foreground">Briefs</p>
            </div>
            <FileText className="w-6 h-6 text-muted-foreground/30" />
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="hover:border-primary/50 transition-colors">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="w-4 h-4 text-primary" />
              <h3 className="font-medium">Signal Memory</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Analyze competitor videos. Find what's working.
            </p>
            <Button asChild size="sm">
              <Link to="/signal-memory">
                <Play className="w-3 h-3 mr-1.5" />
                Run Analysis
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-colors">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-accent" />
              <h3 className="font-medium">Creative Briefs</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Generate video ideas from your intelligence.
            </p>
            <Button asChild size="sm" variant="outline">
              <Link to="/briefs">
                Generate
                <ArrowRight className="w-3 h-3 ml-1.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Latest Analysis Summary */}
      {data?.latestMemory && (
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground">LATEST ANALYSIS</p>
              <p className="text-xs text-muted-foreground">{data.latestMemory.label}</p>
            </div>
            <p className="text-sm text-muted-foreground line-clamp-3">{data.latestMemory.summary}</p>
            <Button asChild variant="link" size="sm" className="px-0 mt-2">
              <Link to="/signal-memory">
                View details <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
