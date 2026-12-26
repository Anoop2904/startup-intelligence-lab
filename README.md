# Startup Intelligence Lab

An evidence-first research workspace for discovering and evaluating early-stage Indian startups, prioritising AI-native and vertical AI companies while retaining adjacent sectors for comparison.

## Stack

- Database: Supabase PostgreSQL
- Production API: Supabase Edge Function
- Local API: FastAPI + SQLAlchemy
- Frontend: React, TypeScript, Vite, Supabase passwordless sign-in
- Automation: Supabase Cron + Edge Functions; GitHub Actions CI

## Repository layout

- backend/ — local FastAPI API, auth and scoring modules
- frontend/ — React dashboard and generated Supabase database types
- supabase/migrations/ — versioned SQL schema migrations
- supabase/functions/startup-api/ — authenticated production API
- supabase/functions/daily-discovery/ — public RSS signal collector
- docs/ — architecture and Airtable migration runbook
- .github/workflows/ — CI and GitHub Pages deployment workflow

## Implemented

- Supabase schema with 17 application and migration tables.
- Seven Airtable source tables archived as 92 immutable raw records.
- First-pass normalization: 31 canonical startups, 12 original sources, 8 market trends, 6 investment research briefs, 10 graveyard entries and 8 operating-manual rules.
- 92/92 source records have a crosswalk: 75 mapped directly and 17 duplicate Startup Radar rows linked to canonical companies.
- Airtable remains unchanged. Duplicate source rows were not deleted.
- Row-level security is enabled and direct browser table access is revoked; only the server role has application table privileges.
- Production Edge Function validates Supabase Auth sessions and checks the active app_members allowlist.
- React dashboard supports passwordless sign-in, live startup research modules and public signal inbox.
- Daily public-source collector successfully fetched six RSS feeds in its smoke test and added 126 deduplicated article signals to the inbox.
- Supabase Cron is active daily at 09:00 IST (03:30 UTC).
- GitHub Actions CI runs backend tests and a frontend production build.

## Research automation

The scheduled collector uses public feeds from Inc42, YourStory, ET Entrepreneur (AI, startups and funding) and The Hindu BusinessLine. It records source, article title, URL, publication date and snippet, deduplicates URLs, and keeps a research-run audit trail.

Articles are **unverified signals**, not confirmed company facts. The collector does not create startups, promote companies or assign scores automatically. A researcher must review each signal before it is added to Startup Radar.

## Current deployment status

- Supabase database schema and migrations: applied.
- Supabase Edge Functions startup-api and daily-discovery: deployed and active.
- Airtable raw archive and first-pass normalized import: complete and reconciled by source row count.
- Supabase daily Cron job: enabled at 9:00 AM IST.
- GitHub Actions CI: backend tests and frontend build have passed in recent runs.
- Frontend hosting: GitHub Pages workflow is ready, but repository Pages enablement is blocked by the connected integration. Enable GitHub Actions as the Pages deployment source in repository Settings > Pages, then rerun the deployment workflow.
- Supabase Auth redirect URLs need the final GitHub Pages URL allowlisted after Pages becomes available.
- Manual review is still required for ambiguous founder-name parsing, graveyard/company matches and historical scores.

## First login

The active administrator allowlist contains the workspace owner's email. Sign in with that email using the passwordless link on the dashboard. Other users must be explicitly added to public.app_members.

## Local development

### Backend (optional local API)

1. Create and activate a Python virtual environment in backend/.
2. Install dependencies with pip install -r requirements.txt.
3. Copy backend/.env.example to backend/.env and set server-side variables.
4. Run uvicorn app.main:app --reload from backend/.

Use the Supabase session pooler connection string with SSL required. Never commit the database password.

### Frontend

1. Run npm install in frontend/.
2. Copy frontend/.env.example to frontend/.env.
3. Set VITE_API_BASE_URL to http://localhost:8000 to use the local FastAPI service; otherwise the app defaults to the deployed Supabase Edge Function.
4. Run npm run dev.

The Supabase URL and publishable key are public browser configuration. Never put a Supabase secret/service-role key or database password in frontend variables.

## Data principles

1. Preserve source URLs, retrieval timestamps and evidence provenance for material claims.
2. Distinguish company-reported statements from independent verification.
3. Preserve conflicting evidence instead of silently selecting one source.
4. Do not assign a score when evidence is insufficient; imported historical scores remain marked evidence-incomplete.
5. Scores are research prioritisation, not investment advice.
6. Keep Airtable intact until the independent application and research workflow have been validated and cutover is explicitly approved.

See docs/ARCHITECTURE.md and docs/MIGRATION_PLAN.md.
