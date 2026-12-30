alter table public.startups add column if not exists funding_round_amount_reported numeric;
alter table public.startups add column if not exists funding_round_currency text;
alter table public.startups add column if not exists funding_round_type text;

-- AtomCrest: first institutional pre-seed round, INR 10 crore.
update public.startups set
 funding_round_amount_reported=100000000,
 funding_round_currency='INR',
 funding_round_type='Pre-seed',
 funding_investors_reported='Speciale Invest (lead); IIMA Ventures (co-lead); R. Narayan; Srivenkata Subramanian Narasimhan; Tanay Desai; Chaitanya Hegde; Parth Mehta',
 funding_source_url='https://www.business-standard.com/companies/start-ups/atomcrest-raises-10-crore-to-develop-ai-led-material-inspection-technology-126121000884_1.html',
 funding_source_date='2026-12-10',
 funding_data_confidence='Secondary-source',
 funding_data_note='Business Standard reports a ₹10 crore pre-seed round led by Speciale Invest and co-led by IIMA Ventures, with angel participation. This is a round amount, not a cumulative total.',
 founder_background='Co-founded by Shubhabroto Mukherjee (CEO) and Amee Shah (CTO), per lead investor Speciale Invest. Source: https://www.specialeinvest.com/post/why-we-backed-atomcrest-material-intelligence-that-keeps-up-with-the-line',
 updated_at=now()
where lower(name)='atomcrest';

-- CLARC AI: preserve official spelling and roles, and record the INR-denominated round separately.
delete from public.founders
where id='20b59de4-3015-4dc9-9ada-218876679d87';
update public.founders set role='Co-founder & Sales Head'
where startup_id=(select id from public.startups where lower(name)='clarc ai')
and lower(name)='anand maheshwaran';
update public.founders set role='Founder & CEO'
where startup_id=(select id from public.startups where lower(name)='clarc ai')
and name='Nalinikant Patro';
update public.founders set role='Co-founder & CTO'
where startup_id=(select id from public.startups where lower(name)='clarc ai')
and name='Sovit Garg';
update public.startups set
 funding_round_amount_reported=32500000,
 funding_round_currency='INR',
 funding_round_type='Pre-seed',
 funding_investors_reported='MGS Ventures',
 funding_source_url='https://www.financialexpress.com/business/mgs-ventures-invests-rs-325-crore-in-industrial-ai-startup-clarc-ai-4405888/lite/',
 funding_source_date='2026-12-09',
 funding_data_confidence='Secondary-source',
 funding_data_note='Financial Express reports a ₹3.25 crore pre-seed round led by MGS Ventures. This is a round amount, not a cumulative total.',
 updated_at=now()
where lower(name)='clarc ai';

-- humanizetech.ai: only the two founders corroborated by multiple independent funding reports.
delete from public.founders f
using public.startups s
where f.startup_id=s.id and lower(s.name)='humanizetech.ai'
and f.name in ('Somprav Pareek','Sameer Dania','Mrigank Ranjan');
update public.founders set role='Co-founder & CTO'
where startup_id=(select id from public.startups where lower(name)='humanizetech.ai')
and name='Raja Roy';
update public.founders set role='Founder & CEO'
where startup_id=(select id from public.startups where lower(name)='humanizetech.ai')
and name='Jagdish Mitra';
update public.evidence e set notes='Not retained as a founder attribution: current independent funding coverage identifies Jagdish Mitra and Raja Roy as the founders. Verify any wider leadership roles separately.'
from public.startups s
where e.startup_id=s.id and lower(s.name)='humanizetech.ai'
and e.source_type='Founder attribution'
and (e.claim ilike '%Somprav Pareek%' or e.claim ilike '%Sameer Dania%' or e.claim ilike '%Mrigank Ranjan%');
update public.startups set
 funding_round_amount_reported=250000000,
 funding_round_currency='INR',
 funding_round_type='First institutional round',
 funding_investors_reported='IAN Alpha Fund; IAN Angel Fund (IAN Group)',
 funding_source_url='https://www.ciol.com/funding-acquistion-merger/humanizetech-ai-raises-25-crore-ian-alpha-fund-12911250',
 funding_source_date='2026-12-15',
 funding_data_confidence='Secondary-source',
 funding_data_note='CIOL reports a ₹25 crore first institutional round led by IAN Alpha Fund with IAN Angel Fund participation. This is a round amount, not a cumulative total.',
 updated_at=now()
where lower(name)='humanizetech.ai';

-- Companion Labs website is confirmed by its investor portfolio.
update public.startups set
 website='https://cmpntech.com',
 funding_round_amount_reported=2500000,
 funding_round_currency='USD',
 funding_round_type='Seed',
 funding_investors_reported='Peak XV Partners (Surge); All In Capital; Untitled Ventures; DeVC; angel investors',
 funding_source_url='https://inc42.com/buzz/exclusive-ai-companion-app-mello-in-talks-with-peak-xv-devc-to-raise-funding/',
 funding_source_date='2026-02-26',
 funding_data_confidence='Secondary-source',
 funding_data_note='Inc42 reports a $2.5 million seed round led by Peak XV Surge. This is a round amount, not a cumulative total.',
 updated_at=now()
where lower(name)='companion labs';

-- Plutas: official website confirms the founding team and funding announcement.
update public.startups set
 website='https://plutas.ai',
 ai_category='Climate AI',
 ai_nativity='AI-adjacent',
 funding_round_amount_reported=125000000,
 funding_round_currency='INR',
 funding_round_type='Seed',
 funding_investors_reported='Next Bharat Ventures',
 funding_source_url='https://www.moneycontrol.com/news/business/startup/hyderabad-based-plutas-ai-raises-rs-12-5-crore-in-seed-funding-led-by-next-bharat-ventures-14106876.html',
 funding_source_date='2026-12-18',
 funding_data_confidence='Secondary-source',
 funding_data_note='Moneycontrol reports a ₹12.5 crore seed round led by Next Bharat Ventures. This is a round amount, not a cumulative total.',
 updated_at=now()
where lower(name)='plutas.ai';

with founder_seed(company_name,founder_name,role,source_url) as (
 values
 ('AtomCrest','Shubhabroto Mukherjee','Co-founder & CEO','https://www.specialeinvest.com/post/why-we-backed-atomcrest-material-intelligence-that-keeps-up-with-the-line'),
 ('AtomCrest','Amee Shah','Co-founder & CTO','https://www.specialeinvest.com/post/why-we-backed-atomcrest-material-intelligence-that-keeps-up-with-the-line'),
 ('Plutas.ai','Anupam Shrey','Founder & CEO','https://plutas.ai/about'),
 ('Plutas.ai','Suman Roychoudhury','Founder & COO','https://plutas.ai/about'),
 ('Plutas.ai','Ankur Indrakush','Founder & CPTO','https://plutas.ai/about')
),
founder_rows as (
 select s.id as startup_id,fs.founder_name,fs.role,fs.source_url
 from founder_seed fs join public.startups s on lower(s.name)=lower(fs.company_name)
)
insert into public.founders(startup_id,name,role,contact_confidence)
select fr.startup_id,fr.founder_name,fr.role,'Not researched'
from founder_rows fr
where not exists(select 1 from public.founders f where f.startup_id=fr.startup_id and lower(f.name)=lower(fr.founder_name));

with founder_seed(company_name,founder_name,role,source_url) as (
 values
 ('AtomCrest','Shubhabroto Mukherjee','Co-founder & CEO','https://www.specialeinvest.com/post/why-we-backed-atomcrest-material-intelligence-that-keeps-up-with-the-line'),
 ('AtomCrest','Amee Shah','Co-founder & CTO','https://www.specialeinvest.com/post/why-we-backed-atomcrest-material-intelligence-that-keeps-up-with-the-line'),
 ('Plutas.ai','Anupam Shrey','Founder & CEO','https://plutas.ai/about'),
 ('Plutas.ai','Suman Roychoudhury','Founder & COO','https://plutas.ai/about'),
 ('Plutas.ai','Ankur Indrakush','Founder & CPTO','https://plutas.ai/about')
)
insert into public.evidence(startup_id,claim,source_url,source_type,company_reported,retrieved_at,confidence,notes)
select s.id,'Founder and leadership attribution: '||fs.founder_name||' — '||fs.role||'.',
fs.source_url,'Founder attribution',true,now(),'High',
'Official company or lead-investor source. Contact route remains unresearched.'
from founder_seed fs join public.startups s on lower(s.name)=lower(fs.company_name)
where not exists(select 1 from public.evidence e where e.startup_id=s.id and e.source_url=fs.source_url and e.claim like 'Founder and leadership attribution:%');

with round_seed(company_name,claim,source_url) as (
 values
 ('AtomCrest','Business Standard reports a ₹10 crore pre-seed round led by Speciale Invest and co-led by IIMA Ventures on 10 Dec 2026.','https://www.business-standard.com/companies/start-ups/atomcrest-raises-10-crore-to-develop-ai-led-material-inspection-technology-126121000884_1.html'),
 ('CLARC AI','Financial Express reports a ₹3.25 crore pre-seed round led by MGS Ventures on 9 Dec 2026.','https://www.financialexpress.com/business/mgs-ventures-invests-rs-325-crore-in-industrial-ai-startup-clarc-ai-4405888/lite/'),
 ('humanizetech.ai','CIOL reports a ₹25 crore first institutional round led by IAN Alpha Fund with IAN Angel Fund participation on 15 Dec 2026.','https://www.ciol.com/funding-acquistion-merger/humanizetech-ai-raises-25-crore-ian-alpha-fund-12911250'),
 ('Companion Labs','Inc42 reports a $2.5 million seed round led by Peak XV Surge on 26 Feb 2026.','https://inc42.com/buzz/exclusive-ai-companion-app-mello-in-talks-with-peak-xv-devc-to-raise-funding/'),
 ('Plutas.ai','Moneycontrol reports a ₹12.5 crore seed round led by Next Bharat Ventures on 18 Dec 2026.','https://www.moneycontrol.com/news/business/startup/hyderabad-based-plutas-ai-raises-rs-12-5-crore-in-seed-funding-led-by-next-bharat-ventures-14106876.html')
)
insert into public.evidence(startup_id,claim,source_url,source_type,company_reported,retrieved_at,confidence,notes)
select s.id,r.claim,r.source_url,'Funding announcement',false,now(),'High',
'Media-reported latest disclosed funding round. Amount and currency are stored separately from cumulative tracker funding.'
from round_seed r join public.startups s on lower(s.name)=lower(r.company_name)
where not exists(select 1 from public.evidence e where e.startup_id=s.id and e.source_url=r.source_url and e.source_type='Funding announcement');

update public.startups s
set evidence_count=(select count(*) from public.evidence e where e.startup_id=s.id),
updated_at=now()
where lower(s.name) in ('atomcrest','clarc ai','humanizetech.ai','companion labs','plutas.ai');
