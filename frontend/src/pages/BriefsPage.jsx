import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, Trash2, Loader2, Download, Copy, Clock, Brain } from "lucide-react";

export default function BriefsPage() {
  const [briefs, setBriefs] = useState([]);
  const [latestMemory, setLatestMemory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedBrief, setSelectedBrief] = useState(null);
  const [config, setConfig] = useState({ category_focus: "", num_briefs: 3, format_preference: "both" });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [b, m] = await Promise.all([axios.get(`${API}/briefs`), axios.get(`${API}/signal-memory`)]);
      setBriefs(b.data);
      if (m.data.length > 0) setLatestMemory(m.data[0]);
      if (b.data.length > 0) setSelectedBrief(b.data[0]);
    } catch (e) { toast.error("Failed to load"); }
    finally { setLoading(false); }
  };

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await axios.post(`${API}/briefs/generate`, {
        num_briefs: config.num_briefs,
        format_preference: config.format_preference === "both" ? null : config.format_preference,
        category_focus: config.category_focus || null
      });
      setBriefs([...res.data, ...briefs]);
      setSelectedBrief(res.data[0]);
      toast.success(`${res.data.length} briefs created!`);
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
    finally { setGenerating(false); }
  };

  const del = async (id, e) => {
    e.stopPropagation();
    await axios.delete(`${API}/briefs/${id}`);
    const newBriefs = briefs.filter(b => b.id !== id);
    setBriefs(newBriefs);
    if (selectedBrief?.id === id) setSelectedBrief(newBriefs[0] || null);
  };

  const copy = () => {
    if (!selectedBrief) return;
    navigator.clipboard.writeText(`# ${selectedBrief.topic}\n\n**Hook:** ${selectedBrief.hook_suggestion}\n\n**Audience:** ${selectedBrief.target_audience}\n\n**Insight:** ${selectedBrief.core_insight}\n\n**Approach:** ${selectedBrief.narrative_approach}\n\n**Tone:** ${selectedBrief.tone}\n\n**CTA:** ${selectedBrief.cta}\n\n**Why Now:** ${selectedBrief.why_now}\n\n**Gap:** ${selectedBrief.competitor_gap}`);
    toast.success("Copied!");
  };

  const fmtTime = (d) => new Date(d).toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit', hour12: true});

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-6xl mx-auto space-y-6" data-testid="briefs-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-heading font-bold">Creative Briefs</h1>
        {latestMemory && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Brain className="w-3 h-3" />
            <span>Using: {latestMemory.label || `${latestMemory.config?.time_window_days}d analysis`}</span>
            <span className="text-muted-foreground/50">({fmtTime(latestMemory.analysis_date)})</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 p-3 bg-card rounded-lg border">
        <Input
          placeholder="Category focus (optional)"
          value={config.category_focus}
          onChange={(e) => setConfig({...config, category_focus: e.target.value})}
          className="max-w-[200px] h-8 text-xs"
        />
        <Select value={String(config.num_briefs)} onValueChange={(v) => setConfig({...config, num_briefs: parseInt(v)})}>
          <SelectTrigger className="w-20 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1</SelectItem>
            <SelectItem value="3">3</SelectItem>
            <SelectItem value="5">5</SelectItem>
          </SelectContent>
        </Select>
        <Select value={config.format_preference} onValueChange={(v) => setConfig({...config, format_preference: v})}>
          <SelectTrigger className="w-24 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="both">Any</SelectItem>
            <SelectItem value="shorts">Shorts</SelectItem>
            <SelectItem value="long_form">Long</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={generate} disabled={generating || !latestMemory} size="sm" className="ml-auto">
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span className="ml-1.5">{generating ? "Generating..." : "Generate"}</span>
        </Button>
      </div>

      {!latestMemory && (
        <div className="text-center py-10 text-muted-foreground text-sm">
          Run a Signal Memory analysis first → <Button asChild variant="link" className="px-1"><a href="/signal-memory">Go</a></Button>
        </div>
      )}

      {briefs.length === 0 && latestMemory && (
        <div className="text-center py-20 text-muted-foreground">
          <p>No briefs yet. Generate your first batch above.</p>
        </div>
      )}

      {briefs.length > 0 && (
        <div className="grid grid-cols-12 gap-6">
          {/* List */}
          <div className="col-span-4 space-y-2">
            {briefs.map((b) => (
              <button
                key={b.id}
                onClick={() => setSelectedBrief(b)}
                className={`w-full text-left p-3 rounded-lg border text-sm transition-all group ${
                  selectedBrief?.id === b.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={b.format_type === 'short' ? 'outline' : 'default'} className="text-[9px] px-1.5">
                        {b.format_type === 'short' ? 'Short' : 'Long'}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">{fmtTime(b.created_at)}</span>
                    </div>
                    <p className="font-medium line-clamp-2">{b.topic}</p>
                  </div>
                  <button onClick={(e) => del(b.id, e)} className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </button>
            ))}
          </div>

          {/* Detail */}
          {selectedBrief && (
            <div className="col-span-8 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant={selectedBrief.format_type === 'short' ? 'outline' : 'default'} className="mb-2">
                    {selectedBrief.format_type === 'short' ? 'Short' : 'Long-form'}
                  </Badge>
                  <h2 className="text-lg font-medium">{selectedBrief.topic}</h2>
                  <p className="text-sm text-muted-foreground">{selectedBrief.target_audience}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={copy}><Copy className="w-4 h-4" /></Button>
              </div>

              {/* Hook - Highlighted */}
              <div className="p-4 rounded-lg bg-accent/10 border border-accent/20">
                <p className="text-[10px] font-medium text-accent uppercase tracking-wider mb-1">HOOK</p>
                <p className="text-sm font-medium">"{selectedBrief.hook_suggestion}"</p>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">INSIGHT</p>
                  <p className="text-muted-foreground">{selectedBrief.core_insight}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">APPROACH</p>
                  <p className="text-muted-foreground">{selectedBrief.narrative_approach}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">TONE</p>
                  <p className="text-muted-foreground">{selectedBrief.tone}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">CTA</p>
                  <p className="text-muted-foreground">{selectedBrief.cta}</p>
                </div>
              </div>

              {/* Why Now & Gap */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <p className="text-[10px] font-medium text-primary uppercase mb-1">WHY NOW</p>
                  <p className="text-sm text-muted-foreground">{selectedBrief.why_now}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary">
                  <p className="text-[10px] font-medium uppercase mb-1">GAP</p>
                  <p className="text-sm text-muted-foreground">{selectedBrief.competitor_gap}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
