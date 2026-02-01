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

  // Helper to render bullet points - handles both array and string formats
  const renderBullets = (content, maxItems = 5) => {
    if (!content) return <li className="flex items-start gap-2"><span className="text-blue-400 mt-0.5">•</span><span>N/A</span></li>;
    
    // If already an array, render directly
    if (Array.isArray(content)) {
      return content.slice(0, maxItems).map((point, i) => (
        <li key={i} className="flex items-start gap-2">
          <span className="text-blue-400 mt-0.5">•</span>
          <span>{point}</span>
        </li>
      ));
    }
    
    // If string, try to split by newlines or bullet patterns
    if (typeof content === 'string') {
      // Split by newlines, bullet points (•, -, *), or numbered lists
      const lines = content
        .split(/[\n\r]+|(?:^|\s)[•\-\*]\s|(?:^|\s)\d+[\.\)]\s/)
        .map(line => line.trim())
        .filter(line => line.length > 0 && line !== 'N/A' && line !== 'Analysis unavailable');
      
      // If we got multiple lines, render as list
      if (lines.length > 1) {
        return lines.slice(0, maxItems).map((point, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="text-blue-400 mt-0.5">•</span>
            <span>{point}</span>
          </li>
        ));
      }
      
      // Single item or couldn't split
      return (
        <li className="flex items-start gap-2">
          <span className="text-blue-400 mt-0.5">•</span>
          <span>{content}</span>
        </li>
      );
    }
    
    // Fallback
    return (
      <li className="flex items-start gap-2">
        <span className="text-blue-400 mt-0.5">•</span>
        <span>N/A</span>
      </li>
    );
  };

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

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" data-testid="video-deep-dive-modal">
      <div className="bg-[#0A0A0A] rounded-2xl border border-white/10 shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-white/10 bg-white/5">
          <div className="flex gap-4 flex-1">
            <div className="relative w-48 aspect-video rounded-lg overflow-hidden bg-white/5 shrink-0">
              <img src={video.thumbnail_url} alt="" className="w-full h-full object-cover" />
              <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1.5 rounded">
                {Math.floor(video.duration_seconds/60)}:{(video.duration_seconds%60).toString().padStart(2,'0')}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold text-lg text-white line-clamp-2">{video.title}</h2>
              <p className="text-sm text-zinc-500 mt-1">{video.channel_name}</p>
              <div className="flex items-center gap-4 mt-2 text-xs text-zinc-500">
                <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{fmt(video.view_count)}</span>
                <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3" />{fmt(video.like_count)}</span>
                <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{fmt(video.comment_count)}</span>
              </div>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-zinc-500 hover:text-white hover:bg-white/10"><X className="w-4 h-4" /></Button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto max-h-[calc(90vh-140px)]">
          {!analysis && !loading && (
            <div className="text-center py-12">
              <Zap className="w-12 h-12 mx-auto mb-4 text-blue-400/50" />
              <p className="text-zinc-500 mb-4">Get AI-powered analysis of why this video performed well</p>
              <Button onClick={loadAnalysis} className="bg-blue-500 hover:bg-blue-600 text-white">
                <Lightbulb className="w-4 h-4 mr-2" />
                Analyze Video
              </Button>
            </div>
          )}

          {loading && (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-blue-400 mb-4" />
              <p className="text-zinc-500">Analyzing transcript, comments, and performance...</p>
              <p className="text-xs text-zinc-600 mt-2">This may take 15-30 seconds</p>
            </div>
          )}

          {analysis && (
            <div className="space-y-6">
              {/* Metrics Row */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-2xl font-bold text-white">{fmt(analysis.metrics.views)}</p>
                  <p className="text-[10px] text-zinc-500 uppercase">Views</p>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-2xl font-bold text-white">{analysis.metrics.engagement_rate}%</p>
                  <p className="text-[10px] text-zinc-500 uppercase">Engagement</p>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-2xl font-bold text-white">{fmt(analysis.metrics.views_per_day)}</p>
                  <p className="text-[10px] text-zinc-500 uppercase">Views/Day</p>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-2xl font-bold text-white">{analysis.metrics.days_live}</p>
                  <p className="text-[10px] text-zinc-500 uppercase">Days Live</p>
                </div>
              </div>

              {/* Why It Worked - Main Section */}
              <div className="p-5 rounded-xl bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/20">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="w-5 h-5 text-blue-400" />
                  <h3 className="font-semibold text-blue-400">Why This Video Worked</h3>
                </div>
                
                <div className="space-y-4">
                  {/* Hook Analysis */}
                  <div>
                    <p className="text-[10px] font-mono tracking-wider text-blue-400 uppercase mb-2">Hook Analysis</p>
                    <ul className="space-y-1.5 text-sm text-zinc-300">
                      {renderBullets(analysis.why_it_worked?.hook_analysis)}
                    </ul>
                  </div>
                  
                  {/* Format Fit */}
                  <div>
                    <p className="text-[10px] font-mono tracking-wider text-blue-400 uppercase mb-2">Format Fit</p>
                    <ul className="space-y-1.5 text-sm text-zinc-300">
                      {renderBullets(analysis.why_it_worked?.format_fit)}
                    </ul>
                  </div>
                  
                  {/* Timing & Audience in 2 columns */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-mono tracking-wider text-blue-400 uppercase mb-2">Timing Factor</p>
                      <ul className="space-y-1.5 text-sm text-zinc-300">
                        {renderBullets(analysis.why_it_worked?.timing_factor)}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono tracking-wider text-blue-400 uppercase mb-2">Audience Signals</p>
                      <ul className="space-y-1.5 text-sm text-zinc-300">
                        {renderBullets(analysis.why_it_worked?.audience_signals)}
                      </ul>
                    </div>
                  </div>
                </div>

                {analysis.why_it_worked?.key_success_factors?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-blue-500/10">
                    <p className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">Key Success Factors</p>
                    <div className="flex flex-wrap gap-2">
                      {analysis.why_it_worked.key_success_factors.map((f, i) => (
                        <Badge key={i} className="text-xs bg-white/10 text-zinc-300 border-0">{f}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.why_it_worked?.replication_tips?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-blue-500/10">
                    <p className="text-[10px] font-mono tracking-wider text-blue-400 uppercase mb-2">How to Replicate</p>
                    <ul className="space-y-1.5">
                      {analysis.why_it_worked.replication_tips.map((tip, i) => (
                        <li key={i} className="text-sm flex items-start gap-2 text-zinc-300">
                          <span className="text-blue-400">→</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Transcript Summary */}
              <div className="p-5 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-zinc-500" />
                  <h3 className="font-semibold text-sm text-white">Transcript Summary</h3>
                </div>
                <p className="text-sm text-zinc-400 whitespace-pre-line">{analysis.transcript_summary}</p>
              </div>

              {/* Comment Analysis */}
              <div className="p-5 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-zinc-500" />
                  <h3 className="font-semibold text-sm text-white">Comment Analysis</h3>
                  {analysis.comment_analysis?.sentiment && (
                    <Badge className="text-[10px] bg-white/10 text-zinc-400 border-0">
                      {analysis.comment_analysis.sentiment}
                    </Badge>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  {analysis.comment_analysis?.themes?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">Themes</p>
                      <ul className="space-y-1">
                        {analysis.comment_analysis.themes.map((t, i) => (
                          <li key={i} className="text-sm text-zinc-400">• {t}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {analysis.comment_analysis?.top_questions?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">Top Questions</p>
                      <ul className="space-y-1">
                        {analysis.comment_analysis.top_questions.map((q, i) => (
                          <li key={i} className="text-sm text-zinc-400">• {q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {analysis.comment_analysis?.audience_wants_more?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <p className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">Audience Wants More</p>
                    <div className="flex flex-wrap gap-2">
                      {analysis.comment_analysis.audience_wants_more.map((item, i) => (
                        <Badge key={i} className="text-xs bg-white/10 text-zinc-300 border-0">{item}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Watch Video Button */}
              <div className="flex justify-center pt-2">
                <Button asChild variant="outline" className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white">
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
