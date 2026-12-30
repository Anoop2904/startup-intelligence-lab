import {
  calculateEvidenceBackedScreening,
  normalizeCompanyDomain,
  normalizeCompanyName,
  rankIdentityCandidates,
  SCREENING_WEIGHTS,
} from "./logic.ts";
function assertEquals(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

Deno.test("company names normalize common legal suffixes and punctuation", () => {
  assertEquals(normalizeCompanyName("CLARC AI Pvt. Ltd."), "clarcai");
  assertEquals(normalizeCompanyName("  Acme & Co. "), "acmeandco");
});

Deno.test("domain normalization removes scheme, path and www", () => {
  assertEquals(normalizeCompanyDomain("https://www.example.ai/about"), "example.ai");
});

Deno.test("identity resolver ranks exact domains above fuzzy name matches", () => {
  const matches = rankIdentityCandidates(
    { name: "Clarc AI", website: "https://clarcai.com" },
    [
      { id: "1", name: "CLARC AI", website: "https://www.clarcai.com/" },
      { id: "2", name: "Clark Artificial Intelligence", website: "https://clark.example" },
    ],
  );
  assertEquals(matches[0].startup_id, "1");
  assertEquals(matches[0].match_score, 100);
});

Deno.test("identity resolver does not auto-confirm fuzzy matches", () => {
  const matches = rankIdentityCandidates(
    { name: "Acme AI Labs" },
    [{ id: "1", name: "Acme AI Laboratory" }],
  );
  assertEquals(matches[0].requires_human_confirmation, true);
});

Deno.test("screening keeps score provisional when evidence gates fail", () => {
  const criteria = Object.fromEntries(
    Object.keys(SCREENING_WEIGHTS).map((key) => [key, { rating: 4, rationale: "Evidence-backed analyst assessment.", evidence_ids: ["e1"] }]),
  );
  const result = calculateEvidenceBackedScreening(criteria, {
    uniqueEvidenceCount: 1, independentSourceDomains: 1, primarySourceCount: 0, verifiedTractionMetricCount: 0,
  });
  assertEquals(result.status, "provisional");
  assertEquals(result.total_score, null);
  assertEquals(result.provisional_score, 80);
});

Deno.test("screening only publishes a total after all evidence gates pass", () => {
  const criteria = Object.fromEntries(
    Object.keys(SCREENING_WEIGHTS).map((key) => [key, { rating: 4, rationale: "Evidence-backed analyst assessment.", evidence_ids: ["e1", "e2"] }]),
  );
  const result = calculateEvidenceBackedScreening(criteria, {
    uniqueEvidenceCount: 7, independentSourceDomains: 3, primarySourceCount: 1, verifiedTractionMetricCount: 1,
  });
  assertEquals(result.status, "screened");
  assertEquals(result.total_score, 80);
  assertEquals(result.score_category, "High-priority diligence");
});
