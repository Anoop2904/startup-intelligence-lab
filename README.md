# Startup Intelligence Lab

An evidence-first research workspace for discovering and evaluating early-stage Indian startups, initially focused on AI-native and vertical AI companies.

## Stack
- Database: Supabase PostgreSQL
- Backend: FastAPI, SQLAlchemy
- Frontend: React, TypeScript, Vite
- Automation: GitHub Actions

## Repository layout
- `backend/` — API, configuration, scoring and migration utilities
- `frontend/` — React dashboard
- `supabase/migrations/` — versioned SQL schema migrations
- `docs/` — architecture and migration plan
- `.github/workflows/` — scheduled automation workflows

## Status
Initial scaffold. Not yet connected to Supabase, deployed, or running automated startup discovery. The scheduled workflow remains a placeholder until source adapters and credentials are configured.

## Data principles
1. Preserve source URLs, retrieval timestamps and evidence provenance.
2. Distinguish company-reported statements from independent verification.
3. Do not assign scores when evidence is insufficient.
4. Scores are research prioritisation, not investment advice.
5. Keep Airtable intact until migration is reconciled and cutover is approved.

See `docs/ARCHITECTURE.md` and `docs/MIGRATION_PLAN.md`.