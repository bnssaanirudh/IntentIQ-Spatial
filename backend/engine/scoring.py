"""
IntentIQ Spatial — Demand & Confidence Scoring Engine
Calculates composite scores from the unified MarketProfile.
Also handles /simulate POST recalculations.
"""

from typing import Optional


# ─────────────────────────────────────────────
#  Weights for Demand Score
# ─────────────────────────────────────────────
WEIGHTS = {
    "job_growth": 0.30,
    "search_demand": 0.20,
    "rent_growth": 0.30,
    "migration": 0.20,
}


def _normalize(value: float, min_val: float, max_val: float) -> float:
    """Clamp and normalize a value to [0, 100]."""
    if max_val == min_val:
        return 50.0
    clamped = max(min_val, min(max_val, value))
    return round((clamped - min_val) / (max_val - min_val) * 100, 2)


def calculate_demand_score(
    market_profile: dict,
    migration_delta: float = 0.0,
    job_growth_delta: float = 0.0,
    interest_rate_delta: float = 0.0,
) -> float:
    """
    Compute a 0-100 Demand Score from the MarketProfile.
    Optional deltas simulate scenario adjustments.
    """
    econ = market_profile.get("economic", {})
    housing = market_profile.get("housing", {})
    demand = market_profile.get("search_demand", {})
    demo = market_profile.get("demographics", {})

    # Extract raw metrics
    job_growth_pct = econ.get("job_growth_pct", 0.0) + job_growth_delta
    search_interest = demand.get("search_interest_score", 50.0)
    rent_growth_pct = housing.get("rent_growth_yoy_pct", 0.0)
    migration = demo.get("net_in_migration_thousands", 0.0)

    # Interest rate hike suppresses demand
    rent_growth_pct -= interest_rate_delta * 1.2
    job_growth_pct -= interest_rate_delta * 0.5

    # Apply migration delta as a percentage boost
    migration = migration * (1 + migration_delta / 100)

    # Normalize each component to 0-100
    job_score = _normalize(job_growth_pct, -2.0, 6.0)
    search_score = _normalize(search_interest, 0.0, 100.0)
    rent_score = _normalize(rent_growth_pct, -5.0, 20.0)
    migration_score = _normalize(migration, -20.0, 100.0)

    # Weighted composite
    demand_score = (
        WEIGHTS["job_growth"] * job_score
        + WEIGHTS["search_demand"] * search_score
        + WEIGHTS["rent_growth"] * rent_score
        + WEIGHTS["migration"] * migration_score
    )

    return round(min(100.0, max(0.0, demand_score)), 1)


def calculate_confidence_score(market_profile: dict) -> float:
    """
    Confidence score based on data freshness and method.
    Live data = high confidence; mock fallback = lower.
    """
    sources = [
        market_profile.get("economic", {}),
        market_profile.get("search_demand", {}),
        market_profile.get("housing", {}),
        market_profile.get("demographics", {}),
    ]

    total = 0.0
    for src in sources:
        flag = src.get("confidence_flag", 0.5)
        total += flag

    base = (total / len(sources)) * 100
    # Penalize if all are mocks (avg < 0.6)
    if total / len(sources) < 0.60:
        base = max(30.0, base - 10)

    return round(min(100.0, base), 1)


def score_neighborhood(
    base_demand: float,
    neighborhood_idx: int,
    total_neighborhoods: int,
    jitter_seed: int = 0,
) -> float:
    """
    Distribute city-level demand score across neighborhoods with variance.
    Uses deterministic jitter so the map is stable between renders.
    """
    import random
    rng = random.Random(jitter_seed + neighborhood_idx)
    spread = 30  # ±30 around base
    jitter = rng.uniform(-spread, spread)
    score = base_demand + jitter
    return round(min(100.0, max(0.0, score)), 1)


def recalculate_scores(
    market_profile: dict,
    migration_delta: float = 0.0,
    job_growth_delta: float = 0.0,
    interest_rate_delta: float = 0.0,
) -> dict:
    """Entry point for /simulate endpoint."""
    demand = calculate_demand_score(
        market_profile,
        migration_delta=migration_delta,
        job_growth_delta=job_growth_delta,
        interest_rate_delta=interest_rate_delta,
    )
    confidence = calculate_confidence_score(market_profile)

    return {
        "demand_score": demand,
        "confidence_score": confidence,
        "scenario": {
            "migration_delta": migration_delta,
            "job_growth_delta": job_growth_delta,
            "interest_rate_delta": interest_rate_delta,
        },
    }
