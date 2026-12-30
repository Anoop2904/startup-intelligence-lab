import {
  calculateEvidenceBackedScreening,
  claimContainsMetricValue,
  claimContainsMetricUnit,
  claimContainsMetricPeriod,
  claimSupportsTractionCategory,
  normalizeCompanyDomain,
  normalizeCompanyName,
  normalizeSourceDomain,
  rankIdentityCandidates,
  summarizeIdentityCandidates,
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


Deno.test("exact canonical-name matches still require human confirmation", () => {
  const matches = rankIdentityCandidates({ name: "Acme AI" }, [{ id: "1", name: "ACME AI" }]);
  assertEquals(matches[0].requires_human_confirmation, true);
});

Deno.test("identity resolver uses candidate domain aliases", () => {
  const matches = rankIdentityCandidates(
    { name: "Acme Labs", website: "https://www.acme.ai/product" },
    [{ id: "1", name: "Acme Labs India",
      aliases: [{ alias: "acme.ai", alias_type: "domain", verification_status: "candidate" }] }],
  );
  assertEquals(matches[0].match_method, "candidate_domain_alias");
  assertEquals(matches[0].match_score, 92);
  assertEquals(matches[0].requires_human_confirmation, true);
});

Deno.test("identity resolver flags close high-confidence candidates as ambiguous", () => {
  const summary = summarizeIdentityCandidates([
    { startup_id: "1", company_name: "Acme AI", match_score: 99, match_method: "exact_canonical_name" },
    { startup_id: "2", company_name: "Acme AI Labs", match_score: 96, match_method: "verified_alias" },
  ]);
  assertEquals(summary.ambiguous, true);
  assertEquals(summary.suggested_startup_id, null);
});

Deno.test("identity resolver catches minor spelling differences for human review", () => {
  const matches = rankIdentityCandidates({ name: "Clarc AI" }, [{ id: "1", name: "Clark AI" }]);
  assertEquals(matches[0].match_method, "fuzzy_name");
  assertEquals(matches[0].requires_human_confirmation, true);
});


Deno.test("source-domain normalization collapses subdomains for source-diversity gates", () => {
  assertEquals(normalizeSourceDomain("https://press.example.com/article"), "example.com");
  assertEquals(normalizeSourceDomain("https://www.example.com/about"), "example.com");
  assertEquals(normalizeSourceDomain("https://news.example.co.uk/story"), "example.co.uk");
});


Deno.test("traction value verification accepts exact values and common scale suffixes", () => {
  assertEquals(claimContainsMetricValue("The platform crossed 1.2M users", 1200000), true);
  assertEquals(claimContainsMetricValue("Revenue reached INR 2.5 crore", 25000000), true);
  assertEquals(claimContainsMetricValue("Processed 12,500 orders", 12500), true);
  assertEquals(claimContainsMetricValue("Reached 1.2M users", 120000), false);
});

Deno.test("traction category verification rejects unrelated numeric claims", () => {
  assertEquals(claimSupportsTractionCategory("The company raised $5M in funding", "revenue"), false);
  assertEquals(claimSupportsTractionCategory("The company serves 20,000 users", "users"), true);
  assertEquals(claimSupportsTractionCategory("Deployed across 14 hospitals", "product_adoption"), true);
});


Deno.test("traction unit verification requires an explicit source unit or supported synonym", () => {
  assertEquals(claimContainsMetricUnit("The platform crossed 1.2M users", "users"), true);
  assertEquals(claimContainsMetricUnit("Revenue reached $5M ARR", "USD"), true);
  assertEquals(claimContainsMetricUnit("Revenue reached INR 2.5 crore", "INR"), true);
  assertEquals(claimContainsMetricUnit("The platform crossed 1.2M users", "customers"), false);
  assertEquals(claimContainsMetricUnit("The platform crossed 1.2M users", "rs"), false);
});


Deno.test("traction period verification requires the stated source period", () => {
  assertEquals(claimContainsMetricPeriod("Revenue grew 40% in Q2 2025", "Q2 2025"), true);
  assertEquals(claimContainsMetricPeriod("Revenue grew 40% in FY2025", "FY 2025"), true);
  assertEquals(claimContainsMetricPeriod("Revenue grew 40% in Q2 2025", "Q1 2025"), false);
});
