# Architecture

## Product scope

Startup Intelligence Lab is an evidence-first research workspace for discovering and evaluating early-stage Indian startups, prioritising AI-native and vertical AI businesses while retaining adjacent sectors for comparison. Research is a human-reviewed workflow, not an autonomous investment decision system.

## Components

- React 18 + TypeScript + Vite dashboard, hosted on Vercel, with Supabase passwordless sign-in.
- Supabase Edge Function `startup-api` for authenticated application requests and saved research report reads.
- Supabase Edge Function `daily-discovery` for scheduled public RSS/Atom collection.
- Supabase Edge Function `startup-research` for Gemini-based, structured, article-led first-pass company research. The free-tier path deliberately disables Google Search grounding.
- FastAPI + SQLAlchemy service for local development and integration testing.
- Supabase PostgreSQL as the system of record.
- Supabase Auth validates user sessions; `app_members` is the application allowlist.
- Supabase Vault stores the internal cron trigger token; only its SHA-256 hash is stored in `public.internal_settings`.
- Supabase Cron + `pg_net` invokes the daily collector at 03:30 UTC (09:00 IST).
- GitHub Actions runs frontend build and backend test CI. GitHub main is connected to Vercel production deployments.

## Core data model

- `startups`: canonical startup profiles, stage, mandate fit and research confidence.
- `founders`: founder and leadership profiles linked to startups.
- `sources`: source registry and provenance catalogue.
- `evidence`: claim-level source URLs, retrieval dates, confidence and company-reported flags.
- `startup_scores`: score total, category, evidence sufficiency and dimension-level breakdown.
- `research_runs`: execution audit log for discovery runs.
- `source_items`: article-level public signals awaiting human review.
- `discovery_queue`: candidate companies awaiting verification and promotion.
- `investment_research`: investment thesis, risks, recommendations and notes.
- `market_trends`: sector and market trend observations.
- `startup_graveyard`: archived/shutdown companies and reasons.
- `operating_manual_rules`: versionable operating rules and research protocols.
- `app_members`: private email allowlist and application roles.
- `airtable_import_batches`, `airtable_raw_records` and `airtable_record_crosswalk`: lossless archival, batch reconciliation and original-to-normalized record mapping.
- `internal_settings`: private hashes for internal service-to-service tokens.
- `startup_research_reports`: AI-assisted research drafts, source context, citations, model metadata and report status.

The production project currently contains 18 public tables.

## Authentication and security

1. The browser uses the Supabase publishable key and obtains a Supabase Auth session.
2. Production Edge Functions validate bearer tokens with Supabase Auth.
3. Application endpoints check the authenticated email against an active `app_members` row.
4. The Edge Functions use server-side service credentials only after authentication or through the controlled internal cron path.
5. Browser roles have no direct table grants; RLS is enabled on every application table. The server role has explicit table privileges.
6. The daily collector accepts an internal runner token only after hashing it and comparing with the private `internal_settings` hash. The raw token is stored encrypted in Supabase Vault.
7. Never expose the database password, service-role/secret key, Vault token or AI provider key in frontend variables or Git history.

The initial administrator email is pre-authorised in `app_members`. Other users require an explicit allowlist entry.

The frontend sends magic links back to the site origin. Supabase Auth Site URL and Redirect URLs must allow the production Vercel domain, including its root/wildcard callback path.

## Public signal collection

The active daily collector reads six public RSS/Atom feeds:

- Inc42
- YourStory
- Entrackr
- ET Entrepreneur AI
- ET Entrepreneur Startups
- ET Entrepreneur Funding

The collector handles RSS and Atom entries, retries/timeouts, a 14-day recency filter, URL deduplication and a keyword relevance/noise gate. It writes signals to `source_items` and run logs to `research_runs`. The broad Hindu BusinessLine feed was deactivated due to off-topic noise; Business Standard feeds were disabled after HTTP 403 responses.

It does not extract private social-network data, create canonical company records, promote companies or score them automatically. Each article remains a public signal requiring human verification. The keyword gate is a first-pass filter and can produce both false positives and false negatives.

## Gemini research workflow

The `startup-research` function expects the Edge Function secret `GEMINI_API_KEY`; it optionally reads `GEMINI_MODEL` and otherwise defaults to `gemini-3.8-flash`.

1. Validate the caller's Supabase session and `app_members` allowlist.
2. Fetch the selected public signal and extract limited article context from its public URL.
3. Call the Gemini Interactions API without Google Search grounding. This avoids the free-tier Search grounding restriction documented by Google developer support for Gemini 3 and newer models.
4. Request a JSON-schema-constrained first-pass brief using only the selected public article and extracted text.
5. Use the original article URL as the source citation; the model must not invent external URLs.
6. Mark unsupported claims `Unverified`; reduce confidence when independent sources are unavailable.
7. Save the report as a draft in `startup_research_reports`; a human must add independent primary/secondary sources and review claims before promotion or scoring.

This is an article-led first-pass screening workflow, not autonomous live-web diligence. It uses a free-tier-compatible request pattern where the Gemini Developer API project is eligible for free-tier generation. A deployed function is not proof that AI research is operational.

## Airtable migration state

The source base is preserved and remains unchanged. A raw archive contains all 92 rows from seven tables. The first-pass normalization created 31 canonical startups, 12 original source records, 8 market trends, 6 investment briefs, 10 graveyard records and 8 operating-manual rules. The crosswalk contains all 92 source records, including 17 duplicate Startup Radar rows linked to their canonical startup. The Discovery Queue contained zero records. Additional company profiles and evidence have since been added to the independent database; they do not alter the archived Airtable batch.

The legacy Research Confidence field was not used; the clean field is authoritative. Original record IDs, field IDs, created times and cell payloads remain in raw staging for audit and reprocessing.

## Evidence and scoring rules

Every material claim should have a source URL, retrieval timestamp, source type and company-reported flag. Imported evidence rows are marked Unverified because source links were not re-checked as part of migration. Public signal articles are not automatically promoted to evidence claims. Preserve conflicting evidence rather than silently choosing one source. Do not score a startup when evidence coverage is insufficient.

Scoring weights: market opportunity 20, product differentiation 20, founder capability 15, traction 15, business model 15, timing 10 and capital efficiency 5. Imported historical scores are retained with `evidence_complete=false` until reassessed. Scores are research prioritisation, not investment advice. Mandate fit is kept separate from score.

## Deployment boundary

Supabase PostgreSQL, the three production Edge Functions and the daily Cron job are active. The React frontend is hosted on Vercel at https://startup-intelligence-lab.vercel.app. GitHub Actions CI validates the frontend production build and backend tests.

Magic-link authentication still needs a browser end-to-end test against the Vercel domain. Gemini research still needs a successful provider call and saved report validation. Original Airtable data and its automation remain intact until an explicit cutover decision.
