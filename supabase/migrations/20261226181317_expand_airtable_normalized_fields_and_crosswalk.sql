alter table public.startups
  add column if not exists founded_year integer,
  add column if not exists founder_background text,
  add column if not exists product_and_problem text,
  add column if not exists target_customer text,
  add column if not exists business_model text,
  add column if not exists distribution_strategy text,
  add column if not exists traction_signals text,
  add column if not exists competitors text,
  add column if not exists why_interesting text,
  add column if not exists key_risks text,
  add column if not exists investment_thesis text,
  add column if not exists key_investment_risks text,
  add column if not exists next_milestone text,
  add column if not exists funding_stage_verified text,
  add column if not exists research_stage text,
  add column if not exists score_breakdown_text text,
  add column if not exists evidence_count integer,
  add column if not exists last_researched date,
  add column if not exists last_verified date,
  add column if not exists duplicate_notes text;

alter table public.sources
  add column if not exists coverage_and_use text,
  add column if not exists access_method text,
  add column if not exists reliability_tier text,
  add column if not exists refresh_cadence text,
  add column if not exists limitations_notes text,
  add column if not exists last_checked date;

alter table public.market_trends
  add column if not exists consumer_behaviour_signal text,
  add column if not exists supporting_evidence text,
  add column if not exists potential_startup_opportunities text,
  add column if not exists existing_startup_implications text,
  add column if not exists counterarguments_unknowns text,
  add column if not exists confidence text;

alter table public.investment_research
  add column if not exists company_or_opportunity text,
  add column if not exists market_and_market_size text,
  add column if not exists why_now text,
  add column if not exists product_and_customer_insight text,
  add column if not exists business_model_and_distribution text,
  add column if not exists competitive_landscape text,
  add column if not exists relevant_failure_comparisons text,
  add column if not exists bull_case text,
  add column if not exists bear_case_and_risks text,
  add column if not exists key_diligence_questions text,
  add column if not exists evidence_urls text;

alter table public.startup_graveyard
  add column if not exists founded_year integer,
  add column if not exists shutdown_or_pivot_year integer,
  add column if not exists outcome text,
  add column if not exists original_product text,
  add column if not exists target_customer text,
  add column if not exists business_model text,
  add column if not exists documented_failure_factors text,
  add column if not exists analytical_hypotheses text,
  add column if not exists market_and_competitive_context text,
  add column if not exists lessons_for_founders_and_investors text,
  add column if not exists evidence_confidence text,
  add column if not exists last_researched date;

alter table public.discovery_queue
  add column if not exists discovery_signal text,
  add column if not exists sector_hypothesis text,
  add column if not exists stage_hypothesis text,
  add column if not exists verification_status text,
  add column if not exists verification_notes text,
  add column if not exists canonical_startup_record_id text,
  add column if not exists promoted_to_radar boolean not null default false;

alter table public.operating_manual_rules
  add column if not exists version text;

create table if not exists public.airtable_record_crosswalk (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.airtable_import_batches(id) on delete cascade,
  source_table_id text not null,
  source_table_name text not null,
  source_record_id text not null,
  target_table_name text,
  target_record_id uuid,
  mapping_status text not null default 'pending'
    check (mapping_status in ('mapped','duplicate_mapped','raw_only','pending','needs_review')),
  mapping_notes text,
  created_at timestamptz not null default now(),
  unique(batch_id, source_table_id, source_record_id)
);
create index if not exists airtable_crosswalk_target_idx
  on public.airtable_record_crosswalk(target_table_name, target_record_id);

alter table public.airtable_record_crosswalk enable row level security;
revoke all on public.airtable_record_crosswalk from anon, authenticated;
