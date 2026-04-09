import React, { createContext, useContext, useReducer, useCallback } from "react";
import { ingestMarket, getGeoJSON, simulate, askCopilot } from "../services/api";

const AppContext = createContext(null);

const initialState = {
  city: "",
  loading: false,
  error: null,
  marketData: null,
  geoJSON: null,
  demandScore: null,
  confidenceScore: null,
  topNeighborhoods: [],
  activeLayer: "demand",
  showMarkers: true,
  simulationDeltas: { migration: 0, jobGrowth: 0, interestRate: 0 },
  simulatedScore: null,
  copilotHistory: [],
  copilotLoading: false,
  mapAction: null,   // { type, layer, target_neighborhood }
  cityCenter: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_LOADING":     return { ...state, loading: action.payload };
    case "SET_ERROR":       return { ...state, error: action.payload, loading: false };
    case "SET_MARKET":      return { ...state, ...action.payload, loading: false, error: null };
    case "SET_LAYER":       return { ...state, activeLayer: action.payload };
    case "TOGGLE_MARKERS":  return { ...state, showMarkers: !state.showMarkers };
    case "SET_SIMULATION":  return { ...state, simulationDeltas: action.payload };
    case "SET_SIM_SCORE":   return { ...state, simulatedScore: action.payload };
    case "SET_GEO":         return { ...state, geoJSON: action.payload };
    case "ADD_COPILOT":     return { ...state, copilotHistory: [...state.copilotHistory, action.payload] };
    case "SET_COPILOT_LOADING": return { ...state, copilotLoading: action.payload };
    case "SET_MAP_ACTION":  return { ...state, mapAction: action.payload };
    default:                return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const loadCity = useCallback(async (city) => {
    if (!city.trim()) return;
    dispatch({ type: "SET_LOADING", payload: true });
    try {
      const [market, geo] = await Promise.all([
        ingestMarket(city),
        getGeoJSON(city),
      ]);
      dispatch({
        type: "SET_MARKET",
        payload: {
          city,
          marketData: market,
          geoJSON: geo,
          demandScore: market.demand_score,
          confidenceScore: market.confidence_score,
          topNeighborhoods: geo.top_neighborhoods || [],
          cityCenter: geo.city_center || null,
        },
      });
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message || "Failed to load market data." });
    }
  }, []);

  const runSimulation = useCallback(async (deltas) => {
    if (!state.city) return;
    dispatch({ type: "SET_SIMULATION", payload: deltas });
    try {
      const result = await simulate({
        city: state.city,
        migration_delta: deltas.migration,
        job_growth_delta: deltas.jobGrowth,
        interest_rate_delta: deltas.interestRate,
      });
      dispatch({ type: "SET_SIM_SCORE", payload: result.demand_score });
      if (result.geojson) {
        dispatch({ type: "SET_GEO", payload: result.geojson });
      }
    } catch (err) {
      console.error("Simulation error:", err);
    }
  }, [state.city]);

  const sendCopilotQuery = useCallback(async (query) => {
    if (!query.trim()) return;
    dispatch({ type: "ADD_COPILOT", payload: { role: "user", text: query } });
    dispatch({ type: "SET_COPILOT_LOADING", payload: true });
    try {
      const result = await askCopilot({ query, city: state.city || "Austin" });
      dispatch({ type: "ADD_COPILOT", payload: { role: "ai", text: result.response, action: result.action } });
      if (result.action) {
        dispatch({ type: "SET_MAP_ACTION", payload: result.action });
        // Apply layer changes from copilot
        if (result.action.type === "toggle_layer") {
          dispatch({ type: "SET_LAYER", payload: result.action.layer });
        } else if (result.action.type === "toggle_markers") {
          dispatch({ type: "TOGGLE_MARKERS" });
        }
      }
    } catch (err) {
      dispatch({ type: "ADD_COPILOT", payload: { role: "ai", text: "Sorry, I couldn't process that query. Try asking about rent growth, vacancy rates, or job growth.", action: null } });
    } finally {
      dispatch({ type: "SET_COPILOT_LOADING", payload: false });
    }
  }, [state.city]);

  return (
    <AppContext.Provider value={{ state, dispatch, loadCity, runSimulation, sendCopilotQuery }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
};
