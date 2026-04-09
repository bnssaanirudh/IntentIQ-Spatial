import React from "react";
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from "recharts";
import { useApp } from "../context/AppContext";
import { 
  TrendingUp, 
  ShieldCheck, 
  Award, 
  Building2, 
  Briefcase, 
  Users, 
  Percent, 
  Clock,
  Activity,
  ChevronRight,
  Search
} from "lucide-react";

function ScoreRing({ score, color, size = 70 }) {
  const data = [{ value: score, fill: color }];
  return (
    <div style={{ width: size, height: size }} className="relative flex-shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          innerRadius="70%"
          outerRadius="100%"
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar
            background={{ fill: "rgba(255,255,255,0.05)" }}
            dataKey="value"
            angleAxisId={0}
            cornerRadius={4}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-bold text-white tracking-tight">{score}</span>
      </div>
    </div>
  );
}

function getScoreColor(score) {
  if (score >= 80) return "#22d3ee";
  if (score >= 65) return "#10b981";
  if (score >= 45) return "#f59e0b";
  if (score >= 25) return "#f97316";
  return "#f43f5e";
}

function getScoreLabel(score) {
  if (score >= 80) return "Institutional Grade";
  if (score >= 65) return "Strong Growth";
  if (score >= 45) return "Stable Market";
  if (score >= 25) return "Weak Demand";
  return "High Volatility";
}

function SkeletonCard({ className = "" }) {
  return (
    <div className={`glass-card p-5 animate-pulse ${className}`}>
      <div className="skeleton h-3 w-20 mb-4 rounded opacity-20" />
      <div className="skeleton h-8 w-16 rounded opacity-10" />
    </div>
  );
}

export default function MetricsCards() {
  const { state } = useApp();
  const { demandScore, confidenceScore, topNeighborhoods, simulatedScore, marketData, loading } = state;

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!demandScore) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center opacity-50">
        <div className="w-16 h-16 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center mb-6">
          <Building2 className="w-8 h-8 text-slate-600" />
        </div>
        <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-wide">Enter Market Focus</h3>
        <p className="text-xs text-slate-500 max-w-[200px] leading-relaxed">
          Establish a focus area to begin geospatial intelligence analysis.
        </p>
      </div>
    );
  }

  const displayedScore = simulatedScore ?? demandScore;
  const scoreColor = getScoreColor(displayedScore);
  const econ = marketData?.economic || {};
  const housing = marketData?.housing || {};

  return (
    <div className="flex flex-col gap-4 p-6 animate-fade-in custom-scrollbar">
      {/* ── Demand Score Card ── */}
      <div className="glass-card p-6 border-indigo-500/20 shadow-indigo-500/5">
        <div className="flex items-center justify-between mb-4">
          <div className="label-xs">Geo-Demand Equilibrium</div>
          <Activity className="w-4 h-4 text-indigo-400 opacity-50" />
        </div>
        <div className="flex items-center gap-5">
          <ScoreRing score={displayedScore} color={scoreColor} size={72} />
          <div>
            <div className="text-3xl font-black text-white tracking-tighter">{displayedScore}</div>
            <div className="text-[10px] font-black uppercase tracking-[0.15em] mt-1" style={{ color: scoreColor }}>
              {getScoreLabel(displayedScore)}
            </div>
          </div>
        </div>
        {/* Weights legend */}
        <div className="mt-6 pt-6 border-t border-white/5 space-y-2">
          {[
            { label: "Economic Velocity", pct: "30%", color: "#10b981", icon: <TrendingUp className="w-3 h-3" /> },
            { label: "Search Momentum", pct: "20%", color: "#22d3ee", icon: <Search className="w-3 h-3" /> },
            { label: "Rental Appreciation", pct: "30%", color: "#f59e0b", icon: <Building2 className="w-3 h-3" /> },
            { label: "Migration Inflow", pct: "20%", color: "#8b5cf6", icon: <Users className="w-3 h-3" /> },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-2 text-slate-400">
                <div className="w-1 h-1 rounded-full" style={{ background: item.color }} />
                <span>{item.label}</span>
              </div>
              <span className="font-bold text-slate-500">{item.pct}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Confidence Score Card ── */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="label-xs">Data Fidelity</div>
          <ShieldCheck className="w-4 h-4 text-emerald-500 opacity-50" />
        </div>
        <div className="flex items-center gap-4">
          <ScoreRing score={confidenceScore} color={getScoreColor(confidenceScore)} size={52} />
          <div>
            <div className="text-xl font-bold text-white tracking-tight">{confidenceScore}<span className="text-xs text-slate-500 ml-1">FIW</span></div>
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">
              {econ.source?.includes("live") ? "Source: FRED Real-time" : "Modeled Projection"}
            </div>
          </div>
        </div>
      </div>

      {/* ── Top Neighborhoods ── */}
      <div className="glass-card p-5">
        <div className="label-xs mb-4">Market Alpha Opportunities</div>
        <div className="space-y-3">
          {topNeighborhoods.slice(0, 3).map((n, i) => (
            <div key={n.name} className="flex items-center gap-3">
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black
                ${i === 0 ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/20" :
                  i === 1 ? "bg-white/5 text-slate-500 border border-white/10" :
                            "bg-white/5 text-slate-600 border border-white/10 opacity-60"}`}
              >
                0{i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-white truncate uppercase tracking-wide">{n.name}</div>
              </div>
              <div className="flex items-center gap-2">
                 <div className="text-[10px] font-bold text-slate-500">{n.score}</div>
                 <ChevronRight className="w-3 h-3 text-slate-700" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Quick Stats ── */}
      <div className="grid grid-cols-2 gap-3 pb-8">
        {[
          { label: "Mkt Rent", value: `$${Math.round(housing.avg_monthly_rent / 100) / 10}k`, icon: <Building2 className="w-3 h-3" /> },
          { label: "Vacancy", value: `${housing.vacancy_rate_pct}%`, icon: <Percent className="w-3 h-3" /> },
          { label: "Jobs", value: `${econ.job_growth_pct}%`, icon: <Briefcase className="w-3 h-3" /> },
          { label: "Econ", value: `${econ.unemployment_rate}%`, icon: <Activity className="w-3 h-3" /> },
        ].map(({ label, value, icon }) => (
          <div key={label} className="bg-white/[0.03] border border-white/5 rounded-xl p-3">
            <div className="flex items-center gap-2 text-slate-500 mb-1.5">
               {icon}
               <span className="text-[10px] font-bold uppercase tracking-widest leading-none">{label}</span>
            </div>
            <div className="text-sm font-bold text-white tracking-tight">{value}</div>
          </div>
        ))}
      </div>

      {/* Freshness badge */}
      {marketData?.fetched_at && (
        <div className="fixed bottom-0 left-0 w-96 p-3 bg-[#020205] border-t border-white/5 flex items-center justify-center gap-2">
          <Clock className="w-3 h-3 text-slate-600" />
          <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">
            Last Engine Sync: {new Date(marketData.fetched_at).toLocaleTimeString()}
          </span>
        </div>
      )}
    </div>
  );
}

