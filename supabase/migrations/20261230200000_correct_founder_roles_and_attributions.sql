update public.founders f
set role=case
 when f.name='Shubhabroto Mukherjee' then 'Co-founder & CEO'
 when f.name='Amee Shah' then 'Co-founder & CTO'
 else f.role end
from public.startups s
where f.startup_id=s.id and lower(s.name)='atomcrest'
and f.name in ('Shubhabroto Mukherjee','Amee Shah');

update public.founders f
set role='Founder & CEO'
from public.startups s
where f.startup_id=s.id and lower(s.name)='plutas.ai' and f.name='Anupam Shrey';

update public.startups set
 founder_background='Co-founded by Shubhabroto Mukherjee (CEO) and Amee Shah (CTO), per lead investor Speciale Invest.',
 updated_at=now()
where lower(name)='atomcrest';

update public.startups set
 founder_background='Founding team listed on the official Plutas website: Anupam Shrey (Founder & CEO), Suman Roychoudhury (Founder & COO), and Ankur Indrakush (Founder & CPTO).',
 updated_at=now()
where lower(name)='plutas.ai';
