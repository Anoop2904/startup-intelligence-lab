-- Persist AI-extracted company mentions separately from the source article.
alter table public.source_items
  add column company_mentions jsonb not null default '[]'::jsonb,
  add column article_classification text not null default 'unclassified'
    check (article_classification in ('unclassified','company_specific','multi_company_roundup','market_analysis','ecosystem_news','not_startup_related')),
  add column company_extraction_status text not null default 'pending'
    check (company_extraction_status in ('pending','processing','completed','failed')),
  add column company_extraction_model text,
  add column company_extracted_at timestamptz,
  add column company_extraction_started_at timestamptz,
  add column company_extraction_error text,
  add column company_extraction_summary text;

create index source_items_company_extraction_idx
  on public.source_items(company_extraction_status, discovered_at);

-- Keep extracted private-startup leads in a verification queue. This is not Radar
-- promotion: every lead still requires analyst verification before it becomes a
-- canonical startup record.
alter table public.discovery_queue
  add column source_item_id uuid references public.source_items(id) on delete set null,
  add column company_name_key text generated always as (
    lower(regexp_replace(btrim(company_name), '\s+', ' ', 'g'))
  ) stored;

create unique index discovery_queue_company_name_key_idx
  on public.discovery_queue(company_name_key);
create index discovery_queue_source_item_id_idx
  on public.discovery_queue(source_item_id);
