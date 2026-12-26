create extension if not exists pgcrypto;

create table if not exists startups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website text,
  description text,
  sector text,
  sub_sector text,
  stage text,
  headquarters text,
  mandate_fit text check (mandate_fit in ('Core AI','AI-Adjacent','Outside Mandate','Unclear')) default 'Unclear',
  research_confidence text check (research_confidence in ('High','Medium','Low','Insufficient')) default 'Insufficient',
  status text default 'Discovered',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists startups_name_website_unique on startups (lower(name), coalesce(lower(website), ''));

create table if not exists founders (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references startups(id) on delete cascade,
  name text not null,
  role text,
  profile_url text,
  created_at timestamptz not null default now()
);

create table if not exists sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source_type text,
  base_url text,
  reliability_notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists evidence (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references startups(id) on delete cascade,
  source_id uuid references sources(id) on delete set null,
  claim text not null,
  source_url text not null,
  source_type text,
  company_reported boolean not null default false,
  retrieved_at timestamptz not null default now(),
  confidence text check (confidence in ('High','Medium','Low','Unverified')) default 'Unverified',
  notes text
);

create table if not exists startup_scores (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references startups(id) on delete cascade,
  total numeric(5,2),
  category text,
  breakdown jsonb not null default '{}'::jsonb,
  evidence_complete boolean not null default false,
  scored_at timestamptz not null default now()
);

create table if not exists research_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'running',
  source_count integer not null default 0,
  startups_found integer not null default 0,
  error_summary text
);

create table if not exists discovery_queue (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  discovery_url text,
  discovery_source text,
  status text not null default 'Queued',
  discovered_at timestamptz not null default now()
);

-- Enable RLS before exposing tables through a client-facing Supabase API.
-- Add explicit policies once the product's authentication and access model is defined.
