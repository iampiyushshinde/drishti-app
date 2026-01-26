import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Youtube, Brain, FileText, ArrowRight, AlertCircle, Settings, Eye, Play } from "lucide-react";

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
        latestMemory: memoriesRes.data[0] || null,
        topVideos: memoriesRes.data[0]?.top_videos?.slice(0, 4) || []
      });
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatViews = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
    return num;
  };

  if (loading) return <LoadingSpinner text="Loading..." />;

  return (
    <div className="space-y-6" data-testid="home-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-heading font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm">YouTube competitive intelligence</p>
      </div>

      {/* API Key Warning */}
      {!data?.hasApiKey && (
        <Card className="border-accent bg-accent/5">
          <CardContent className="flex items-center gap-4 p-4">
            <AlertCircle className="w-5 h-5 text-accent flex-shrink-0" />
            <div className="flex-1">
              <p className="font-medium">YouTube API Key Required</p>
              <p className="text-sm text-muted-foreground">Add your key in Settings to start analyzing.</p>
            </div>
            <Button asChild size="sm" data-testid="setup-btn">
              <Link to="/settings">Setup</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-heading font-bold">{data?.channels || 0}</p>
                <p className="text-xs text-muted-foreground">Channels</p>
              </div>
              <Youtube className="w-8 h-8 text-muted-foreground/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-heading font-bold">{data?.memories || 0}</p>
                <p className="text-xs text-muted-foreground">Analyses</p>
              </div>
              <Brain className="w-8 h-8 text-muted-foreground/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-heading font-bold">{data?.briefs || 0}</p>
                <p className="text-xs text-muted-foreground">Briefs</p>
              </div>
              <FileText className="w-8 h-8 text-muted-foreground/30" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="hover:border-primary/50 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="w-4 h-4 text-primary" />
              Signal Memory
            </CardTitle>
            <CardDescription>Analyze competitor content</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Identify what's working: formats, hooks, themes, and audience signals.
            </p>
            <Button asChild data-testid="run-analysis-btn">
              <Link to="/signal-memory">
                <Play className="w-4 h-4 mr-2" />
                Run Analysis
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/50 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-4 h-4 text-accent" />
              Creative Briefs
            </CardTitle>
            <CardDescription>Generate video ideas</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Get actionable briefs with hooks, narratives, and competitor gaps.
            </p>
            <Button asChild variant="outline" data-testid="generate-briefs-btn">
              <Link to="/briefs">
                Generate Briefs
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Top Performing Videos */}
      {data?.topVideos?.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Top Performing Videos</CardTitle>
              <Button asChild variant="link" size="sm" className="text-xs">
                <Link to="/signal-memory">View All</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {data.topVideos.map((video) => (
                <a
                  key={video.video_id}
                  href={`https://youtube.com/watch?v=${video.video_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block"
                  data-testid={`top-video-${video.video_id}`}
                >
                  <div className="relative aspect-video rounded-md overflow-hidden bg-secondary">
                    <img 
                      src={video.thumbnail_url} 
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <p className="text-xs font-medium line-clamp-2 mt-2 group-hover:text-primary transition-colors">
                    {video.title}
                  </p>
                  <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground">
                    <Eye className="w-3 h-3" />
                    {formatViews(video.view_count)}
                    <span className="mx-1">•</span>
                    {video.channel_name}
                  </div>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Latest Summary */}
      {data?.latestMemory?.summary && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Latest Intelligence</CardTitle>
              <Badge variant="outline" className="text-xs">
                {new Date(data.latestMemory.analysis_date).toLocaleDateString()}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground line-clamp-4">
              {data.latestMemory.summary}
            </p>
            <Button asChild variant="link" size="sm" className="px-0 mt-2">
              <Link to="/signal-memory">
                Read full report <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
