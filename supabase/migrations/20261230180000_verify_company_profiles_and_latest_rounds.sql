-- Add verified company URLs, recent funding-round provenance and founder records.
update public.startups
set website='https://atomcrest.com',
    ai_category='Industry AI',
    sub_sector='Industrial materials intelligence and process control',
    updated_at=now()
where lower(name)='atomcrest';

update public.startups
set website='https://clarcai.com',
    ai_category='Industry AI',
    sub_sector='Causal AI for industrial operations',
    founded_year=coalesce(founded_year,2025),
    description='Causal-AI decision-intelligence platform that uses plant data to identify operational losses, trace root causes and help manufacturing teams validate corrective actions.',
    founder_background='Founding team reported on the official CLARC AI website: Nalinikant Patro (Founder & CEO), Sovit Garg (Co-founder & CTO), and Anand Maheshwaran (Co-founder & Sales Head). Source: https://clarcai.com/about',
    funding_investors_reported='MGS Ventures',
    funding_source_url='https://www.financialexpress.com/business/mgs-ventures-invests-rs-325-crore-in-industrial-ai-startup-clarc-ai-4405888/lite/',
    funding_source_date='2026-12-09',
    funding_data_confidence='Secondary-source',
    funding_data_note='Financial Express reported a ₹3.25 crore pre-seed investment by MGS Ventures on 9 Dec 2026. INR amount retained as reported; not converted to USD and not treated as cumulative funding.',
    updated_at=now()
where lower(name)='clarc ai';

update public.startups
set website='https://www.humanizetech.ai',
    ai_category='Enterprise AI',
    sub_sector='Agentic AI for enterprise software implementation, migration and support',
    description='Agentic AI platform for enterprise application lifecycle workflows across SAP, Salesforce and ServiceNow, including requirements analysis, design, code development, testing, migration and support.',
    founder_background='Official humanAIze website identifies Jagdish Mitra (CEO & Founder), Raja Roy (Co-Founder, Technology), Somprav Pareek (Co-Founder, Applications), Sameer Dania (Co-Founder, Growth), and Mrigank Ranjan (Co-Founder, Strategy). Source: https://www.humanizetech.ai/',
    funding_investors_reported='IAN Alpha Fund; IAN Angel Fund',
    funding_source_url='https://inc42.com/buzz/ex-tech-mahindra-execs-ai-venture-humanizetech-ai-bags-%E2%82%B925-cr/',
    funding_source_date='2026-12-15',
    funding_data_confidence='Secondary-source',
    funding_data_note='Inc42 reported a ₹25 crore first institutional funding round led by IAN Alpha Fund, with IAN Angel Fund participation, on 15 Dec 2026. INR amount retained as reported; not converted to USD and not treated as cumulative funding.',
    updated_at=now()
where lower(name)='humanizetech.ai';

update public.startups
set website='https://plutas.ai',
    ai_category='Climate AI',
    sub_sector='Climate-risk intelligence and parametric insurance',
    description='Climate-risk intelligence and parametric insurance platform using live weather data and AI-driven risk models to support financial protection and climate-adjusted decisions.',
    updated_at=now()
where lower(name)='plutas.ai';

update public.startups
set description='Consumer AI startup building interactive entertainment through AI-driven storytelling. The beta lets users explore alternate lives, careers and ambitions through interactive stories with AI-powered supporting characters.',
    founder_background='Founded by Akshay Jhanwar and Ajit Pol, according to The Economic Times (26 Feb 2026). Source: https://economictimes.indiatimes.com/tech/funding/companion-labs-raises-2-5-million-led-by-peak-xvs-surge-programme/articleshow/128811722.cms',
    funding_investors_reported='Peak XV Partners (Surge); All In Capital; Untitled Ventures; DeVC; angel investors',
    funding_source_url='https://economictimes.indiatimes.com/tech/funding/companion-labs-raises-2-5-million-led-by-peak-xvs-surge-programme/articleshow/128811722.cms',
    funding_source_date='2026-02-26',
    funding_data_confidence='Secondary-source',
    funding_data_note='Economic Times reported a $2.5 million seed round on 26 Feb 2026. This is a round amount, not assumed to equal cumulative funding; website/domain identity remains unresolved, so no website is attached.',
    updated_at=now()
where lower(name)='companion labs';

with founder_seed(company_name,founder_name,role,source_url) as (
 values
 ('CLARC AI','Nalinikant Patro','Founder & CEO','https://clarcai.com/about'),
 ('CLARC AI','Sovit Garg','Co-founder & CTO','https://clarcai.com/about'),
 ('CLARC AI','Anand Maheshwaran','Co-founder & Sales Head','https://clarcai.com/about'),
 ('humanizetech.ai','Jagdish Mitra','CEO & Founder','https://www.humanizetech.ai/'),
 ('humanizetech.ai','Raja Roy','Co-Founder, Technology','https://www.humanizetech.ai/'),
 ('humanizetech.ai','Somprav Pareek','Co-Founder, Applications','https://www.humanizetech.ai/'),
 ('humanizetech.ai','Sameer Dania','Co-Founder, Growth','https://www.humanizetech.ai/'),
 ('humanizetech.ai','Mrigank Ranjan','Co-Founder, Strategy','https://www.humanizetech.ai/'),
 ('Companion Labs','Akshay Jhanwar','Co-founder','https://economictimes.indiatimes.com/tech/funding/companion-labs-raises-2-5-million-led-by-peak-xvs-surge-programme/articleshow/128811722.cms'),
 ('Companion Labs','Ajit Pol','Co-founder','https://economictimes.indiatimes.com/tech/funding/companion-labs-raises-2-5-million-led-by-peak-xvs-surge-programme/articleshow/128811722.cms')
),
founder_rows as (
 select s.id as startup_id,fs.founder_name,fs.role,fs.source_url
 from founder_seed fs join public.startups s on lower(s.name)=lower(fs.company_name)
),
inserted as (
 insert into public.founders(startup_id,name,role,contact_confidence)
 select fr.startup_id,fr.founder_name,fr.role,'Not researched'
 from founder_rows fr
 where not exists(select 1 from public.founders f where f.startup_id=fr.startup_id and lower(f.name)=lower(fr.founder_name))
 returning startup_id
)
insert into public.evidence(startup_id,claim,source_url,source_type,company_reported,retrieved_at,confidence,notes)
select s.id,
 'Founder and leadership attribution: '||fs.founder_name||' — '||fs.role||'.',
 fs.source_url,'Founder attribution',(fs.source_url like 'https://clarcai.com%' or fs.source_url like 'https://www.humanizetech.ai%'),now(),'Medium',
 'Public source identifies this person and role; personal contact routes have not been researched or verified.'
from founder_seed fs join public.startups s on lower(s.name)=lower(fs.company_name)
where not exists(select 1 from public.evidence e where e.startup_id=s.id and e.source_url=fs.source_url and e.claim like 'Founder and leadership attribution:%');

insert into public.evidence(startup_id,claim,source_url,source_type,company_reported,retrieved_at,confidence,notes)
select s.id, 'Official company website describes the company and product: '||s.description,
       s.website,'Official company website',true,now(),'Medium',
       'Primary company source. Product and founder claims remain company-reported unless independently corroborated.'
from public.startups s
where s.name in ('AtomCrest','CLARC AI','humanizetech.ai','Plutas.ai')
and not exists(select 1 from public.evidence e where e.startup_id=s.id and e.source_url=s.website);

insert into public.evidence(startup_id,claim,source_url,source_type,company_reported,retrieved_at,confidence,notes)
select s.id,
 case s.name
  when 'CLARC AI' then 'Financial Express reported a ₹3.25 crore pre-seed investment by MGS Ventures on 9 Dec 2026.'
  when 'humanizetech.ai' then 'Inc42 reported a ₹25 crore first institutional round led by IAN Alpha Fund, with IAN Angel Fund participation, on 15 Dec 2026.'
  else 'Economic Times reported a $2.5 million seed round led by Peak XV Surge, with participation from All In Capital, Untitled Ventures, DeVC and angel investors, on 26 Feb 2026.'
 end,
 s.funding_source_url,'Funding announcement',false,now(),'Medium',
 'Media-reported funding round. Amount is not treated as cumulative funding; INR amounts are not converted to USD.'
from public.startups s
where s.name in ('CLARC AI','humanizetech.ai','Companion Labs')
and s.funding_source_url is not null
and not exists(select 1 from public.evidence e where e.startup_id=s.id and e.source_url=s.funding_source_url and e.source_type='Funding announcement');

update public.startups s
set evidence_count=(select count(*) from public.evidence e where e.startup_id=s.id),
    updated_at=now()
where s.name in ('AtomCrest','CLARC AI','humanizetech.ai','Plutas.ai','Companion Labs');
