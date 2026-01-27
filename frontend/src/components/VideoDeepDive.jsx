import { useState } from "react";
import axios from "axios";
import { API } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { X, Loader2, ExternalLink, ThumbsUp, MessageSquare, Eye, Clock, TrendingUp, Lightbulb, Users, Target, Zap } from "lucide-react";

export default function VideoDeepDive({ video, onClose }) {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const loadAnalysis = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API}/video/deep-dive`, {
        video_id: video.video_id,
        title: video.title,
        channel_name: video.channel_name,
        view_count: video.view_count,
        like_count: video.like_count,
        comment_count: video.comment_count,
        duration_seconds: video.duration_seconds,
        published_at: video.published_at
      });
      setAnalysis(res.data);
    } catch (e) {
      toast.error("Failed to load analysis");
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n) => n >= 1e6 ? (n/1e6).toFixed(1)+'M' : n >= 1e3 ? (n/1e3).toFixed(0)+'K' : n;

  const renderBullets = (content) => {
    if (!content) return <li className="text-sm text-muted-foreground">N/A</li>;
    
    // If it's already an array, render directly
    if (Array.isArray(content)) {
      return content.map((point, i) => (
        <li key={i} className="flex items-start gap-2">
          <span className="text-primary mt-0.5">•</span>
          <span>{point}</span>
        </li>
      ));
    }
    
    // If it's a string, split and render
    return content.split(/[.!?]+/).filter(s => s.trim()).slice(0, 4).map((point, i) => (
      <li key={i} className="flex items-start gap-2">
        <span className="text-primary mt-0.5">•</span>
        <span>{point.trim()}</span>
      </li>
    ));
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" data-testid="video-deep-dive-modal">
      <div className="bg-card rounded-xl border shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-4 border-b bg-secondary/30">
          <div className="flex gap-4 flex-1">
            <div className="relative w-48 aspect-video rounded overflow-hidden bg-secondary shrink-0">
              <img src={video.thumbnail_url} alt="" className="w-full h-full object-cover" />
              <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1.5 rounded">
                {Math.floor(video.duration_seconds/60)}:{(video.duration_seconds%60).toString().padStart(2,'0')}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-heading font-bold text-lg line-clamp-2">{video.title}</h2>
              <p className="text-sm text-muted-foreground mt-1">{video.channel_name}</p>
              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{fmt(video.view_count)}</span>
                <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3" />{fmt(video.like_count)}</span>
                <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{fmt(video.comment_count)}</span>
              </div>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-140px)]">
          {!analysis && !loading && (
            <div className="text-center py-12">
              <Zap className="w-12 h-12 mx-auto mb-4 text-primary/50" />
              <p className="text-muted-foreground mb-4">Get AI-powered analysis of why this video performed well</p>
              <Button onClick={loadAnalysis}>
                <Lightbulb className="w-4 h-4 mr-2" />
                Analyze Video
              </Button>
            </div>
          )}

          {loading && (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Analyzing transcript, comments, and performance...</p>
              <p className="text-xs text-muted-foreground mt-2">This may take 15-30 seconds</p>
            </div>
          )}

          {analysis && (
            <div className="space-y-6">
              {/* Metrics Row */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-secondary/50 text-center">
                  <p className="text-2xl font-bold">{fmt(analysis.metrics.views)}</p>
                  <p className="text-[10px] text-muted-foreground uppercase">Views</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50 text-center">
                  <p className="text-2xl font-bold">{analysis.metrics.engagement_rate}%</p>
                  <p className="text-[10px] text-muted-foreground uppercase">Engagement</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50 text-center">
                  <p className="text-2xl font-bold">{fmt(analysis.metrics.views_per_day)}</p>
                  <p className="text-[10px] text-muted-foreground uppercase">Views/Day</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50 text-center">
                  <p className="text-2xl font-bold">{analysis.metrics.days_live}</p>
                  <p className="text-[10px] text-muted-foreground uppercase">Days Live</p>
                </div>
              </div>

              {/* Why It Worked - Main Section */}
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold text-primary">Why This Video Worked</h3>
                </div>
                
                <div className="space-y-4">
                  {/* Hook Analysis */}
                  <div>
                    <p className="text-[10px] font-medium text-primary uppercase mb-2">Hook Analysis</p>
                    <ul className="space-y-1.5 text-sm">
                      {(analysis.why_it_worked?.hook_analysis || 'N/A').split(/[.!?]+/).filter(s => s.trim()).slice(0, 4).map((point, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-primary mt-0.5">•</span>
                          <span>{point.trim()}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  {/* Format Fit */}
                  <div>
                    <p className="text-[10px] font-medium text-primary uppercase mb-2">Format Fit</p>
                    <ul className="space-y-1.5 text-sm">
                      {(analysis.why_it_worked?.format_fit || 'N/A').split(/[.!?]+/).filter(s => s.trim()).slice(0, 3).map((point, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-primary mt-0.5">•</span>
                          <span>{point.trim()}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  {/* Timing & Audience in 2 columns */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-medium text-primary uppercase mb-2">Timing Factor</p>
                      <ul className="space-y-1.5 text-sm">
                        {(analysis.why_it_worked?.timing_factor || 'N/A').split(/[.!?]+/).filter(s => s.trim()).slice(0, 2).map((point, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-primary mt-0.5">•</span>
                            <span>{point.trim()}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-primary uppercase mb-2">Audience Signals</p>
                      <ul className="space-y-1.5 text-sm">
                        {(analysis.why_it_worked?.audience_signals || 'N/A').split(/[.!?]+/).filter(s => s.trim()).slice(0, 2).map((point, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-primary mt-0.5">•</span>
                            <span>{point.trim()}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {analysis.why_it_worked?.key_success_factors?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-primary/10">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase mb-2">Key Success Factors</p>
                    <div className="flex flex-wrap gap-2">
                      {analysis.why_it_worked.key_success_factors.map((f, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">{f}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.why_it_worked?.replication_tips?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-primary/10">
                    <p className="text-[10px] font-medium text-primary uppercase mb-2">How to Replicate</p>
                    <ul className="space-y-1.5">
                      {analysis.why_it_worked.replication_tips.map((tip, i) => (
                        <li key={i} className="text-sm flex items-start gap-2">
                          <span className="text-primary">→</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Transcript Summary */}
              <div className="p-4 rounded-lg bg-secondary/30 border">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-semibold text-sm">Transcript Summary</h3>
                </div>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{analysis.transcript_summary}</p>
              </div>

              {/* Comment Analysis */}
              <div className="p-4 rounded-lg bg-secondary/30 border">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-semibold text-sm">Comment Analysis</h3>
                  {analysis.comment_analysis?.sentiment && (
                    <Badge variant="outline" className="text-[10px]">
                      {analysis.comment_analysis.sentiment}
                    </Badge>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  {analysis.comment_analysis?.themes?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-medium text-muted-foreground uppercase mb-2">Themes</p>
                      <ul className="space-y-1">
                        {analysis.comment_analysis.themes.map((t, i) => (
                          <li key={i} className="text-sm text-muted-foreground">• {t}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {analysis.comment_analysis?.top_questions?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-medium text-muted-foreground uppercase mb-2">Top Questions</p>
                      <ul className="space-y-1">
                        {analysis.comment_analysis.top_questions.map((q, i) => (
                          <li key={i} className="text-sm text-muted-foreground">• {q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {analysis.comment_analysis?.audience_wants_more?.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-border">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase mb-2">Audience Wants More</p>
                    <div className="flex flex-wrap gap-2">
                      {analysis.comment_analysis.audience_wants_more.map((item, i) => (
                        <Badge key={i} variant="outline" className="text-xs">{item}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Watch Video Button */}
              <div className="flex justify-center pt-2">
                <Button asChild variant="outline">
                  <a href={`https://youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Watch on YouTube
                  </a>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
