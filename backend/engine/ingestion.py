"""
IntentIQ Spatial — Multi-Source Real Estate Data Ingestion Engine
Fetches concurrently from FRED, Google Trends, Zillow (mock), and Census (mock).
Every external call has a realistic mock fallback for hackathon resilience.
"""

import asyncio
import random
import os
import httpx
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

FRED_API_KEY = os.getenv("FRED_API_KEY", "")

# ─────────────────────────────────────────────
#  City → FRED series ID mapping (unemployment)
# ─────────────────────────────────────────────
FRED_UNEMPLOYMENT_SERIES = {
    "austin": "AUSUR",
    "dallas": "DALLUR",
    "denver": "DENVUR",
    "miami": "MIAUUR",
    "seattle": "SEARUR",
    "chicago": "CHIEUR",
    "new york": "NYUR",
    "los angeles": "LAUUR",
    "san francisco": "SFEUR",
    "phoenix": "PHXUR",
    "nashville": "NASUR",
    "atlanta": "ATLUR",
}

FRED_JOBS_SERIES = {
    "austin": "SMU48197801500000001A",
    "dallas": "SMU48191401500000001A",
    "denver": "SMU08197401500000001A",
    "miami": "SMU12334601500000001A",
    "seattle": "SMU53426601500000001A",
    "chicago": "SMU17169801500000001A",
    "new york": "SMU36356401500000001A",
    "los angeles": "SMU06310801500000001A",
    "san francisco": "SMU06419401500000001A",
    "phoenix": "SMU04386401500000001A",
    "nashville": "SMU47349001500000001A",
    "atlanta": "SMU13120601500000001A",
}


def _mock_fred_data(city: str) -> dict:
    """Realistic mock FRED data keyed by city."""
    seed = sum(ord(c) for c in city)
    rng = random.Random(seed)
    return {
        "unemployment_rate": round(rng.uniform(2.8, 6.5), 1),
        "job_growth_pct": round(rng.uniform(-1.0, 4.5), 2),
        "total_jobs_thousands": round(rng.uniform(400, 3500), 1),
        "source": "FRED (mock fallback)",
        "freshness": "2024-Q4",
        "confidence_flag": 0.6,
    }


def _mock_zillow_data(city: str) -> dict:
    seed = sum(ord(c) for c in city) + 17
    rng = random.Random(seed)
    return {
        "avg_monthly_rent": round(rng.uniform(1200, 4200), 0),
        "median_home_price": round(rng.uniform(250000, 1200000), 0),
        "rent_growth_yoy_pct": round(rng.uniform(-3.0, 18.0), 2),
        "vacancy_rate_pct": round(rng.uniform(2.5, 9.5), 2),
        "source": "Zillow Research (simulated)",
        "freshness": "2024-Q4",
        "confidence_flag": 0.5,
    }


def _mock_census_data(city: str) -> dict:
    seed = sum(ord(c) for c in city) + 42
    rng = random.Random(seed)
    return {
        "net_in_migration_thousands": round(rng.uniform(-15, 80), 1),
        "population_growth_pct": round(rng.uniform(-0.5, 4.5), 2),
        "median_household_income": round(rng.uniform(42000, 115000), 0),
        "source": "Census ACS (simulated)",
        "freshness": "2023-ACS",
        "confidence_flag": 0.55,
    }


def _mock_trends_data(city: str) -> dict:
    seed = sum(ord(c) for c in city) + 99
    rng = random.Random(seed)
    return {
        "search_interest_score": round(rng.uniform(20, 95), 1),
        "trend_direction": rng.choice(["rising", "stable", "declining"]),
        "top_keywords": [
            f"apartments in {city}",
            f"rent in {city}",
            f"homes for sale {city}",
        ],
        "source": "Google Trends (mock fallback)",
        "freshness": datetime.utcnow().strftime("%Y-%m-%d"),
        "confidence_flag": 0.65,
    }


# ─────────────────────────────────────────────
#  Live FRED fetcher
# ─────────────────────────────────────────────
async def _fetch_fred(city: str, client: httpx.AsyncClient) -> dict:
    city_key = city.lower().strip()
    series_id = FRED_UNEMPLOYMENT_SERIES.get(city_key)
    jobs_series = FRED_JOBS_SERIES.get(city_key)

    if not FRED_API_KEY or not series_id:
        return _mock_fred_data(city)

    try:
        # Fetch unemployment
        url = (
            f"https://api.stlouisfed.org/fred/series/observations"
            f"?series_id={series_id}&api_key={FRED_API_KEY}&file_type=json"
            f"&sort_order=desc&limit=2"
        )
        resp = await client.get(url, timeout=8.0)
        resp.raise_for_status()
        obs = resp.json().get("observations", [])
        unemployment = float(obs[0]["value"]) if obs else 4.0

        # Fetch job growth
        job_growth = 0.0
        if jobs_series:
            url2 = (
                f"https://api.stlouisfed.org/fred/series/observations"
                f"?series_id={jobs_series}&api_key={FRED_API_KEY}&file_type=json"
                f"&sort_order=desc&limit=13"
            )
            r2 = await client.get(url2, timeout=8.0)
            r2.raise_for_status()
            obs2 = r2.json().get("observations", [])
            if len(obs2) >= 13:
                current = float(obs2[0]["value"])
                year_ago = float(obs2[12]["value"])
                job_growth = round((current - year_ago) / year_ago * 100, 2) if year_ago else 0.0

        return {
            "unemployment_rate": unemployment,
            "job_growth_pct": job_growth,
            "total_jobs_thousands": 0,
            "source": "FRED (live)",
            "freshness": obs[0]["date"] if obs else "unknown",
            "confidence_flag": 1.0,
        }
    except Exception:
        return _mock_fred_data(city)


async def _fetch_trends(city: str, client: httpx.AsyncClient) -> dict:
    """Google Trends via pytrends (sync library wrapped in executor)."""
    try:
        loop = asyncio.get_event_loop()

        def _sync_trends():
            from pytrends.request import TrendReq
            pytrends = TrendReq(hl="en-US", tz=360, timeout=(8, 25))
            kw = f"apartments in {city}"
            pytrends.build_payload([kw], cat=0, timeframe="today 12-m")
            data = pytrends.interest_over_time()
            if data.empty:
                raise ValueError("Empty trends")
            score = float(data[kw].mean())
            direction = "rising" if data[kw].iloc[-4:].mean() > data[kw].iloc[:4].mean() else "declining"
            return {
                "search_interest_score": round(score, 1),
                "trend_direction": direction,
                "top_keywords": [kw, f"rent in {city}", f"homes for sale {city}"],
                "source": "Google Trends (live)",
                "freshness": datetime.utcnow().strftime("%Y-%m-%d"),
                "confidence_flag": 1.0,
            }

        return await loop.run_in_executor(None, _sync_trends)
    except Exception:
        return _mock_trends_data(city)


async def _fetch_zillow(city: str, client: httpx.AsyncClient) -> dict:
    """Zillow has no public API — returns realistic simulated data."""
    return _mock_zillow_data(city)


async def _fetch_census(city: str, client: httpx.AsyncClient) -> dict:
    """Census ACS — uses mock with realistic ranges."""
    return _mock_census_data(city)


# ─────────────────────────────────────────────
#  Main concurrent ingestion entry point
# ─────────────────────────────────────────────
async def ingest_market(city: str) -> dict:
    """
    Concurrently fetch all data sources and return a unified MarketProfile.
    """
    async with httpx.AsyncClient() as client:
        fred_data, trends_data, zillow_data, census_data = await asyncio.gather(
            _fetch_fred(city, client),
            _fetch_trends(city, client),
            _fetch_zillow(city, client),
            _fetch_census(city, client),
        )

    return {
        "city": city.title(),
        "fetched_at": datetime.utcnow().isoformat() + "Z",
        "economic": fred_data,
        "search_demand": trends_data,
        "housing": zillow_data,
        "demographics": census_data,
    }
