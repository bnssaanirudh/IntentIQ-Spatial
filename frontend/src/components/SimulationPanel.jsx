import React, { useCallback, useRef } from "react";
import { useApp } from "../context/AppContext";
import { 
  Users, 
  Briefcase, 
  TrendingUp, 
  Settings2, 
  BarChart3, 
  Building2, 
  Activity, 
  MapPin, 
  Plus, 
  Minus,
  Layers,
  Percent,
  Compass
} from "lucide-react";

const LAYERS = [
  { id: "demand",     label: "Demand Index",  icon: <BarChart3 className="w-3.5 h-3.5" />, color: "text-indigo-400" },
  { id: "rent_growth",label: "Rent Velocity", icon: <Building2 className="w-3.5 h-3.5" />, color: "text-amber-400" },
  { id: "vacancy",    label: "Vacancy Rate",  icon: <Activity className="w-3.5 h-3.5" />, color: "text-rose-400"  },
  { id: "job_growth", label: "Job Creation",  icon: <Briefcase className="w-3.5 h-3.5" />, color: "text-emerald-400"},
  { id: "migration",  label: "Population Δ",  icon: <Users className="w-3.5 h-3.5" />, color: "text-cyan-400"  },
];

function SliderField({ label, icon, value, min, max, step, unit, onChange, description }) {
  const pct = ((value - min) / (max - min)) * 100;
  const isPositive = value > 0;
  const isNegative = value < 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="text-slate-500 opacity-60">{icon}</div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest leading-none">{label}</span>
        </div>
        <div className={`px-2 py-0.5 rounded text-[11px] font-black font-mono
          ${isPositive ? "bg-emerald-500/10 text-emerald-400" : isNegative ? "bg-rose-500/10 text-rose-400" : "bg-white/5 text-slate-500"}`}
        >
          {isPositive ? "+" : ""}{value}{unit}
        </div>
      </div>
      <div className="relative h-6 flex items-center">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full absolute z-10 opacity-0 cursor-pointer h-6"
        />
        {/* Custom Track */}
        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden relative">
          <div 
            className={`h-full transition-all duration-300 ${isNegative ? "bg-rose-500" : "bg-indigo-500"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {/* Custom Thumb approximation */}
        <div 
          className="absolute w-4 h-4 bg-white border-2 border-indigo-600 rounded-full pointer-events-none shadow-xl transition-all duration-300"
          style={{ left: `calc(${pct}% - 8px)` }}
        />
      </div>
      <p className="text-[10px] font-medium text-slate-600 italic leading-none">{description}</p>
    </div>
  );
}

export default function SimulationPanel() {
  const { state, dispatch, runSimulation } = useApp();
  const { simulationDeltas, simulatedScore, demandScore } = state;
  const debounceRef = useRef(null);

  const handleChange = useCallback((key, value) => {
    const nextDeltas = { ...simulationDeltas, [key]: value };
    dispatch({ type: "SET_SIMULATION", payload: nextDeltas });
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      runSimulation(nextDeltas);
    }, 400);
  }, [simulationDeltas, dispatch, runSimulation]);

  const reset = () => {
    const zeroed = { migration: 0, jobGrowth: 0, interestRate: 0 };
    dispatch({ type: "SET_SIMULATION", payload: zeroed });
    dispatch({ type: "SET_SIM_SCORE", payload: null });
  };

  const scoreDiff = simulatedScore !== null ? simulatedScore - (demandScore || 0) : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <Settings2 className="w-4 h-4 text-indigo-400" />
          </div>
          <span className="text-sm font-bold text-white tracking-tight uppercase">Sim Engine</span>
        </div>
        {(simulationDeltas.migration !== 0 || simulationDeltas.jobGrowth !== 0 || simulationDeltas.interestRate !== 0) && (
          <button onClick={reset} className="text-[10px] font-bold text-slate-500 hover:text-white uppercase tracking-widest transition-colors">
            Reset Params
          </button>
        )}
      </div>

      {/* Score Impact Banner */}
      {simulatedScore !== null && scoreDiff !== null && (
        <div className={`glass-card p-4 flex items-center justify-between animate-fade-in border-l-4
          ${scoreDiff > 0 ? "border-l-emerald-500 shadow-emerald-500/10" : scoreDiff < 0 ? "border-l-rose-500 shadow-rose-500/10" : "border-l-white/10"}`}
        >
          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Impact Equilibrium</div>
            <div className="text-2xl font-black text-white tracking-tighter">{simulatedScore}</div>
          </div>
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-black text-xs
            ${scoreDiff > 0 ? "bg-emerald-500/10 text-emerald-500" : scoreDiff < 0 ? "bg-rose-500/10 text-rose-500" : "bg-white/5 text-slate-500"}`}>
            {scoreDiff > 0 ? <Plus className="w-3 h-3" /> : scoreDiff < 0 ? <Minus className="w-3 h-3" /> : null}
            {Math.abs(scoreDiff).toFixed(1)} <span className="text-[10px] ml-0.5 opacity-60">PTS</span>
          </div>
        </div>
      )}

      {/* Sliders */}
      <div className="space-y-8 px-2">
        <SliderField
          label="Inflow Momentum"
          icon={<Users className="w-3.5 h-3.5" />}
          value={simulationDeltas.migration}
          min={-20}
          max={50}
          step={1}
          unit="%"
          onChange={(v) => handleChange("migration", v)}
          description="Simulate regional population surge"
        />
        <SliderField
          label="Job Market Shock"
          icon={<Briefcase className="w-3.5 h-3.5" />}
          value={simulationDeltas.jobGrowth}
          min={-3}
          max={5}
          step={0.1}
          unit=" pp"
          onChange={(v) => handleChange("jobGrowth", v)}
          description="Corporate headquarters move-in / layoff exit"
        />
        <SliderField
          label="Monetary Yield Δ"
          icon={<TrendingUp className="w-3.5 h-3.5" />}
          value={simulationDeltas.interestRate}
          min={-2}
          max={4}
          step={0.25}
          unit=" pp"
          onChange={(v) => handleChange("interestRate", v)}
          description="Adjustment of the effective federal funds rate"
        />
      </div>

      {/* Layer Switcher */}
      <div className="mt-4 pt-4 border-t border-white/5">
        <div className="label-xs mb-4 flex items-center gap-2">
          <Layers className="w-3 h-3" /> Visual Layer Configuration
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {LAYERS.map((layer) => (
            <button
              key={layer.id}
              onClick={() => dispatch({ type: "SET_LAYER", payload: layer.id })}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all
                ${state.activeLayer === layer.id
                  ? "bg-white/5 border-white/10 text-white shadow-inner"
                  : "bg-transparent border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/[0.02]"
                }`}
            >
              {layer.icon}
              <span className={`text-xs font-bold uppercase tracking-wide ${state.activeLayer === layer.id ? "text-white" : ""}`}>{layer.label}</span>
              {state.activeLayer === layer.id && (
                <div className="ml-auto flex items-center gap-2">
                   <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                   <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Active</span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Permit Markers Toggle */}
      <button
        onClick={() => dispatch({ type: "TOGGLE_MARKERS" })}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all group
          ${state.showMarkers
            ? "border-cyan-500/30 bg-cyan-500/5 text-cyan-400"
            : "border-white/5 bg-white/[0.02] text-slate-600 hover:text-slate-400"}`}
      >
        <MapPin className={`w-4 h-4 ${state.showMarkers ? "text-cyan-400" : "text-slate-700"}`} />
        <span className="text-xs font-bold uppercase tracking-wide">Infrastructure Permits</span>
        <div className={`ml-auto px-2 py-0.5 rounded text-[9px] font-black tracking-widest
          ${state.showMarkers ? "bg-cyan-500/20 text-cyan-400" : "bg-white/5 text-slate-700"}`}>
          {state.showMarkers ? "ENABLED" : "DISABLED"}
        </div>
      </button>

      <div className="mt-4 flex items-center gap-2 px-2 opacity-30">
        <Compass className="w-3 h-3 text-slate-500" />
        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em]">Spatial Logic v1.4.2</span>
      </div>
    </div>
  );
}

