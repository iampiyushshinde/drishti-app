import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Youtube, Brain, FileText, ArrowRight, AlertCircle, Settings } from "lucide-react";

export default function HomePage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasApiKey, setHasApiKey] = useState(false);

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

      setStats({
        channels: channelsRes.data.length,
        memories: memoriesRes.data.length,
        briefs: briefsRes.data.length,
        latestMemory: memoriesRes.data[0] || null,
        latestBriefs: briefsRes.data.slice(0, 3)
      });
      setHasApiKey(settingsRes.data.has_key);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  return (
    <div className="space-y-8 animate-stagger" data-testid="home-page">
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>YouTube Competitive Research & Creative Brief Agent</p>
      </div>

      {!hasApiKey && (
        <Card className="border-accent bg-accent/10">
          <CardContent className="flex items-center gap-4 p-4">
            <AlertCircle className="w-5 h-5 text-accent" />
            <div className="flex-1">
              <p className="font-medium text-foreground">YouTube API Key Required</p>
              <p className="text-sm text-muted-foreground">Add your API key in Settings to start analyzing competitor content.</p>
            </div>
            <Button asChild variant="outline" data-testid="setup-api-key-btn">
              <Link to="/settings">
                <Settings className="w-4 h-4 mr-2" />
                Setup
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="card-interactive" data-testid="channels-stat-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tracked Channels</CardTitle>
            <Youtube className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="stat-big text-foreground">{stats?.channels || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Fintech competitors</p>
            <Button variant="link" className="p-0 h-auto mt-2" asChild>
              <Link to="/channels" data-testid="view-channels-link">
                Manage channels <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="card-interactive" data-testid="memories-stat-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Signal Memories</CardTitle>
            <Brain className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="stat-big text-foreground">{stats?.memories || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Intelligence reports</p>
            <Button variant="link" className="p-0 h-auto mt-2" asChild>
              <Link to="/signal-memory" data-testid="view-memories-link">
                Run analysis <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="card-interactive" data-testid="briefs-stat-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Creative Briefs</CardTitle>
            <FileText className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="stat-big text-foreground">{stats?.briefs || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Ready-to-execute ideas</p>
            <Button variant="link" className="p-0 h-auto mt-2" asChild>
              <Link to="/briefs" data-testid="view-briefs-link">
                Generate briefs <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card data-testid="signal-memory-action-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              Signal Memory Mode
            </CardTitle>
            <CardDescription>
              Run monthly intelligence analysis on competitor content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Analyzes performance patterns, hook evolution, audience signals, and competitive positioning.
            </p>
            <Button asChild data-testid="run-signal-memory-btn">
              <Link to="/signal-memory">
                Run Analysis <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card data-testid="brief-generation-action-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-accent" />
              Brief Generation Mode
            </CardTitle>
            <CardDescription>
              Generate actionable creative briefs from intelligence
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Creates ready-to-execute video briefs with hooks, formats, and differentiation strategies.
            </p>
            <Button variant="outline" asChild data-testid="generate-briefs-btn">
              <Link to="/briefs">
                Generate Briefs <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Latest Intelligence */}
      {stats?.latestMemory && (
        <Card data-testid="latest-memory-card">
          <CardHeader>
            <CardTitle>Latest Intelligence</CardTitle>
            <CardDescription>
              Analysis from {new Date(stats.latestMemory.analysis_date).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="report-content">
              <p className="text-muted-foreground leading-relaxed">
                {stats.latestMemory.summary?.substring(0, 500)}
                {stats.latestMemory.summary?.length > 500 && "..."}
              </p>
            </div>
            <Button variant="link" className="p-0 mt-4" asChild>
              <Link to="/signal-memory" data-testid="view-full-report-link">
                View full report <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Latest Briefs */}
      {stats?.latestBriefs?.length > 0 && (
        <Card data-testid="latest-briefs-card">
          <CardHeader>
            <CardTitle>Recent Briefs</CardTitle>
            <CardDescription>Latest creative brief suggestions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.latestBriefs.map((brief) => (
                <div
                  key={brief.id}
                  className="flex items-start justify-between p-4 rounded-md bg-secondary/50 border border-border"
                  data-testid={`brief-preview-${brief.id}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-foreground">{brief.topic}</h4>
                      <Badge variant={brief.format_type === "short" ? "outline" : "default"} className="text-xs">
                        {brief.format_type}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{brief.hook_suggestion}</p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="link" className="p-0 mt-4" asChild>
              <Link to="/briefs" data-testid="view-all-briefs-link">
                View all briefs <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
