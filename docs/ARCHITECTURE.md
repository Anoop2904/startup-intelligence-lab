# Architecture

## Product scope

Startup Intelligence Lab discovers and evaluates early-stage Indian startups, prioritising AI-native and vertical AI businesses while retaining adjacent sectors for comparison.

## Components

- React + TypeScript + Vite dashboard with Supabase passwordless sign-in.
- Supabase Edge Function startup-api for production API requests.
- FastAPI service for local development and integration testing.
- Supabase PostgreSQL as the system of record.
- Supabase Auth validates user sessions; app_members is the application allowlist.
- GitHub Actions for CI and static frontend deployment.

## Core data model

- startups: canonical startup profiles, stage, mandate fit and research confidence.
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
- app_members: private email allowlist and application roles.
- airtable_import_batches, airtable_raw_records and airtable_record_crosswalk: lossless archival, batch reconciliation and original-to-normalized record mapping.

## Authentication and security

1. The browser uses the Supabase publishable key and obtains a Supabase Auth session.
2. The production Edge Function validates the bearer token with Supabase Auth.
3. The API checks the authenticated email against an active app_members row.
4. The Edge Function uses its server-side secret/service-role environment credential only after authentication and allowlist verification.
5. Browser roles have no direct table grants; RLS is enabled on every application table.
6. Never expose the database password, service-role/secret key or other server credentials in frontend variables or Git history.

The initial administrator email is pre-authorised in app_members. Other users require an explicit allowlist entry.

## Airtable migration state

The source base is preserved and remains unchanged. A raw archive contains all 92 rows from seven tables. A first-pass normalization created 31 canonical startups, 12 source records, 8 market trends, 6 investment briefs, 10 graveyard records and 8 operating manual rules. The crosswalk contains all 92 source records, including 17 duplicate Startup Radar rows linked to their canonical startup. The Discovery Queue contained zero records.

The legacy Research Confidence field was not used; the clean field is authoritative. Original record IDs, field IDs, created times and cell payloads remain in raw staging for audit and reprocessing.

## Evidence rules

Every material claim should have a source URL, retrieval timestamp, source type and company-reported flag. Imported evidence rows are marked Unverified because the source links were not re-checked as part of migration. Preserve conflicting evidence rather than silently choosing one source. Do not score a startup when evidence coverage is insufficient.

## Scoring

Weights: market opportunity 20, product differentiation 20, founder capability 15, traction 15, business model 15, timing 10 and capital efficiency 5. Imported historical scores are retained as historical context with evidence_complete=false. Scores are research prioritisation, not investment advice. Mandate fit is kept separate from score.

## Deployment boundary

The database schema and production Edge Function are deployed to Supabase. The frontend build and GitHub Pages deployment workflow are committed, but GitHub Pages must be enabled as a repository setting before the workflow can publish the site. Supabase Auth redirect URLs must then include the final published URL. Automated discovery adapters and scheduled research are future implementation work.
