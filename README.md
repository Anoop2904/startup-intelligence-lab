# Startup Intelligence Lab

**India AI Startup Intelligence — from startup noise to investment conviction.**

Startup Intelligence Lab is an evidence-led research workspace for discovering, resolving, researching, screening and tracking Indian AI companies across consumer, enterprise, infrastructure and specialist categories. Consumer AI is a first-class filter, not the boundary of the company universe.

**Production workspace:** https://startup-intelligence-lab.vercel.app  
**Repository:** https://github.com/Anoop2904/startup-intelligence-lab

## Investment research mandate

- **Geography:** India-linked companies, including overseas-headquartered companies with meaningful Indian founders or product/engineering operations.
- **Universe:** AI-native and materially AI-enabled startups across all categories.
- **Filters:** Consumer AI, Enterprise AI, Healthcare AI, Fintech AI, Climate AI, Voice AI, AI infrastructure, models, developer tools and other specialist categories.
- **Research standard:** Separate company-reported claims, independent corroboration, analyst hypotheses and unknowns. A funding headline or article mention is a lead, not investment conviction.

## Company intelligence logic

- **Identity resolution:** exact domain/name and reviewed aliases rank above fuzzy similarity. Potential duplicates are surfaced for human review; company records are never automatically merged.
- **Traction intelligence:** numeric traction-like claims are captured with their exact source text as candidates. A metric becomes verified only after a reviewer confirms value, unit, period and source.
- **Investment screening:** seven weighted analyst criteria are linked to evidence. A provisional score is kept separate from the final score; final totals are withheld until source-diversity, primary-source and verified-traction gates pass.

See [Company Intelligence Methodology](docs/COMPANY_INTELLIGENCE_METHODOLOGY.md) for the data model, scoring weights, evidence gates and API contract.

## Research workflow

The workspace is organised around a simple sequence:

1. **Discover** — collect public startup and ecosystem coverage from selected sources.
2. **Verify** — resolve company mentions and inspect the underlying article, quote and source.
3. **Assess** — review the company profile, business model, product, traction, risks and available evidence.
4. **Decide** — explicitly record Meet, Watch or Pass with a rationale and next milestone.
5. **Track** — revisit new evidence and changes over time.

A company is not automatically a Meet, Watch or Pass because it appears in the database. The dashboard and shortlist count only decisions that have actually been saved.

## Product areas

- **Investment brief** — investment mandate, recorded decisions and recent ecosystem developments.
- **Discover** — deduplicated source items, a signal triage queue and a persistent Verification queue for leads awaiting entity resolution.
- **Radar** — searchable company universe with stage, location, mandate-fit and evidence-confidence context.
- **Investment decisions** — saved Meet, Watch and Pass decisions, rationale and next evidence milestone.
- **Graveyard** — historical company outcomes and lessons that can inform screening.

Company profiles bring together the company description, product and problem, target customer, business model, traction signals, founders, risks, research reports and source-linked evidence where available.

## Data and evidence status

The database snapshot audited on **30 December 2026** contained:

- 40 company profiles and 206 collected source items.
- 12 companies tagged Consumer + AI; all 12 now have an investment-thesis hypothesis.
- Research-confidence distribution: 5 High, 19 Medium and 16 Low.
- 17 company profiles still lack a populated investment thesis; none of the 12 Consumer + AI profiles is missing one.
- 6 company profiles still lack a website field.
- 143 evidence records across all 40 companies; 70 are currently labelled Unverified.
- 22 discovery candidates are awaiting verification; 5 false-positive candidates were rejected and retained in the audit trail.

The Consumer + AI group now includes evidence-led thesis and risk updates for August AI, Companion Labs, Matiks, NeoSapien, ProLearn, rumik and SuperLiving. Matiks is classified as **AI-Adjacent** rather than Core AI because its core product is social brain games and its AI game-creation layer is still experimental. Companion Labs' identity and seed round are corroborated by Peak XV, Inc42 and Economic Times, but its official website/app URL remains unresolved. These are research hypotheses, not investment recommendations.

These are database completeness indicators, not proof that every underlying claim is correct. Evidence records can include company-reported, investor-reported and media-reported claims; confidence and provenance should be reviewed before relying on them. A record labelled Unverified is not corroborated evidence.

The source collector marks article extraction as complete when the extraction step finishes. That status does **not** mean a company match, funding claim or article interpretation has been independently verified. Candidate names must now pass source-text and quote-level checks; generic pronouns and publisher navigation fragments are rejected before entering the discovery queue. Analysts should still verify every queued candidate.

## Research engine and cost controls

AI-assisted research is implemented as a Supabase Edge Function using the OpenAI Responses API. It is designed to produce a structured first-pass company brief with supporting web sources for human review.

Cost and abuse controls currently include:
- A seven-day cache for completed reports on the same company/source.
- Per-client daily limits and a small global anonymous daily allowance.
- One web-search tool call per report, with low search context.
- A 4,500-token output cap for the structured research schema.
- No automatic retries after provider quota or rate-limit failures.
- Claim-level evidence is persisted only when its URL matches a returned web-search source; unverified claims are not promoted into the evidence ledger.
- Identified research can conservatively enrich short or blank company-profile fields. AI research does not advance the human verification date or create a Meet/Watch/Pass decision.

**Validation status (30 December 2026):** one real August AI research request completed successfully using GPT-6 Luna, returned 30 source links and recorded an estimated cost of **$0.0239**. That test used two web-search calls under the previous configuration; the current Edge Function v19 now enforces one low-context search call. The test report and its sources were reviewed, and the company profile was enriched with 14 additional source-backed evidence records. Nine earlier reports remain failed historical attempts. Treat all AI-generated findings as first-pass research requiring analyst review.

The frontend does not contain an OpenAI API key. Provider credentials must remain in Supabase Edge Function secrets and must never be committed to the repository or exposed through `VITE_*` variables.

## Architecture

- **Frontend:** React 18, TypeScript and Vite.
- **Hosting:** Vercel.
- **Database and server functions:** Supabase PostgreSQL and Edge Functions.
- **Discovery:** scheduled RSS/Atom collection from public startup and business publications.
- **AI research:** OpenAI Responses API, called server-side by the research function.
- **Local development API:** FastAPI and SQLAlchemy in `backend/`.
- **CI:** GitHub Actions.

### Repository layout

- `frontend/` — React application, workspace components and styles.
- `backend/` — local FastAPI API and supporting modules.
- `supabase/migrations/` — database schema migrations.
- `supabase/functions/startup-api/` — application API routes.
- `supabase/functions/daily-discovery/` — scheduled public-source collector.
- `supabase/functions/startup-research/` — protected AI research workflow.
- `docs/` — architecture and migration documentation.
- `.github/workflows/` — automated checks.

## Public workspace behaviour

The production workspace can be opened without creating an account. Saved views and Radar pins are stored in the current browser. Decision and discovery actions use workspace-scoped API routes; they should not be mistaken for a private investment committee record or a globally shared analyst account.

Do not enter confidential deal information or sensitive personal data into the public workspace.

## Local development

### Frontend

1. Install dependencies from `frontend/`:
   ```bash
   npm install
   ```
2. Copy `frontend/.env.example` to `frontend/.env`.
3. Set the public Supabase URL and publishable key, or point `VITE_API_BASE_URL` to a local API.
4. Start the development server:
   ```bash
   npm run dev
   ```

### Backend (optional)

1. Create and activate a Python virtual environment in `backend/`.
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy `backend/.env.example` to `backend/.env` and configure the required server-side values.
4. Run:
   ```bash
   uvicorn app.main:app --reload
   ```

Never commit database passwords, Supabase secret/service-role keys or OpenAI API keys.

## Research principles

1. Preserve source URLs, publication dates and retrieval timestamps for material claims.
2. Label company-reported, investor-reported, media-reported and independently corroborated claims distinctly.
3. Preserve conflicting evidence rather than silently choosing one version.
4. Do not present missing information as a negative fact.
5. Do not assign investment conviction when evidence is insufficient.
6. Keep mandate fit separate from company quality.
7. Treat AI-generated research as a starting point for human diligence, not as an autonomous investment decision.
