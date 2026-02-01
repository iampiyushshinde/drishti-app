import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Play, FileText, Sparkles, Menu, X, ChevronRight } from "lucide-react";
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

// Real thumbnails from actual YouTube videos in the system
const realVideos = [
  { 
    title: "Why West Bengal's SMALL Debt Is a BIG Problem!", 
    channel: "Zerodha", 
    views: "1.2M",
    thumbnail: "https://img.youtube.com/vi/Wj7td9tvj6o/maxresdefault.jpg"
  },
  { 
    title: "The Reason I Trust Small Finance Banks", 
    channel: "Wint Wealth", 
    views: "890K",
    thumbnail: "https://img.youtube.com/vi/DmsYK5v1AUw/maxresdefault.jpg"
  },
  { 
    title: "Why Time in Market Beats Timing", 
    channel: "PhonePe", 
    views: "2.1M",
    thumbnail: "https://img.youtube.com/vi/DRcNnwM-suk/maxresdefault.jpg"
  },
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
    <div className="min-h-screen bg-[#0a0a0a] text-white overflow-x-hidden">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-[#0a0a0a]/80 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between h-16">
            <a href="/" className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <span className="text-white text-xs font-bold">D</span>
              </div>
              <span className="font-semibold text-base tracking-tight">Drishti</span>
            </a>

            <nav className="hidden md:flex items-center gap-8">
              <a href="#product" className="text-sm text-zinc-400 hover:text-white transition-colors">Product</a>
              <a href="#approach" className="text-sm text-zinc-400 hover:text-white transition-colors">Approach</a>
              <a href="/app" className="text-sm text-zinc-400 hover:text-white transition-colors">Login</a>
              <Button 
                onClick={() => setAccessModalOpen(true)}
                className="h-9 px-5 rounded-full bg-white text-black text-sm font-medium hover:bg-zinc-200 transition-all"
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
            className="md:hidden border-t border-white/5 bg-[#0a0a0a]/95 backdrop-blur-md"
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
      <section className="relative pt-28 pb-8 md:pt-36 md:pb-12">
        <div className="max-w-7xl mx-auto px-6">
          
          {/* Centered Hero Copy */}
          <motion.div
            initial="initial"
            animate="animate"
            variants={stagger}
            className="text-center mb-12 md:mb-16"
          >
            {/* Eyebrow */}
            <motion.div 
              variants={fadeUp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-6"
            >
              <span className="text-xs text-zinc-400">Research</span>
              <ChevronRight className="w-3 h-3 text-zinc-600" />
              <span className="text-xs text-zinc-400">Insights</span>
              <ChevronRight className="w-3 h-3 text-zinc-600" />
              <span className="text-xs text-zinc-400">Action</span>
            </motion.div>
            
            {/* Main Headline */}
            <motion.h1 
              variants={fadeUp}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-5"
            >
              Intelligence that compounds.
            </motion.h1>

            {/* Subheadline */}
            <motion.p 
              variants={fadeUp}
              className="text-base md:text-lg text-zinc-400 max-w-lg mx-auto mb-8"
            >
              From competitor videos to production-ready briefs.
              <br className="hidden sm:block" />
              One system. Tightly coupled.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={() => setAccessModalOpen(true)}
                className="h-12 px-8 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all group"
              >
                Request Access
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                variant="ghost"
                className="h-12 px-8 rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all"
                asChild
              >
                <a href="#product">See how it works</a>
              </Button>
            </motion.div>
          </motion.div>

          {/* Hero Visual - Overlapping Cards */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            id="product"
            className="relative"
            style={{ perspective: "2000px" }}
          >
            {/* Cards Container - Full width utilization */}
            <div className="relative w-full h-[600px] sm:h-[680px] lg:h-[720px]">
              
              {/* Card 1: Run Analysis - TOP, spans most of width */}
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.4 }}
                className="absolute left-0 right-0 top-0 mx-auto w-[95%] lg:w-[90%] z-30"
                style={{ 
                  transform: "rotateX(8deg) rotateY(-3deg)",
                  transformStyle: "preserve-3d"
                }}
              >
                <div className="bg-[#111] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                  {/* Window Header */}
                  <div className="h-11 px-4 border-b border-white/5 flex items-center gap-2 bg-[#0c0c0c]">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-[#ff5f57]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#ffbd2e]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#28ca42]"></div>
                    </div>
                    <span className="text-xs text-zinc-500 ml-2">Run Analysis — Competitor Videos</span>
                  </div>
                  {/* Content */}
                  <div className="p-5 sm:p-6">
                    <div className="grid grid-cols-3 gap-3 sm:gap-4">
                      {realVideos.map((video, i) => (
                        <div key={i} className="group rounded-lg overflow-hidden border border-white/5 bg-[#0a0a0a]">
                          <div className="aspect-video relative overflow-hidden">
                            <img 
                              src={video.thumbnail} 
                              alt={video.title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                            <div 
                              className="w-full h-full bg-gradient-to-br from-zinc-700 to-zinc-900 items-center justify-center hidden"
                            >
                              <Play className="w-8 h-8 text-white/30" />
                            </div>
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                            <div className="absolute bottom-2 sm:bottom-3 left-2 sm:left-3 right-2 sm:right-3">
                              <p className="text-xs sm:text-sm text-white font-medium truncate">{video.title}</p>
                              <p className="text-[10px] sm:text-xs text-white/60">{video.channel} · {video.views}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 sm:mt-5 flex items-center justify-between">
                      <span className="text-xs text-zinc-500">6 channels · 156 videos analyzed</span>
                      <span className="text-xs text-blue-400 font-medium">Extracting patterns →</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Card 2: Patterns - MIDDLE LEFT */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.55 }}
                className="absolute left-0 top-[38%] w-[92%] sm:w-[70%] lg:w-[60%] z-20"
                style={{ 
                  transform: "rotateX(6deg) rotateY(-5deg)",
                  transformStyle: "preserve-3d"
                }}
              >
                <div className="bg-[#111] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                  {/* Window Header */}
                  <div className="h-11 px-4 border-b border-white/5 flex items-center gap-2 bg-[#0c0c0c]">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-[#ff5f57]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#ffbd2e]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#28ca42]"></div>
                    </div>
                    <span className="text-xs text-zinc-500 ml-2">Patterns — Extracted Insights</span>
                  </div>
                  {/* Content */}
                  <div className="p-5 sm:p-6">
                    <div className="space-y-2 sm:space-y-3">
                      {samplePatterns.map((pattern, i) => (
                        <div key={i} className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg bg-white/[0.02] border border-white/5">
                          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                            pattern.status === 'confirmed' ? 'bg-emerald-400' :
                            pattern.status === 'stable' ? 'bg-blue-400' : 'bg-amber-400'
                          }`} />
                          <p className="text-xs sm:text-sm text-zinc-300 flex-1">{pattern.text}</p>
                          <span className={`text-[9px] sm:text-[10px] font-semibold px-2 py-0.5 rounded uppercase ${
                            pattern.status === 'confirmed' ? 'bg-emerald-500/15 text-emerald-400' :
                            pattern.status === 'stable' ? 'bg-blue-500/15 text-blue-400' :
                            'bg-amber-500/15 text-amber-400'
                          }`}>
                            {pattern.status}
                          </span>
                          <span className="text-xs text-zinc-500 font-mono hidden sm:block">{pattern.confidence}%</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 sm:mt-5 flex items-center justify-between">
                      <span className="text-xs text-zinc-500">119 patterns tracked</span>
                      <span className="text-xs text-emerald-400 font-medium">25 confirmed</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Card 3: Brief - BOTTOM RIGHT */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.7 }}
                className="absolute right-0 top-[52%] w-[92%] sm:w-[70%] lg:w-[58%] z-10"
                style={{ 
                  transform: "rotateX(4deg) rotateY(-6deg)",
                  transformStyle: "preserve-3d"
                }}
              >
                <div className="bg-[#111] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                  {/* Window Header */}
                  <div className="h-11 px-4 border-b border-white/5 flex items-center gap-2 bg-[#0c0c0c]">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-[#ff5f57]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#ffbd2e]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#28ca42]"></div>
                    </div>
                    <span className="text-xs text-zinc-500 ml-2">Creative Brief — Ready to Execute</span>
                  </div>
                  {/* Content */}
                  <div className="p-5 sm:p-6">
                    <div className="flex gap-4 sm:gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-3">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wide">Generated Brief</span>
                        </div>
                        <h3 className="text-sm sm:text-lg text-white font-semibold mb-4">{sampleBrief.title}</h3>
                        <div className="space-y-3">
                          <div className="flex gap-2">
                            <div className="w-0.5 bg-emerald-500/60 rounded-full" />
                            <div>
                              <p className="text-[9px] text-emerald-400/70 font-semibold uppercase mb-0.5">Hook Strategy</p>
                              <p className="text-xs sm:text-sm text-zinc-400">{sampleBrief.hook}</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <div className="w-0.5 bg-emerald-500/60 rounded-full" />
                            <div>
                              <p className="text-[9px] text-emerald-400/70 font-semibold uppercase mb-0.5">Format</p>
                              <p className="text-xs sm:text-sm text-zinc-400">{sampleBrief.format}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="w-28 sm:w-40 p-3 sm:p-4 rounded-lg bg-white/[0.02] border border-white/5">
                        <p className="text-[9px] text-zinc-500 font-semibold uppercase mb-2">Script Preview</p>
                        <div className="space-y-1.5">
                          <div className="h-1.5 bg-white/[0.08] rounded w-full" />
                          <div className="h-1.5 bg-white/[0.08] rounded w-[90%]" />
                          <div className="h-1.5 bg-white/[0.08] rounded w-[75%]" />
                          <div className="h-1.5 bg-white/[0.08] rounded w-[85%]" />
                        </div>
                        <button className="mt-4 w-full py-2 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 transition-colors">
                          <span className="text-[10px] sm:text-xs text-emerald-400 font-medium">Generate Script →</span>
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

      {/* Approach Section - RESTORED */}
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
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight">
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
                  <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                  <p className="text-zinc-400 leading-relaxed text-[15px] min-h-[72px]">{step.desc}</p>
                  <p className="text-xs font-mono text-zinc-600 pt-4 mt-4 border-t border-white/5">{step.anchor}</p>
                </div>
                <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-[#0a0a0a] border border-white/20 flex items-center justify-center text-sm font-mono text-zinc-400">
                  {i + 1}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Section - RESTORED */}
      <section className="py-16 md:py-24 bg-[#070707]">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-20"
          >
            <p className="text-xs font-mono tracking-widest uppercase text-zinc-500 mb-4">Capabilities</p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight">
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
                className="p-6 bg-white/[0.02] border border-white/5 hover:border-white/10 rounded-xl transition-all duration-300"
              >
                <div className={`w-2 h-2 rounded-full mb-4 ${
                  cap.color === 'blue' ? 'bg-blue-400' :
                  cap.color === 'purple' ? 'bg-purple-400' :
                  cap.color === 'emerald' ? 'bg-emerald-400' : 'bg-amber-400'
                }`} />
                <h3 className="text-base font-semibold mb-2">{cap.title}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed">{cap.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section - RESTORED */}
      <section className="py-16 md:py-24 bg-gradient-to-t from-blue-500/5 to-transparent">
        <div className="max-w-2xl mx-auto px-6 md:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-6">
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

      {/* Footer - RESTORED */}
      <footer className="py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <span className="text-white text-xs font-bold">D</span>
              </div>
              <span className="font-semibold text-sm">Drishti</span>
            </div>
            <p className="text-sm text-zinc-600">
              Strategic intelligence for content decisions.
            </p>
          </div>
        </div>
      </footer>

      {/* Request Access Modal */}
      <Dialog open={accessModalOpen} onOpenChange={setAccessModalOpen}>
        <DialogContent className="bg-[#111] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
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
                className="h-12 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-violet-500/50"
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
