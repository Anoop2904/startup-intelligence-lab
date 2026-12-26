from dataclasses import dataclass

WEIGHTS = {
    "market_opportunity": 20,
    "product_differentiation": 20,
    "founder_capability": 15,
    "traction": 15,
    "business_model": 15,
    "timing": 10,
    "capital_efficiency": 5,
}

@dataclass
class ScoreResult:
    total: float | None
    category: str
    breakdown: dict[str, float]
    evidence_complete: bool

def calculate_score(inputs: dict[str, float | None], evidence_complete: bool) -> ScoreResult:
    if not evidence_complete or any(inputs.get(k) is None for k in WEIGHTS):
        return ScoreResult(None, "Insufficient evidence", {}, False)
    breakdown = {k: round(float(inputs[k]) * weight / 5, 2) for k, weight in WEIGHTS.items()}
    total = round(sum(breakdown.values()), 2)
    category = "High Potential" if total >= 75 else "Promising" if total >= 60 else "Watchlist"
    return ScoreResult(total, category, breakdown, True)
