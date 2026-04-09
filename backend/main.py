"""
IntentIQ Spatial — FastAPI Backend Entry Point
Registers all API routes with full CORS support.

Endpoints:
  GET  /market/ingest?city={city}     - Full multi-source ETL pipeline
  GET  /market/geojson?city={city}    - Map-ready GeoJSON spatial data
  POST /simulate                      - Scenario recalculation
  POST /copilot/ask                   - AI copilot NLP query

Run with: uvicorn main:app --reload --port 8000
"""

import asyncio
from typing import Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from engine.ingestion import ingest_market
from engine.scoring import calculate_demand_score, calculate_confidence_score, recalculate_scores
from engine.normalizer import market_to_geojson
from ai.copilot import parse_query

# ─────────────────────────────────────────────
#  In-memory cache (city -> market_profile)
#  In production, replace with Firebase Firestore
# ─────────────────────────────────────────────
_cache: dict = {}

app = FastAPI(
    title="IntentIQ Spatial API",
    description="Geospatial Real Estate Intelligence Engine — Multi-source ETL + AI Copilot",
    version="1.0.0",
)

# Allow all origins for hackathon / local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────
#  Pydantic Request Models
# ─────────────────────────────────────────────

class SimulateRequest(BaseModel):
    city: str
    migration_delta: float = 0.0   # % change e.g. +10
    job_growth_delta: float = 0.0  # % pts e.g. +1.5
    interest_rate_delta: float = 0.0  # % pts e.g. +2.0


class CopilotRequest(BaseModel):
    query: str
    city: str = "Austin"


# ─────────────────────────────────────────────
#  Routes
# ─────────────────────────────────────────────

@app.get("/")
async def root():
    return {
        "name": "IntentIQ Spatial API",
        "version": "1.0.0",
        "status": "live",
        "endpoints": [
            "GET /market/ingest?city={city}",
            "GET /market/geojson?city={city}",
            "POST /simulate",
            "POST /copilot/ask",
        ],
    }


@app.get("/market/ingest")
async def market_ingest(city: str = Query(..., description="City name e.g. Austin, Dallas, Miami")):
    """
    Trigger the full multi-source ETL pipeline for a city.
    Returns a unified MarketProfile with Demand & Confidence scores.
    Concurrent fetches from FRED, Google Trends, Zillow (mock), and Census (mock).
    """
    city_key = city.lower().strip()

    # Check in-memory cache (60-min TTL in production)
    if city_key in _cache:
        cached = _cache[city_key]
        cached["_cached"] = True
        return cached

    try:
        market_profile = await ingest_market(city)
        demand_score = calculate_demand_score(market_profile)
        confidence_score = calculate_confidence_score(market_profile)

        result = {
            **market_profile,
            "demand_score": demand_score,
            "confidence_score": confidence_score,
            "_cached": False,
        }

        _cache[city_key] = result
        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")


@app.get("/market/geojson")
async def market_geojson(city: str = Query(..., description="City name")):
    """
    Returns a GeoJSON FeatureCollection with neighborhood polygons,
    heatmap points, and demand/scoring attributes for map rendering.
    """
    city_key = city.lower().strip()

    # Get or fetch market profile
    if city_key not in _cache:
        await market_ingest(city)

    market_profile = _cache.get(city_key)
    if not market_profile:
        raise HTTPException(status_code=404, detail="Market data not found. Call /market/ingest first.")

    demand_score = market_profile.get("demand_score", 50.0)

    try:
        geojson = market_to_geojson(market_profile, demand_score)
        return geojson
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"GeoJSON generation failed: {str(e)}")


@app.post("/simulate")
async def simulate(req: SimulateRequest):
    """
    Recalculate Demand Score with scenario adjustments:
    - migration_delta: % change in in-migration
    - job_growth_delta: percentage point change in job growth
    - interest_rate_delta: percentage point change in interest rates

    Also returns updated GeoJSON with recalculated heatmap intensities.
    """
    city_key = req.city.lower().strip()

    if city_key not in _cache:
        await market_ingest(req.city)

    market_profile = _cache.get(city_key)
    if not market_profile:
        raise HTTPException(status_code=404, detail="Market data not found.")

    scores = recalculate_scores(
        market_profile,
        migration_delta=req.migration_delta,
        job_growth_delta=req.job_growth_delta,
        interest_rate_delta=req.interest_rate_delta,
    )

    # Generate updated GeoJSON with new demand score
    geojson = market_to_geojson(market_profile, scores["demand_score"])

    return {
        **scores,
        "geojson": geojson,
        "city": req.city,
    }


@app.post("/copilot/ask")
async def copilot_ask(req: CopilotRequest):
    """
    Parse a natural language query and return:
    - Textual insight about the submarket
    - A MapAction object telling the frontend what to do (zoom, toggle layer, etc.)
    """
    city_key = req.city.lower().strip()

    top_neighborhoods = []
    if city_key in _cache:
        demand_score = _cache[city_key].get("demand_score", 50.0)
        market_profile = _cache[city_key]
        geo = market_to_geojson(market_profile, demand_score)
        top_neighborhoods = geo.get("top_neighborhoods", [])

    result = parse_query(
        query=req.query,
        top_neighborhoods=top_neighborhoods,
        city=req.city,
    )

    return result


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
