import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Layers, Lightbulb, Target, TrendingUp, BarChart3, Eye, Zap, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email) {
      setSubmitted(true);
      // In production, send to backend
    }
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
            {/* Logo */}
            <a href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white text-sm font-bold">D</span>
              </div>
              <span className="font-semibold text-lg tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>Drishti</span>
            </a>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-8">
              <a href="#how-it-works" className="text-sm text-zinc-400 hover:text-white transition-colors">How it works</a>
              <a href="#capabilities" className="text-sm text-zinc-400 hover:text-white transition-colors">Capabilities</a>
              <Button 
                onClick={() => setAccessModalOpen(true)}
                className="h-10 px-6 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all"
              >
                Request Access
              </Button>
            </nav>

            {/* Mobile Menu Button */}
            <button 
              className="md:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="md:hidden border-t border-white/5 bg-[#030303]/95 backdrop-blur-md"
          >
            <div className="px-6 py-4 space-y-4">
              <a href="#how-it-works" className="block text-sm text-zinc-400 hover:text-white">How it works</a>
              <a href="#capabilities" className="block text-sm text-zinc-400 hover:text-white">Capabilities</a>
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
      <section className="relative min-h-screen flex items-center justify-center pt-20">
        {/* Gradient glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gradient-radial from-blue-500/15 via-transparent to-transparent blur-3xl pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-6 md:px-8 text-center relative z-10">
          <motion.div
            initial="initial"
            animate="animate"
            variants={stagger}
          >
            {/* Eyebrow */}
            <motion.p 
              variants={fadeUp}
              className="text-sm font-mono tracking-wider uppercase text-zinc-500 mb-6"
            >
              Strategic Intelligence
            </motion.p>

            {/* Headline */}
            <motion.h1 
              variants={fadeUp}
              className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight leading-[1.1] mb-6"
              style={{ fontFamily: "Manrope, sans-serif" }}
            >
              See patterns.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                Make decisions.
              </span>
            </motion.h1>

            {/* Subheadline */}
            <motion.p 
              variants={fadeUp}
              className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              Drishti transforms competitive signals into strategic clarity. 
              Understand what&apos;s working, what&apos;s changing, and what to do next.
            </motion.p>

            {/* CTA */}
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={() => setAccessModalOpen(true)}
                className="h-12 px-8 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all shadow-[0_0_30px_rgba(255,255,255,0.2)] group"
              >
                Request Access
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                variant="ghost"
                className="h-12 px-8 rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all"
                asChild
              >
                <a href="#how-it-works">See how it works</a>
              </Button>
            </motion.div>
          </motion.div>

          {/* Scroll indicator */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
            className="absolute bottom-10 left-1/2 -translate-x-1/2"
          >
            <div className="w-6 h-10 rounded-full border border-white/20 flex items-start justify-center p-2">
              <motion.div 
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="w-1 h-2 bg-white/50 rounded-full"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 md:py-32 relative">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <p className="text-sm font-mono tracking-wider uppercase text-zinc-500 mb-4">How it works</p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>
              From signals to decisions
            </h2>
          </motion.div>

          {/* 3-Step Flow */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 relative">
            {/* Connecting line (desktop only) */}
            <div className="hidden md:block absolute top-1/2 left-[16.67%] right-[16.67%] h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
            
            {[
              { icon: Layers, title: "Signals", desc: "Continuous monitoring of competitive content, performance metrics, and audience responses." },
              { icon: Lightbulb, title: "Insights", desc: "AI-powered pattern recognition surfaces what's working, what's fading, and emerging opportunities." },
              { icon: Target, title: "Decisions", desc: "Actionable briefs and strategic recommendations ready for execution." }
            ].map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="relative"
              >
                <div className="p-8 bg-[#0A0A0A] border border-white/10 rounded-2xl hover:border-white/20 transition-colors h-full">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-6">
                    <step.icon className="w-6 h-6 text-blue-400" />
                  </div>
                  <h3 className="text-xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>{step.title}</h3>
                  <p className="text-zinc-400 leading-relaxed">{step.desc}</p>
                </div>
                {/* Step number */}
                <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-[#030303] border border-white/10 flex items-center justify-center text-sm font-mono text-zinc-500">
                  {i + 1}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="py-24 md:py-32 bg-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <p className="text-sm font-mono tracking-wider uppercase text-zinc-500 mb-4">Capabilities</p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>
              Intelligence at every layer
            </h2>
          </motion.div>

          {/* Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Large card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="md:col-span-2 p-8 bg-gradient-to-br from-white/5 to-transparent border border-white/5 rounded-2xl"
            >
              <TrendingUp className="w-8 h-8 text-blue-400 mb-6" />
              <h3 className="text-2xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>Pattern Recognition</h3>
              <p className="text-zinc-400 leading-relaxed mb-6">
                Identify what's working across competitors — hooks, formats, timing patterns — and understand why before you create.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Hook Evolution", "Format Trends", "Engagement Signals"].map(tag => (
                  <span key={tag} className="px-3 py-1 text-xs font-mono bg-white/5 rounded-full text-zinc-400">{tag}</span>
                ))}
              </div>
            </motion.div>

            {/* Small card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="p-8 bg-gradient-to-br from-purple-500/10 to-transparent border border-white/5 rounded-2xl"
            >
              <BarChart3 className="w-8 h-8 text-purple-400 mb-6" />
              <h3 className="text-xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>Signal Memory</h3>
              <p className="text-zinc-400 leading-relaxed">
                Cumulative intelligence that compounds over time. Every analysis builds on the last.
              </p>
            </motion.div>

            {/* Small card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="p-8 bg-gradient-to-br from-emerald-500/10 to-transparent border border-white/5 rounded-2xl"
            >
              <Eye className="w-8 h-8 text-emerald-400 mb-6" />
              <h3 className="text-xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>Deep Dives</h3>
              <p className="text-zinc-400 leading-relaxed">
                Evidence-based analysis of why specific content performs. Understand causality, not just correlation.
              </p>
            </motion.div>

            {/* Large card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="md:col-span-2 p-8 bg-gradient-to-br from-white/5 to-transparent border border-white/5 rounded-2xl"
            >
              <Zap className="w-8 h-8 text-amber-400 mb-6" />
              <h3 className="text-2xl font-semibold mb-3" style={{ fontFamily: "Manrope, sans-serif" }}>Strategic Briefs</h3>
              <p className="text-zinc-400 leading-relaxed mb-6">
                Turn intelligence into action. Get ready-to-execute creative briefs grounded in competitive reality.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Topic Selection", "Hook Strategy", "Format Fit", "Timing"].map(tag => (
                  <span key={tag} className="px-3 py-1 text-xs font-mono bg-white/5 rounded-full text-zinc-400">{tag}</span>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Sample Insights (Fake Dashboard) */}
      <section className="py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <p className="text-sm font-mono tracking-wider uppercase text-zinc-500 mb-4">Sample Output</p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>
              Intelligence in action
            </h2>
          </motion.div>

          {/* Fake Dashboard */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
          >
            {/* Dashboard Header */}
            <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500/50" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                <div className="w-3 h-3 rounded-full bg-green-500/50" />
              </div>
              <span className="text-xs font-mono text-zinc-600">Signal Memory Report</span>
            </div>

            {/* Dashboard Content */}
            <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Key Insights */}
              <div className="md:col-span-2 space-y-4">
                <p className="text-xs font-mono uppercase text-zinc-500 mb-3">Key Insights</p>
                {[
                  "Explainer formats outperforming commentary by 2.3x",
                  "\"Why\" hooks driving 40% higher engagement this month",
                  "Mid-form (5-10m) showing strongest velocity signals",
                  "Weekend posting underperforming — weekday AM optimal"
                ].map((insight, i) => (
                  <div key={i} className="flex items-start gap-3 text-sm">
                    <span className="text-blue-400 mt-0.5">•</span>
                    <span className="text-zinc-300">{insight}</span>
                  </div>
                ))}
              </div>

              {/* Stats */}
              <div className="space-y-4">
                <p className="text-xs font-mono uppercase text-zinc-500 mb-3">This Period</p>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Videos Analyzed", value: "127" },
                    { label: "Avg Engagement", value: "4.2%" },
                    { label: "Top Format", value: "Mid" },
                    { label: "Signals", value: "23" }
                  ].map(stat => (
                    <div key={stat.label} className="p-3 bg-white/5 rounded-lg">
                      <p className="text-2xl font-bold font-mono text-white">{stat.value}</p>
                      <p className="text-xs text-zinc-500">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 md:py-32 bg-gradient-to-t from-blue-500/5 to-transparent">
        <div className="max-w-3xl mx-auto px-6 md:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-6" style={{ fontFamily: "Manrope, sans-serif" }}>
              Clarity before action
            </h2>
            <p className="text-lg text-zinc-400 mb-10">
              Drishti is currently invite-only. Request access to join the waitlist.
            </p>
            <Button 
              onClick={() => setAccessModalOpen(true)}
              className="h-12 px-8 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition-all shadow-[0_0_30px_rgba(255,255,255,0.2)]"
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
              © {new Date().getFullYear()} Drishti. Strategic intelligence for content decisions.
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
              Drishti is currently invite-only. Enter your email to join the waitlist.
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
                className="w-full h-12 rounded-lg bg-white text-black font-medium hover:bg-zinc-200"
              >
                Join Waitlist
              </Button>
            </form>
          ) : (
            <div className="mt-4 text-center py-8">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-white font-medium mb-2">You&apos;re on the list</p>
              <p className="text-sm text-zinc-400">We&apos;ll be in touch when your access is ready.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
