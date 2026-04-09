import React, { useState, useRef } from "react";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import MapDashboard from "./components/MapDashboard";
import AICopilot from "./components/AICopilot";
import SimulationPanel from "./components/SimulationPanel";
import MetricsCards from "./components/MetricsCards";
import LandingPage from "./components/LandingPage";
import { 
  Search, 
  Map as MapIcon, 
  BarChart3, 
  Settings2, 
  MessageSquare, 
  ArrowLeft,
  Loader2,
  TrendingUp,
  Globe
} from "lucide-react";
import "./index.css";

const POPULAR_CITIES = ["Austin", "Dallas", "Miami", "Seattle", "Denver"];

function TopBar() {
  const navigate = useNavigate();
  const { state, loadCity } = useApp();
  const { loading, city, error } = state;
  const [input, setInput] = useState("");
  const inputRef = useRef(null);

  const handleSearch = () => {
    const q = input.trim();
    if (!q) return;
    loadCity(q);
    setInput("");
    inputRef.current?.blur();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="flex-shrink-0 h-16 flex items-center gap-6 px-6 border-b border-white/5 bg-[#020205]/80 backdrop-blur-xl z-[1001]">
      {/* Back to Home */}
      <button 
        onClick={() => navigate("/")}
        className="p-2 hover:bg-white/5 rounded-lg transition-colors group"
        title="Back to Landing Page"
      >
        <ArrowLeft className="w-5 h-5 text-slate-500 group-hover:text-white" />
      </button>

      {/* Logo */}
      <div className="flex items-center gap-3 flex-shrink-0 cursor-pointer" onClick={() => navigate("/")}>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-indigo-900/20">
          <MapIcon className="w-5 h-5" />
        </div>
        <div className="hidden lg:block">
          <div className="text-sm font-bold text-white tracking-tight">IntentIQ Spatial</div>
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Real Estate Intel</div>
        </div>
      </div>

      {/* Search */}
      <div className="flex-1 flex items-center gap-3 max-w-2xl px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus-within:border-indigo-500/50 transition-all">
        <Search className="w-4 h-4 text-slate-500" />
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Analyze a market (e.g. Austin, TX)..."
          className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
        />
        {loading && <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />}
      </div>

      {/* Quick Access */}
      <div className="hidden xl:flex items-center gap-2">
        {POPULAR_CITIES.map((c) => (
          <button
            key={c}
            onClick={() => loadCity(c)}
            className={`text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg border transition-all
              ${city === c
                ? "bg-indigo-600/20 border-indigo-500/40 text-indigo-300"
                : "bg-white/5 border-white/5 text-slate-500 hover:text-white hover:bg-white/10"}`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Status */}
      {city && !loading && (
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">{city} LIVE</span>
        </div>
      )}
    </div>
  );
}

function LeftPanel() {
  const [activeTab, setActiveTab] = useState("metrics");

  const tabs = [
    { id: "metrics",   label: "Intelligence", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "simulator", label: "Simulator",    icon: <Settings2 className="w-4 h-4" /> },
    { id: "copilot",   label: "AI Expert",    icon: <MessageSquare className="w-4 h-4" /> },
  ];

  return (
    <div className="w-96 flex-shrink-0 flex flex-col border-r border-white/5 bg-[#020205] relative z-[1000]">
      {/* Tabs */}
      <div className="flex border-b border-white/5 p-2 gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all
              ${activeTab === tab.id
                ? "bg-white/5 text-white shadow-inner shadow-white/5"
                : "text-slate-500 hover:text-slate-300 hover:bg-white/[0.02]"}`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {activeTab === "metrics" && <MetricsCards />}
        {activeTab === "simulator" && <div className="p-6"><SimulationPanel /></div>}
        {activeTab === "copilot" && <AICopilot />}
      </div>
    </div>
  );
}

function Dashboard() {
  const { state } = useApp();
  
  return (
    <div className="flex flex-col h-screen bg-[#020205] overflow-hidden">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <LeftPanel />
        <div className="flex-1 relative">
          <MapDashboard />
          {state.loading && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50">
              <div className="glass-heavy px-6 py-4 flex items-center gap-4 border-indigo-500/30">
                <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                <div>
                  <div className="text-sm font-bold text-white tracking-tight uppercase">Quant Engine Working</div>
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                    Analyzing FRED & Google Search Demand
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
