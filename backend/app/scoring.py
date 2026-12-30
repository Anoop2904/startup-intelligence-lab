from dataclasses import dataclass
from typing import Any

WEIGHTS = {
    "market_opportunity": 20,
    "product_differentiation": 20,
    "founder_capability": 15,
    "traction_quality": 20,
    "business_model": 10,
    "timing": 10,
    "capital_efficiency": 5,
}

REQUIRED_EVIDENCE_GATES = {
    "unique_evidence_count": 5,
    "independent_source_domains": 3,
    "primary_source_count": 1,
    "verified_traction_metric_count": 1,
}


@dataclass
class ScoreResult:
    total: float | None
    provisional_score: float | None
    category: str | None
    breakdown: dict[str, float]
    evidence_complete: bool
    missing_gates: list[str]


def calculate_score(
    inputs: dict[str, float | None],
    evidence_coverage: dict[str, int],
    criterion_evidence: dict[str, list[str]],
) -> ScoreResult:
    """Calculate an analyst-weighted diligence score, publishing a final total only after evidence gates pass."""
    missing_criteria = [
        key for key in WEIGHTS
        if inputs.get(key) is None
        or not isinstance(inputs.get(key), (int, float))
        or not 1 <= float(inputs[key]) <= 5
        or not criterion_evidence.get(key)
    ]
    if missing_criteria:
        gates = [f"criterion:{key}" for key in missing_criteria]
        return ScoreResult(None, None, None, {}, False, gates)

    breakdown = {
        key: round(float(inputs[key]) * weight / 5, 2)
        for key, weight in WEIGHTS.items()
    }
    provisional = round(sum(breakdown.values()), 2)

    missing_gates = [
        key for key, minimum in REQUIRED_EVIDENCE_GATES.items()
        if int(evidence_coverage.get(key, 0) or 0) < minimum
    ]
    if missing_gates:
        return ScoreResult(None, provisional, None, breakdown, False, missing_gates)

    category = (
        "High-priority diligence" if provisional >= 80
        else "Further diligence" if provisional >= 65
        else "Watchlist"
    )
    return ScoreResult(provisional, provisional, category, breakdown, True, [])
