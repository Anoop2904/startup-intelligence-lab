update public.sources
set active = false,
    limitations_notes = concat_ws(E'\n',
      nullif(limitations_notes,''),
      'RSS feed returned HTTP 403 from Supabase Edge Function during validation on 2026-12-26; excluded from the active daily collector.')
where lower(name) = lower('Business Standard');
