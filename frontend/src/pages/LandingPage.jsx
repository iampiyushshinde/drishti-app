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

// Sample data - Indian YouTube thumbnails
const sampleVideos = [
  { title: "Why India is Growing So Fast", views: "12M", channel: "Dhruv Rathee", thumb: "https://img.youtube.com/vi/1gKVHJrPmQw/hqdefault.jpg" },
  { title: "iPhone 15 Pro Max Review", views: "8.2M", channel: "Technical Guruji", thumb: "https://img.youtube.com/vi/MvZL3KxVdpI/hqdefault.jpg" },
  { title: "India vs Pakistan T20", views: "15M", channel: "Tanmay Bhat", thumb: "https://img.youtube.com/vi/8pEYw9zWRHs/hqdefault.jpg" },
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
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-none mb-6"
              style={{ fontFamily: "Manrope, sans-serif" }}
            >
              <span className="text-white whitespace-nowrap">Intelligence that compounds.</span>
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

          {/* Hero Visual - Linear Style */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            id="product"
            className="relative mt-16"
            style={{ perspective: "2000px" }}
          >
            {/* Full-width container - no overflow hidden */}
            <div className="relative w-full max-w-[1400px] mx-auto h-[750px] lg:h-[850px]">
              
              {/* CARD 1: Run Analysis - TOP RIGHT (front) */}
              <motion.div
                initial={{ opacity: 0, y: 100 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.5, ease: "easeOut" }}
                className="absolute right-0 lg:right-[5%] top-0 w-[90%] sm:w-[85%] lg:w-[900px] z-30"
                style={{ 
                  transform: "rotateX(10deg) rotateY(-12deg) rotateZ(1deg)",
                  transformStyle: "preserve-3d"
                }}
              >
                <div className="bg-[#0a0a0a] border border-white/[0.08] rounded-2xl shadow-[0_60px_120px_-30px_rgba(0,0,0,0.9)] overflow-hidden">
                  <div className="h-10 px-5 border-b border-white/[0.05] flex items-center bg-[#070707]">
                    <span className="text-xs text-zinc-500 font-medium">Run Analysis — Competitor Videos</span>
                  </div>
                  <div className="p-6">
                    <div className="grid grid-cols-3 gap-4">
                      {sampleVideos.map((video, i) => (
                        <div key={i} className="group rounded-xl overflow-hidden border border-white/[0.06] bg-zinc-900">
                          <div className="aspect-video relative overflow-hidden">
                            <img 
                              src={video.thumb} 
                              alt={video.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              onError={(e) => {
                                e.target.parentElement.innerHTML = `<div class="w-full h-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center"><svg class="w-10 h-10 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>`;
                              }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                            <div className="absolute bottom-3 left-3 right-3">
                              <p className="text-xs text-white font-semibold truncate mb-0.5">{video.title}</p>
                              <p className="text-[10px] text-white/60">{video.channel} · {video.views}</p>
                            </div>
                            <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-[9px] text-white/90 font-medium">12:34</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 flex items-center justify-between">
                      <span className="text-xs text-zinc-500">3 channels · 156 videos analyzed</span>
                      <span className="text-xs text-blue-400 font-medium">Extracting patterns →</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* CARD 2: Patterns - MIDDLE LEFT */}
              <motion.div
                initial={{ opacity: 0, y: 80 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.65, ease: "easeOut" }}
                className="absolute left-0 lg:left-[2%] top-[22%] w-[90%] sm:w-[85%] lg:w-[900px] z-20"
                style={{ 
                  transform: "rotateX(10deg) rotateY(-12deg) rotateZ(1deg)",
                  transformStyle: "preserve-3d"
                }}
              >
                <div className="bg-[#0a0a0a] border border-white/[0.08] rounded-2xl shadow-[0_80px_150px_-40px_rgba(0,0,0,0.85)] overflow-hidden">
                  <div className="h-10 px-5 border-b border-white/[0.05] flex items-center bg-[#070707]">
                    <span className="text-xs text-zinc-500 font-medium">Patterns — Extracted Insights</span>
                  </div>
                  <div className="p-6">
                    <div className="space-y-3">
                      {samplePatterns.map((pattern, i) => (
                        <div key={i} className="flex items-center gap-5 p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                            pattern.status === 'confirmed' ? 'bg-emerald-400' :
                            pattern.status === 'stable' ? 'bg-blue-400' : 'bg-amber-400'
                          }`} />
                          <p className="text-sm text-zinc-300 flex-1">{pattern.text}</p>
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wide ${
                            pattern.status === 'confirmed' ? 'bg-emerald-500/15 text-emerald-400' :
                            pattern.status === 'stable' ? 'bg-blue-500/15 text-blue-400' :
                            'bg-amber-500/15 text-amber-400'
                          }`}>
                            {pattern.status}
                          </span>
                          <div className="w-20 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                            <motion.div 
                              className={`h-full rounded-full ${
                                pattern.status === 'confirmed' ? 'bg-emerald-400' :
                                pattern.status === 'stable' ? 'bg-blue-400' : 'bg-amber-400'
                              }`}
                              initial={{ width: 0 }}
                              animate={{ width: `${pattern.confidence}%` }}
                              transition={{ duration: 1.2, delay: 1 + i * 0.15 }}
                            />
                          </div>
                          <span className="text-sm text-zinc-500 font-mono w-10">{pattern.confidence}%</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 flex items-center justify-between">
                      <span className="text-xs text-zinc-500">119 patterns tracked</span>
                      <span className="text-xs text-emerald-400 font-medium">25 confirmed</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* CARD 3: Brief - BOTTOM LEFT (back) */}
              <motion.div
                initial={{ opacity: 0, y: 60 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.8, ease: "easeOut" }}
                className="absolute -left-[5%] lg:left-0 top-[46%] w-[90%] sm:w-[85%] lg:w-[900px] z-10"
                style={{ 
                  transform: "rotateX(10deg) rotateY(-12deg) rotateZ(1deg)",
                  transformStyle: "preserve-3d"
                }}
              >
                <div className="bg-[#0a0a0a] border border-white/[0.08] rounded-2xl shadow-[0_100px_180px_-50px_rgba(0,0,0,0.8)] overflow-hidden">
                  <div className="h-10 px-5 border-b border-white/[0.05] flex items-center bg-[#070707]">
                    <span className="text-xs text-zinc-500 font-medium">Creative Brief — Ready to Execute</span>
                  </div>
                  <div className="p-6">
                    <div className="flex gap-8">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Generated Brief</span>
                        </div>
                        <h3 className="text-xl text-white font-bold mb-5">{sampleBrief.title}</h3>
                        <div className="space-y-4">
                          <div className="flex gap-3">
                            <div className="w-1 bg-emerald-500/60 rounded-full" />
                            <div>
                              <p className="text-[9px] text-emerald-400/70 font-bold uppercase tracking-wider mb-1">Hook Strategy</p>
                              <p className="text-sm text-zinc-400">{sampleBrief.hook}</p>
                            </div>
                          </div>
                          <div className="flex gap-3">
                            <div className="w-1 bg-emerald-500/60 rounded-full" />
                            <div>
                              <p className="text-[9px] text-emerald-400/70 font-bold uppercase tracking-wider mb-1">Format</p>
                              <p className="text-sm text-zinc-400">{sampleBrief.format}</p>
                            </div>
                          </div>
                          <div className="flex gap-3">
                            <div className="w-1 bg-emerald-500/60 rounded-full" />
                            <div>
                              <p className="text-[9px] text-emerald-400/70 font-bold uppercase tracking-wider mb-1">Angle</p>
                              <p className="text-sm text-zinc-400">{sampleBrief.angle}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="w-52 p-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                        <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider mb-3">Script Preview</p>
                        <div className="space-y-2">
                          <div className="h-2 bg-white/[0.06] rounded w-full" />
                          <div className="h-2 bg-white/[0.06] rounded w-[90%]" />
                          <div className="h-2 bg-white/[0.06] rounded w-[75%]" />
                          <div className="h-2 bg-white/[0.06] rounded w-[85%]" />
                          <div className="h-2 bg-white/[0.06] rounded w-[60%]" />
                        </div>
                        <button className="mt-5 w-full py-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 transition-colors">
                          <span className="text-sm text-emerald-400 font-semibold">Generate Script →</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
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
