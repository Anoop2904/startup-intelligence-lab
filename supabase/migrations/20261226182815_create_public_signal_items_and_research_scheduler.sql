
create table if not exists public.source_items (
  id uuid primary key default gen_random_uuid(),
  research_run_id uuid references public.research_runs(id) on delete set null,
  source_id uuid references public.sources(id) on delete set null,
  source_name text not null,
  source_type text not null default 'Google News RSS',
  article_title text not null,
  article_url text not null unique,
  article_snippet text,
  published_at timestamptz,
  search_query text,
  status text not null default 'New'
    check (status in ('New','Reviewed','Promoted','Ignored')),
  discovered_at timestamptz not null default now()
);

create index if not exists source_items_status_published_idx
  on public.source_items(status, published_at desc);
create index if not exists source_items_run_id_idx
  on public.source_items(research_run_id);

alter table public.research_runs
  add column if not exists articles_found integer not null default 0,
  add column if not exists queries_run integer not null default 0,
  add column if not exists trigger_type text not null default 'manual';

create table if not exists public.internal_settings (
  setting_name text primary key,
  secret_hash text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.source_items enable row level security;
alter table public.internal_settings enable row level security;
revoke all on public.source_items, public.internal_settings from anon, authenticated;
