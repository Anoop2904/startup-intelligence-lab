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


const MULTI_LABEL_PUBLIC_SUFFIXES = new Set([
  "co.uk", "org.uk", "ac.uk", "gov.uk",
  "com.au", "net.au", "org.au",
  "co.in", "firm.in", "net.in", "org.in", "gen.in",
  "co.nz", "org.nz", "govt.nz",
  "com.sg", "net.sg", "org.sg",
  "co.za", "org.za", "com.br", "com.mx",
  "com.cn", "com.hk", "com.tw", "co.jp", "co.kr",
]);

// Collapse subdomains to the registrable-domain approximation so that
// newsroom.example.com and example.com do not count as independent sources.
export function normalizeSourceDomain(value: string): string {
  const host = normalizeCompanyDomain(value);
  if (!host) return "";
  const labels = host.split(".").filter(Boolean);
  if (labels.length <= 2) return host;
  const suffix = labels.slice(-2).join(".");
  return MULTI_LABEL_PUBLIC_SUFFIXES.has(suffix)
    ? labels.slice(-3).join(".")
    : labels.slice(-2).join(".");
}

function tokenSimilarity(a: string, b: string): number {
  const left = new Set(a.match(/[a-z0-9]+/g) ?? []);
  const right = new Set(b.match(/[a-z0-9]+/g) ?? []);
  if (!left.size || !right.size) return 0;
  const intersection = [...left].filter((token) => right.has(token)).length;
  const union = new Set([...left, ...right]).size;
  return intersection / union;
}

function characterSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    for (let j = 0; j <= b.length; j++) previous[j] = current[j];
  }
  return 1 - previous[b.length] / Math.max(a.length, b.length);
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
      const verified = alias.verification_status === "verified";
      if (alias.alias_type === "domain" && inputDomain
        && normalizeCompanyDomain(alias.alias) === inputDomain) {
        const aliasScore = verified ? 100 : 92;
        if (aliasScore > score) {
          score = aliasScore;
          method = verified ? "verified_domain_alias" : "candidate_domain_alias";
        }
        reasons.push(`${verified ? "Verified" : "Candidate"} domain alias match: ${alias.alias}.`);
      } else if (alias.alias_type !== "domain" && normalizeCompanyName(alias.alias) === inputName && inputName) {
        const aliasScore = verified ? 97 : 88;
        if (aliasScore > score) {
          score = aliasScore;
          method = verified ? "verified_alias" : "candidate_alias";
        }
        reasons.push(`${verified ? "Verified" : "Unverified candidate"} alias match: ${alias.alias}.`);
      }
    }

    const tokenScore = tokenSimilarity(input.name.toLowerCase(), candidate.name.toLowerCase());
    const normalizedInput = normalizeCompanyName(input.name);
    const normalizedCandidate = normalizeCompanyName(candidate.name);
    const similarity = Math.max(tokenScore, characterSimilarity(normalizedInput, normalizedCandidate));
    if (score < 85 && Math.min(normalizedInput.length, normalizedCandidate.length) >= 5 && similarity >= 0.55) {
      const fuzzyScore = Math.round(55 + similarity * 35);
      if (fuzzyScore > score) {
        score = fuzzyScore;
        method = "fuzzy_name";
      }
      reasons.push(`Name similarity is ${Math.round(similarity * 100)}%; treat as a possible duplicate, not an automatic match.`);
    }

    return {
      startup_id: candidate.id,
      company_name: candidate.name,
      website: candidate.website ?? null,
      match_score: score,
      match_method: method,
      reasons,
      requires_human_confirmation: true,
    };
  }).filter((item) => item.match_score >= 60)
    .sort((a, b) => b.match_score - a.match_score)
    .slice(0, 10);
}

export function summarizeIdentityCandidates(
  candidates: Array<{ startup_id: string; company_name: string; match_score: number; match_method: string }>,
) {
  const top = candidates[0] ?? null;
  const second = candidates[1] ?? null;
  const ambiguous = Boolean(top && second && top.match_score >= 75
    && second.match_score >= 75 && top.match_score - second.match_score <= 5);
  return {
    ambiguous,
    suggested_startup_id: ambiguous || !top || top.match_score < 75 ? null : top.startup_id,
    recommendation: ambiguous
      ? "Multiple plausible company matches. Compare source context and verify the legal entity before linking."
      : !top
      ? "No credible existing-entity match. Create a new candidate only after checking the source."
      : top.match_score >= 97
      ? "Strong identity match. Human confirmation is still required before linking."
      : top.match_score >= 75
      ? "Possible match. Human verification required; do not merge automatically."
      : "Weak match. Keep separate pending further research.",
  };
}

const TRACTION_CATEGORY_PATTERNS: Record<string, RegExp> = {
  revenue: /\b(arr|mrr|revenue|sales|gmv|gross merchandise value|bookings)\b|[$₹€£]|\b(usd|inr|rupees|dollars)\b/i,
  customers: /\b(customers?|clients?|merchants?|businesses|enterprises|accounts)\b/i,
  users: /\b(users?|mau|dau|downloads?|subscribers?|installs?)\b/i,
  usage: /\b(calls?|orders?|transactions?|queries|minutes|messages|sessions|api requests)\b/i,
  retention: /\b(retention|churn|repeat|cohort|renewal|returning)\b/i,
  growth: /\b(growth|grew|increased?|doubled|tripled|yoy|mom|month.on.month)\b/i,
  unit_economics: /\b(cac|ltv|gross margin|contribution margin|payback|cost per)\b/i,
  partnerships: /\b(partner(ship)?|partnered|integration|alliance|reseller)\b/i,
  product_adoption: /\b(pilot|deploy(?:ed|ment|ments)|rollout|contract|launched|adopted|production)\b/i,
  other: /\b(traction|adoption|usage|customers?|users?)\b/i,
};

export function claimContainsMetricValue(rawClaim: string, metricValue: number): boolean {
  if (!rawClaim || !Number.isFinite(metricValue) || metricValue < 0) return false;
  const numberPattern = /(?<![a-z])([0-9][0-9,]*(?:\.[0-9]+)?)\s*(k|m|b|thousand|million|billion|lakh|lakhs|lac|crore|crores|cr)?\b/gi;
  for (const match of rawClaim.matchAll(numberPattern)) {
    const base = Number(match[1].replace(/,/g, ""));
    const suffix = (match[2] ?? "").toLowerCase();
    const multiplier = suffix === "k" || suffix === "thousand" ? 1_000
      : suffix === "m" || suffix === "million" ? 1_000_000
      : suffix === "b" || suffix === "billion" ? 1_000_000_000
      : suffix === "lakh" || suffix === "lakhs" || suffix === "lac" ? 100_000
      : suffix === "crore" || suffix === "crores" || suffix === "cr" ? 10_000_000 : 1;
    const statedValue = base * multiplier;
    const tolerance = Math.max(0.01, Math.abs(metricValue) * 0.005);
    if (Math.abs(statedValue - metricValue) <= tolerance) return true;
  }
  return false;
}

const TRACTION_UNIT_ALIASES: Record<string, string[]> = {
  usd: ["usd", "us dollars", "$"],
  inr: ["inr", "rupees", "rs", "₹"],
  eur: ["eur", "euros", "€"],
  gbp: ["gbp", "pounds", "£"],
  users: ["user", "users", "mau", "dau", "downloads", "subscribers", "installs"],
  customers: ["customer", "customers", "clients", "merchants", "accounts"],
  orders: ["order", "orders", "transactions"],
  percentage: ["%", "percent", "percentage"],
  minutes: ["minute", "minutes", "mins"],
  calls: ["call", "calls"],
};

export function claimContainsMetricUnit(rawClaim: string, metricUnit: string): boolean {
  const unit = metricUnit.trim().toLowerCase();
  if (!unit) return false;
  const aliases = TRACTION_UNIT_ALIASES[unit] ?? [unit];
  const normalizedClaim = " " + rawClaim.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";
  return aliases.some((alias) => {
    if (["$", "₹", "€", "£", "%"].includes(alias)) return rawClaim.includes(alias);
    const normalizedAlias = alias.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return normalizedClaim.includes(" " + normalizedAlias + " ");
  });
}

export function claimContainsMetricPeriod(rawClaim: string, metricPeriod: string): boolean {
  const normalize = (value: string) => value.toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  const claim = normalize(rawClaim);
  const period = normalize(metricPeriod);
  if (!claim || !period) return false;
  return (" " + claim + " ").includes(" " + period + " ")
    || claim.replace(/\s/g, "").includes(period.replace(/\s/g, ""));
}

export function claimSupportsTractionCategory(rawClaim: string, category: string): boolean {
  const pattern = TRACTION_CATEGORY_PATTERNS[category];
  if (!pattern?.test(rawClaim)) return false;
  if (category === "revenue" && /\b(funding|raised|fundraise|investment round|valuation|investor)\b/i.test(rawClaim)
    && !/\b(arr|mrr|revenue|sales|gmv|gross merchandise value|bookings)\b/i.test(rawClaim)) {
    return false;
  }
  return true;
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
