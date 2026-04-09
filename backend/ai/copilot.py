"""
IntentIQ Spatial — AI Copilot NLP Engine
Keyword-driven intent parser with map action generation.
No external LLM key required — works fully offline for hackathon demos.
"""

import re
from typing import Optional

# ─────────────────────────────────────────────
#  Intent → Map Action mapping
# ─────────────────────────────────────────────

INTENTS = [
    {
        "keywords": ["rent growth", "highest rent", "rent increase", "rent momentum"],
        "layer": "rent_growth",
        "action": "toggle_layer",
        "response_template": "I'm highlighting neighborhoods with the strongest rent growth momentum. {top_n} is leading with {score}% YoY growth. This suggests high landlord confidence and compressed vacancy.",
    },
    {
        "keywords": ["vacancy", "low vacancy", "empty units", "available units"],
        "layer": "vacancy",
        "action": "toggle_layer",
        "response_template": "Switching to vacancy rate overlay. Low vacancy zones (shown in deep red) indicate supply-constrained submarkets where rent escalation is most likely.",
    },
    {
        "keywords": ["jobs", "employment", "job growth", "hiring", "employers", "tech company"],
        "layer": "job_growth",
        "action": "toggle_layer",
        "response_template": "Job growth layer activated. Areas near major employment hubs show highest demand correlation. {top_n} is a strong employment anchor driving housing demand outward.",
    },
    {
        "keywords": ["demand score", "demand", "hottest", "best", "top neighborhoods", "opportunity"],
        "layer": "demand",
        "action": "toggle_layer",
        "response_template": "Showing the composite Demand Score overlay. This weighs job growth (30%), search interest (20%), rent growth (30%), and migration (20%). {top_n} leads the market.",
    },
    {
        "keywords": ["permits", "construction", "development", "new building", "pipeline"],
        "layer": "markers",
        "action": "toggle_markers",
        "response_template": "Active building permit hotspots are now pinned on the map. High permit concentration in a submarket signals developer confidence but also future supply pressure.",
    },
    {
        "keywords": ["migration", "population", "people moving", "residents", "growth"],
        "layer": "migration",
        "action": "toggle_layer",
        "response_template": "Migration flow data overlaid. Net in-migration is a leading indicator of 12-18 month housing demand. Submarkets with high inflow and low supply are prime development targets.",
    },
    {
        "keywords": ["show me", "zoom", "focus on", "highlight", "go to"],
        "layer": "demand",
        "action": "zoom_neighborhood",
        "response_template": "Zooming into the highest-scoring submarket — {top_n}. This area shows the strongest composite signal across all four demand dimensions.",
    },
    {
        "keywords": ["reset", "clear", "show all", "default", "overview"],
        "layer": "demand",
        "action": "reset_view",
        "response_template": "Map reset to full city overview with the Demand Score heatmap. All {num_neighborhoods} submarket polygons are visible.",
    },
]

# Neighborhood extraction patterns
_NEIGHBORHOOD_PATTERNS = [
    r"in\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)",
    r"near\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)",
    r"around\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)",
]


def _extract_neighborhood(text: str) -> Optional[str]:
    for pattern in _NEIGHBORHOOD_PATTERNS:
        match = re.search(pattern, text)
        if match:
            return match.group(1)
    return None


def _match_intent(query: str) -> Optional[dict]:
    query_lower = query.lower()
    for intent in INTENTS:
        for kw in intent["keywords"]:
            if kw in query_lower:
                return intent
    return None


def parse_query(
    query: str,
    top_neighborhoods: list[dict] = None,
    city: str = "this city",
) -> dict:
    """
    Parse a natural language query and return:
    - response: plain-text insight string
    - action: map action object (layer toggle, zoom, etc.)
    """
    if top_neighborhoods is None:
        top_neighborhoods = []

    top_n = top_neighborhoods[0]["name"] if top_neighborhoods else "the top submarket"
    top_score = top_neighborhoods[0]["score"] if top_neighborhoods else 0
    num_neighborhoods = len(top_neighborhoods)

    neighborhood = _extract_neighborhood(query)
    intent = _match_intent(query)

    if intent:
        response = (
            intent["response_template"]
            .replace("{top_n}", top_n)
            .replace("{score}", str(top_score))
            .replace("{num_neighborhoods}", str(max(num_neighborhoods, 8)))
            .replace("{city}", city)
        )
        action = {
            "type": intent["action"],
            "layer": intent["layer"],
            "target_neighborhood": neighborhood or (top_n if intent["action"] == "zoom_neighborhood" else None),
        }
    else:
        # Generic response for unrecognized queries
        response = (
            f"Based on current data for {city}, {top_n} shows the strongest composite demand "
            f"with a score of {top_score}/100. I can analyze rent growth, vacancy rates, "
            f"job growth, migration patterns, or building permits. What would you like to explore?"
        )
        action = {
            "type": "toggle_layer",
            "layer": "demand",
            "target_neighborhood": neighborhood,
        }

    return {
        "query": query,
        "response": response,
        "action": action,
        "city": city,
        "top_neighborhoods": top_neighborhoods[:3],
    }
