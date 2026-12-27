# Architecture

## Product scope

Startup Intelligence Lab is an evidence-first research workspace for discovering and evaluating early-stage Indian startups, prioritising AI-native and vertical AI businesses while retaining adjacent sectors for comparison. Research is a human-reviewed workflow, not an autonomous investment decision system.

## Components

- React 18 + TypeScript + Vite dashboard, hosted on Vercel, with an open read-only recruiter experience and no email/OTP gate.
- Supabase Edge Function `startup-api` for whitelisted public GET routes plus separately authenticated private/admin operations.
- Supabase Edge Function `daily-discovery` for scheduled public RSS/Atom collection.
- Supabase Edge Function `startup-research` for OpenAI-powered live-web research with `gpt-6-luna`, strict JSON output and evidence URL validation.
- FastAPI + SQLAlchemy service for local development and integration testing.
- Supabase PostgreSQL as the system of record.
- Supabase Auth validates only protected workspace operations; `app_members` is the allowlist for private/admin routes and paid AI research.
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

## Public viewer and private operations

The recruiter-facing frontend opens directly from the Vercel URL. It does not request an email, create an account or send an OTP. The public interface exposes only Overview, Discover, Startup Radar and Research Reports. The original protected workspace is retained as a lazily loaded owner-only route at `/?workspace=private`; the public default route never loads its auth client or email form.

The public `/api/public/*` routes are explicitly allowlisted, GET-only projections:
1. `/api/public/overview` returns aggregate counts and a small public company/signal preview.
2. `/api/public/startups` returns selected company profile fields only; imported score breakdowns, raw Airtable identifiers and internal notes are excluded.
3. `/api/public/source-items` returns publisher, article title/link/snippet and publication metadata only.
4. `/api/public/research-reports` and its detail route expose completed reports only, with a reduced source-context object.

Public routes execute before the private member check, but every unlisted route still requires a valid Supabase Auth bearer token and an active `app_members` record. Public routes reject non-GET methods. No raw database tables or service-role credentials are exposed to the browser.

The paid `startup-research` function, lead creation, private research/operating modules and all write operations remain protected. Public visitors cannot invoke paid OpenAI research or change records.

The Edge Functions use server-side service credentials only for the fixed projections or after authentication / through the controlled internal cron path. Browser roles have no direct table grants; RLS is enabled on every application table. The daily collector accepts an internal runner token only after hashing it and comparing with the private `internal_settings` hash. The raw token is stored encrypted in Supabase Vault.

Never expose the database password, service-role/secret key, Vault token or AI provider key in frontend variables or Git history.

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

## OpenAI research workflow

The `startup-research` function expects the Supabase Edge Function secret `OPENAI_API_KEY`; it optionally reads `OPENAI_MODEL` and otherwise defaults to `gpt-6-luna`.

1. Validate the caller's Supabase session and `app_members` allowlist.
2. Fetch the selected public signal and optionally extract its public article context.
3. Call the OpenAI Responses API with the built-in live `web_search` tool.
4. Limit each report to three web-search tool calls and request strict JSON-schema output.
5. Collect source URLs from returned search citations and source metadata. Keep claim-level evidence URLs only when they match a returned source.
6. Mark unsupported claims `Unverified`; reduce research confidence when the source set is thin.
7. Save the report, citations, provider token usage, search-call count and estimated cost in `startup_research_reports`. Reports remain drafts until human review.

The report is an analyst-assistance workflow, not autonomous investment approval or complete commercial due diligence. A deployed function is not proof that AI research is operational; one live report must be generated, inspected, saved and reopened in the dashboard.

## Airtable migration state

The source base is preserved and remains unchanged. A raw archive contains all 92 rows from seven tables. The first-pass normalization created 31 canonical startups, 12 original source records, 8 market trends, 6 investment briefs, 10 graveyard records and 8 operating-manual rules. The crosswalk contains all 92 source records, including 17 duplicate Startup Radar rows linked to their canonical startup. The Discovery Queue contained zero records. Additional company profiles and evidence have since been added to the independent database; they do not alter the archived Airtable batch.

The legacy Research Confidence field was not used; the clean field is authoritative. Original record IDs, field IDs, created times and cell payloads remain in raw staging for audit and reprocessing.

## Evidence and scoring rules

Every material claim should have a source URL, retrieval timestamp, source type and company-reported flag. Imported evidence rows are marked Unverified because source links were not re-checked as part of migration. Public signal articles are not automatically promoted to evidence claims. Preserve conflicting evidence rather than silently choosing one source. Do not score a startup when evidence coverage is insufficient.

Scoring weights: market opportunity 20, product differentiation 20, founder capability 15, traction 15, business model 15, timing 10 and capital efficiency 5. Imported historical scores are retained with `evidence_complete=false` until reassessed. Scores are research prioritisation, not investment advice. Mandate fit is kept separate from score.

## Deployment boundary

Supabase PostgreSQL, the three production Edge Functions and the daily Cron job are active. The React frontend is hosted on Vercel at https://startup-intelligence-lab.vercel.app. GitHub Actions CI validates the frontend production build and backend tests.

The public recruiter view is designed for direct link access without email verification. The protected OpenAI research flow still needs a funded API project and a successful live report saved/reopened. Original Airtable data and its automation remain intact until an explicit cutover decision.
