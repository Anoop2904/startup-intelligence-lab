from app.scoring import calculate_score, WEIGHTS

def test_insufficient_evidence_has_no_score():
    result = calculate_score({k: 4 for k in WEIGHTS}, evidence_complete=False)
    assert result.total is None
    assert result.category == "Insufficient evidence"

def test_weighted_score():
    result = calculate_score({k: 4 for k in WEIGHTS}, evidence_complete=True)
    assert result.total == 80
    assert result.category == "High Potential"
