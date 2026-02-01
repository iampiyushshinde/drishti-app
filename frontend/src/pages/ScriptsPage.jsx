import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  FileText, Trash2, Download, RefreshCw, Check, Clock, 
  ChevronDown, ChevronUp, Upload, Plus, X, Loader2,
  File, FolderOpen, Filter, Building2, User
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DOC_TYPES = [
  { value: "brand_guidelines", label: "Brand Guidelines" },
  { value: "legal", label: "Legal/Compliance" },
  { value: "dos_donts", label: "Dos & Don'ts" },
  { value: "reference_script", label: "Reference Script" },
  { value: "script_format", label: "Script Format" },
  { value: "other", label: "Other" },
];

export default function ScriptsPage() {
  const [scripts, setScripts] = useState([]);
  const [selectedScript, setSelectedScript] = useState(null);
  const [loading, setLoading] = useState(true);
  const [brandDocs, setBrandDocs] = useState([]);
  const [showDocsPanel, setShowDocsPanel] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [regenerating, setRegenerating] = useState(null);
  
  // Domain/Channel-Type Filter State
  const [filterChannelType, setFilterChannelType] = useState("all");
  const [availableChannelTypes, setAvailableChannelTypes] = useState([]);
  
  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    name: "",
    doc_type: "brand_guidelines",
    content: ""
  });

  useEffect(() => {
    fetchScripts();
    fetchBrandDocs();
  }, [fetchScripts]);

  const fetchScripts = useCallback(async () => {
    try {
      let queryParams = "";
      if (filterChannelType !== "all") queryParams = `?channel_type=${filterChannelType}`;
      const res = await axios.get(`${API}/scripts${queryParams}`);
      const fetchedScripts = res.data;
      setScripts(fetchedScripts);
      
      // Extract channel types for filter
      if (filterChannelType === "all") {
        const channelTypes = [...new Set(fetchedScripts.map(s => s.channel_type).filter(Boolean))];
        setAvailableChannelTypes(channelTypes);
      }
      
      if (fetchedScripts.length > 0 && !selectedScript) {
        setSelectedScript(fetchedScripts[0]);
      }
    } catch (e) {
      console.error("Failed to fetch scripts");
    } finally {
      setLoading(false);
    }
  }, [filterChannelType, selectedScript]);

  const fetchBrandDocs = async () => {
    try {
      const res = await axios.get(`${API}/brand-documents`);
      setBrandDocs(res.data);
    } catch (e) {
      console.error("Failed to fetch brand documents");
    }
  };

  const deleteScript = async (scriptId) => {
    try {
      await axios.delete(`${API}/scripts/${scriptId}`);
      setScripts(scripts.filter(s => s.id !== scriptId));
      if (selectedScript?.id === scriptId) {
        setSelectedScript(scripts[0] || null);
      }
      toast.success("Script deleted");
    } catch (e) {
      toast.error("Failed to delete script");
    }
  };

  const regenerateSection = async (sectionIndex) => {
    if (!selectedScript) return;
    setRegenerating(sectionIndex);
    try {
      const res = await axios.post(`${API}/scripts/${selectedScript.id}/regenerate`, {
        script_id: selectedScript.id,
        section_index: sectionIndex
      });
      
      // Update the script in state
      const updatedSections = [...selectedScript.sections];
      updatedSections[sectionIndex] = res.data.new_section;
      setSelectedScript({...selectedScript, sections: updatedSections});
      toast.success("Section regenerated");
    } catch (e) {
      toast.error("Failed to regenerate section");
    } finally {
      setRegenerating(null);
    }
  };

  const regenerateAll = async () => {
    if (!selectedScript) return;
    setRegenerating("all");
    try {
      const res = await axios.post(`${API}/scripts/${selectedScript.id}/regenerate`, {
        script_id: selectedScript.id
      });
      setSelectedScript(res.data);
      await fetchScripts();
      toast.success("Script regenerated");
    } catch (e) {
      toast.error("Failed to regenerate script");
    } finally {
      setRegenerating(null);
    }
  };

  const finalizeScript = async () => {
    if (!selectedScript) return;
    try {
      await axios.post(`${API}/scripts/${selectedScript.id}/finalize`);
      setSelectedScript({...selectedScript, is_final: true});
      toast.success("Script marked as final");
    } catch (e) {
      toast.error("Failed to finalize script");
    }
  };

  const downloadScript = () => {
    if (!selectedScript) return;
    
    // Build CSV content
    const columns = selectedScript.format_columns || Object.keys(selectedScript.sections[0] || {});
    let csv = columns.join(",") + "\n";
    
    selectedScript.sections.forEach(section => {
      const row = columns.map(col => {
        const val = section[col] || "";
        // Escape quotes and wrap in quotes
        return `"${val.replace(/"/g, '""')}"`;
      });
      csv += row.join(",") + "\n";
    });
    
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedScript.brief_topic.replace(/\s+/g, "_")}_script.csv`;
    a.click();
  };

  const uploadDocument = async () => {
    if (!uploadForm.name || !uploadForm.content) {
      toast.error("Please fill in all fields");
      return;
    }
    
    setUploadingDoc(true);
    try {
      await axios.post(`${API}/brand-documents`, {
        name: uploadForm.name,
        doc_type: uploadForm.doc_type,
        content: uploadForm.content,
        file_name: `${uploadForm.name}.txt`
      });
      toast.success("Document uploaded! Embeddings are being generated...");
      setShowUploadModal(false);
      setUploadForm({ name: "", doc_type: "brand_guidelines", content: "" });
      await fetchBrandDocs();
    } catch (e) {
      toast.error("Failed to upload document");
    } finally {
      setUploadingDoc(false);
    }
  };

  const deleteDocument = async (docId) => {
    try {
      await axios.delete(`${API}/brand-documents/${docId}`);
      setBrandDocs(brandDocs.filter(d => d.id !== docId));
      toast.success("Document deleted");
    } catch (e) {
      toast.error("Failed to delete document");
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Group scripts by date
  const groupedScripts = scripts.reduce((acc, script) => {
    const date = new Date(script.created_at).toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(script);
    return acc;
  }, {});

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-6xl mx-auto" data-testid="scripts-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Scripts</h1>
          <p className="text-zinc-500 text-sm">Generated scripts from your briefs</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Channel Type Filter */}
          {availableChannelTypes.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-lg border border-white/10">
              <Filter className="w-3 h-3 text-zinc-500" />
              <Select value={filterChannelType} onValueChange={setFilterChannelType}>
                <SelectTrigger className="h-7 bg-transparent border-0 text-xs shadow-none focus:ring-0 min-w-[120px]">
                  <SelectValue placeholder="All Scripts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Scripts</SelectItem>
                  <SelectItem value="brand">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-3 h-3" />
                      Brand Scripts
                    </div>
                  </SelectItem>
                  <SelectItem value="creator">
                    <div className="flex items-center gap-2">
                      <User className="w-3 h-3" />
                      Creator Scripts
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
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowDocsPanel(!showDocsPanel)}
            className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            <FolderOpen className="w-4 h-4 mr-2" />
            Brand Docs ({brandDocs.length})
          </Button>
        </div>
      </div>

      {/* Brand Documents Panel */}
      {showDocsPanel && (
        <div className="mb-6 p-5 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-white">Brand Documents</h3>
              <p className="text-xs text-zinc-500">Upload guidelines, SOPs, and reference materials for RAG-powered script generation</p>
            </div>
            <Button 
              size="sm" 
              onClick={() => setShowUploadModal(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Document
            </Button>
          </div>
          
          {brandDocs.length === 0 ? (
            <p className="text-zinc-500 text-sm py-4 text-center">No documents uploaded yet. Upload brand guidelines to improve script quality.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {brandDocs.map(doc => (
                <div key={doc.id} className="p-3 rounded-lg bg-white/5 border border-white/10 group">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <File className="w-4 h-4 text-blue-400" />
                      <span className="text-sm text-zinc-300 truncate">{doc.name}</span>
                    </div>
                    <button 
                      onClick={() => deleteDocument(doc.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 text-zinc-500"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <Badge className="mt-2 text-[10px] bg-white/10 text-zinc-400 border-0">
                    {DOC_TYPES.find(t => t.value === doc.doc_type)?.label || doc.doc_type}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {scripts.length === 0 ? (
        <div className="text-center py-20">
          <FileText className="w-12 h-12 mx-auto mb-4 text-zinc-600" />
          <p className="text-zinc-500 mb-2">No scripts yet</p>
          <p className="text-zinc-600 text-sm">Generate a script from the Briefs page</p>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Left: Script List */}
          <div className="col-span-4 space-y-4">
            {Object.entries(groupedScripts).map(([date, dateScripts]) => (
              <div key={date}>
                <p className="text-xs font-mono tracking-wider uppercase text-zinc-500 mb-2">{date}</p>
                <div className="space-y-2">
                  {dateScripts.map(script => (
                    <button
                      key={script.id}
                      onClick={() => setSelectedScript(script)}
                      className={`w-full text-left p-3 rounded-xl transition-all ${
                        selectedScript?.id === script.id 
                          ? 'bg-blue-500/10 border border-blue-500/50' 
                          : 'bg-white/5 border border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-white truncate">{script.brief_topic}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge className="text-[10px] bg-white/10 text-zinc-400 border-0">
                              {script.format_name}
                            </Badge>
                            {/* Channel type badge */}
                            <Badge className={`text-[10px] border-0 ${
                              script.channel_type === 'creator' 
                                ? 'bg-purple-500/20 text-purple-400' 
                                : 'bg-emerald-500/20 text-emerald-400'
                            }`}>
                              {script.channel_type === 'creator' ? 'Creator' : 'Brand'}
                            </Badge>
                            {script.is_final && (
                              <Badge className="text-[10px] bg-blue-500/20 text-blue-400 border-0">
                                Final
                              </Badge>
                            )}
                          </div>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); deleteScript(script.id); }}
                          className="p-1 text-zinc-600 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Script Detail */}
          {selectedScript && (
            <div className="col-span-8">
              {/* Script Header */}
              <div className="flex items-start justify-between mb-4 p-4 rounded-xl bg-white/5 border border-white/10">
                <div>
                  <h2 className="text-lg font-semibold text-white">{selectedScript.brief_topic}</h2>
                  <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500">
                    <span>{selectedScript.format_name}</span>
                    <span>•</span>
                    <span>{selectedScript.sections?.length || 0} sections</span>
                    <span>•</span>
                    <span>{formatDate(selectedScript.created_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={regenerateAll}
                    disabled={regenerating === "all"}
                    className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white"
                  >
                    {regenerating === "all" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={downloadScript}
                    className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white"
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                  {!selectedScript.is_final && (
                    <Button 
                      size="sm"
                      onClick={finalizeScript}
                      className="bg-emerald-500 hover:bg-emerald-600 text-white"
                    >
                      <Check className="w-4 h-4 mr-1" />
                      Finalize
                    </Button>
                  )}
                </div>
              </div>

              {/* Script Table */}
              <div className="rounded-xl border border-white/10 overflow-hidden">
                {/* Table Header */}
                {(() => {
                  const columns = selectedScript.format_columns || 
                    (selectedScript.sections?.[0] ? Object.keys(selectedScript.sections[0]) : []);
                  return (
                    <>
                      <div className="grid bg-white/5 border-b border-white/10" style={{
                        gridTemplateColumns: `${columns.map(() => '1fr').join(' ')} 50px`
                      }}>
                        {columns.map((col, i) => (
                          <div key={i} className="px-4 py-3 text-xs font-mono tracking-wider uppercase text-zinc-500 truncate">
                            {col.replace(/[()]/g, '').split(' ')[0]}
                          </div>
                        ))}
                        <div className="px-2 py-3"></div>
                      </div>

                      {/* Table Body */}
                      {selectedScript.sections?.map((section, idx) => (
                        <div 
                          key={idx} 
                          className="grid border-b border-white/5 hover:bg-white/5 group"
                          style={{
                            gridTemplateColumns: `${columns.map(() => '1fr').join(' ')} 50px`
                          }}
                        >
                          {columns.map((col, colIdx) => (
                            <div key={colIdx} className="px-4 py-3 text-sm text-zinc-300 break-words">
                              {section[col] || "-"}
                            </div>
                          ))}
                          <div className="px-2 py-3 flex items-center justify-center">
                            <button
                              onClick={() => regenerateSection(idx)}
                              disabled={regenerating === idx}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-white/10 text-zinc-500 hover:text-blue-400 transition-all"
                              title="Regenerate section"
                            >
                              {regenerating === idx ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <RefreshCw className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Upload Document Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="bg-[#0A0A0A] border-white/10 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Brand Document</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div>
              <label className="text-xs text-zinc-500 uppercase tracking-wider mb-1 block">Document Name</label>
              <Input
                value={uploadForm.name}
                onChange={(e) => setUploadForm({...uploadForm, name: e.target.value})}
                placeholder="e.g., Brand Voice Guidelines"
                className="bg-white/5 border-white/10 text-white placeholder:text-zinc-600"
              />
            </div>
            
            <div>
              <label className="text-xs text-zinc-500 uppercase tracking-wider mb-1 block">Document Type</label>
              <Select 
                value={uploadForm.doc_type} 
                onValueChange={(v) => setUploadForm({...uploadForm, doc_type: v})}
              >
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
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
              <label className="text-xs text-zinc-500 uppercase tracking-wider mb-1 block">Content</label>
              <Textarea
                value={uploadForm.content}
                onChange={(e) => setUploadForm({...uploadForm, content: e.target.value})}
                placeholder="Paste document content here..."
                className="bg-white/5 border-white/10 text-white placeholder:text-zinc-600 min-h-[200px]"
              />
            </div>
            
            <div className="flex justify-end gap-3 pt-2">
              <Button 
                variant="outline" 
                onClick={() => setShowUploadModal(false)}
                className="bg-transparent border-white/10 text-zinc-300 hover:bg-white/5"
              >
                Cancel
              </Button>
              <Button 
                onClick={uploadDocument}
                disabled={uploadingDoc}
                className="bg-blue-500 hover:bg-blue-600 text-white"
              >
                {uploadingDoc ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                Upload
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
