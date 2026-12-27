# Startup Intelligence Lab

An evidence-first research workspace for discovering and evaluating early-stage Indian startups, prioritising AI-native and vertical AI companies while retaining adjacent sectors for comparison.

## Production architecture

- Frontend: React 18, TypeScript and Vite, hosted on Vercel.
- Database and authentication: Supabase PostgreSQL and passwordless Supabase Auth.
- Production API: authenticated Supabase Edge Functions.
- AI research: Gemini Interactions API with structured JSON output, using the free-tier no-search route.
- Local API: FastAPI + SQLAlchemy for development and tests.
- Automation: Supabase Cron + Edge Functions; GitHub Actions CI.

Production dashboard: https://startup-intelligence-lab.vercel.app

## Repository layout

- `backend/` — local FastAPI API, auth and scoring modules.
- `frontend/` — React dashboard, UI modules and generated database types.
- `supabase/migrations/` — versioned SQL schema migrations.
- `supabase/functions/startup-api/` — authenticated production API.
- `supabase/functions/daily-discovery/` — public RSS/Atom signal collector.
- `supabase/functions/startup-research/` — authenticated Gemini-powered research workflow.
- `docs/` — architecture and Airtable migration runbook.
- `.github/workflows/` — frontend build, backend tests and CI.

## Current implementation snapshot

Last checked: 27 December 2026 (IST).

- 18 public application tables are present in Supabase; row-level security is enabled across the application tables, and direct browser table access is revoked.
- The Airtable migration archived 92 original records and created a 92-row source-record crosswalk. The original Airtable base and its automation remain untouched.
- Current database snapshot: 34 startup profiles, 66 founders, 77 evidence records, 170 public signal records and 8 historical scores.
- Historical imported scores are evidence-incomplete and must not be treated as current investment opinions.
- The dashboard contains Overview, Startup Radar, Discovery Queue, Evidence Ledger, Public Signals, Research Reports, Market Trends, Investment Research, Startup Graveyard, Source Registry and Operating Manual modules.
- Admin access is checked server-side against the active `public.app_members` allowlist.

## Public signal collection

The scheduled collector reads public RSS/Atom feeds from:

1. Inc42
2. YourStory
3. Entrackr
4. ET Entrepreneur — AI
5. ET Entrepreneur — Startups
6. ET Entrepreneur — Funding

The collector parses RSS and Atom, applies a 14-day recency filter, deduplicates article URLs, applies a keyword relevance/noise gate and records a run audit trail. Its latest recorded smoke test completed all six feeds without feed errors; the database contained 170 signal records at the snapshot above.

Articles are **unverified signals**, not confirmed company facts. The collector does not create canonical startups, promote companies or assign investment scores automatically. A researcher must review each signal before adding a company to Startup Radar.

## AI research workflow

The deployed `startup-research` Edge Function:

1. Validates the Supabase Auth bearer session and active administrator allowlist.
2. Loads the selected public signal and attempts to extract its public article text.
3. Calls the Gemini Interactions API with Google Search grounding.
4. Requests a structured VC research brief covering identity, founders, product, customers, business model, traction, funding, competitors, market, thesis, risks, diligence questions, mandate fit and confidence.
5. Builds a source list from provider-returned URL citations and Google Search result steps.
6. Retains evidence URLs only when they match a URL returned by the research provider; unsupported URLs are marked Unverified.
7. Saves the report as a draft in `startup_research_reports` for human review.

### AI configuration

The Edge Function expects the Gemini key as a Supabase Edge Function secret named exactly:

- `GEMINI_API_KEY`

Default model:

- `gemini-3.8-flash` (default chosen for standard free-tier API generation without Search grounding; override with `GEMINI_MODEL` only when the selected project supports the model)

Optional model override:

- `GEMINI_MODEL`

Add and manage these under Supabase Dashboard → Edge Functions → Secrets. Never put the Gemini key in Vercel environment variables, frontend `VITE_*` variables, GitHub, or client-side code.

**Validation status:** the Gemini-backed function is deployed, and GitHub CI plus the Vercel production build pass. The no-search free-tier configuration is deployed, but a successful live Gemini research report has not yet been confirmed. The previous failed attempt is retained for audit. Do not describe AI report generation as fully operational until a real report has been generated, its source citation and confidence inspected, its database row saved and its dashboard reopen flow tested.

## Scheduled jobs and deployed functions

Supabase Cron runs the discovery collector daily at 09:00 IST (03:30 UTC).

Last inspected Edge Function versions:

| Function | Version | Purpose |
|---|---:|---|
| `startup-api` | 6 | Authenticated application API and research report reads |
| `daily-discovery` | 8 | Scheduled public-signal collection |
| `startup-research` | 5 | Gemini research and evidence-backed report saving |

All three functions were active at the last inspection. The Edge Function gateway has JWT verification disabled because the functions perform their own authentication checks; do not remove those checks.

## Deployment and checks

- Frontend host: Vercel project `startup-intelligence-lab`.
- Production domain: https://startup-intelligence-lab.vercel.app
- GitHub repository: https://github.com/Anoop2904/startup-intelligence-lab
- Deployments are created from the GitHub `main` branch.
- Latest checked deployment for commit `31ec360b1e53c99d0c49c2edcc4251fa4ce1668f` was READY.
- Latest checked GitHub Actions CI run for that commit passed both frontend production build and backend tests.

Supabase Auth Site URL and redirect allowlist must include the deployed Vercel domain and the application's auth callback route. A READY Vercel deployment does not by itself prove that passwordless sign-in works end to end; test the magic-link flow in a browser.

## First login

Sign in with the administrator email already present in `public.app_members` using the passwordless link on the dashboard. Other users must be explicitly added to that allowlist. If the link redirects to an error page, check Supabase Auth Site URL and Redirect URLs for the Vercel domain and callback path.

## Local development

### Backend (optional local API)

1. Create and activate a Python virtual environment in `backend/`.
2. Install dependencies with `pip install -r requirements.txt`.
3. Copy `backend/.env.example` to `backend/.env` and set server-side variables.
4. Run `uvicorn app.main:app --reload` from `backend/`.

Use the Supabase session pooler connection string with SSL required. Never commit the database password.

### Frontend

1. Run `npm install` in `frontend/`.
2. Copy `frontend/.env.example` to `frontend/.env`.
3. Set `VITE_API_BASE_URL` to `http://localhost:8000` to use the local FastAPI service; otherwise the frontend uses the deployed Supabase Edge Function.
4. Run `npm run dev`.

The Supabase URL and publishable key are public browser configuration. Never put a Supabase secret/service-role key or database password in frontend variables.

## Data and research principles

1. Preserve source URLs, retrieval timestamps and evidence provenance for material claims.
2. Distinguish company-reported statements from investor-reported, media-reported and independently corroborated claims.
3. Preserve conflicting evidence instead of silently selecting one source.
4. Do not assign scores when evidence is insufficient; imported historical scores remain evidence-incomplete.
5. Keep mandate fit separate from investment quality.
6. Treat research outputs as first-pass diligence, not investment advice or autonomous investment decisions.
7. Keep Airtable intact until the independent application and research workflow have been validated and cutover is explicitly approved.

See `docs/ARCHITECTURE.md` and `docs/MIGRATION_PLAN.md`.
