"""
IntentIQ Spatial — GeoJSON Normalizer
Converts MarketProfile + scoring into map-ready GeoJSON FeatureCollection.
Uses a static city → neighborhood bounding polygon database.
"""

import random
from engine.scoring import score_neighborhood

# ─────────────────────────────────────────────
#  Static Neighborhood Polygon Database
#  Format: [lng_center, lat_center, width, height] (approximate bounding rect)
# ─────────────────────────────────────────────
CITY_NEIGHBORHOODS: dict[str, list[dict]] = {
    "austin": [
        {"name": "Downtown Austin", "center": [-97.7431, 30.2672], "w": 0.025, "h": 0.018, "type": "urban_core"},
        {"name": "South Congress", "center": [-97.7500, 30.2450], "w": 0.030, "h": 0.025, "type": "trendy"},
        {"name": "East Austin", "center": [-97.7200, 30.2600], "w": 0.035, "h": 0.030, "type": "emerging"},
        {"name": "Domain / North Austin", "center": [-97.7220, 30.4010], "w": 0.040, "h": 0.030, "type": "suburban"},
        {"name": "Mueller", "center": [-97.6980, 30.2980], "w": 0.025, "h": 0.022, "type": "mixed_use"},
        {"name": "Zilker", "center": [-97.7700, 30.2620], "w": 0.028, "h": 0.020, "type": "park_adj"},
        {"name": "Cedar Park", "center": [-97.8200, 30.5050], "w": 0.050, "h": 0.040, "type": "suburban"},
        {"name": "Round Rock", "center": [-97.6789, 30.5083], "w": 0.050, "h": 0.040, "type": "suburban"},
    ],
    "dallas": [
        {"name": "Uptown Dallas", "center": [-96.8010, 32.7970], "w": 0.025, "h": 0.020, "type": "urban_core"},
        {"name": "Deep Ellum", "center": [-96.7820, 32.7840], "w": 0.020, "h": 0.018, "type": "trendy"},
        {"name": "Frisco", "center": [-96.8220, 33.1507], "w": 0.060, "h": 0.045, "type": "suburban"},
        {"name": "Plano", "center": [-96.6989, 33.0198], "w": 0.055, "h": 0.045, "type": "suburban"},
        {"name": "Oak Cliff", "center": [-96.8350, 32.7400], "w": 0.040, "h": 0.035, "type": "emerging"},
        {"name": "Bishop Arts", "center": [-96.8380, 32.7490], "w": 0.020, "h": 0.018, "type": "trendy"},
        {"name": "Addison", "center": [-96.8315, 32.9537], "w": 0.030, "h": 0.025, "type": "mixed_use"},
        {"name": "Las Colinas", "center": [-96.9395, 32.8610], "w": 0.045, "h": 0.035, "type": "corporate"},
    ],
    "miami": [
        {"name": "Brickell", "center": [-80.1936, 25.7617], "w": 0.020, "h": 0.018, "type": "urban_core"},
        {"name": "Wynwood", "center": [-80.1993, 25.8005], "w": 0.018, "h": 0.015, "type": "trendy"},
        {"name": "Coral Gables", "center": [-80.2684, 25.7215], "w": 0.040, "h": 0.035, "type": "affluent"},
        {"name": "Miami Beach", "center": [-80.1300, 25.7907], "w": 0.025, "h": 0.040, "type": "resort"},
        {"name": "Little Havana", "center": [-80.2270, 25.7700], "w": 0.030, "h": 0.025, "type": "cultural"},
        {"name": "Doral", "center": [-80.3555, 25.8195], "w": 0.045, "h": 0.040, "type": "suburban"},
        {"name": "Edgewater", "center": [-80.1890, 25.8100], "w": 0.018, "h": 0.020, "type": "emerging"},
        {"name": "Downtown Miami", "center": [-80.1937, 25.7753], "w": 0.020, "h": 0.018, "type": "urban_core"},
    ],
    "seattle": [
        {"name": "Capitol Hill", "center": [-122.3200, 47.6250], "w": 0.020, "h": 0.018, "type": "trendy"},
        {"name": "South Lake Union", "center": [-122.3360, 47.6280], "w": 0.018, "h": 0.015, "type": "corporate"},
        {"name": "Bellevue", "center": [-122.2015, 47.6101], "w": 0.050, "h": 0.040, "type": "suburban"},
        {"name": "Fremont", "center": [-122.3500, 47.6510], "w": 0.022, "h": 0.018, "type": "trendy"},
        {"name": "Ballard", "center": [-122.3831, 47.6681], "w": 0.030, "h": 0.025, "type": "emerging"},
        {"name": "Pioneer Square", "center": [-122.3340, 47.6018], "w": 0.018, "h": 0.015, "type": "urban_core"},
        {"name": "Kirkland", "center": [-122.2087, 47.6815], "w": 0.040, "h": 0.035, "type": "suburban"},
        {"name": "Redmond", "center": [-122.1215, 47.6740], "w": 0.045, "h": 0.040, "type": "corporate"},
    ],
    "denver": [
        {"name": "LoDo", "center": [-104.9980, 39.7527], "w": 0.020, "h": 0.018, "type": "urban_core"},
        {"name": "RiNo", "center": [-104.9860, 39.7700], "w": 0.018, "h": 0.016, "type": "trendy"},
        {"name": "Capitol Hill Denver", "center": [-104.9810, 39.7380], "w": 0.022, "h": 0.018, "type": "emerging"},
        {"name": "Cherry Creek", "center": [-104.9600, 39.7150], "w": 0.025, "h": 0.022, "type": "affluent"},
        {"name": "Highlands", "center": [-105.0210, 39.7620], "w": 0.025, "h": 0.020, "type": "trendy"},
        {"name": "Aurora", "center": [-104.8319, 39.7294], "w": 0.060, "h": 0.050, "type": "suburban"},
        {"name": "Englewood", "center": [-104.9878, 39.6483], "w": 0.035, "h": 0.030, "type": "suburban"},
        {"name": "Stapleton", "center": [-104.8900, 39.7680], "w": 0.035, "h": 0.030, "type": "mixed_use"},
    ],
}

# Default fallback for unknown cities - generated around city center
_DEFAULT_NEIGHBORHOOD_TEMPLATES = [
    "Downtown", "Midtown", "East Side", "West End", "South District",
    "North Quarter", "Arts District", "Tech Hub",
]


def _make_polygon(center_lng: float, center_lat: float, w: float, h: float) -> list:
    """Create a rectangular polygon from center + width/height."""
    half_w, half_h = w / 2, h / 2
    return [
        [center_lng - half_w, center_lat - half_h],
        [center_lng + half_w, center_lat - half_h],
        [center_lng + half_w, center_lat + half_h],
        [center_lng - half_w, center_lat + half_h],
        [center_lng - half_w, center_lat - half_h],  # close
    ]


def _get_city_center(city: str) -> tuple[float, float]:
    """Rough geo-center lookup for unknown cities."""
    centers = {
        "austin": (-97.7431, 30.2672),
        "dallas": (-96.7970, 32.7767),
        "miami": (-80.1918, 25.7617),
        "seattle": (-122.3321, 47.6062),
        "denver": (-104.9903, 39.7392),
        "chicago": (-87.6298, 41.8781),
        "new york": (-74.0060, 40.7128),
        "los angeles": (-118.2437, 34.0522),
        "san francisco": (-122.4194, 37.7749),
        "phoenix": (-112.0740, 33.4484),
        "nashville": (-86.7816, 36.1627),
        "atlanta": (-84.3880, 33.7490),
    }
    return centers.get(city.lower().strip(), (-98.5795, 39.8283))


def market_to_geojson(market_profile: dict, demand_score: float) -> dict:
    """
    Convert a MarketProfile into a GeoJSON FeatureCollection.
    Each feature = one neighborhood polygon with score attributes.
    """
    city = market_profile.get("city", "Unknown").lower()
    city_key = city.strip()

    neighborhoods = CITY_NEIGHBORHOODS.get(city_key)
    if not neighborhoods:
        # Generate synthetic neighborhoods for unknown cities
        cx, cy = _get_city_center(city)
        rng = random.Random(sum(ord(c) for c in city))
        neighborhoods = [
            {
                "name": name,
                "center": [cx + rng.uniform(-0.08, 0.08), cy + rng.uniform(-0.06, 0.06)],
                "w": rng.uniform(0.020, 0.045),
                "h": rng.uniform(0.018, 0.038),
                "type": "mixed_use",
            }
            for name in _DEFAULT_NEIGHBORHOOD_TEMPLATES
        ]

    features = []
    top_neighborhoods = []

    for idx, n in enumerate(neighborhoods):
        n_score = score_neighborhood(
            base_demand=demand_score,
            neighborhood_idx=idx,
            total_neighborhoods=len(neighborhoods),
            jitter_seed=hash(city) % 10000,
        )

        polygon = _make_polygon(n["center"][0], n["center"][1], n["w"], n["h"])

        # Color intensity 0-1 for heatmap
        intensity = n_score / 100.0

        feature = {
            "type": "Feature",
            "geometry": {
                "type": "Polygon",
                "coordinates": [polygon],
            },
            "properties": {
                "name": n["name"],
                "type": n["type"],
                "demand_score": n_score,
                "intensity": round(intensity, 3),
                "center_lat": n["center"][1],
                "center_lng": n["center"][0],
                "avg_rent": market_profile.get("housing", {}).get("avg_monthly_rent", 2000),
                "rent_growth": market_profile.get("housing", {}).get("rent_growth_yoy_pct", 0),
                "vacancy_rate": market_profile.get("housing", {}).get("vacancy_rate_pct", 5),
            },
        }
        features.append(feature)
        top_neighborhoods.append({"name": n["name"], "score": n_score})

    # Sort for top-3 card
    top_neighborhoods.sort(key=lambda x: x["score"], reverse=True)

    # Also generate heatmap points (points inside each polygon)
    heatmap_points = []
    for f in features:
        props = f["properties"]
        cx = props["center_lng"]
        cy = props["center_lat"]
        intensity = props["intensity"]
        rng = random.Random(int(cx * 1000 + cy * 1000))
        for _ in range(max(5, int(intensity * 30))):
            heatmap_points.append({
                "lat": cy + rng.uniform(-0.008, 0.008),
                "lng": cx + rng.uniform(-0.010, 0.010),
                "weight": intensity,
            })

    return {
        "type": "FeatureCollection",
        "city": market_profile.get("city"),
        "features": features,
        "heatmap_points": heatmap_points,
        "top_neighborhoods": top_neighborhoods[:3],
        "city_center": {
            "lat": _get_city_center(city_key)[1] if city_key in [k for k in CITY_NEIGHBORHOODS] else _get_city_center(city_key)[1],
            "lng": _get_city_center(city_key)[0],
        },
    }
