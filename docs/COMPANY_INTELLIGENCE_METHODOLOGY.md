# Company Intelligence Methodology

This document defines how Startup Intelligence Lab resolves company identities, records traction and produces investment-screening outputs. The system is designed to avoid false certainty: a missing metric is unknown, not zero; a press mention is a lead, not proof; and a screening score is not an investment recommendation.

## 1. Company identity resolution

### Inputs
- Candidate company name from a source item or analyst.
- Candidate website/domain, when available.
- Canonical company name, website and previously reviewed aliases.
- Source URL and source-item context.

### Normalization
Company names are Unicode-normalized, lowercased, punctuation-normalized and stripped of common legal suffixes (Pvt Ltd, Private Limited, Ltd, Inc, LLP, LLC, Corp). Domains are normalized to lowercase hostnames without www, scheme or path.

### Match ordering
1. Exact website-domain match: strongest signal, but still requires confirmation because a website field may be stale or incorrectly attributed.
2. Exact normalized canonical company name.
3. Exact verified alias.
4. Exact unverified/candidate alias.
5. Token-level fuzzy name similarity: possible duplicate only.

The resolver returns a ranked list with a score, match method and reason. It never merges companies automatically. A researcher must confirm an alias or explicitly record that two entities are different. All reviews are persisted in an identity-resolution audit log. A confirmed alias is attached to the canonical company; it does not rewrite or delete the original company record.

Canonical aliases are seeded from the existing company master. Website domains are seeded as candidate aliases, not independently verified identities.

## 2. Traction intelligence

### Metric schema
Each traction claim is stored separately with:
- Metric category (revenue, customers, users, usage, retention, growth, unit economics, partnerships, product adoption or other).
- Numeric value and unit, when a reviewer can confidently normalize them.
- Period, start/end dates and observation date.
- Exact raw claim, source URL/type, source confidence and company-reported flag.
- Verification status: candidate, verified, disputed or rejected.

### Candidate extraction
Existing evidence records containing a numeric reference and traction-related language are surfaced as candidate claims. This is deliberately a broad recall step, not a truth classifier. Funding amounts and valuation headlines are excluded from traction candidates. Extracted candidate claims retain the original text and source; no numeric value is inferred automatically.

### Verification rules
A metric can be marked verified only by a researcher/admin who:
1. Selects an evidence record belonging to the same company.
2. Uses the exact claim text from that evidence record.
3. Enters a numeric value, explicit unit and period.
4. Uses a source-linked evidence record rated High or Medium.
5. Accepts responsibility for the verification event.

Never compare or aggregate metrics without compatible units, periods, denominators and definitions. Registered users are not monthly active users; pilots are not paying customers; cumulative GMV is not revenue; a funding round is not traction.

## 3. Investment screening

Screening uses explicit analyst ratings on a 1–5 scale with a rationale and source-evidence IDs for every criterion.

| Criterion | Weight |
|---|---:|
| Market opportunity | 20 |
| Product differentiation | 20 |
| Founder capability | 15 |
| Traction quality | 20 |
| Business model | 10 |
| Timing | 10 |
| Capital efficiency | 5 |
| **Total** | **100** |

Weighted score = sum(rating / 5 × criterion weight).

### Evidence gates for a publishable score
A total score and category are published only when all of the following hold:
- All seven criteria have a 1–5 rating, a reasoned rationale and at least one evidence ID.
- At least five distinct source-linked evidence records are cited.
- At least three independent source domains support the assessment.
- At least one source is company-reported/primary.
- At least one structured traction metric has been verified.

If analyst ratings exist but any evidence gate fails, the weighted result is retained as a provisional score and the final total/category are withheld. The missing gates are returned explicitly. No score is generated automatically from company description, funding amount, AI category, investor prestige or an LLM's self-assessment.

### Interpretation
- High-priority diligence: 80–100.
- Further diligence: 65–79.99.
- Watchlist: below 65.

These categories prioritise research effort only. They do not mean Meet/Invest/Reject. Final investment decisions remain a separate, human-owned workflow.

## 4. Data quality snapshot

The company intelligence snapshot reports:
- Profile completeness across ten defined fields.
- Canonical/verified/candidate alias coverage.
- Evidence counts by confidence and primary/independent-source coverage.
- Evidence recency over 180 days.
- Candidate and verified traction metric counts.

Profile completeness is a coverage measure, not a quality or investment score. Evidence count alone is not evidence strength; source independence, source quality, recency and primary corroboration matter.

## 5. API contract

Read-only public endpoints:
- GET /api/intelligence/overview
- GET /api/intelligence/identity?name=...&website=...
- GET /api/intelligence/companies/:startup_id

Researcher/admin write endpoints:
- POST /api/intelligence/identity-review
- POST /api/intelligence/traction-metrics
- POST /api/intelligence/screenings

New intelligence tables have RLS enabled and are not granted to anon/authenticated roles. Writes are mediated by the Edge Function after workspace role checks. Public access is through explicit read-only projections only.
