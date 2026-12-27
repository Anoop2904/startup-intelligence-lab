# Startup Intelligence Lab

An evidence-first research workspace for discovering and evaluating early-stage Indian startups, prioritising AI-native and vertical AI companies while retaining adjacent sectors for comparison.

## Production architecture

- Frontend: React 18, TypeScript and Vite, hosted on Vercel.
- Database: Supabase PostgreSQL with direct browser table access revoked.
- Production API: public read-only recruiter/demo routes plus separately authenticated private/admin routes.
- AI research: OpenAI Responses API using gpt-6-luna, live web search and structured JSON output.
- Local API: FastAPI + SQLAlchemy for development and tests.
- Automation: Supabase Cron + Edge Functions; GitHub Actions CI.

Production dashboard: https://startup-intelligence-lab.vercel.app

## Repository layout

- `backend/` — local FastAPI API, auth and scoring modules.
- `frontend/` — React dashboard, UI modules and generated database types.
- `supabase/migrations/` — versioned SQL schema migrations.
- `supabase/functions/startup-api/` — whitelisted public read-only demo API plus authenticated private/admin routes.
- `supabase/functions/daily-discovery/` — public RSS/Atom signal collector.
- `supabase/functions/startup-research/` — authenticated OpenAI live-web research workflow.
- `docs/` — architecture and Airtable migration runbook.
- `.github/workflows/` — frontend build, backend tests and CI.

## Current implementation snapshot

Last checked: 27 December 2026 (IST).

- 18 public application tables are present in Supabase; row-level security is enabled across the application tables, and direct browser table access is revoked.
- The Airtable migration archived 92 original records and created a 92-row source-record crosswalk. The original Airtable base and its automation remain untouched.
- Current database snapshot: 34 startup profiles, 66 founders, 77 evidence records, 170 public signal records and 8 historical scores.
- Historical imported scores are evidence-incomplete and must not be treated as current investment opinions.
- The public recruiter experience exposes four destinations: Overview, Discover, Startup Radar and Research Reports. Internal research and operating modules are not shown in the public viewer.
- The public API returns only explicit company/article fields and completed reports. It accepts GET requests only; no raw table access or write operations are exposed.
- Private/admin API routes and paid OpenAI research still check the active `public.app_members` allowlist server-side.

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

The deployed `startup-research` Edge Function remains private:

1. Validates the Supabase Auth bearer session and active workspace allowlist.
2. Loads the selected public signal and attempts to extract its public article text.
3. Calls the OpenAI Responses API using `gpt-6-luna` and the built-in live `web_search` tool.
4. Uses strict JSON-schema output for the startup screening report and limits each report to three web-search tool calls.
5. Retains only URLs returned by OpenAI search citations/source metadata and marks unsupported claims Unverified.
6. Saves provider usage, search-call count and an estimated cost alongside the report for human review.

### AI configuration

Set this server-side Supabase Edge Function secret:

- `OPENAI_API_KEY`

Optional model override:

- `OPENAI_MODEL` (defaults to `gpt-6-luna`)

Add these under Supabase Dashboard → Edge Functions → Secrets. Never put the OpenAI key in Vercel environment variables, frontend `VITE_*` variables, GitHub, or client-side code.

The OpenAI Responses API uses live web search and strict structured outputs. Search is limited to three tool calls per report. The function stores token usage, search-call count and an estimated cost with each completed report. Deployment alone is not proof of a working provider call; complete one end-to-end test after adding the API key and inspect its saved citations and usage metadata.

## Scheduled jobs and deployed functions

Supabase Cron runs the discovery collector daily at 09:00 IST (03:30 UTC).

Last inspected Edge Function versions:

| Function | Version | Purpose |
|---|---:|---|
| `startup-api` | 9 | Public read-only demo API plus authenticated private operations |
| `daily-discovery` | 10 | Scheduled public-signal collection |
| `startup-research` | 13 | Protected OpenAI live-web research and evidence-backed report saving |

All three functions were active at the last inspection. The Edge Function gateway has JWT verification disabled. `startup-api` exposes a small, explicit public GET-only route set before its member check; all private routes and `startup-research` continue to validate authenticated workspace membership.

## Deployment and checks

- Frontend host: Vercel project `startup-intelligence-lab`.
- Production domain: https://startup-intelligence-lab.vercel.app
- GitHub repository: https://github.com/Anoop2904/startup-intelligence-lab
- Deployments are created from the GitHub `main` branch.
- Latest checked deployment for commit `31ec360b1e53c99d0c49c2edcc4251fa4ce1668f` was READY.
- Latest checked GitHub Actions CI run for that commit passed both frontend production build and backend tests.

## Public recruiter access

The production frontend is designed to open directly from the Vercel link. Recruiters do not need to enter an email, request an OTP or create an account. The public viewer is read-only and exposes only the Overview, Discover, Startup Radar and Research Reports views. The public API uses explicit field allowlists and returns completed reports only.

Paid AI research, writes, lead creation, workspace membership details and operating/admin modules remain protected. This prevents a public visitor from consuming OpenAI credits or changing research records. A public demo visit does not send an authentication email.

The owner-only workspace is available at `https://startup-intelligence-lab.vercel.app/?workspace=private`. This route loads the existing passwordless sign-in and private research controls only when explicitly opened. Do not send the private route to recruiters.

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
