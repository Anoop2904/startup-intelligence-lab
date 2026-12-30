-- Keep company identity aliases and traction candidates current as records change.
-- Candidate extraction is intentionally conservative: it stores the exact source claim,
-- but does not infer numeric values or mark metrics as verified.

create or replace function public.capture_traction_candidate_from_evidence()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.source_url is null
     or new.claim !~ '[0-9]'
     or new.claim !~* '(ARR|MRR|revenue|GMV|gross merchandise|customer|client|merchant|enterprise|MAU|DAU|users|downloads|subscribers|retention|churn|repeat|cohort|growth|grew|YoY|month.on.month|MoM|pilot|deployment|production rollout|contract|calls|orders|transactions|queries|minutes)'
     or new.claim ~* '(funding|raised|round|valuation|investor|investment|pre.seed|series [a-f])'
  then return new; end if;

  insert into public.traction_metrics(
    startup_id,evidence_id,metric_name,metric_category,raw_claim,source_url,source_type,
    source_confidence,company_reported,verification_status,observed_at,notes
  )
  values (
    new.startup_id,new.id,
    case
      when new.claim ~* '(ARR|MRR|revenue|GMV|gross merchandise)' then 'Revenue / GMV claim'
      when new.claim ~* '(customer|client|merchant|enterprise)' then 'Customer / client count claim'
      when new.claim ~* '(MAU|DAU|users|downloads|subscribers)' then 'User / usage claim'
      when new.claim ~* '(retention|churn|repeat|cohort)' then 'Retention claim'
      when new.claim ~* '(growth|grew|YoY|month.on.month|MoM)' then 'Growth claim'
      when new.claim ~* '(pilot|deployment|production rollout|contract)' then 'Deployment / pilot claim'
      when new.claim ~* '(calls|orders|transactions|queries|minutes)' then 'Usage volume claim'
      else 'Traction claim'
    end,
    case
      when new.claim ~* '(ARR|MRR|revenue|GMV|gross merchandise)' then 'revenue'
      when new.claim ~* '(customer|client|merchant|enterprise)' then 'customers'
      when new.claim ~* '(MAU|DAU|users|downloads|subscribers)' then 'users'
      when new.claim ~* '(retention|churn|repeat|cohort)' then 'retention'
      when new.claim ~* '(growth|grew|YoY|month.on.month|MoM)' then 'growth'
      when new.claim ~* '(pilot|deployment|production rollout|contract)' then 'product_adoption'
      when new.claim ~* '(calls|orders|transactions|queries|minutes)' then 'usage'
      else 'other'
    end,
    new.claim,new.source_url,new.source_type,new.confidence,new.company_reported,'candidate',new.retrieved_at,
    'Automatically captured numeric traction-like claim. Verify exact value, unit, period, denominator and source before using as traction.'
  )
  on conflict(evidence_id) do nothing;
  return new;
end;
$$;

drop trigger if exists evidence_traction_candidate_capture on public.evidence;
create trigger evidence_traction_candidate_capture
after insert on public.evidence
for each row execute function public.capture_traction_candidate_from_evidence();

create or replace function public.sync_startup_identity_aliases()
returns trigger
language plpgsql
set search_path = public
as $$
declare domain_value text; old_normalized text; new_normalized text;
begin
  new_normalized := regexp_replace(lower(coalesce(new.name,'')),'[^a-z0-9]+','','g');
  if tg_op = 'UPDATE' and old.name is distinct from new.name then
    old_normalized := regexp_replace(lower(coalesce(old.name,'')),'[^a-z0-9]+','','g');
    update public.startup_aliases
       set alias_type='former_name',verification_status='candidate',confidence='Medium',
           notes=concat_ws(' ',notes,'Previous canonical company name; confirm whether it remains a trading/brand name.')
     where startup_id=new.id and alias_type='canonical_name' and normalized_alias=old_normalized;
  end if;
  if new_normalized <> '' then
    insert into public.startup_aliases(startup_id,alias,normalized_alias,alias_type,verification_status,confidence,notes)
    values(new.id,new.name,new_normalized,'canonical_name','verified','High','Canonical label from the Startup Intelligence Lab company master.')
    on conflict(startup_id,normalized_alias,alias_type) do nothing;
  end if;
  if new.website ~* '^https?://[^/]+' then
    domain_value := lower(regexp_replace(split_part(regexp_replace(new.website,'^https?://','','i'),'/',1),'^www\.','','i'));
    if domain_value <> '' then
      insert into public.startup_aliases(startup_id,alias,normalized_alias,alias_type,verification_status,source_url,source_label,confidence,notes)
      values(new.id,domain_value,domain_value,'domain','candidate',new.website,'Existing company website field','Medium','Seeded from company website field; domain ownership has not been independently rechecked.')
      on conflict(startup_id,normalized_alias,alias_type) do nothing;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists startups_identity_alias_sync on public.startups;
create trigger startups_identity_alias_sync
after insert or update of name,website on public.startups
for each row execute function public.sync_startup_identity_aliases();

revoke all on function public.capture_traction_candidate_from_evidence() from public,anon,authenticated;
revoke all on function public.sync_startup_identity_aliases() from public,anon,authenticated;
grant execute on function public.capture_traction_candidate_from_evidence() to service_role;
grant execute on function public.sync_startup_identity_aliases() to service_role;
