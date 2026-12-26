create table if not exists public.app_members (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null default 'admin' check (role in ('admin','researcher','viewer')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint app_members_email_nonempty check (length(trim(email)) > 3)
);
create unique index if not exists app_members_email_lower_unique on public.app_members (lower(email));
alter table public.app_members enable row level security;
revoke all on public.app_members from anon, authenticated;
