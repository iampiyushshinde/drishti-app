import { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, Trash2, Loader2, Copy, Brain, Check, ChevronDown, ChevronUp, Download, FileText, Wand2, ScrollText, Upload, File, Plus, Filter, Building2, User, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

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
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(brief)}
      onKeyDown={(e) => e.key === 'Enter' && onSelect(brief)}
      className={`w-full text-left p-2.5 rounded-lg text-sm transition-all group cursor-pointer ${
        selectedBriefId === brief.id ? 'bg-blue-500/10 border border-blue-500/50' : 'hover:bg-white/5 border border-transparent'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
            <Badge className={`text-[9px] px-1.5 py-0 border-0 ${format.color}`}>
              {format.label}
            </Badge>
            {/* Channel type badge */}
            <Badge className={`text-[9px] px-1.5 py-0 border-0 ${
              brief.channel_type === 'creator' 
                ? 'bg-purple-500/20 text-purple-400' 
                : 'bg-emerald-500/20 text-emerald-400'
            }`}>
              {brief.channel_type === 'creator' ? 'Creator' : 'Brand'}
            </Badge>
            {isNew && <span className="text-[9px] text-emerald-400 font-medium">NEW</span>}
          </div>
          <p className="font-medium text-xs line-clamp-2 text-zinc-300">{brief.topic}</p>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onDelete(brief.id, e); }} className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-400 text-zinc-500">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export default function BriefsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [briefs, setBriefs] = useState([]);
  const [newBriefIds, setNewBriefIds] = useState([]);
  const [latestMemory, setLatestMemory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedBrief, setSelectedBrief] = useState(null);
  const [showAllPrevious, setShowAllPrevious] = useState(false);
  const [config, setConfig] = useState({ category_focus: "", num_briefs: 3, format_preference: "both" });
  
  // Signal context from navigation
  const signalContext = location.state?.briefContext;
  const shouldAutoGenerate = location.state?.autoGenerate;
  const numBriefsFromSignal = location.state?.numBriefs || 1;
  const generationMode = location.state?.mode || 'single';
  
  // Domain/Channel-Type Filter State
  const [filterChannelType, setFilterChannelType] = useState("all");
  const [availableChannelTypes, setAvailableChannelTypes] = useState([]);
  
  // Template & Script state
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showScriptModal, setShowScriptModal] = useState(false);
  const [briefTemplates, setBriefTemplates] = useState([]);
  const [scriptFormats, setScriptFormats] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [customTemplate, setCustomTemplate] = useState("");
  const [selectedFormatId, setSelectedFormatId] = useState("production");
  const [convertingBrief, setConvertingBrief] = useState(false);
  const [generatingScript, setGeneratingScript] = useState(false);
  const [scriptLanguage, setScriptLanguage] = useState("english"); // "english", "hindi", "hinglish"
  
  // Brand documents state
  const [brandDocs, setBrandDocs] = useState([]);
  const [showUploadSection, setShowUploadSection] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadForm, setUploadForm] = useState({ name: "", doc_type: "brand_guidelines", content: "" });

  const DOC_TYPES = [
    { value: "brand_guidelines", label: "Brand Guidelines" },
    { value: "legal", label: "Legal/Compliance" },
    { value: "dos_donts", label: "Dos & Don'ts" },
    { value: "reference_script", label: "Reference Script" },
    { value: "script_format", label: "Script Format" },
    { value: "other", label: "Other" },
  ];

  // Handle file upload for templates
  const handleTemplateFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setCustomTemplate(event.target.result);
      setSelectedTemplateId("");
    };
    reader.readAsText(file);
  };

  // Handle file upload for brand documents
  const handleDocFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadForm({
        ...uploadForm,
        content: event.target.result,
        name: uploadForm.name || file.name.replace(/\.[^/.]+$/, "")
      });
    };
    reader.readAsText(file);
  };

  useEffect(() => { fetchData(); }, [filterChannelType]);

  const fetchData = async () => {
    try {
      // Build query params for filtering
      let briefsQueryParams = "";
      if (filterChannelType !== "all") briefsQueryParams = `?channel_type=${filterChannelType}`;
      
      const [briefsRes, memoriesRes, templatesRes, formatsRes, docsRes] = await Promise.all([
        axios.get(`${API}/briefs${briefsQueryParams}`),
        axios.get(`${API}/signal-memory`),
        axios.get(`${API}/brief-templates`),
        axios.get(`${API}/script-formats`),
        axios.get(`${API}/brand-documents`)
      ]);
      
      const fetchedBriefs = briefsRes.data;
      setBriefs(fetchedBriefs);
      setBriefTemplates(templatesRes.data);
      setScriptFormats(formatsRes.data);
      setBrandDocs(docsRes.data);
      
      // Extract unique channel_types for filter dropdown
      if (filterChannelType === "all") {
        const channelTypes = [...new Set(fetchedBriefs.map(b => b.channel_type).filter(Boolean))];
        setAvailableChannelTypes(channelTypes);
      }
      
      if (memoriesRes.data.length > 0) {
        const latest = memoriesRes.data[0];
        setLatestMemory({ id: latest.id, label: latest.label || `${latest.config?.time_window_days}d analysis` });
      }
      
      // Handle "new" query param - mark brief as just created
      const newBriefId = searchParams.get('new');
      if (newBriefId) {
        const found = briefsRes.data.find(b => b.id === newBriefId);
        if (found) {
          setNewBriefIds([newBriefId]);
          setSelectedBrief(found);
          // Clear the query param after processing
          setSearchParams({});
          return;
        }
      }
      
      // Auto-select from query params or first brief
      const briefId = searchParams.get('brief');
      if (briefId) {
        const found = briefsRes.data.find(b => b.id === briefId);
        if (found) setSelectedBrief(found);
      } else if (briefsRes.data.length > 0) {
        setSelectedBrief(briefsRes.data[0]);
      }
    } catch (e) {
      console.error("Failed to fetch data:", e);
    } finally {
      setLoading(false);
    }
  };
  
  // Track if we've already auto-generated to prevent loops
  const hasAutoGenerated = useRef(false);
  
  // Auto-generate when coming from signals with context
  useEffect(() => {
    if (shouldAutoGenerate && signalContext && !hasAutoGenerated.current && !generating && !loading) {
      hasAutoGenerated.current = true;
      
      // Show toast with context
      toast.info(`Creating brief for: ${signalContext.topic?.slice(0, 50)}...`);
      
      // Use the signal context to set config
      setConfig(prev => ({
        ...prev,
        category_focus: signalContext.content_types?.[0] || signalContext.hooks?.[0] || "",
        format_preference: signalContext.format_context === "shorts" ? "short" : 
                         signalContext.format_context === "long-form" ? "long" : "both"
      }));
      
      // Trigger generation with signal context
      generateFromSignal(signalContext);
    }
  }, [shouldAutoGenerate, signalContext, loading, generating]);
  
  // Generate brief specifically from signal context
  const generateFromSignal = async (context) => {
    setGenerating(true);
    try {
      const isSeries = generationMode === 'series';
      const numToGenerate = isSeries ? numBriefsFromSignal : 1;
      
      const res = await axios.post(`${API}/briefs/generate`, {
        num_briefs: numToGenerate,
        format_preference: context.format_context === "shorts" ? "short" : 
                         context.format_context === "long-form" ? "long" : null,
        category_focus: context.content_types?.[0] || context.hooks?.[0] || null,
        signal_context: {
          topic: context.topic,
          recommendation: context.recommendation,
          hooks: context.hooks,
          content_types: context.content_types,
          audiences: context.audiences,
          performance: context.performance,  // Include performance for relevance
          is_series: isSeries
        }
      });
      
      const newIds = res.data.map(b => b.id);
      setNewBriefIds(newIds);
      setBriefs([...res.data, ...briefs]);
      setSelectedBrief(res.data[0]);
      
      const message = isSeries 
        ? `${res.data.length} series ideas generated from signal!`
        : `Brief created from signal!`;
      toast.success(message);
      
      // Clear the navigation state
      window.history.replaceState({}, document.title);
    } catch (e) { 
      console.error("Brief generation from signal failed:", e);
      toast.error("Failed to generate brief from signal");
    } finally {
      setGenerating(false);
    }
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
    } catch (e) { 
      // Enhanced error logging
      console.error("Brief generation failed:", e);
      console.error("Response:", e.response);
      console.error("Response data:", e.response?.data);
      
      const statusCode = e.response?.status;
      const errorDetail = e.response?.data?.detail;
      const userEmail = sessionStorage.getItem("drishti_user_email");
      
      let errorMsg = "Failed to generate briefs";
      
      if (!e.response) {
        // Network error - no response at all
        errorMsg = "Network error. Please check your connection and try again.";
      } else if (e.code === 'ECONNABORTED') {
        errorMsg = "Request timed out. The server is taking too long.";
      } else if (statusCode === 401) {
        errorMsg = "Session expired. Please refresh the page and log in again.";
      } else if (statusCode === 400 && errorDetail?.includes("No Signal Memory")) {
        errorMsg = `No analysis found for ${userEmail || 'your account'}. Please run Signal Memory analysis first.`;
      } else if (statusCode === 500) {
        errorMsg = `Server error: ${errorDetail || 'Unknown error'}. Please try again.`;
      } else if (errorDetail) {
        errorMsg = errorDetail;
      }
      
      toast.error(errorMsg, { duration: 6000 });
    }
    finally { setGenerating(false); }
  };

  // Convert brief to template format
  const convertToTemplate = async () => {
    if (!selectedBrief) return;
    
    const templateContent = selectedTemplateId 
      ? briefTemplates.find(t => t.id === selectedTemplateId)?.template_content 
      : customTemplate;
    
    if (!templateContent) {
      toast.error("Please select a template or enter a custom format");
      return;
    }
    
    setConvertingBrief(true);
    try {
      const res = await axios.post(`${API}/briefs/${selectedBrief.id}/convert`, {
        brief_id: selectedBrief.id,
        template_id: selectedTemplateId || null,
        template_content: selectedTemplateId ? null : customTemplate
      });
      
      // Update the brief in state
      setSelectedBrief({...selectedBrief, converted_content: res.data.converted_content, template_applied: true});
      setBriefs(briefs.map(b => b.id === selectedBrief.id ? {...b, converted_content: res.data.converted_content, template_applied: true} : b));
      
      setShowTemplateModal(false);
      toast.success("Brief converted to your template!");
    } catch (e) {
      toast.error("Failed to convert brief");
    } finally {
      setConvertingBrief(false);
    }
  };

  // Generate script from brief
  const generateScript = async () => {
    if (!selectedBrief || !selectedFormatId) return;
    
    setGeneratingScript(true);
    try {
      const res = await axios.post(`${API}/scripts/generate`, {
        brief_id: selectedBrief.id,
        format_id: selectedFormatId,
        use_rag: true,
        script_language: scriptLanguage
      });
      
      setShowScriptModal(false);
      toast.success("Script generated!");
      
      // Navigate to scripts page
      navigate(`/app/scripts`);
    } catch (e) {
      toast.error("Failed to generate script");
    } finally {
      setGeneratingScript(false);
    }
  };

  // Upload brand document
  const uploadDocument = async () => {
    if (!uploadForm.name || !uploadForm.content) {
      toast.error("Please fill in name and content");
      return;
    }
    
    setUploadingDoc(true);
    try {
      const res = await axios.post(`${API}/brand-documents`, {
        name: uploadForm.name,
        doc_type: uploadForm.doc_type,
        content: uploadForm.content,
        file_name: `${uploadForm.name}.txt`
      });
      setBrandDocs([...brandDocs, res.data]);
      setUploadForm({ name: "", doc_type: "brand_guidelines", content: "" });
      setShowUploadSection(false);
      toast.success("Document uploaded!");
    } catch (e) {
      toast.error("Failed to upload document");
    } finally {
      setUploadingDoc(false);
    }
  };

  // Delete brand document
  const deleteDocument = async (docId) => {
    try {
      await axios.delete(`${API}/brand-documents/${docId}`);
      setBrandDocs(brandDocs.filter(d => d.id !== docId));
      toast.success("Document deleted");
    } catch (e) {
      toast.error("Failed to delete");
    }
  };

  // Save a new brief template
  const saveAsTemplate = async () => {
    if (!customTemplate) {
      toast.error("Please enter a template format");
      return;
    }
    
    const name = prompt("Enter a name for this template:");
    if (!name) return;
    
    try {
      const res = await axios.post(`${API}/brief-templates?name=${encodeURIComponent(name)}&template_content=${encodeURIComponent(customTemplate)}`);
      setBriefTemplates([...briefTemplates, res.data]);
      toast.success("Template saved!");
    } catch (e) {
      toast.error("Failed to save template");
    }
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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Creative Briefs</h1>
          <p className="text-zinc-500 text-sm">Generate video ideas from your intelligence</p>
        </div>
        <div className="flex items-center gap-3">
          {latestMemory && (
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Brain className="w-3 h-3" />
              <span>Using: {latestMemory.label}</span>
            </div>
          )}
          {briefs.length > 0 && (
            <Button variant="outline" size="sm" onClick={exportAllBriefs} className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white">
              <FileText className="w-3 h-3 mr-1.5" />Export All
            </Button>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl">
        <Input
          placeholder="Focus topic (e.g., tax tips, SIPs)"
          value={config.category_focus}
          onChange={(e) => setConfig({...config, category_focus: e.target.value})}
          className="max-w-[200px] h-9 text-xs bg-transparent border-white/10 text-zinc-300 placeholder:text-zinc-600"
        />
        <Select value={String(config.num_briefs)} onValueChange={(v) => setConfig({...config, num_briefs: parseInt(v)})}>
          <SelectTrigger className="w-24 h-9 text-xs bg-transparent border-white/10 text-zinc-300"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-[#0A0A0A] border-white/10">
            <SelectItem value="1">1 brief</SelectItem>
            <SelectItem value="3">3 briefs</SelectItem>
            <SelectItem value="5">5 briefs</SelectItem>
          </SelectContent>
        </Select>
        <Select value={config.format_preference} onValueChange={(v) => setConfig({...config, format_preference: v})}>
          <SelectTrigger className="w-36 h-9 text-xs bg-transparent border-white/10 text-zinc-300"><SelectValue /></SelectTrigger>
          <SelectContent className="bg-[#0A0A0A] border-white/10">
            <SelectItem value="both">All Formats</SelectItem>
            <SelectItem value="shorts">Shorts (≤3m)</SelectItem>
            <SelectItem value="short_form">Short (3-10m)</SelectItem>
            <SelectItem value="long_form">Long (10m+)</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={generate} disabled={generating || !latestMemory} size="sm" className="ml-auto bg-blue-500 hover:bg-blue-600 text-white">
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span className="ml-1.5">{generating ? "Creating..." : "Generate"}</span>
        </Button>
      </div>

      {!latestMemory && (
        <div className="text-center py-16 text-zinc-500 text-sm">
          Run a Signal Memory analysis first → <Button asChild variant="link" className="px-1 text-blue-400"><a href="/app/signal-memory">Go</a></Button>
        </div>
      )}

      {briefs.length === 0 && latestMemory && (
        <div className="text-center py-20 text-zinc-500">
          <p>No briefs yet. Generate your first batch above.</p>
        </div>
      )}

      {briefs.length > 0 && (
        <div className="grid grid-cols-12 gap-6">
          {/* Left Column - Two Separate Bentos */}
          <div className="col-span-4 space-y-4">
            
            {/* Channel Type Filter */}
            {availableChannelTypes.length > 0 && (
              <div className="flex items-center gap-2 p-2 bg-white/5 rounded-lg border border-white/10">
                <Filter className="w-3 h-3 text-zinc-500" />
                <Select value={filterChannelType} onValueChange={setFilterChannelType}>
                  <SelectTrigger className="flex-1 h-7 bg-transparent border-0 text-xs shadow-none focus:ring-0">
                    <SelectValue placeholder="All Briefs" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Briefs</SelectItem>
                    <SelectItem value="brand">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3 h-3" />
                        Brand Briefs
                      </div>
                    </SelectItem>
                    <SelectItem value="creator">
                      <div className="flex items-center gap-2">
                        <User className="w-3 h-3" />
                        Creator Briefs
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                {filterChannelType !== "all" && (
                  <button 
                    onClick={() => setFilterChannelType("all")}
                    className="text-zinc-500 hover:text-white p-1"
                    title="Clear filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
            
            {/* BENTO 1: Just Created */}
            {justCreated.length > 0 && (
              <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-500/10 to-transparent border border-emerald-500/20">
                <div className="flex items-center gap-2 mb-3">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <p className="text-xs font-mono tracking-wider text-emerald-400 uppercase">Just Created</p>
                  <span className="text-xs text-emerald-400/70">({justCreated.length})</span>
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
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-mono tracking-wider text-zinc-500 uppercase">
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
                    className="w-full mt-3 pt-3 border-t border-white/10 text-xs text-zinc-500 hover:text-zinc-300 flex items-center justify-center gap-1"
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
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Badge className={`border-0 ${getFormatDisplay(selectedBrief.format_type).color}`}>
                      {getFormatDisplay(selectedBrief.format_type).label === 'Short' ? 'Shorts (≤3m)' : 
                       getFormatDisplay(selectedBrief.format_type).label === 'Mid' ? 'Short-form (3-10m)' : 
                       'Long-form (10m+)'}
                    </Badge>
                    {/* Channel Type Badge */}
                    <Badge className={`border-0 ${
                      selectedBrief.channel_type === 'creator' 
                        ? 'bg-purple-500/20 text-purple-400' 
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}>
                      {selectedBrief.channel_type === 'creator' ? (
                        <><User className="w-3 h-3 mr-1 inline" />Creator</>
                      ) : (
                        <><Building2 className="w-3 h-3 mr-1 inline" />Brand</>
                      )}
                    </Badge>
                    {selectedBrief.template_applied && (
                      <Badge className="border-0 bg-emerald-500/20 text-emerald-400">Template Applied</Badge>
                    )}
                    {selectedBrief.signal_powered && (
                      <Badge className="border-0 bg-purple-500/20 text-purple-400">
                        <Sparkles className="w-3 h-3 mr-1" />
                        Signal-Powered
                      </Badge>
                    )}
                  </div>
                  <h2 className="text-lg font-semibold text-white">{selectedBrief.topic}</h2>
                  <p className="text-sm text-zinc-500">{selectedBrief.target_audience}</p>
                  {selectedBrief.based_on_signal && (
                    <p className="text-xs text-purple-400 mt-1">Based on: {selectedBrief.based_on_signal}</p>
                  )}
                </div>
                <Button variant="ghost" size="icon" onClick={copy} className="text-zinc-500 hover:text-white hover:bg-white/10"><Copy className="w-4 h-4" /></Button>
              </div>

              {/* Converted Content (if template applied) */}
              {selectedBrief.converted_content && (
                <div className="p-5 rounded-xl bg-gradient-to-br from-emerald-500/10 to-transparent border border-emerald-500/20">
                  <p className="text-[10px] font-mono tracking-wider text-emerald-400 uppercase mb-3">YOUR TEMPLATE FORMAT</p>
                  <pre className="text-sm text-zinc-300 whitespace-pre-wrap font-sans">{selectedBrief.converted_content}</pre>
                </div>
              )}

              {/* Hook */}
              <div className="p-5 rounded-xl bg-gradient-to-br from-purple-500/10 to-transparent border border-purple-500/20">
                <p className="text-[10px] font-mono tracking-wider text-purple-400 uppercase mb-2">HOOK</p>
                <p className="text-sm font-medium text-zinc-200">&ldquo;{selectedBrief.hook_suggestion}&rdquo;</p>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">INSIGHT</p>
                  <p className="text-zinc-400 text-xs">{selectedBrief.core_insight}</p>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">APPROACH</p>
                  <p className="text-zinc-400 text-xs">{selectedBrief.narrative_approach}</p>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">TONE</p>
                  <p className="text-zinc-400 text-xs">{selectedBrief.tone}</p>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">CTA</p>
                  <p className="text-zinc-400 text-xs">{selectedBrief.cta}</p>
                </div>
              </div>

              {/* Why Now & Gap */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/20">
                  <p className="text-[10px] font-mono tracking-wider text-blue-400 uppercase mb-2">WHY NOW</p>
                  <p className="text-xs text-zinc-400">{selectedBrief.why_now}</p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20">
                  <p className="text-[10px] font-mono tracking-wider text-amber-400 uppercase mb-2">GAP</p>
                  <p className="text-xs text-zinc-400">{selectedBrief.competitor_gap}</p>
                </div>
              </div>

              {/* Action Bar - Next Steps */}
              <div className="mt-6 pt-4 border-t border-white/10">
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-3">Next Steps</p>
                <div className="flex items-center gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowTemplateModal(true)}
                    className="flex-1 bg-white/5 border-purple-500/50 text-purple-300 hover:bg-purple-500/10 hover:text-purple-200 hover:border-purple-500 h-11"
                  >
                    <Wand2 className="w-4 h-4 mr-2" />
                    {selectedBrief.template_applied ? "Re-format Brief" : "Convert Brief to My Template"}
                  </Button>
                  <Button 
                    onClick={() => setShowScriptModal(true)}
                    className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white h-11"
                  >
                    <ScrollText className="w-4 h-4 mr-2" />
                    Generate Script
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Template Conversion Modal */}
      <Dialog open={showTemplateModal} onOpenChange={setShowTemplateModal}>
        <DialogContent className="bg-[#0A0A0A] border-white/10 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle>Convert Brief to Your Template</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            {briefTemplates.length > 0 && (
              <div>
                <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">Saved Templates</label>
                <Select value={selectedTemplateId} onValueChange={(v) => { setSelectedTemplateId(v); setCustomTemplate(""); }}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue placeholder="Select a saved template" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0A0A0A] border-white/10">
                    {briefTemplates.map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            <div className="text-center text-zinc-600 text-xs py-2">Upload or paste your template below</div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-zinc-500 uppercase tracking-wider">Custom Template Format</label>
                <label className="cursor-pointer">
                  <input 
                    type="file" 
                    accept=".txt,.doc,.docx,.pdf"
                    onChange={handleTemplateFileUpload}
                    className="hidden"
                  />
                  <span className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
                    <Upload className="w-3 h-3" /> Upload File
                  </span>
                </label>
              </div>
              <Textarea
                value={customTemplate}
                onChange={(e) => { setCustomTemplate(e.target.value); setSelectedTemplateId(""); }}
                placeholder={`Paste or upload your brief template format...\n\nExample:\n\nVIDEO BRIEF\n===========\nTitle:\nObjective:\nTarget Audience:\nKey Message:\nHook:\nMain Points:\nCTA:\nTone & Style:`}
                className="bg-white/5 border-white/10 text-white placeholder:text-zinc-600 min-h-[180px] font-mono text-sm"
              />
              {customTemplate && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={saveAsTemplate}
                  className="mt-2 text-xs text-blue-400 hover:text-blue-300"
                >
                  Save as Template for Future
                </Button>
              )}
            </div>
            
            <div className="flex justify-end gap-3 pt-2">
              <Button 
                variant="outline" 
                onClick={() => setShowTemplateModal(false)}
                className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5"
              >
                Cancel
              </Button>
              <Button 
                onClick={convertToTemplate}
                disabled={convertingBrief || (!selectedTemplateId && !customTemplate)}
                className="bg-blue-500 hover:bg-blue-600 text-white"
              >
                {convertingBrief ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Wand2 className="w-4 h-4 mr-2" />}
                Convert
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Script Generation Modal */}
      <Dialog open={showScriptModal} onOpenChange={setShowScriptModal}>
        <DialogContent className="bg-[#0A0A0A] border-white/10 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle>Generate Script</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <p className="text-sm text-zinc-400">
              Generate a production-ready script from <span className="text-white font-medium">"{selectedBrief?.topic}"</span>
            </p>
            
            <div>
              <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">Script Format</label>
              <Select value={selectedFormatId} onValueChange={setSelectedFormatId}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent className="bg-[#0A0A0A] border-white/10">
                  {scriptFormats.map(f => (
                    <SelectItem key={f.id} value={f.id}>
                      <div>
                        <span>{f.name}</span>
                        <span className="text-zinc-500 text-xs ml-2">({f.columns.join(", ")})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Language Selection */}
            <div>
              <label className="text-xs text-zinc-500 uppercase tracking-wider mb-2 block">Script Language</label>
              <Select value={scriptLanguage} onValueChange={setScriptLanguage}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent className="bg-[#0A0A0A] border-white/10">
                  <SelectItem value="english">
                    <div className="flex items-center gap-2">
                      <span>English Only</span>
                      <span className="text-zinc-500 text-xs">No Hindi words</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="hinglish">
                    <div className="flex items-center gap-2">
                      <span>Hinglish</span>
                      <span className="text-zinc-500 text-xs">Mix of Hindi + English</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="hindi">
                    <div className="flex items-center gap-2">
                      <span>Hindi</span>
                      <span className="text-zinc-500 text-xs">Devanagari script</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Brand Documents Section */}
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm font-medium text-white">Brand Documents</p>
                  <p className="text-xs text-zinc-500">Upload guidelines, SOPs, reference scripts for better output</p>
                </div>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => setShowUploadSection(!showUploadSection)}
                  className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Document
                </Button>
              </div>
              
              {/* Existing documents */}
              {brandDocs.length > 0 ? (
                <div className="flex flex-wrap gap-2 mb-3">
                  {brandDocs.map(doc => (
                    <div key={doc.id} className="flex items-center gap-2 px-2 py-1 rounded bg-white/5 border border-white/10 group">
                      <File className="w-3 h-3 text-blue-400" />
                      <span className="text-xs text-zinc-300">{doc.name}</span>
                      <button 
                        onClick={() => deleteDocument(doc.id)}
                        className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-600 mb-3">No documents uploaded yet</p>
              )}
              
              {/* Upload form */}
              {showUploadSection && (
                <div className="mt-3 pt-3 border-t border-white/10 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      placeholder="Document name"
                      value={uploadForm.name}
                      onChange={(e) => setUploadForm({...uploadForm, name: e.target.value})}
                      className="bg-white/5 border-white/10 text-white placeholder:text-zinc-600 text-sm"
                    />
                    <Select value={uploadForm.doc_type} onValueChange={(v) => setUploadForm({...uploadForm, doc_type: v})}>
                      <SelectTrigger className="bg-white/5 border-white/10 text-white text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#0A0A0A] border-white/10">
                        {DOC_TYPES.map(t => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-zinc-500">Content</span>
                      <label className="cursor-pointer">
                        <input 
                          type="file" 
                          accept=".txt,.doc,.docx,.pdf"
                          onChange={handleDocFileUpload}
                          className="hidden"
                        />
                        <span className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
                          <Upload className="w-3 h-3" /> Upload File
                        </span>
                      </label>
                    </div>
                    <Textarea
                      placeholder="Paste or upload document content (brand guidelines, dos/don'ts, reference scripts, etc.)"
                      value={uploadForm.content}
                      onChange={(e) => setUploadForm({...uploadForm, content: e.target.value})}
                      className="bg-white/5 border-white/10 text-white placeholder:text-zinc-600 min-h-[100px] text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => setShowUploadSection(false)}
                      className="text-zinc-500 hover:text-white"
                    >
                      Cancel
                    </Button>
                    <Button 
                      size="sm" 
                      onClick={uploadDocument}
                      disabled={uploadingDoc}
                      className="bg-blue-500 hover:bg-blue-600 text-white"
                    >
                      {uploadingDoc ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Upload className="w-3 h-3 mr-1" />}
                      Upload
                    </Button>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex justify-end gap-3 pt-2">
              <Button 
                variant="outline" 
                onClick={() => setShowScriptModal(false)}
                className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5"
              >
                Cancel
              </Button>
              <Button 
                onClick={generateScript}
                disabled={generatingScript}
                className="bg-blue-500 hover:bg-blue-600 text-white"
              >
                {generatingScript ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ScrollText className="w-4 h-4 mr-2" />}
                {generatingScript ? "Generating..." : "Generate Script"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
