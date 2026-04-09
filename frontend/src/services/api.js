import axios from "axios";

const BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

/**
 * Trigger multi-source ETL ingestion for a city.
 * Returns unified MarketProfile + Demand/Confidence scores.
 */
export const ingestMarket = async (city) => {
  const { data } = await api.get(`/market/ingest`, { params: { city } });
  return data;
};

/**
 * Get map-ready GeoJSON with neighborhood polygons and heatmap points.
 */
export const getGeoJSON = async (city) => {
  const { data } = await api.get(`/market/geojson`, { params: { city } });
  return data;
};

/**
 * Run scenario simulation with slider deltas.
 */
export const simulate = async ({ city, migration_delta, job_growth_delta, interest_rate_delta }) => {
  const { data } = await api.post(`/simulate`, {
    city,
    migration_delta,
    job_growth_delta,
    interest_rate_delta,
  });
  return data;
};

/**
 * Ask the AI copilot a natural language question.
 */
export const askCopilot = async ({ query, city }) => {
  const { data } = await api.post(`/copilot/ask`, { query, city });
  return data;
};

export default api;
