create extension if not exists pgcrypto;

create table if not exists public.startups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website text,
  description text,
  sector text,
  sub_sector text,
  stage text,
  headquarters text,
  mandate_fit text not null default 'Unclear' check (mandate_fit in ('Core AI','AI-Adjacent','Outside Mandate','Unclear')),
  research_confidence text not null default 'Insufficient' check (research_confidence in ('High','Medium','Low','Insufficient')),
  status text not null default 'Discovered',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists startups_name_website_unique on public.startups (lower(name), coalesce(lower(website), ''));

create table if not exists public.founders (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  name text not null,
  role text,
  profile_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source_type text,
  base_url text,
  reliability_notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  source_id uuid references public.sources(id) on delete set null,
  claim text not null,
  source_url text not null,
  source_type text,
  company_reported boolean not null default false,
  retrieved_at timestamptz not null default now(),
  confidence text not null default 'Unverified' check (confidence in ('High','Medium','Low','Unverified')),
  notes text
);

create table if not exists public.startup_scores (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  total numeric(5,2),
  category text,
  breakdown jsonb not null default '{}'::jsonb,
  evidence_complete boolean not null default false,
  scored_at timestamptz not null default now(),
  constraint startup_scores_total_range check (total is null or (total >= 0 and total <= 100))
);

create table if not exists public.research_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'running',
  source_count integer not null default 0,
  startups_found integer not null default 0,
  error_summary text
);

create table if not exists public.discovery_queue (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  discovery_url text,
  discovery_source text,
  status text not null default 'Queued',
  discovered_at timestamptz not null default now()
);

create index if not exists founders_startup_id_idx on public.founders(startup_id);
create index if not exists evidence_startup_id_idx on public.evidence(startup_id);
create index if not exists evidence_source_id_idx on public.evidence(source_id);
create index if not exists startup_scores_startup_id_idx on public.startup_scores(startup_id);
create index if not exists discovery_queue_status_idx on public.discovery_queue(status);

alter table public.startups enable row level security;
alter table public.founders enable row level security;
alter table public.sources enable row level security;
alter table public.evidence enable row level security;
alter table public.startup_scores enable row level security;
alter table public.research_runs enable row level security;
alter table public.discovery_queue enable row level security;

revoke all on public.startups, public.founders, public.sources, public.evidence, public.startup_scores, public.research_runs, public.discovery_queue from anon, authenticated;
