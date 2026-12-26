# Architecture

## Product scope

Startup Intelligence Lab discovers and evaluates early-stage Indian startups, prioritising AI-native and vertical AI businesses while retaining adjacent sectors for comparison.

## Components

- React + TypeScript + Vite dashboard with Supabase passwordless sign-in.
- FastAPI service for authenticated reads and admin-only startup creation.
- Supabase PostgreSQL as the system of record.
- Supabase Auth validates user sessions; app_members is the application allowlist.
- GitHub Actions for CI and, later, scheduled discovery runs.

## Core data model

- startups: canonical startup profiles, mandate fit and research confidence.
- founders: founder and leadership profiles linked to startups.
- sources: source registry and provenance catalogue.
- evidence: claim-level source URLs, retrieval dates, confidence and company-reported flags.
- startup_scores: score total, category, evidence sufficiency and dimension-level breakdown.
- research_runs: execution audit log.
- discovery_queue: candidates awaiting research and promotion.
- investment_research: investment thesis, risks, recommendations and notes.
- market_trends: sector and market trend observations.
- startup_graveyard: archived/shutdown companies and reasons.
- operating_manual_rules: versionable operating rules and research protocols.
- airtable_import_batches and airtable_raw_records: immutable raw export staging and reconciliation.

## Authentication and security

1. The browser uses only the Supabase publishable key and obtains a Supabase Auth session.
2. FastAPI validates the bearer token against Supabase Auth's /auth/v1/user endpoint.
3. The API checks the authenticated email against an active app_members row.
4. The API uses a server-side PostgreSQL connection. Browser roles have no direct table grants; RLS is enabled on all application tables.
5. Never expose the database password, service-role key or other server credentials in frontend variables or Git history.

The allowlist must be populated with the workspace owner's email before the first API login succeeds.

## Evidence rules

Every material claim should have a source URL, retrieval timestamp, source type and company-reported flag. Preserve conflicting evidence rather than silently choosing one source. Do not score a startup when evidence coverage is insufficient.

## Scoring

Weights: market opportunity 20, product differentiation 20, founder capability 15, traction 15, business model 15, timing 10 and capital efficiency 5. Scores are research prioritisation, not investment advice. Mandate fit is kept separate from score.

## Deployment boundary

The database is live and the schema migrations are applied. FastAPI and the static frontend still need hosted runtimes and environment secrets before the full application is live. The scheduled workflow remains a placeholder until source adapters and credentials are configured.
