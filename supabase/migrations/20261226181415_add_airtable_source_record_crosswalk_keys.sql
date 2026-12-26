alter table public.startups add column if not exists airtable_source_table_id text;
alter table public.startups add column if not exists airtable_source_record_id text;
alter table public.sources add column if not exists airtable_source_table_id text;
alter table public.sources add column if not exists airtable_source_record_id text;
alter table public.market_trends add column if not exists airtable_source_table_id text;
alter table public.market_trends add column if not exists airtable_source_record_id text;
alter table public.investment_research add column if not exists airtable_source_table_id text;
alter table public.investment_research add column if not exists airtable_source_record_id text;
alter table public.startup_graveyard add column if not exists airtable_source_table_id text;
alter table public.startup_graveyard add column if not exists airtable_source_record_id text;
alter table public.discovery_queue add column if not exists airtable_source_table_id text;
alter table public.discovery_queue add column if not exists airtable_source_record_id text;
alter table public.operating_manual_rules add column if not exists airtable_source_table_id text;
alter table public.operating_manual_rules add column if not exists airtable_source_record_id text;

create unique index if not exists startups_airtable_source_unique
  on public.startups(airtable_source_table_id, airtable_source_record_id)
  where airtable_source_table_id is not null and airtable_source_record_id is not null;
create unique index if not exists sources_airtable_source_unique
  on public.sources(airtable_source_table_id, airtable_source_record_id)
  where airtable_source_table_id is not null and airtable_source_record_id is not null;
create unique index if not exists market_trends_airtable_source_unique
  on public.market_trends(airtable_source_table_id, airtable_source_record_id)
  where airtable_source_table_id is not null and airtable_source_record_id is not null;
create unique index if not exists investment_research_airtable_source_unique
  on public.investment_research(airtable_source_table_id, airtable_source_record_id)
  where airtable_source_table_id is not null and airtable_source_record_id is not null;
create unique index if not exists startup_graveyard_airtable_source_unique
  on public.startup_graveyard(airtable_source_table_id, airtable_source_record_id)
  where airtable_source_table_id is not null and airtable_source_record_id is not null;
create unique index if not exists discovery_queue_airtable_source_unique
  on public.discovery_queue(airtable_source_table_id, airtable_source_record_id)
  where airtable_source_table_id is not null and airtable_source_record_id is not null;
create unique index if not exists operating_manual_airtable_source_unique
  on public.operating_manual_rules(airtable_source_table_id, airtable_source_record_id)
  where airtable_source_table_id is not null and airtable_source_record_id is not null;
