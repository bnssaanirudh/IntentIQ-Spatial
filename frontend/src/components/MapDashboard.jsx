import React, { useEffect, useRef, useState } from "react";
import { 
  MapContainer, 
  TileLayer, 
  Polygon, 
  Marker, 
  Popup, 
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet.heat";
import { useApp } from "../context/AppContext";

// ─── Custom Heatmap Component ───
function HeatmapLayer({ points, layer }) {
  const map = useMap();
  const heatLayerRef = useRef(null);

  useEffect(() => {
    if (!map || !points) return;

    // Gradient based on active layer
    const gradient = 
      layer === "vacancy"    ? { 0.4: "blue", 0.6: "lime", 1: "red" } :
      layer === "rent_growth"? { 0.4: "green", 0.6: "yellow", 1: "orange" } :
      { 0.4: "blue", 0.6: "cyan", 1: "white" };

    // Clear previous
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    // Leaflet.heat expects [lat, lng, intensity]
    const data = points.map(p => [p.lat, p.lng, p.weight]);
    
    heatLayerRef.current = L.heatLayer(data, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      gradient: gradient
    }).addTo(map);

    return () => {
      if (heatLayerRef.current) map.removeLayer(heatLayerRef.current);
    };
  }, [map, points, layer]);

  return null;
}

// ─── Map Controller (for Pan/Zoom) ───
function MapController({ center, zoom, action, geoJSON }) {
  const map = useMap();
  const prevAction = useRef(null);

  useEffect(() => {
    if (center) {
      map.setView([center.lat, center.lng], zoom || 11, { animate: true });
    }
  }, [center, zoom, map]);

  useEffect(() => {
    if (!action || action === prevAction.current) return;
    prevAction.current = action;

    if (action.type === "zoom_neighborhood" && action.target_neighborhood) {
      const feat = geoJSON?.features?.find(
        (f) => f.properties.name.toLowerCase().includes(action.target_neighborhood.toLowerCase())
      );
      if (feat) {
        map.setView([feat.properties.center_lat, feat.properties.center_lng], 14, { animate: true });
      }
    } else if (action.type === "reset_view" && center) {
      map.setView([center.lat, center.lng], 11, { animate: true });
    }
  }, [action, center, map, geoJSON]);

  return null;
}

const LAYER_COLORS = {
  demand:     { fill: "#6366f1", stroke: "#818cf8" },
  rent_growth:{ fill: "#f59e0b", stroke: "#fbbf24" },
  vacancy:    { fill: "#f43f5e", stroke: "#fb7185" },
  job_growth: { fill: "#10b981", stroke: "#34d399" },
  migration:  { fill: "#22d3ee", stroke: "#67e8f9" },
};

function scoreToColor(score, layer = "demand") {
  const base = LAYER_COLORS[layer] || LAYER_COLORS.demand;
  const alpha = 0.15 + (score / 100) * 0.60;
  return { ...base, fillOpacity: alpha, strokeOpacity: 0.7 };
}

// Fix Leaflet Default Icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

export default function MapDashboard() {
  const { state } = useApp();
  const { geoJSON, activeLayer, showMarkers, mapAction, cityCenter, loading } = state;

  const defaultCenter = cityCenter || { lat: 30.2672, lng: -97.7431 };

  return (
    <div className="w-full h-full relative bg-surface-900">
      <MapContainer
        center={[defaultCenter.lat, defaultCenter.lng]}
        zoom={11}
        className="w-full h-full"
        zoomControl={false}
        attributionControl={false}
      >
        {/* controller for programmatic movement */}
        <MapController 
          center={cityCenter} 
          zoom={11} 
          action={mapAction} 
          geoJSON={geoJSON} 
        />

        {/* Dark Matter Tiles (Free & Beautiful) */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />

        {/* Heatmap Layer */}
        {geoJSON?.heatmap_points && (
          <HeatmapLayer points={geoJSON.heatmap_points} layer={activeLayer} />
        )}

        {/* Neighborhood Polygons */}
        {geoJSON?.features?.map((feature, idx) => {
          const positions = feature.geometry.coordinates[0].map(([lng, lat]) => [lat, lng]);
          const score = feature.properties.demand_score;
          const col = scoreToColor(score, activeLayer);

          return (
            <Polygon
              key={idx}
              positions={positions}
              pathOptions={{
                fillColor: col.fill,
                fillOpacity: col.fillOpacity,
                color: col.stroke,
                opacity: col.strokeOpacity,
                weight: 1,
              }}
            >
              <Popup className="custom-popup">
                <div className="bg-[#020205] text-white p-4 rounded-xl min-w-[200px] border border-white/10 shadow-2xl">
                  <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Submarket Sector</div>
                  <div className="text-sm font-bold text-white mb-3 tracking-tight">{feature.properties.name}</div>
                  
                  <div className="space-y-2 pt-3 border-t border-white/5">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-500 font-bold uppercase tracking-wider">Demand Index</span>
                      <span className="font-bold text-emerald-400">{feature.properties.demand_score}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-500 font-bold uppercase tracking-wider">Avg Rent</span>
                      <span className="font-bold text-white">${feature.properties.avg_rent}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-500 font-bold uppercase tracking-wider">Vacancy Rate</span>
                      <span className="font-bold text-white">{feature.properties.vacancy_rate}%</span>
                    </div>
                  </div>
                </div>
              </Popup>
            </Polygon>
          );
        })}


        {/* Development Permit Markers */}
        {showMarkers && geoJSON?.features
          ?.filter((f) => f.properties.demand_score > 65)
          .map((feature, idx) => (
            <Marker
              key={`marker-${idx}`}
              position={[feature.properties.center_lat + 0.003, feature.properties.center_lng + 0.003]}
            >
              <Popup>
                <div className="text-xs font-bold text-cyan-400">
                  New Development: {feature.properties.name}
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-[1000] flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full border-4 border-brand-500 border-t-transparent animate-spin mb-4" />
          <p className="text-white font-medium">Updating Reality Engine...</p>
        </div>
      )}
    </div>
  );
}
