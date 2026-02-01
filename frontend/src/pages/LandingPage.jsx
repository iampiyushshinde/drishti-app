import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Layers, Lightbulb, Target, TrendingUp, BarChart3, Eye, Zap, Menu, X } from "lucide-react";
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
      // Still show success to user (might be duplicate)
      setSubmitted(true);
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white overflow-x-hidden">
      {/* Noise texture overlay */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-50" 
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")" }} 
      />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-40 backdrop-blur-md bg-[#030303]/80 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            <a href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white text-sm font-bold">D</span>
              </div>
              <span className="font-semibold text-lg tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>Drishti</span>
            </a>

            <nav className="hidden md:flex items-center gap-8">
              <a href="#approach" className="text-sm text-zinc-400 hover:text-white transition-colors">Approach</a>
              <a href="#capabilities" className="text-sm text-zinc-400 hover:text-white transition-colors">Capabilities</a>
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
              <a href="#approach" className="block text-sm text-zinc-400 hover:text-white">Approach</a>
              <a href="#capabilities" className="block text-sm text-zinc-400 hover:text-white">Capabilities</a>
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
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[700px] bg-gradient-radial from-blue-500/20 via-transparent to-transparent blur-3xl pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-6 md:px-8 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left: Copy - 5 columns */}
            <motion.div
              initial="initial"
              animate="animate"
              variants={stagger}
              className="lg:col-span-5"
            >
              <motion.p 
                variants={fadeUp}
                className="text-xs font-mono tracking-widest uppercase text-blue-400 mb-5"
              >
                Know What Content Works. And Why.
              </motion.p>
              <motion.h1 
                variants={fadeUp}
                className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05] mb-8"
                style={{ fontFamily: "Manrope, sans-serif" }}
              >
                Intelligence<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                  that compounds.
                </span>
              </motion.h1>

              <motion.p 
                variants={fadeUp}
                className="text-lg text-zinc-400 max-w-md mb-8 leading-relaxed"
              >
                Patterns get sharper with every analysis. Drishti builds persistent signals, not snapshots.
              </motion.p>

              <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={() => setAccessModalOpen(true)}
                  className="h-12 px-8 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.15)] group"
                >
                  Request Access
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button 
                  variant="ghost"
                  className="h-12 px-8 rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all"
                  asChild
                >
                  <a href="#approach">How it works</a>
                </Button>
              </motion.div>
            </motion.div>

            {/* Right: Signal Memory Visualization - 7 columns, larger */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative hidden lg:block lg:col-span-7"
            >
              <div className="bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                {/* Window chrome */}
                <div className="px-5 py-3.5 border-b border-white/5 flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
                  <span className="ml-4 text-[11px] font-mono text-zinc-600">Signal Memory · Analysis #8</span>
                </div>
                
                {/* Content */}
                <div className="p-8">
                  {/* Pattern confidence over time */}
                  <div className="mb-8">
                    <div className="flex items-center justify-between text-[11px] mb-4">
                      <span className="font-mono text-zinc-500 tracking-wide">PATTERN CONFIDENCE OVER TIME</span>
                      <span className="font-mono text-emerald-400">+12% vs prior period</span>
                    </div>
                    <div className="flex gap-2 items-end h-24">
                      {[45, 52, 58, 55, 68, 72, 78, 82, 85, 91].map((v, i) => (
                        <div key={i} className="flex-1 bg-white/5 rounded-sm overflow-hidden h-full flex flex-col justify-end">
                          <motion.div 
                            className="bg-gradient-to-t from-blue-600/70 to-blue-400/90 rounded-sm"
                            initial={{ height: 0 }}
                            animate={{ height: `${v}%` }}
                            transition={{ duration: 0.6, delay: 0.4 + i * 0.04 }}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-zinc-600 mt-2">
                      <span>Analysis 1</span>
                      <span>Analysis 10</span>
                    </div>
                  </div>

                  {/* Signal cards grid */}
                  <div className="grid grid-cols-3 gap-4">
                    {/* Emerging */}
                    <div className="p-5 bg-emerald-500/5 rounded-xl border border-emerald-500/10">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-[10px] font-mono text-emerald-400 tracking-wide">EMERGING</span>
                      </div>
                      <p className="text-sm text-zinc-200 font-medium mb-1">&quot;Why [X] is wrong&quot;</p>
                      <p className="text-[11px] text-zinc-500">Contrarian hook pattern</p>
                      <p className="text-[10px] text-zinc-600 mt-3">3 channels · 2 weeks</p>
                    </div>

                    {/* Fading */}
                    <div className="p-5 bg-amber-500/5 rounded-xl border border-amber-500/10">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 rounded-full bg-amber-400" />
                        <span className="text-[10px] font-mono text-amber-400 tracking-wide">FADING</span>
                      </div>
                      <p className="text-sm text-zinc-200 font-medium mb-1">Long-form commentary</p>
                      <p className="text-[11px] text-zinc-500">Format losing velocity</p>
                      <p className="text-[10px] text-zinc-600 mt-3">Down 34% · 4 analyses</p>
                    </div>

                    {/* Stable */}
                    <div className="p-5 bg-blue-500/5 rounded-xl border border-blue-500/10">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 rounded-full bg-blue-400" />
                        <span className="text-[10px] font-mono text-blue-400 tracking-wide">STABLE</span>
                      </div>
                      <p className="text-sm text-zinc-200 font-medium mb-1">Mid-form explainers</p>
                      <p className="text-[11px] text-zinc-500">Consistent performer</p>
                      <p className="text-[10px] text-zinc-600 mt-3">Top format · 6 analyses</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Glow effect */}
              <div className="absolute -inset-6 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-blue-500/10 blur-3xl -z-10 rounded-3xl" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Approach */}
      <section id="approach" className="py-20 md:py-32 relative bg-[#030303]">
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
              From raw data to clear calls
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            
            {[
              { 
                icon: Layers, 
                title: "Run Analysis", 
                desc: "Track competitor channels over custom time windows. Capture structured data on titles, hooks, formats, and engagement.",
                anchor: "Any channel count · Up to 180 days",
                gradient: "from-blue-500/10 to-transparent",
                iconBg: "bg-blue-500/15",
                iconColor: "text-blue-400",
                borderColor: "border-blue-500/20 hover:border-blue-500/40"
              },
              { 
                icon: Lightbulb, 
                title: "Patterns", 
                desc: "Each analysis builds on the last. Patterns that persist get stronger. Patterns that fade get flagged.",
                anchor: "Cross-report tracking · Persistence scoring",
                gradient: "from-purple-500/10 to-transparent",
                iconBg: "bg-purple-500/15",
                iconColor: "text-purple-400",
                borderColor: "border-purple-500/20 hover:border-purple-500/40"
              },
              { 
                icon: Target, 
                title: "Briefs", 
                desc: "Convert accumulated intelligence into briefs: what to make, how to frame it, why now.",
                anchor: "Topic · Hook · Format · Timing",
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
                <div className={`p-6 bg-gradient-to-br ${step.gradient} border ${step.borderColor} rounded-2xl transition-all duration-300 h-full`}>
                  <div className={`w-10 h-10 rounded-xl ${step.iconBg} flex items-center justify-center mb-5`}>
                    <step.icon className={`w-5 h-5 ${step.iconColor}`} />
                  </div>
                  <h3 className="text-lg font-semibold mb-2" style={{ fontFamily: "Manrope, sans-serif" }}>{step.title}</h3>
                  <p className="text-zinc-400 leading-relaxed text-sm">{step.desc}</p>
                  <p className="text-[11px] font-mono text-zinc-600 pt-4 mt-4 border-t border-white/5">{step.anchor}</p>
                </div>
                <div className="absolute -top-3 -left-3 w-7 h-7 rounded-full bg-[#030303] border border-white/20 flex items-center justify-center text-xs font-mono text-zinc-400">
                  {i + 1}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="py-20 md:py-32 bg-[#0A0A0A]">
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {/* Signal Memory - Hero card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="md:col-span-3 p-10 md:p-12 bg-gradient-to-br from-blue-500/10 via-transparent to-purple-500/5 border border-blue-500/20 rounded-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 blur-3xl rounded-full" />
              <div className="relative max-w-2xl">
                <div className="flex items-center gap-3 mb-5">
                  <TrendingUp className="w-8 h-8 text-blue-400" />
                  <span className="text-[10px] font-mono text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded tracking-wide">CORE CAPABILITY</span>
                </div>
                <h3 className="text-2xl md:text-3xl font-semibold mb-4" style={{ fontFamily: "Manrope, sans-serif" }}>Patterns</h3>
                <p className="text-zinc-400 leading-relaxed text-lg mb-8">
                  Most tools show snapshots. Drishti remembers. Each analysis compounds into persistent intelligence about what works, what&apos;s changing, and what&apos;s next.
                </p>
                <div className="flex flex-wrap gap-6 text-sm">
                  <div className="flex items-center gap-2 text-zinc-400">
                    <div className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>Emerging patterns</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-400">
                    <div className="w-2 h-2 rounded-full bg-amber-400" />
                    <span>Fading signals</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-400">
                    <div className="w-2 h-2 rounded-full bg-blue-400" />
                    <span>Stable winners</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* White Space */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="p-8 md:p-10 bg-gradient-to-br from-white/5 to-transparent border border-white/5 rounded-2xl"
            >
              <BarChart3 className="w-7 h-7 text-purple-400 mb-5" />
              <h3 className="text-xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>White Space</h3>
              <p className="text-zinc-400 leading-relaxed text-[15px]">
                Find questions competitors aren&apos;t answering. Extracted from real audience signals.
              </p>
            </motion.div>

            {/* Video Deep Dives */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="p-8 md:p-10 bg-gradient-to-br from-white/5 to-transparent border border-white/5 rounded-2xl"
            >
              <Eye className="w-7 h-7 text-emerald-400 mb-5" />
              <h3 className="text-xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>Video Deep Dives</h3>
              <p className="text-zinc-400 leading-relaxed text-[15px]">
                Understand why specific content performed. Which hook, why that format, what need it addressed.
              </p>
            </motion.div>

            {/* Strategic Briefs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="p-8 md:p-10 bg-gradient-to-br from-white/5 to-transparent border border-white/5 rounded-2xl"
            >
              <Zap className="w-7 h-7 text-amber-400 mb-5" />
              <h3 className="text-xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>Strategic Briefs</h3>
              <p className="text-zinc-400 leading-relaxed text-[15px]">
                Built from real signals and pattern analysis. Topic, hook, format, timing — all grounded in data.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Sample Output */}
      <section className="py-20 md:py-32">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <p className="text-xs font-mono tracking-widest uppercase text-zinc-500 mb-4">Sample output</p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>
              What Drishti surfaces
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
            {/* Patterns Output */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
                <span className="text-[11px] font-mono text-zinc-500">PATTERNS · 6 CHANNELS</span>
                <span className="text-[10px] font-mono text-emerald-400">12 confirmed</span>
              </div>
              <div className="p-5 space-y-3">
                {[
                  { status: "confirmed", title: "Tutorial-style drives 3x watch time", confidence: 94 },
                  { status: "confirmed", title: "Question-based titles outperform", confidence: 89 },
                  { status: "emerging", title: "Contrarian hooks gaining traction", confidence: 72 },
                  { status: "stable", title: "Mid-form (5-8 min) optimal", confidence: 86 },
                  { status: "fading", title: "Long-form commentary declining", confidence: 45 },
                ].map((p, i) => (
                  <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      p.status === 'confirmed' ? 'bg-emerald-400' :
                      p.status === 'emerging' ? 'bg-blue-400' :
                      p.status === 'stable' ? 'bg-purple-400' : 'bg-amber-400'
                    }`} />
                    <p className="text-sm text-zinc-300 flex-1">{p.title}</p>
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase ${
                      p.status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-400' :
                      p.status === 'emerging' ? 'bg-blue-500/10 text-blue-400' :
                      p.status === 'stable' ? 'bg-purple-500/10 text-purple-400' :
                      'bg-amber-500/10 text-amber-400'
                    }`}>
                      {p.status}
                    </span>
                    <span className="text-xs text-zinc-600 font-mono w-8 text-right">{p.confidence}%</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Brief Output */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
                <span className="text-[11px] font-mono text-zinc-500">GENERATED BRIEF</span>
                <span className="text-[10px] font-mono text-blue-400">From 12 patterns</span>
              </div>
              <div className="p-5">
                <h4 className="text-lg text-white font-semibold mb-4">Index Funds vs Direct Stocks: What&apos;s Right for You?</h4>
                <div className="space-y-4">
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <p className="text-[10px] font-mono text-zinc-500 mb-1">HOOK</p>
                    <p className="text-sm text-zinc-300">Comparison format + question hook = proven performer</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <p className="text-[10px] font-mono text-zinc-500 mb-1">FORMAT</p>
                    <p className="text-sm text-zinc-300">Tutorial-style explainer (8-12 min)</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <p className="text-[10px] font-mono text-zinc-500 mb-1">ANGLE</p>
                    <p className="text-sm text-zinc-300">Balanced pros/cons with clear recommendation</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5">
                    <p className="text-[10px] font-mono text-zinc-500 mb-1">WHY NOW</p>
                    <p className="text-sm text-zinc-300">High search intent, low quality supply in market</p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Run Analysis - Full Width with Thumbnails */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="lg:col-span-2 bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
                <span className="text-[11px] font-mono text-zinc-500">RUN ANALYSIS · COMPETITOR VIDEOS</span>
                <span className="text-[10px] font-mono text-blue-400">6 channels · 156 videos</span>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {[
                    { title: "Why West Bengal's Debt Problem", channel: "Zerodha", views: "1.2M", thumbnail: "https://img.youtube.com/vi/Wj7td9tvj6o/maxresdefault.jpg" },
                    { title: "Small Finance Banks Trust", channel: "Wint Wealth", views: "890K", thumbnail: "https://img.youtube.com/vi/DmsYK5v1AUw/maxresdefault.jpg" },
                    { title: "Smart Payment Guide", channel: "PhonePe", views: "2.1M", thumbnail: "https://img.youtube.com/vi/DRcNnwM-suk/maxresdefault.jpg" },
                    { title: "India's Largest Pharma", channel: "Groww", views: "1.5M", thumbnail: "https://img.youtube.com/vi/Ph_oP5DkVZ8/maxresdefault.jpg" },
                    { title: "Credit Card Strategy", channel: "ET Money", views: "980K", thumbnail: "https://img.youtube.com/vi/Wj7td9tvj6o/hqdefault.jpg" },
                    { title: "Tax Saving Mistakes", channel: "CA Rachana", views: "750K", thumbnail: "https://img.youtube.com/vi/DmsYK5v1AUw/hqdefault.jpg" },
                  ].map((video, i) => (
                    <div key={i} className="rounded-lg overflow-hidden border border-white/5 bg-black">
                      <div className="aspect-video relative overflow-hidden">
                        <img 
                          src={video.thumbnail} 
                          alt={video.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                        <div className="absolute bottom-1.5 left-1.5 right-1.5">
                          <p className="text-[10px] text-white font-medium truncate">{video.title}</p>
                          <p className="text-[9px] text-white/60">{video.channel}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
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
              className="h-12 px-8 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.15)]"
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
            <div className="flex items-center gap-2">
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
