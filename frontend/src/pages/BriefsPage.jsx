import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, Trash2, Loader2, Copy, Brain, Check, ChevronDown, ChevronUp, Download, FileText } from "lucide-react";

// Get format display info
const getFormatDisplay = (formatType) => {
  if (formatType === 'short') return { label: 'Short', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' };
  if (formatType === 'short_form') return { label: 'Mid', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' };
  return { label: 'Long', color: 'bg-green-500/20 text-green-400 border-green-500/30' };
};

// BriefItem component
const BriefItem = ({ brief, isNew, selectedBriefId, onSelect, onDelete }) => {
  const format = getFormatDisplay(brief.format_type);
  return (
    <button
      onClick={() => onSelect(brief)}
      className={`w-full text-left p-2.5 rounded-md text-sm transition-all group ${
        selectedBriefId === brief.id ? 'bg-primary/10 border border-primary' : 'hover:bg-secondary/50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Badge className={`text-[9px] px-1.5 py-0 ${format.color}`}>
              {format.label}
            </Badge>
            {isNew && <span className="text-[9px] text-green-500 font-medium">NEW</span>}
          </div>
          <p className="font-medium text-xs line-clamp-2">{brief.topic}</p>
        </div>
        <button onClick={(e) => onDelete(brief.id, e)} className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-destructive">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </button>
  );
};

export default function BriefsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [briefs, setBriefs] = useState([]);
  const [newBriefIds, setNewBriefIds] = useState([]);
  const [latestMemory, setLatestMemory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedBrief, setSelectedBrief] = useState(null);
  const [showAllPrevious, setShowAllPrevious] = useState(false);
  const [config, setConfig] = useState({ category_focus: "", num_briefs: 3, format_preference: "both" });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [b, m] = await Promise.all([axios.get(`${API}/briefs`), axios.get(`${API}/signal-memory`)]);
      setBriefs(b.data);
      if (m.data.length > 0) setLatestMemory(m.data[0]);
      
      // Check if there's a new brief ID from Content Gaps navigation
      const newBriefId = searchParams.get('new');
      if (newBriefId && b.data.some(brief => brief.id === newBriefId)) {
        setNewBriefIds([newBriefId]);
        const newBrief = b.data.find(brief => brief.id === newBriefId);
        setSelectedBrief(newBrief);
        // Clear the URL param
        setSearchParams({});
      } else if (b.data.length > 0) {
        setSelectedBrief(b.data[0]);
      }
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
      
      const newIds = res.data.map(b => b.id);
      setNewBriefIds(newIds);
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
    setNewBriefIds(newBriefIds.filter(i => i !== id));
    if (selectedBrief?.id === id) setSelectedBrief(newBriefs[0] || null);
  };

  const copy = () => {
    if (!selectedBrief) return;
    navigator.clipboard.writeText(`# ${selectedBrief.topic}\n\n**Hook:** ${selectedBrief.hook_suggestion}\n\n**Audience:** ${selectedBrief.target_audience}\n\n**Insight:** ${selectedBrief.core_insight}\n\n**Approach:** ${selectedBrief.narrative_approach}\n\n**Tone:** ${selectedBrief.tone}\n\n**CTA:** ${selectedBrief.cta}\n\n**Why Now:** ${selectedBrief.why_now}\n\n**Gap:** ${selectedBrief.competitor_gap}`);
    toast.success("Copied!");
  };

  const exportAllBriefs = async () => {
    try {
      const res = await axios.get(`${API}/export/briefs/markdown`);
      const blob = new Blob([res.data.markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.data.filename;
      a.click();
      toast.success("Exported all briefs");
    } catch (e) {
      toast.error("Export failed");
    }
  };

  const justCreated = briefs.filter(b => newBriefIds.includes(b.id));
  const previousBriefs = briefs.filter(b => !newBriefIds.includes(b.id));
  const visiblePrevious = showAllPrevious ? previousBriefs : previousBriefs.slice(0, 3);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-6xl mx-auto space-y-6" data-testid="briefs-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-heading font-bold">Creative Briefs</h1>
          {briefs.length > 0 && (
            <Button variant="outline" size="sm" onClick={exportAllBriefs}>
              <FileText className="w-3 h-3 mr-1" />Export All
            </Button>
          )}
        </div>
        {latestMemory && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Brain className="w-3 h-3" />
            <span>Using: {latestMemory.label}</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 p-3 bg-card rounded-lg border">
        <Input
          placeholder="Focus topic (e.g., tax tips, SIPs)"
          value={config.category_focus}
          onChange={(e) => setConfig({...config, category_focus: e.target.value})}
          className="max-w-[200px] h-8 text-xs"
        />
        <Select value={String(config.num_briefs)} onValueChange={(v) => setConfig({...config, num_briefs: parseInt(v)})}>
          <SelectTrigger className="w-20 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 brief</SelectItem>
            <SelectItem value="3">3 briefs</SelectItem>
            <SelectItem value="5">5 briefs</SelectItem>
          </SelectContent>
        </Select>
        <Select value={config.format_preference} onValueChange={(v) => setConfig({...config, format_preference: v})}>
          <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="both">All Formats</SelectItem>
            <SelectItem value="shorts">Shorts (≤3m)</SelectItem>
            <SelectItem value="short_form">Short (3-10m)</SelectItem>
            <SelectItem value="long_form">Long (10m+)</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={generate} disabled={generating || !latestMemory} size="sm" className="ml-auto">
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span className="ml-1.5">{generating ? "Creating..." : "Generate"}</span>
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
          {/* Left Column - Two Separate Bentos */}
          <div className="col-span-4 space-y-4">
            
            {/* BENTO 1: Just Created */}
            {justCreated.length > 0 && (
              <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/30">
                <div className="flex items-center gap-2 mb-3">
                  <Check className="w-4 h-4 text-green-500" />
                  <p className="text-xs font-semibold text-green-500 uppercase tracking-wider">Just Created</p>
                  <span className="text-xs text-green-500/70">({justCreated.length})</span>
                </div>
                <div className="space-y-1.5">
                  {justCreated.map((b) => (
                    <BriefItem 
                      key={b.id} 
                      brief={b} 
                      isNew={true} 
                      selectedBriefId={selectedBrief?.id}
                      onSelect={setSelectedBrief}
                      onDelete={del}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* BENTO 2: Previous Briefs */}
            {previousBriefs.length > 0 && (
              <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Previous ({previousBriefs.length})
                  </p>
                </div>
                <div className="space-y-1.5">
                  {visiblePrevious.map((b) => (
                    <BriefItem 
                      key={b.id} 
                      brief={b} 
                      isNew={false}
                      selectedBriefId={selectedBrief?.id}
                      onSelect={setSelectedBrief}
                      onDelete={del}
                    />
                  ))}
                </div>
                {previousBriefs.length > 3 && (
                  <button
                    onClick={() => setShowAllPrevious(!showAllPrevious)}
                    className="w-full mt-3 pt-3 border-t border-border text-xs text-muted-foreground hover:text-foreground flex items-center justify-center gap-1"
                  >
                    {showAllPrevious ? (
                      <>Show Less <ChevronUp className="w-3 h-3" /></>
                    ) : (
                      <>View All ({previousBriefs.length - 3} more) <ChevronDown className="w-3 h-3" /></>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Column - Detail */}
          {selectedBrief && (
            <div className="col-span-8 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <Badge className={`mb-2 ${getFormatDisplay(selectedBrief.format_type).color}`}>
                    {getFormatDisplay(selectedBrief.format_type).label === 'Short' ? 'Shorts (≤3m)' : 
                     getFormatDisplay(selectedBrief.format_type).label === 'Mid' ? 'Short-form (3-10m)' : 
                     'Long-form (10m+)'}
                  </Badge>
                  <h2 className="text-lg font-medium">{selectedBrief.topic}</h2>
                  <p className="text-sm text-muted-foreground">{selectedBrief.target_audience}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={copy}><Copy className="w-4 h-4" /></Button>
              </div>

              {/* Hook */}
              <div className="p-4 rounded-lg bg-accent/10 border border-accent/20">
                <p className="text-[10px] font-medium text-accent uppercase tracking-wider mb-1">HOOK</p>
                <p className="text-sm font-medium">&ldquo;{selectedBrief.hook_suggestion}&rdquo;</p>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">INSIGHT</p>
                  <p className="text-muted-foreground text-xs">{selectedBrief.core_insight}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">APPROACH</p>
                  <p className="text-muted-foreground text-xs">{selectedBrief.narrative_approach}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">TONE</p>
                  <p className="text-muted-foreground text-xs">{selectedBrief.tone}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1">CTA</p>
                  <p className="text-muted-foreground text-xs">{selectedBrief.cta}</p>
                </div>
              </div>

              {/* Why Now & Gap */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <p className="text-[10px] font-medium text-primary uppercase mb-1">WHY NOW</p>
                  <p className="text-xs text-muted-foreground">{selectedBrief.why_now}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary border border-border">
                  <p className="text-[10px] font-medium uppercase mb-1">GAP</p>
                  <p className="text-xs text-muted-foreground">{selectedBrief.competitor_gap}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
