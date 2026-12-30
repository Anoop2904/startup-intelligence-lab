alter table public.startup_graveyard
  add column if not exists total_funding text,
  add column if not exists peak_investors text,
  add column if not exists screening_rule text;
