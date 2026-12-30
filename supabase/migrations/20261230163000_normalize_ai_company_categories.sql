update public.startups
set ai_category = sub_sector,
    updated_at = now()
where ai_category like 'AI startup tracker category:%'
  and sub_sector is not null;
