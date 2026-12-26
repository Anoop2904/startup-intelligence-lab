create table if not exists public.startup_research_reports (
  id uuid primary key default gen_random_uuid(),
  source_item_id uuid references public.source_items(id) on delete set null,
  startup_id uuid references public.startups(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  company_name text,
  status text not null default 'running'
    check (status = any (array['running'::text, 'completed'::text, 'failed'::text])),
  model text,
  report jsonb not null default '{}'::jsonb,
  citations jsonb not null default '[]'::jsonb,
  source_context jsonb not null default '{}'::jsonb,
  error_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists startup_research_reports_source_item_idx
  on public.startup_research_reports(source_item_id);
create index if not exists startup_research_reports_created_at_idx
  on public.startup_research_reports(created_at desc);
create index if not exists startup_research_reports_status_idx
  on public.startup_research_reports(status);

alter table public.startup_research_reports enable row level security;
revoke all on table public.startup_research_reports from anon, authenticated;
grant all on table public.startup_research_reports to service_role;