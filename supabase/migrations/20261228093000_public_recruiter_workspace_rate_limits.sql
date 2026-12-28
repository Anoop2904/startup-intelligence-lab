create table if not exists public.public_action_usage (
  usage_date date not null default current_date,
  bucket_key text not null,
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (usage_date, bucket_key)
);

alter table public.public_action_usage enable row level security;
revoke all on table public.public_action_usage from anon, authenticated;
grant all on table public.public_action_usage to service_role;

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
  if p_action not in ('research', 'lead') then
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
