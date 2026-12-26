# Architecture

## Product scope

Startup Intelligence Lab discovers and evaluates early-stage Indian startups, prioritising AI-native and vertical AI businesses while retaining adjacent sectors for comparison.

## Components

- React + TypeScript + Vite dashboard with Supabase passwordless sign-in.
- Supabase Edge Function startup-api for authenticated application requests.
- Supabase Edge Function daily-discovery for scheduled public RSS collection.
- FastAPI service for local development and integration testing.
- Supabase PostgreSQL as the system of record.
- Supabase Auth validates user sessions; app_members is the application allowlist.
- Supabase Vault stores the internal cron trigger token; only its SHA-256 hash is stored in public.internal_settings.
- Supabase Cron + pg_net invokes the daily collector at 03:30 UTC (09:00 IST).
- GitHub Actions runs CI and the static frontend deployment workflow.

## Core data model

- startups: canonical startup profiles, stage, mandate fit and research confidence.
- founders: founder and leadership profiles linked to startups.
- sources: source registry and provenance catalogue.
- evidence: claim-level source URLs, retrieval dates, confidence and company-reported flags.
- startup_scores: score total, category, evidence sufficiency and dimension-level breakdown.
- research_runs: execution audit log for discovery runs.
- source_items: article-level public signals awaiting human review.
- discovery_queue: candidate companies awaiting verification and promotion.
- investment_research: investment thesis, risks, recommendations and notes.
- market_trends: sector and market trend observations.
- startup_graveyard: archived/shutdown companies and reasons.
- operating_manual_rules: versionable operating rules and research protocols.
- app_members: private email allowlist and application roles.
- airtable_import_batches, airtable_raw_records and airtable_record_crosswalk: lossless archival, batch reconciliation and original-to-normalized record mapping.
- internal_settings: private hashes for internal service-to-service tokens.

## Authentication and security

1. The browser uses the Supabase publishable key and obtains a Supabase Auth session.
2. The production API validates the bearer token with Supabase Auth.
3. The API checks the authenticated email against an active app_members row.
4. The Edge Function uses its server-side secret/service-role environment credential only after authentication and allowlist verification.
5. Browser roles have no direct table grants; RLS is enabled on every application table. The server role has explicit table privileges.
6. The daily collector accepts an internal runner token only after hashing it and comparing with the private internal_settings hash. The raw token is stored encrypted in Supabase Vault.
7. Never expose the database password, service-role/secret key, Vault token or other server credentials in frontend variables or Git history.

The initial administrator email is pre-authorised in app_members. Other users require an explicit allowlist entry.

## Public signal collection

The daily collector reads six public RSS feeds: Inc42, YourStory, ET Entrepreneur AI, ET Entrepreneur Startups, ET Entrepreneur Funding and The Hindu BusinessLine. It filters to recent articles, deduplicates by URL and writes to source_items. Feed failures are recorded in the research-run error summary.

It does not extract private social network data, create canonical company records, promote companies or score them automatically. Each article remains a public signal requiring human verification.

## Airtable migration state

The source base is preserved and remains unchanged. A raw archive contains all 92 rows from seven tables. A first-pass normalization created 31 canonical startups, 12 original source records, 8 market trends, 6 investment briefs, 10 graveyard records and 8 operating manual rules. The crosswalk contains all 92 source records, including 17 duplicate Startup Radar rows linked to their canonical startup. The Discovery Queue contained zero records. Four additional public RSS publishers have been added to the source registry for the new collector.

The legacy Research Confidence field was not used; the clean field is authoritative. Original record IDs, field IDs, created times and cell payloads remain in raw staging for audit and reprocessing.

## Evidence and scoring rules

Every material claim should have a source URL, retrieval timestamp, source type and company-reported flag. Imported evidence rows are marked Unverified because source links were not re-checked as part of migration. Public signal articles are not automatically promoted to evidence claims. Preserve conflicting evidence rather than silently choosing one source. Do not score a startup when evidence coverage is insufficient.

Scoring weights: market opportunity 20, product differentiation 20, founder capability 15, traction 15, business model 15, timing 10 and capital efficiency 5. Imported historical scores are retained with evidence_complete=false until reassessed. Scores are research prioritisation, not investment advice. Mandate fit is kept separate from score.

## Deployment boundary

The database schema, production API, public signal collector and daily Cron job are deployed to Supabase. The frontend build and GitHub Pages deployment workflow are committed, but GitHub Pages must be enabled as a repository setting before the workflow can publish the site. Supabase Auth redirect URLs must then include the final published URL.
