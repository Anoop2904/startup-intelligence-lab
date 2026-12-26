# Startup Intelligence Lab

An evidence-first research workspace for discovering and evaluating early-stage Indian startups, prioritising AI-native and vertical AI companies while retaining adjacent sectors for comparison.

## Stack

- Database: Supabase PostgreSQL
- Backend: FastAPI, SQLAlchemy, Supabase Auth token validation
- Frontend: React, TypeScript, Vite, Supabase passwordless sign-in
- Automation: GitHub Actions (CI plus a scheduled research placeholder)

## Repository layout

- backend/ — protected API, configuration, scoring and migration utilities
- frontend/ — React dashboard and generated Supabase database types
- supabase/migrations/ — versioned SQL schema migrations
- docs/ — architecture and data migration plan
- .github/workflows/ — CI and scheduled automation
- data/airtable_exports/ — local-only export staging (do not commit source exports)

## Implemented

- Initial schema and three applied Supabase migrations.
- Core entities for startups, founders, sources, evidence, scores, research runs and discovery queue.
- Research modules for investment research, market trends, startup graveyard and operating manual rules.
- Raw Airtable staging tables for lossless archival and reconciliation.
- Row-level security enabled and direct browser access revoked; API access is guarded by Supabase Auth plus an app-member allowlist.
- FastAPI read endpoints for dashboard metrics and startup records, plus an admin-only startup create endpoint.
- React dashboard with passwordless sign-in, live API queries and generated database types.
- GitHub Actions build and test workflow.

## Not yet complete

- No Airtable records have been migrated.
- No app member has yet been allowlisted.
- The FastAPI service is not deployed and still needs a secure database connection string and runtime environment variables.
- The frontend is not deployed and needs its project URL, publishable key and API URL configured.
- Automated startup discovery and source adapters are not yet implemented. The scheduled workflow is intentionally a placeholder and does not claim to perform research.

## Local development

### Backend

1. Create and activate a Python virtual environment in the backend folder.
2. Install dependencies with pip install -r requirements.txt.
3. Copy .env.example to .env and set the server-side variables.
4. Start with uvicorn app.main:app --reload.

Use the Supabase session pooler connection string with SSL required. Never commit the database password.

### Frontend

1. Run npm install in the frontend folder.
2. Copy .env.example to .env.
3. Set VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY and VITE_API_BASE_URL.
4. Run npm run dev.

The publishable key is designed for browser use; never put a service-role key in the frontend.

### Access control

A user must sign in through Supabase Auth and have an active row in public.app_members. API routes reject users who are not allowlisted. The table is deliberately inaccessible through the public Data API.

## Data principles

1. Preserve source URLs, retrieval timestamps and evidence provenance for material claims.
2. Distinguish company-reported statements from independent verification.
3. Preserve conflicting evidence instead of silently selecting one source.
4. Do not assign a score when evidence is insufficient.
5. Scores are research prioritisation, not investment advice.
6. Keep Airtable intact until migration is reconciled and cutover is explicitly approved.

See docs/ARCHITECTURE.md and docs/MIGRATION_PLAN.md.
