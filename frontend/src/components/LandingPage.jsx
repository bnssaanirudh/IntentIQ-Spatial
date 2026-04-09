import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  BarChart3, 
  Map as MapIcon, 
  Zap, 
  ChevronRight, 
  Search, 
  Layers, 
  ShieldCheck 
} from "lucide-react";

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#020205] text-white overflow-x-hidden relative">
      <div className="glow-mesh" />

      {/* Navigation */}
      <nav className="relative z-50 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <MapIcon className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">IntentIQ Spatial</span>
        </div>
        <div className="flex items-center gap-8">
          <a href="#features" className="text-sm text-slate-400 hover:text-white transition-colors">Intelligence</a>
          <a href="#simulator" className="text-sm text-slate-400 hover:text-white transition-colors">Simulation</a>
          <button 
            onClick={() => navigate("/dashboard")}
            className="px-6 py-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-sm font-medium transition-all"
          >
            Sign In
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 pt-20 pb-32 px-6 flex flex-col items-center text-center max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-widest mb-8">
            <Zap className="w-3 h-3" /> Real-time Geospatial Intelligence
          </div>
          <h1 className="text-hero mb-8">
            The Future of <br />
            <span className="text-indigo-500">Spatial Decisions</span>
          </h1>
          <p className="text-subtitle mb-12">
            Ingest, normalize, and visualize real estate market demand across millions 
            of data points. Build scenarios, simulate growth, and deploy capital with 
            unmatched confidence.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={() => navigate("/dashboard")}
              className="btn-primary"
            >
              Launch Dashboard <ChevronRight className="w-5 h-5" />
            </button>
            <button className="btn-secondary">
              View Case Studies
            </button>
          </div>
        </motion.div>

        {/* Dashboard Teaser */}
        <motion.div 
          className="mt-24 relative group"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 1 }}
        >
          <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-3xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
          <div className="relative glass-heavy overflow-hidden border border-white/10 shadow-2xl">
            <img 
              src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=2070" 
              alt="Dashboard Preview" 
              className="w-full h-auto opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#020205] via-transparent to-transparent"></div>
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section id="features" className="relative z-10 py-32 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: <Search className="w-8 h-8 text-indigo-400" />,
              title: "Proprietary Ingestion",
              desc: "Concurrent multi-source ETL pipeline pulling from FRED, Google Trends, and regional Census bureaus."
            },
            {
              icon: <Layers className="w-8 h-8 text-cyan-400" />,
              title: "Scoring Engine",
              desc: "Weighted composite scoring (Rent growth, Job growth, Migration) with sub-neighborhood precision."
            },
            {
              icon: <ShieldCheck className="w-8 h-8 text-emerald-400" />,
              title: "Scenario Simulator",
              desc: "Test macro-economic shocks in real-time. Visualize the visual impact of migration and rate shifts."
            }
          ].map((f, i) => (
            <div key={i} className="glass-card p-8">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-6">
                {f.icon}
              </div>
              <h3 className="text-xl font-bold mb-3">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-12 px-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-4 opacity-50">
          <MapIcon className="w-4 h-4" />
          <span className="text-sm font-bold uppercase tracking-widest">IntentIQ Spatial</span>
        </div>
        <p className="text-slate-600 text-xs">
          Built for the Future of Geospatial Real Estate Analysis. © 2026 IQ Systems.
        </p>
      </footer>
    </div>
  );
}
