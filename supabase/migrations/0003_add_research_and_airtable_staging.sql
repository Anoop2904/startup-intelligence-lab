create table if not exists public.market_trends (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  sector text,
  geography text default 'India',
  trend_summary text,
  market_implication text,
  signal_strength text check (signal_strength in ('High','Medium','Low','Unassessed')) default 'Unassessed',
  source_id uuid references public.sources(id) on delete set null,
  source_url text,
  observed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.investment_research (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid references public.startups(id) on delete set null,
  title text not null,
  research_type text,
  investment_thesis text,
  key_risks jsonb not null default '[]'::jsonb,
  recommendation text,
  status text not null default 'Draft',
  researcher_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.startup_graveyard (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid references public.startups(id) on delete set null,
  company_name text not null,
  website text,
  closure_status text,
  reason text,
  shutdown_date date,
  last_known_stage text,
  notes text,
  evidence_urls jsonb not null default '[]'::jsonb,
  recorded_at timestamptz not null default now()
);

create table if not exists public.operating_manual_rules (
  id uuid primary key default gen_random_uuid(),
  section text not null,
  rule_title text not null,
  rule_text text not null,
  priority integer not null default 100,
  status text not null default 'Active',
  effective_from date,
  updated_at timestamptz not null default now()
);

create table if not exists public.airtable_import_batches (
  id uuid primary key default gen_random_uuid(),
  source_base_id text not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'staged',
  source_counts jsonb not null default '{}'::jsonb,
  reconciliation jsonb not null default '{}'::jsonb,
  notes text
);

create table if not exists public.airtable_raw_records (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.airtable_import_batches(id) on delete cascade,
  source_table_id text not null,
  source_table_name text not null,
  source_record_id text not null,
  raw_payload jsonb not null,
  imported_at timestamptz not null default now(),
  unique(batch_id, source_table_id, source_record_id)
);

create index if not exists market_trends_sector_idx on public.market_trends(sector);
create index if not exists investment_research_startup_id_idx on public.investment_research(startup_id);
create index if not exists graveyard_startup_id_idx on public.startup_graveyard(startup_id);
create index if not exists operating_manual_status_priority_idx on public.operating_manual_rules(status, priority);
create index if not exists airtable_raw_records_batch_idx on public.airtable_raw_records(batch_id);

alter table public.market_trends enable row level security;
alter table public.investment_research enable row level security;
alter table public.startup_graveyard enable row level security;
alter table public.operating_manual_rules enable row level security;
alter table public.airtable_import_batches enable row level security;
alter table public.airtable_raw_records enable row level security;

revoke all on public.market_trends, public.investment_research, public.startup_graveyard,
  public.operating_manual_rules, public.airtable_import_batches, public.airtable_raw_records
from anon, authenticated;
