export const SCREENING_WEIGHTS = {
  market_opportunity: 20,
  product_differentiation: 20,
  founder_capability: 15,
  traction_quality: 20,
  business_model: 10,
  timing: 10,
  capital_efficiency: 5,
} as const;

export type ScreeningCriterion = keyof typeof SCREENING_WEIGHTS;
export type CriterionInput = { rating: number; rationale: string; evidence_ids: string[] };

export function normalizeCompanyName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(private limited|private ltd|pvt ltd|pvt limited|limited|ltd|incorporated|inc|llp|llc|corp|corporation)\b/g, " ")
    .replace(/\s+/g, "")
    .trim();
}

export function normalizeCompanyDomain(value?: string | null): string {
  if (!value) return "";
  try {
    const url = new URL(value.match(/^https?:\/\//i) ? value : `https://${value}`);
    return url.hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  } catch {
    return "";
  }
}

function tokenSimilarity(a: string, b: string): number {
  const left = new Set(a.match(/[a-z0-9]+/g) ?? []);
  const right = new Set(b.match(/[a-z0-9]+/g) ?? []);
  if (!left.size || !right.size) return 0;
  const intersection = [...left].filter((token) => right.has(token)).length;
  const union = new Set([...left, ...right]).size;
  return intersection / union;
}

export type IdentityCandidate = {
  id: string;
  name: string;
  website?: string | null;
  aliases?: Array<{ alias: string; alias_type?: string; verification_status?: string }>;
};

export function rankIdentityCandidates(
  input: { name: string; website?: string | null },
  candidates: IdentityCandidate[],
) {
  const inputName = normalizeCompanyName(input.name);
  const inputDomain = normalizeCompanyDomain(input.website);
  return candidates.map((candidate) => {
    const canonical = normalizeCompanyName(candidate.name);
    const candidateDomain = normalizeCompanyDomain(candidate.website);
    const reasons: string[] = [];
    let score = 0;
    let method = "no_match";

    if (inputDomain && candidateDomain && inputDomain === candidateDomain) {
      score = 100;
      method = "exact_domain";
      reasons.push("The supplied website domain exactly matches the company website domain.");
    }
    if (inputName && inputName === canonical && score < 99) {
      score = 99;
      method = "exact_canonical_name";
      reasons.push("The normalized company name exactly matches the canonical company name.");
    }

    for (const alias of candidate.aliases ?? []) {
      if (normalizeCompanyName(alias.alias) === inputName && inputName) {
        const verified = alias.verification_status === "verified";
        const aliasScore = verified ? 97 : 88;
        if (aliasScore > score) {
          score = aliasScore;
          method = verified ? "verified_alias" : "candidate_alias";
        }
        reasons.push(`${verified ? "Verified" : "Unverified candidate"} alias match: ${alias.alias}.`);
      }
    }

    const similarity = tokenSimilarity(input.name.toLowerCase(), candidate.name.toLowerCase());
    if (score < 85 && similarity >= 0.5) {
      const fuzzyScore = Math.round(60 + similarity * 30);
      if (fuzzyScore > score) {
        score = fuzzyScore;
        method = "fuzzy_name";
      }
      reasons.push(`Name token similarity is ${Math.round(similarity * 100)}%; treat as a possible duplicate, not an automatic match.`);
    }

    return {
      startup_id: candidate.id,
      company_name: candidate.name,
      website: candidate.website ?? null,
      match_score: score,
      match_method: method,
      reasons,
      requires_human_confirmation: score < 99 || method !== "exact_canonical_name",
    };
  }).filter((item) => item.match_score >= 60)
    .sort((a, b) => b.match_score - a.match_score)
    .slice(0, 10);
}

export function calculateEvidenceBackedScreening(
  criteria: Partial<Record<ScreeningCriterion, CriterionInput>>,
  coverage: {
    uniqueEvidenceCount: number;
    independentSourceDomains: number;
    primarySourceCount: number;
    verifiedTractionMetricCount: number;
  },
) {
  const keys = Object.keys(SCREENING_WEIGHTS) as ScreeningCriterion[];
  const missing = keys.filter((key) => {
    const item = criteria[key];
    return !item || !Number.isInteger(item.rating) || item.rating < 1 || item.rating > 5
      || !item.rationale?.trim() || item.evidence_ids.length === 0;
  });
  const provisionalScore = missing.length === 0
    ? Number(keys.reduce((sum, key) => sum + (criteria[key]!.rating * SCREENING_WEIGHTS[key] / 5), 0).toFixed(2))
    : null;

  const gates = {
    all_criteria_rated_and_cited: missing.length === 0,
    at_least_five_distinct_evidence_records: coverage.uniqueEvidenceCount >= 5,
    at_least_three_independent_source_domains: coverage.independentSourceDomains >= 3,
    at_least_one_primary_or_company_reported_source: coverage.primarySourceCount >= 1,
    at_least_one_verified_traction_metric: coverage.verifiedTractionMetricCount >= 1,
  };
  const screened = Object.values(gates).every(Boolean) && provisionalScore !== null;
  const category = !screened ? null
    : provisionalScore! >= 80 ? "High-priority diligence"
    : provisionalScore! >= 65 ? "Further diligence"
    : "Watchlist";

  return {
    status: screened ? "screened" as const : "provisional" as const,
    provisional_score: provisionalScore,
    total_score: screened ? provisionalScore : null,
    score_category: category,
    missing_criteria: missing,
    gates,
    methodology_version: "2026-12-v1",
  };
}
