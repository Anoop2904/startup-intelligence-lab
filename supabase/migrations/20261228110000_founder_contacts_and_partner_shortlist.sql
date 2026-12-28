alter table public.founders
  add column if not exists public_email text,
  add column if not exists contact_url text,
  add column if not exists contact_source_url text,
  add column if not exists contact_confidence text not null default 'Not researched',
  add column if not exists contact_verified_at timestamptz;

alter table public.founders
  drop constraint if exists founders_contact_confidence_check;

alter table public.founders
  add constraint founders_contact_confidence_check
  check (contact_confidence in ('Verified', 'Partially verified', 'Not found', 'Not researched'));

create index if not exists founders_startup_contact_idx
  on public.founders (startup_id, contact_confidence);

create table if not exists public.startup_decisions (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  actor_hash text not null,
  decision text not null check (decision in ('watchlist', 'recommended_for_diligence', 'passed')),
  rationale text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (startup_id, actor_hash)
);

create index if not exists startup_decisions_actor_updated_idx
  on public.startup_decisions (actor_hash, updated_at desc);

alter table public.startup_decisions enable row level security;
revoke all on table public.startup_decisions from anon, authenticated;
grant all on table public.startup_decisions to service_role;

create or replace function public.consume_public_action_quota(
  p_client_hash text,
  p_action text,
  p_client_limit integer,
  p_global_limit integer
)
returns table (
  allowed boolean,
  client_remaining integer,
  global_remaining integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_client_key text;
  v_global_key text;
  v_client_count integer;
  v_global_count integer;
begin
  if p_action not in ('research', 'lead', 'decision') then
    raise exception 'Unsupported public action';
  end if;
  if p_client_hash is null or length(p_client_hash) < 32 or length(p_client_hash) > 128 then
    raise exception 'Invalid client hash';
  end if;
  if p_client_limit < 1 or p_client_limit > 100 or p_global_limit < 1 or p_global_limit > 1000 then
    raise exception 'Invalid quota limits';
  end if;

  v_client_key := p_action || ':client:' || p_client_hash;
  v_global_key := p_action || ':global';

  insert into public.public_action_usage (usage_date, bucket_key, request_count)
  values (current_date, v_global_key, 0)
  on conflict (usage_date, bucket_key) do nothing;
  insert into public.public_action_usage (usage_date, bucket_key, request_count)
  values (current_date, v_client_key, 0)
  on conflict (usage_date, bucket_key) do nothing;

  select request_count into v_global_count
  from public.public_action_usage
  where usage_date = current_date and bucket_key = v_global_key
  for update;

  select request_count into v_client_count
  from public.public_action_usage
  where usage_date = current_date and bucket_key = v_client_key
  for update;

  if v_global_count >= p_global_limit or v_client_count >= p_client_limit then
    return query select false,
      greatest(0, p_client_limit - v_client_count),
      greatest(0, p_global_limit - v_global_count);
    return;
  end if;

  update public.public_action_usage
  set request_count = request_count + 1, updated_at = now()
  where usage_date = current_date and bucket_key in (v_global_key, v_client_key);

  return query select true,
    greatest(0, p_client_limit - v_client_count - 1),
    greatest(0, p_global_limit - v_global_count - 1);
end;
$$;

revoke all on function public.consume_public_action_quota(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_public_action_quota(text, text, integer, integer) to service_role;
