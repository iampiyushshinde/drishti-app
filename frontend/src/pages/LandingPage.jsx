import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Play, FileText, Sparkles, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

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

  // Sample data for cards
  const analysisData = [
    { label: 'W1', value: 45 },
    { label: 'W2', value: 52 },
    { label: 'W3', value: 48 },
    { label: 'W4', value: 61 },
    { label: 'W5', value: 58 },
    { label: 'W6', value: 72 },
    { label: 'W7', value: 68 },
    { label: 'W8', value: 85 },
  ];

  const patterns = [
    { status: "emerging", title: '"Why [X] is wrong"', desc: "Contrarian hook pattern", meta: "3 channels · 2 weeks" },
    { status: "fading", title: "Long-form commentary", desc: "Format losing velocity", meta: "Down 34% · 4 analyses" },
    { status: "stable", title: "Mid-form explainers", desc: "Consistent performer", meta: "Top format · 6 analyses" },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white overflow-x-hidden">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-[#0a0a0a]/80 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <a href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <span className="text-white text-sm font-bold">D</span>
              </div>
              <span className="font-semibold text-lg tracking-tight">Drishti</span>
            </a>

            <nav className="hidden md:flex items-center gap-8">
              <a href="#approach" className="text-sm text-zinc-400 hover:text-white transition-colors">Approach</a>
              <a href="#capabilities" className="text-sm text-zinc-400 hover:text-white transition-colors">Capabilities</a>
              <a href="/app" className="text-sm text-zinc-400 hover:text-white transition-colors">Login</a>
              <Button 
                onClick={() => setAccessModalOpen(true)}
                className="h-10 px-6 rounded-full bg-white text-black text-sm font-medium hover:bg-zinc-200 transition-all"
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

      {/* Hero Section - Left/Right Split */}
      <section className="relative min-h-screen flex items-center pt-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Side - Copy */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-8"
            >
              {/* Eyebrow */}
              <p className="text-xs font-mono tracking-[0.2em] uppercase text-zinc-500">
                Know what content works. And why.
              </p>
              
              {/* Headline */}
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight">
                <span className="text-white">Intelligence</span>
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-500">that</span>
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-500 to-purple-500">compounds.</span>
              </h1>

              {/* Subtext */}
              <p className="text-lg text-zinc-400 max-w-md leading-relaxed">
                Patterns get sharper with every analysis. Drishti builds persistent signals, not snapshots.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap gap-4 pt-2">
                <Button 
                  onClick={() => setAccessModalOpen(true)}
                  className="h-12 px-7 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all group"
                >
                  Request Access
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button 
                  variant="ghost"
                  className="h-12 px-7 rounded-full bg-white/5 text-white hover:bg-white/10 transition-all"
                  asChild
                >
                  <a href="#approach">How it works</a>
                </Button>
              </div>
            </motion.div>

            {/* Right Side - Playing Cards Style */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative h-[500px] lg:h-[580px]"
            >
              {/* Card 1: Patterns (Back card - rotated left) */}
              <motion.div
                initial={{ opacity: 0, rotate: -8, y: 20 }}
                animate={{ opacity: 1, rotate: -8, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="absolute top-8 left-0 right-12 lg:right-8"
              >
                <div className="bg-[#111] border border-white/10 rounded-2xl p-5 shadow-2xl">
                  {/* Card Header */}
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs text-zinc-500 font-medium tracking-wide">PATTERNS · EXTRACTED</span>
                    <span className="text-xs text-emerald-400 font-medium">+18% confidence</span>
                  </div>
                  
                  {/* Pattern Items */}
                  <div className="space-y-3">
                    {patterns.map((p, i) => (
                      <div key={i} className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                        <div className="flex items-center gap-2 mb-1.5">
                          <div className={`w-1.5 h-1.5 rounded-full ${
                            p.status === 'emerging' ? 'bg-emerald-400' :
                            p.status === 'fading' ? 'bg-amber-400' : 'bg-blue-400'
                          }`} />
                          <span className={`text-[10px] font-semibold uppercase tracking-wide ${
                            p.status === 'emerging' ? 'text-emerald-400' :
                            p.status === 'fading' ? 'text-amber-400' : 'text-blue-400'
                          }`}>
                            {p.status}
                          </span>
                        </div>
                        <p className="text-sm text-white font-medium mb-0.5">{p.title}</p>
                        <p className="text-xs text-zinc-500">{p.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* Card 2: Analysis (Front card - rotated right) */}
              <motion.div
                initial={{ opacity: 0, rotate: 6, y: 20 }}
                animate={{ opacity: 1, rotate: 6, y: 0 }}
                transition={{ duration: 0.5, delay: 0.45 }}
                className="absolute top-24 left-12 lg:left-8 right-0"
              >
                <div className="bg-[#111] border border-white/10 rounded-2xl p-5 shadow-2xl">
                  {/* Card Header */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs text-zinc-500 font-medium tracking-wide">SIGNAL MEMORY · ANALYSIS #8</span>
                  </div>

                  {/* Chart Label */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] text-zinc-500 font-medium tracking-widest uppercase">Pattern Confidence Over Time</span>
                    <span className="text-xs text-emerald-400 font-medium">+12% vs prior period</span>
                  </div>
                  
                  {/* Bar Chart */}
                  <div className="flex items-end gap-2 h-28 mb-3">
                    {analysisData.map((d, i) => (
                      <motion.div
                        key={i}
                        className="flex-1 bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-sm"
                        initial={{ height: 0 }}
                        animate={{ height: `${d.value}%` }}
                        transition={{ duration: 0.4, delay: 0.6 + i * 0.05 }}
                      />
                    ))}
                  </div>
                  
                  {/* Chart X-Axis */}
                  <div className="flex justify-between text-[10px] text-zinc-600">
                    <span>Analysis 1</span>
                    <span>Analysis 10</span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Approach Section */}
      <section id="approach" className="py-24 lg:py-32 relative">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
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

      {/* Capabilities Section */}
      <section id="capabilities" className="py-24 lg:py-32 bg-[#070707]">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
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
              { title: "Pattern Compounding", desc: "Patterns get stronger with repeated observation. Confidence builds over time, not from single snapshots.", color: "blue" },
              { title: "White Space Detection", desc: "Find questions competitors aren't answering. Extracted from real audience signals in comments.", color: "purple" },
              { title: "Video Deep Dives", desc: "Understand why specific content performed. Which hook, why that format, what need it addressed.", color: "emerald" },
              { title: "Brief to Script", desc: "From insight to production-ready script in one click. Topic, hook, format, structure — all generated.", color: "amber" }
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

      {/* CTA Section */}
      <section className="py-24 lg:py-32 bg-gradient-to-t from-blue-500/5 to-transparent">
        <div className="max-w-2xl mx-auto px-6 lg:px-8 text-center">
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

      {/* Footer */}
      <footer className="py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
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
