# Architecture

## Product scope
Startup Intelligence Lab discovers and evaluates early-stage Indian startups, prioritising AI-native and vertical AI businesses while retaining adjacent sectors for comparison.

## Components
- React + TypeScript + Vite dashboard
- FastAPI service for read APIs and research workflows
- Supabase PostgreSQL as the system of record
- GitHub Actions for scheduled jobs

## Core entities
`startups` stores canonical company records; `founders` stores people; `sources` stores source catalog entries; `evidence` stores claim-level provenance; `research_runs` records execution history; `startup_scores` stores transparent score breakdowns.

## Evidence rules
Every material claim should have a source URL, retrieval timestamp, source type and company-reported flag. Preserve conflicting evidence rather than silently choosing one source. Do not score a startup when evidence coverage is insufficient.

## Security
Keep database credentials server-side. Use Supabase Row Level Security before exposing user-specific data. Never put a service-role key in React environment variables.
