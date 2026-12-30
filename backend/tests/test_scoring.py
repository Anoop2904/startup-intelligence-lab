import pytest

from app.scoring import calculate_score, WEIGHTS


def complete_inputs(rating=4):
    return {key: rating for key in WEIGHTS}


def complete_criterion_evidence():
    return {key: [f"evidence-{index}"] for index, key in enumerate(WEIGHTS)}


def complete_coverage():
    return {
        "unique_evidence_count": 7,
        "independent_source_domains": 3,
        "primary_source_count": 1,
        "verified_traction_metric_count": 1,
    }


def test_missing_criterion_citations_withhold_even_provisional_score():
    citations = complete_criterion_evidence()
    citations.pop("traction_quality")
    result = calculate_score(complete_inputs(), complete_coverage(), citations)
    assert result.total is None
    assert result.provisional_score is None
    assert "criterion:traction_quality" in result.missing_gates


def test_insufficient_source_diversity_keeps_only_provisional_score():
    coverage = complete_coverage()
    coverage["independent_source_domains"] = 1
    result = calculate_score(complete_inputs(), coverage, complete_criterion_evidence())
    assert result.total is None
    assert result.provisional_score == 80
    assert result.category is None
    assert result.evidence_complete is False
    assert "independent_source_domains" in result.missing_gates


def test_final_score_requires_all_evidence_gates():
    result = calculate_score(complete_inputs(), complete_coverage(), complete_criterion_evidence())
    assert result.total == 80
    assert result.provisional_score == 80
    assert result.category == "High-priority diligence"
    assert result.evidence_complete is True
    assert result.missing_gates == []


def test_out_of_range_analyst_rating_is_rejected():
    inputs = complete_inputs()
    inputs["market_opportunity"] = 6
    result = calculate_score(inputs, complete_coverage(), complete_criterion_evidence())
    assert result.total is None
    assert "criterion:market_opportunity" in result.missing_gates
