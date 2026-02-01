import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Layers, Lightbulb, Target, Play, FileText, Sparkles, Menu, X, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Animation variants
const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: "easeOut" }
};

const stagger = {
  animate: { transition: { staggerChildren: 0.1 } }
};

// Sample data for the hero visual - Using placeholder images for reliability
const sampleVideos = [
  { title: "Trading Tutorial 2025", views: "1.2M", channel: "Zerodha", color: "from-blue-600 to-blue-400" },
  { title: "Complete Kite Guide", views: "856K", channel: "Zerodha", color: "from-emerald-600 to-emerald-400" },
  { title: "Mutual Funds Explained", views: "524K", channel: "Groww", color: "from-purple-600 to-purple-400" },
  { title: "SIP vs Lumpsum", views: "392K", channel: "ET Money", color: "from-amber-600 to-amber-400" },
];

const samplePatterns = [
  { text: "Tutorial-style content drives 3x higher watch time than promotional", status: "confirmed", confidence: 91 },
  { text: "Comparison formats (A vs B) outperform single-topic explainers", status: "stable", confidence: 85 },
  { text: "Question-based titles gaining traction in finance brands", status: "emerging", confidence: 68 },
];

const sampleBrief = {
  title: "Index Funds vs Direct Stocks: What's Right for You?",
  hook: "Comparison format + question hook = proven performer",
  format: "Tutorial-style (8-12 min)",
  angle: "Balanced pros/cons with clear recommendation"
};

export default function LandingPage() {
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || submitting) return;
    
    setSubmitting(true);
    try {
      await axios.post(`${API}/waitlist`, { email });
      setSubmitted(true);
    } catch (error) {
      console.error("Error submitting to waitlist:", error);
      setSubmitted(true);
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white overflow-x-hidden">
      {/* Subtle grain texture */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.02] z-50" 
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")" }} 
      />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-40 backdrop-blur-md bg-[#030303]/80 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            <a href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white text-sm font-bold">D</span>
              </div>
              <span className="font-semibold text-lg tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>Drishti</span>
            </a>

            <nav className="hidden md:flex items-center gap-8">
              <a href="#product" className="text-sm text-zinc-400 hover:text-white transition-colors">Product</a>
              <a href="#approach" className="text-sm text-zinc-400 hover:text-white transition-colors">Approach</a>
              <a href="/app" className="text-sm text-zinc-400 hover:text-white transition-colors">Login</a>
              <Button 
                onClick={() => setAccessModalOpen(true)}
                className="h-10 px-6 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all"
              >
                Request Access
              </Button>
            </nav>

            <button 
              className="md:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="md:hidden border-t border-white/5 bg-[#030303]/95 backdrop-blur-md"
          >
            <div className="px-6 py-4 space-y-4">
              <a href="#product" className="block text-sm text-zinc-400 hover:text-white">Product</a>
              <a href="#approach" className="block text-sm text-zinc-400 hover:text-white">Approach</a>
              <a href="/app" className="block text-sm text-zinc-400 hover:text-white">Login</a>
              <Button 
                onClick={() => { setAccessModalOpen(true); setMobileMenuOpen(false); }}
                className="w-full h-10 rounded-full bg-white text-black font-medium"
              >
                Request Access
              </Button>
            </div>
          </motion.div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center pt-20 pb-16">
        {/* Gradient orb */}
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gradient-radial from-blue-500/15 via-purple-500/5 to-transparent blur-3xl pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-6 md:px-8 w-full">
          {/* Hero Copy - Centered */}
          <motion.div
            initial="initial"
            animate="animate"
            variants={stagger}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <motion.div 
              variants={fadeUp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8"
            >
              <span className="text-xs font-mono text-zinc-400">Research</span>
              <ChevronRight className="w-3 h-3 text-zinc-600" />
              <span className="text-xs font-mono text-zinc-400">Insights</span>
              <ChevronRight className="w-3 h-3 text-zinc-600" />
              <span className="text-xs font-mono text-zinc-400">Action</span>
            </motion.div>
            
            <motion.h1 
              variants={fadeUp}
              className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05] mb-6"
              style={{ fontFamily: "Manrope, sans-serif" }}
            >
              Intelligence<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400">
                that compounds.
              </span>
            </motion.h1>

            <motion.p 
              variants={fadeUp}
              className="text-lg md:text-xl text-zinc-400 max-w-xl mx-auto mb-10 leading-relaxed"
            >
              From competitor videos to production-ready briefs. 
              One system. Tightly coupled.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={() => setAccessModalOpen(true)}
                className="h-13 px-8 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.1)] group text-base"
              >
                Request Access
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                variant="ghost"
                className="h-13 px-8 rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all text-base"
                asChild
              >
                <a href="#product">See how it works</a>
              </Button>
            </motion.div>
          </motion.div>

          {/* Hero Visual - Linear Style: Large Rotated Overlapping Cards */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            id="product"
            className="relative mt-12 lg:mt-16 h-[550px] sm:h-[600px] lg:h-[700px] overflow-hidden"
            style={{ perspective: "1500px" }}
          >
            {/* Ambient glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-purple-600/15 to-emerald-600/10 blur-[100px] opacity-70" />
            
            {/* CARD 1: Run Analysis - Large, Bottom Left, Slight Rotation */}
            <motion.div
              initial={{ opacity: 0, y: 100, rotateY: -15 }}
              animate={{ opacity: 1, y: 0, rotateY: -8 }}
              transition={{ duration: 0.8, delay: 0.5, type: "spring", stiffness: 50 }}
              className="absolute -left-[5%] sm:left-[2%] lg:left-[5%] bottom-[5%] w-[90%] sm:w-[500px] lg:w-[600px] z-10"
              style={{ 
                transformStyle: "preserve-3d",
                transform: "rotateX(5deg) rotateY(-8deg) rotateZ(-2deg)"
              }}
            >
              <div className="bg-[#111111] border border-white/10 rounded-2xl shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)] overflow-hidden">
                {/* Window chrome */}
                <div className="px-4 py-3 border-b border-white/[0.06] flex items-center gap-2 bg-[#0a0a0a]">
                  <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                  <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                  <div className="w-3 h-3 rounded-full bg-[#28ca42]" />
                  <span className="ml-4 text-[11px] font-medium text-zinc-500">Run Analysis</span>
                </div>
                
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-600/10 flex items-center justify-center border border-blue-500/20">
                      <Play className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-blue-400 uppercase tracking-wider">Research</p>
                      <p className="text-base text-white font-semibold">Competitor Videos</p>
                    </div>
                  </div>
                  
                  {/* Video list */}
                  <div className="space-y-3">
                    {sampleVideos.slice(0, 4).map((video, i) => (
                      <div key={i} className="flex items-center gap-4 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.04] transition-colors">
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${video.color} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                          <Play className="w-5 h-5 text-white/90" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-zinc-200 font-medium truncate">{video.title}</p>
                          <p className="text-xs text-zinc-500">{video.channel} · {video.views}</p>
                        </div>
                        <div className="text-xs text-zinc-600 font-mono">analyzing...</div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 pt-4 border-t border-white/[0.04] flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-500">4 channels · 30 days</span>
                    <span className="text-xs font-medium text-blue-400">74 videos →</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* CARD 2: Patterns - Center, Overlapping, More Rotation */}
            <motion.div
              initial={{ opacity: 0, y: 80, rotateY: 10 }}
              animate={{ opacity: 1, y: 0, rotateY: 5 }}
              transition={{ duration: 0.8, delay: 0.7, type: "spring", stiffness: 50 }}
              className="absolute left-[15%] sm:left-[25%] lg:left-[30%] top-[8%] sm:top-[5%] w-[85%] sm:w-[450px] lg:w-[520px] z-20"
              style={{ 
                transformStyle: "preserve-3d",
                transform: "rotateX(8deg) rotateY(5deg) rotateZ(1deg)"
              }}
            >
              <div className="bg-[#111111] border border-white/10 rounded-2xl shadow-[0_60px_120px_-30px_rgba(0,0,0,0.9)] overflow-hidden">
                {/* Window chrome */}
                <div className="px-4 py-3 border-b border-white/[0.06] flex items-center gap-2 bg-[#0a0a0a]">
                  <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                  <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                  <div className="w-3 h-3 rounded-full bg-[#28ca42]" />
                  <span className="ml-4 text-[11px] font-medium text-zinc-500">Patterns</span>
                </div>
                
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-600/10 flex items-center justify-center border border-purple-500/20">
                      <Sparkles className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-purple-400 uppercase tracking-wider">Insights</p>
                      <p className="text-base text-white font-semibold">Extracted Patterns</p>
                    </div>
                  </div>
                  
                  {/* Pattern cards */}
                  <div className="space-y-3">
                    {samplePatterns.map((pattern, i) => (
                      <div key={i} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <p className="text-sm text-zinc-300 leading-relaxed flex-1">{pattern.text}</p>
                          <span className={`text-[10px] font-semibold px-2 py-1 rounded-md uppercase tracking-wide flex-shrink-0 ${
                            pattern.status === 'confirmed' ? 'bg-emerald-500/20 text-emerald-400' :
                            pattern.status === 'stable' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-amber-500/20 text-amber-400'
                          }`}>
                            {pattern.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                            <motion.div 
                              className={`h-full rounded-full ${
                                pattern.status === 'confirmed' ? 'bg-emerald-500' :
                                pattern.status === 'stable' ? 'bg-blue-500' :
                                'bg-amber-500'
                              }`}
                              initial={{ width: 0 }}
                              animate={{ width: `${pattern.confidence}%` }}
                              transition={{ duration: 1.2, delay: 1 + i * 0.2 }}
                            />
                          </div>
                          <span className="text-xs font-mono text-zinc-400">{pattern.confidence}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-5 pt-4 border-t border-white/[0.04] flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-500">119 patterns tracked</span>
                    <span className="text-xs font-medium text-emerald-400">25 confirmed</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* CARD 3: Brief - Top Right, Smallest, Most Rotation */}
            <motion.div
              initial={{ opacity: 0, y: 60, rotateY: 15 }}
              animate={{ opacity: 1, y: 0, rotateY: 10 }}
              transition={{ duration: 0.8, delay: 0.9, type: "spring", stiffness: 50 }}
              className="absolute right-[-10%] sm:right-[2%] lg:right-[8%] top-[2%] w-[75%] sm:w-[380px] lg:w-[420px] z-30"
              style={{ 
                transformStyle: "preserve-3d",
                transform: "rotateX(10deg) rotateY(10deg) rotateZ(2deg)"
              }}
            >
              <div className="bg-[#111111] border border-white/10 rounded-2xl shadow-[0_70px_140px_-40px_rgba(0,0,0,0.95)] overflow-hidden">
                {/* Window chrome */}
                <div className="px-4 py-3 border-b border-white/[0.06] flex items-center gap-2 bg-[#0a0a0a]">
                  <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                  <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                  <div className="w-3 h-3 rounded-full bg-[#28ca42]" />
                  <span className="ml-4 text-[11px] font-medium text-zinc-500">Creative Brief</span>
                </div>
                
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 flex items-center justify-center border border-emerald-500/20">
                      <FileText className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-emerald-400 uppercase tracking-wider">Action</p>
                      <p className="text-base text-white font-semibold">Generated Brief</p>
                    </div>
                  </div>
                  
                  {/* Brief content */}
                  <div className="p-5 rounded-xl bg-gradient-to-br from-emerald-500/10 to-emerald-500/[0.02] border border-emerald-500/20">
                    <p className="text-base text-white font-semibold mb-5 leading-tight">{sampleBrief.title}</p>
                    
                    <div className="space-y-4">
                      <div className="flex gap-3">
                        <div className="w-1 bg-emerald-500/60 rounded-full flex-shrink-0" />
                        <div>
                          <p className="text-[10px] font-semibold text-emerald-400/80 uppercase tracking-wider mb-1">Hook</p>
                          <p className="text-xs text-zinc-400 leading-relaxed">{sampleBrief.hook}</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <div className="w-1 bg-emerald-500/60 rounded-full flex-shrink-0" />
                        <div>
                          <p className="text-[10px] font-semibold text-emerald-400/80 uppercase tracking-wider mb-1">Format</p>
                          <p className="text-xs text-zinc-400">{sampleBrief.format}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-xs font-medium text-zinc-500">Ready</span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-400">→ Generate Script</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
                    </div>
                  </div>
                  
                  {/* Video list */}
                  <div className="space-y-2.5">
                    {sampleVideos.slice(0, 3).map((video, i) => (
                      <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-white/[0.02] border border-white/5">
                        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${video.color} flex items-center justify-center flex-shrink-0`}>
                          <Play className="w-4 h-4 text-white/80" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-zinc-300 font-medium truncate">{video.title}</p>
                          <p className="text-[10px] text-zinc-600">{video.channel} · {video.views}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-zinc-600">4 channels</span>
                    <span className="text-[10px] font-mono text-blue-400">74 videos →</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Card 2: Patterns - Center Top */}
            <motion.div
              initial={{ opacity: 0, y: -30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.65 }}
              className="absolute left-[50%] -translate-x-1/2 top-[5%] w-[340px] lg:w-[420px] z-20"
            >
              <div className="bg-[#0C0C0C] border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
                {/* Window chrome */}
                <div className="px-4 py-3 border-b border-white/5 flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
                  <span className="ml-3 text-[10px] font-mono text-zinc-600">Patterns</span>
                </div>
                
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/15 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono text-purple-400 uppercase tracking-wider">Insights</p>
                      <p className="text-sm text-white font-medium">Extracted Patterns</p>
                    </div>
                  </div>
                  
                  {/* Pattern cards */}
                  <div className="space-y-2.5">
                    {samplePatterns.map((pattern, i) => (
                      <div key={i} className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <p className="text-[11px] text-zinc-400 leading-relaxed flex-1">{pattern.text}</p>
                          <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase tracking-wide flex-shrink-0 ${
                            pattern.status === 'confirmed' ? 'bg-emerald-500/20 text-emerald-400' :
                            pattern.status === 'stable' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-amber-500/20 text-amber-400'
                          }`}>
                            {pattern.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden">
                            <motion.div 
                              className={`h-full rounded-full ${
                                pattern.status === 'confirmed' ? 'bg-emerald-400' :
                                pattern.status === 'stable' ? 'bg-blue-400' :
                                'bg-amber-400'
                              }`}
                              initial={{ width: 0 }}
                              animate={{ width: `${pattern.confidence}%` }}
                              transition={{ duration: 1, delay: 1 + i * 0.15 }}
                            />
                          </div>
                          <span className="text-[9px] font-mono text-zinc-500">{pattern.confidence}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-zinc-600">119 patterns</span>
                    <span className="text-[10px] font-mono text-emerald-400">25 confirmed</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Card 3: Brief - Right */}
            <motion.div
              initial={{ opacity: 0, x: 40, y: 20 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.6, delay: 0.8 }}
              className="absolute right-0 lg:right-[5%] top-[25%] w-[300px] lg:w-[360px] z-30"
            >
              <div className="bg-[#0C0C0C] border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
                {/* Window chrome */}
                <div className="px-4 py-3 border-b border-white/5 flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
                  <span className="ml-3 text-[10px] font-mono text-zinc-600">Creative Brief</span>
                </div>
                
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                      <FileText className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">Action</p>
                      <p className="text-sm text-white font-medium">Generated Brief</p>
                    </div>
                  </div>
                  
                  {/* Brief content */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-500/10 to-transparent border border-emerald-500/20">
                    <p className="text-sm text-white font-medium mb-4 leading-snug">{sampleBrief.title}</p>
                    
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <div className="w-0.5 bg-emerald-500/50 rounded-full" />
                        <div>
                          <p className="text-[8px] font-mono text-emerald-400/70 uppercase tracking-wider mb-0.5">Hook</p>
                          <p className="text-[10px] text-zinc-400 leading-relaxed">{sampleBrief.hook}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="w-0.5 bg-emerald-500/50 rounded-full" />
                        <div>
                          <p className="text-[8px] font-mono text-emerald-400/70 uppercase tracking-wider mb-0.5">Format</p>
                          <p className="text-[10px] text-zinc-400">{sampleBrief.format}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[10px] font-mono text-zinc-600">Ready</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400">→ Generate Script</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Decorative floating elements */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              transition={{ delay: 1.2 }}
              className="absolute left-[15%] bottom-[10%] w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500/20 to-transparent border border-blue-500/10 blur-sm"
            />
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.3 }}
              transition={{ delay: 1.3 }}
              className="absolute right-[20%] bottom-[5%] w-16 h-16 rounded-xl bg-gradient-to-br from-purple-500/20 to-transparent border border-purple-500/10 blur-sm"
            />
          </motion.div>
        </div>
      </section>

      {/* Approach Section */}
      <section id="approach" className="py-16 md:py-24 relative">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-20"
          >
            <p className="text-xs font-mono tracking-widest uppercase text-zinc-500 mb-4">The approach</p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>
              From raw data to clear decisions
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-1/2 left-[20%] right-[20%] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            
            {[
              { 
                icon: Play, 
                title: "Run Analysis", 
                desc: "Track competitor channels. Capture structured data on titles, hooks, formats, and engagement across custom time windows.",
                anchor: "Any channel count · Up to 180 days",
                gradient: "from-blue-500/10 to-transparent",
                iconBg: "bg-blue-500/15",
                iconColor: "text-blue-400",
                borderColor: "border-blue-500/20 hover:border-blue-500/40"
              },
              { 
                icon: Sparkles, 
                title: "Extract Patterns", 
                desc: "Each analysis builds on the last. Patterns that persist get stronger. Patterns that fade get flagged.",
                anchor: "Cross-report tracking · Confidence scoring",
                gradient: "from-purple-500/10 to-transparent",
                iconBg: "bg-purple-500/15",
                iconColor: "text-purple-400",
                borderColor: "border-purple-500/20 hover:border-purple-500/40"
              },
              { 
                icon: FileText, 
                title: "Generate Briefs", 
                desc: "Convert accumulated intelligence into briefs and scripts. What to make, how to frame it, why now.",
                anchor: "Topic · Hook · Format · Script",
                gradient: "from-emerald-500/10 to-transparent",
                iconBg: "bg-emerald-500/15",
                iconColor: "text-emerald-400",
                borderColor: "border-emerald-500/20 hover:border-emerald-500/40"
              }
            ].map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="relative"
              >
                <div className={`p-8 bg-gradient-to-br ${step.gradient} border ${step.borderColor} rounded-2xl transition-all duration-300 h-full`}>
                  <div className={`w-12 h-12 rounded-xl ${step.iconBg} flex items-center justify-center mb-6`}>
                    <step.icon className={`w-6 h-6 ${step.iconColor}`} />
                  </div>
                  <h3 className="text-xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>{step.title}</h3>
                  <p className="text-zinc-400 leading-relaxed text-[15px] min-h-[72px]">{step.desc}</p>
                  <p className="text-xs font-mono text-zinc-600 pt-4 mt-4 border-t border-white/5">{step.anchor}</p>
                </div>
                <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-[#030303] border border-white/20 flex items-center justify-center text-sm font-mono text-zinc-400">
                  {i + 1}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section className="py-16 md:py-24 bg-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-20"
          >
            <p className="text-xs font-mono tracking-widest uppercase text-zinc-500 mb-4">Capabilities</p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>
              Built for strategic depth
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: "Pattern Compounding",
                desc: "Patterns get stronger with repeated observation. Confidence builds over time, not from single snapshots.",
                color: "blue"
              },
              {
                title: "White Space Detection",
                desc: "Find questions competitors aren't answering. Extracted from real audience signals in comments.",
                color: "purple"
              },
              {
                title: "Video Deep Dives",
                desc: "Understand why specific content performed. Which hook, why that format, what need it addressed.",
                color: "emerald"
              },
              {
                title: "Brief to Script",
                desc: "From insight to production-ready script in one click. Topic, hook, format, structure — all generated.",
                color: "amber"
              }
            ].map((cap, i) => (
              <motion.div
                key={cap.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`p-6 bg-gradient-to-br from-${cap.color}-500/5 to-transparent border border-white/5 hover:border-${cap.color}-500/30 rounded-xl transition-all duration-300`}
              >
                <div className={`w-2 h-2 rounded-full bg-${cap.color}-400 mb-4`} />
                <h3 className="text-base font-semibold mb-2" style={{ fontFamily: "Manrope, sans-serif" }}>{cap.title}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed">{cap.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-t from-blue-500/5 to-transparent">
        <div className="max-w-2xl mx-auto px-6 md:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-6" style={{ fontFamily: "Manrope, sans-serif" }}>
              Clarity before action
            </h2>
            <p className="text-lg text-zinc-400 mb-10">
              For teams who treat content as a strategic function.
            </p>
            <Button 
              onClick={() => setAccessModalOpen(true)}
              className="h-13 px-8 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.1)] text-base"
            >
              Request Access
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white text-xs font-bold">D</span>
              </div>
              <span className="font-semibold text-sm" style={{ fontFamily: "Manrope, sans-serif" }}>Drishti</span>
            </div>
            <p className="text-sm text-zinc-600">
              Strategic intelligence for content decisions.
            </p>
          </div>
        </div>
      </footer>

      {/* Request Access Modal */}
      <Dialog open={accessModalOpen} onOpenChange={setAccessModalOpen}>
        <DialogContent className="bg-[#0A0A0A] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold" style={{ fontFamily: "Manrope, sans-serif" }}>
              Request Access
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Drishti is invite-only. We review requests and reach out if it&apos;s a fit.
            </DialogDescription>
          </DialogHeader>
          
          {!submitted ? (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <Input
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-blue-500/50"
              />
              <Button 
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-lg bg-white text-black font-medium hover:bg-zinc-200 disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Request"}
              </Button>
            </form>
          ) : (
            <div className="mt-4 text-center py-8">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-white font-medium mb-2">You&apos;re on the list!</p>
              <p className="text-sm text-zinc-400">We&apos;ll reach out soon.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
