-- Company identity resolution, structured traction claims and evidence-gated investment screening.
-- Existing aliases are seeded as canonical labels or unverified website-domain candidates.
-- Existing numeric traction-like evidence is stored as a candidate, never as a verified metric.

create table if not exists public.startup_aliases (
 id uuid primary key default gen_random_uuid(), startup_id uuid not null references public.startups(id) on delete cascade,
 alias text not null check(length(trim(alias)) between 1 and 200), normalized_alias text not null check(length(trim(normalized_alias)) between 1 and 240),
 alias_type text not null default 'other' check(alias_type in ('canonical_name','brand','former_name','trading_name','domain','other')),
 verification_status text not null default 'candidate' check(verification_status in ('candidate','verified','rejected')),
 source_url text, source_label text, confidence text not null default 'Low' check(confidence in ('High','Medium','Low','Unverified')),
 notes text, created_at timestamptz not null default now(), verified_at timestamptz, verified_by text,
 unique(startup_id,normalized_alias,alias_type)
);
create index if not exists startup_aliases_normalized_idx on public.startup_aliases(normalized_alias);
create index if not exists startup_aliases_startup_idx on public.startup_aliases(startup_id);

create table if not exists public.traction_metrics (
 id uuid primary key default gen_random_uuid(), startup_id uuid not null references public.startups(id) on delete cascade,
 evidence_id uuid unique references public.evidence(id) on delete set null, metric_name text not null,
 metric_category text not null check(metric_category in ('revenue','customers','users','usage','retention','growth','unit_economics','partnerships','product_adoption','other')),
 metric_value numeric, metric_unit text, metric_period text, period_start date, period_end date,
 raw_claim text not null, source_url text not null, source_name text, source_type text,
 source_confidence text not null default 'Unverified' check(source_confidence in ('High','Medium','Low','Unverified')),
 company_reported boolean not null default false,
 verification_status text not null default 'candidate' check(verification_status in ('candidate','verified','disputed','rejected')),
 observed_at timestamptz, verified_at timestamptz, verified_by text, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint traction_verified_requires_value check(verification_status <> 'verified' or (metric_value is not null and metric_unit is not null))
);
create index if not exists traction_metrics_startup_idx on public.traction_metrics(startup_id,verification_status);
create index if not exists traction_metrics_category_idx on public.traction_metrics(metric_category);

create table if not exists public.identity_resolution_events (
 id uuid primary key default gen_random_uuid(), source_item_id uuid references public.source_items(id) on delete set null,
 candidate_name text not null, normalized_candidate_name text not null, candidate_domain text,
 matched_startup_id uuid references public.startups(id) on delete set null,
 match_score numeric not null default 0 check(match_score between 0 and 100), match_method text not null,
 decision text not null check(decision in ('candidate_match','confirmed_same_company','not_same_company','new_company','needs_research')),
 reasons jsonb not null default '[]'::jsonb, source_url text, reviewed_by text, reviewed_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists identity_resolution_candidate_idx on public.identity_resolution_events(normalized_candidate_name,created_at desc);
create index if not exists identity_resolution_match_idx on public.identity_resolution_events(matched_startup_id,created_at desc);
create index if not exists identity_resolution_events_source_item_idx on public.identity_resolution_events(source_item_id);

create table if not exists public.investment_screenings (
 id uuid primary key default gen_random_uuid(), startup_id uuid not null references public.startups(id) on delete cascade,
 methodology_version text not null default '2026-12-v1', status text not null check(status in ('provisional','screened')),
 provisional_score numeric not null check(provisional_score between 0 and 100), total_score numeric check(total_score between 0 and 100),
 score_category text, criterion_scores jsonb not null, criterion_evidence jsonb not null, evidence_coverage jsonb not null,
 unique_source_domains integer not null default 0, independent_source_domains integer not null default 0,
 primary_source_count integer not null default 0, verified_traction_metric_count integer not null default 0,
 analyst_notes text, screened_by text, created_at timestamptz not null default now(),
 constraint investment_screening_status_score_check check((status='screened' and total_score is not null and score_category is not null) or (status='provisional' and total_score is null and score_category is null))
);
create index if not exists investment_screenings_startup_idx on public.investment_screenings(startup_id,created_at desc);

insert into public.startup_aliases(startup_id,alias,normalized_alias,alias_type,verification_status,confidence,notes)
select s.id,s.name,regexp_replace(lower(coalesce(s.name,'')),'[^a-z0-9]+','','g'),'canonical_name','verified','High',
 'Canonical label from the Startup Intelligence Lab company master.'
from public.startups s
where nullif(regexp_replace(lower(coalesce(s.name,'')),'[^a-z0-9]+','','g'),'') is not null
on conflict(startup_id,normalized_alias,alias_type) do nothing;

insert into public.startup_aliases(startup_id,alias,normalized_alias,alias_type,verification_status,source_url,source_label,confidence,notes)
select s.id,lower(regexp_replace(split_part(regexp_replace(s.website,'^https?://','','i'), '/', 1),'^www\.','','i')),
 lower(regexp_replace(split_part(regexp_replace(s.website,'^https?://','','i'), '/', 1),'^www\.','','i')),
 'domain','candidate',s.website,'Existing company website field','Medium',
 'Seeded from existing website field; domain ownership has not been independently rechecked.'
from public.startups s where s.website ~* '^https?://[^/]+'
on conflict(startup_id,normalized_alias,alias_type) do nothing;

insert into public.traction_metrics(startup_id,evidence_id,metric_name,metric_category,raw_claim,source_url,source_type,source_confidence,company_reported,verification_status,observed_at,notes)
select e.startup_id,e.id,
 case when e.claim ~* '(ARR|MRR|revenue|GMV|gross merchandise)' then 'Revenue / GMV claim'
 when e.claim ~* '(customer|client|merchant|enterprise)' then 'Customer / client count claim'
 when e.claim ~* '(MAU|DAU|users|downloads|subscribers)' then 'User / usage claim'
 when e.claim ~* '(retention|churn|repeat|cohort)' then 'Retention claim'
 when e.claim ~* '(growth|grew|YoY|month.on.month|MoM)' then 'Growth claim'
 when e.claim ~* '(pilot|deployment|production rollout|contract)' then 'Deployment / pilot claim'
 when e.claim ~* '(calls|orders|transactions|queries|minutes)' then 'Usage volume claim' else 'Traction claim' end,
 case when e.claim ~* '(ARR|MRR|revenue|GMV|gross merchandise)' then 'revenue'
 when e.claim ~* '(customer|client|merchant|enterprise)' then 'customers'
 when e.claim ~* '(MAU|DAU|users|downloads|subscribers)' then 'users'
 when e.claim ~* '(retention|churn|repeat|cohort)' then 'retention'
 when e.claim ~* '(growth|grew|YoY|month.on.month|MoM)' then 'growth'
 when e.claim ~* '(pilot|deployment|production rollout|contract)' then 'product_adoption'
 when e.claim ~* '(calls|orders|transactions|queries|minutes)' then 'usage' else 'other' end,
 e.claim,e.source_url,e.source_type,e.confidence,e.company_reported,'candidate',e.retrieved_at,
 'Automatically flagged numeric traction-like claim. Verify exact value, unit, period, denominator and source before using as traction.'
from public.evidence e
where e.source_url is not null and e.claim ~ '[0-9]'
 and e.claim ~* '(ARR|MRR|revenue|GMV|gross merchandise|customer|client|merchant|enterprise|MAU|DAU|users|downloads|subscribers|retention|churn|repeat|cohort|growth|grew|YoY|month.on.month|MoM|pilot|deployment|production rollout|contract|calls|orders|transactions|queries|minutes)'
 and e.claim !~* '(funding|raised|round|valuation|investor|investment|pre.seed|series [a-f])'
on conflict(evidence_id) do nothing;

create or replace view public.company_intelligence_snapshot with (security_invoker=true) as
select s.id as startup_id,s.name,
 count(distinct a.id) as alias_count,
 count(distinct a.id) filter(where a.verification_status='verified') as verified_alias_count,
 count(distinct a.id) filter(where a.verification_status='candidate') as candidate_alias_count,
 count(distinct e.id) as evidence_count,
 count(distinct e.id) filter(where e.confidence='High') as high_confidence_evidence_count,
 count(distinct e.id) filter(where e.confidence='Medium') as medium_confidence_evidence_count,
 count(distinct e.id) filter(where e.confidence='Unverified') as unverified_evidence_count,
 count(distinct e.id) filter(where e.company_reported=true and e.confidence in ('High','Medium')) as primary_source_evidence_count,
 count(distinct case when e.company_reported=false and e.source_url is not null then lower(split_part(regexp_replace(e.source_url,'^https?://(www\.)?','','i'), '/', 1)) end) as independent_source_domains,
 count(distinct e.id) filter(where e.retrieved_at>=now()-interval '180 days') as evidence_last_180d,
 count(distinct tm.id) filter(where tm.verification_status='candidate') as traction_claim_candidates,
 count(distinct tm.id) filter(where tm.verification_status='verified') as verified_traction_metrics,
 (
 (case when nullif(trim(s.website),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.description),'') is not null and length(trim(s.description))>40 then 1 else 0 end)+
 (case when nullif(trim(s.product_and_problem),'') is not null and length(trim(s.product_and_problem))>30 then 1 else 0 end)+
 (case when nullif(trim(s.target_customer),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.business_model),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.distribution_strategy),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.investment_thesis),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.key_risks),'') is not null or nullif(trim(s.key_investment_risks),'') is not null then 1 else 0 end)+
 (case when exists(select 1 from public.founders f where f.startup_id=s.id) then 1 else 0 end)+
 (case when s.founded_year is not null then 1 else 0 end)
 ) as profile_fields_present,
 10 as profile_fields_total,
 round(100.0*(
 (case when nullif(trim(s.website),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.description),'') is not null and length(trim(s.description))>40 then 1 else 0 end)+
 (case when nullif(trim(s.product_and_problem),'') is not null and length(trim(s.product_and_problem))>30 then 1 else 0 end)+
 (case when nullif(trim(s.target_customer),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.business_model),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.distribution_strategy),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.investment_thesis),'') is not null then 1 else 0 end)+
 (case when nullif(trim(s.key_risks),'') is not null or nullif(trim(s.key_investment_risks),'') is not null then 1 else 0 end)+
 (case when exists(select 1 from public.founders f where f.startup_id=s.id) then 1 else 0 end)+
 (case when s.founded_year is not null then 1 else 0 end)
 )/10.0,1) as profile_completeness_pct,s.last_researched,s.last_verified
from public.startups s
left join public.startup_aliases a on a.startup_id=s.id
left join public.evidence e on e.startup_id=s.id
left join public.traction_metrics tm on tm.startup_id=s.id
group by s.id,s.name,s.website,s.description,s.product_and_problem,s.target_customer,s.business_model,s.distribution_strategy,s.investment_thesis,s.key_risks,s.key_investment_risks,s.founded_year,s.last_researched,s.last_verified;

alter table public.startup_aliases enable row level security;
alter table public.traction_metrics enable row level security;
alter table public.identity_resolution_events enable row level security;
alter table public.investment_screenings enable row level security;
revoke all on public.startup_aliases,public.traction_metrics,public.identity_resolution_events,public.investment_screenings,public.company_intelligence_snapshot from anon,authenticated;
grant select,insert,update,delete on public.startup_aliases,public.traction_metrics,public.identity_resolution_events,public.investment_screenings to service_role;
grant select on public.company_intelligence_snapshot to service_role;
