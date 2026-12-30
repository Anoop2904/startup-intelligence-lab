alter table public.startups add column if not exists ai_category text;
alter table public.startups add column if not exists ai_nativity text;
alter table public.discovery_queue add column if not exists ai_category text;
alter table public.discovery_queue add column if not exists ai_nativity text;
create index if not exists startups_ai_category_idx on public.startups (ai_category);
create index if not exists startups_ai_nativity_idx on public.startups (ai_nativity);
create index if not exists discovery_queue_ai_category_idx on public.discovery_queue (ai_category);

update public.startups
set ai_category = case
  when lower(concat_ws(' ',sub_sector,description,product_and_problem)) ~ 'consumer|companion|personal assistant|personal finance|wellness|wearable|tutor|learning|brain games' then 'Consumer AI'
  when lower(concat_ws(' ',sub_sector,description,product_and_problem)) ~ 'health|medical|clinical|patient|diagnostic|hospital|pharma' then 'Healthcare AI'
  when lower(concat_ws(' ',sub_sector,description,product_and_problem)) ~ 'fintech|finance|credit|loan|bank|insurance|payments' then 'Fintech AI'
  when lower(concat_ws(' ',sub_sector,description,product_and_problem)) ~ 'voice|speech|conversational|call assistant' then 'Voice AI'
  when lower(concat_ws(' ',sub_sector,description,product_and_problem)) ~ 'developer|coding|code review' then 'Developer Tools'
  when lower(concat_ws(' ',sub_sector,description,product_and_problem)) ~ 'infrastructure|inference|gpu|compute|model hosting' then 'AI Infrastructure'
  when lower(concat_ws(' ',sub_sector,description,product_and_problem)) ~ 'foundation model|large language model|llm|indian language model' then 'AI Research & Models'
  when lower(coalesce(sector,'')) = 'consumer + ai' then 'Consumer AI'
  when lower(coalesce(sector,'')) = 'ai native' or (mandate_fit = 'Core AI' and lower(coalesce(sector,'')) like '%ai%') then 'Other AI'
  when lower(coalesce(sector,'')) like '%fintech%' and mandate_fit = 'AI-Adjacent' then 'Fintech AI'
  else ai_category
end,
ai_nativity = case
  when sector in ('AI Native','Consumer + AI') or (mandate_fit = 'Core AI' and lower(coalesce(sector,'')) like '%ai%') then 'AI-native'
  when mandate_fit = 'AI-Adjacent' then 'AI-adjacent'
  else coalesce(ai_nativity,'Unclear')
end
where ai_category is null or ai_nativity is null;

-- Zoomedo is a consumer health marketplace, not an AI company; do not classify it from the word 'consumer' alone.
update public.startups set ai_category = null, ai_nativity = 'Unclear' where lower(name) = 'zoomedo' and mandate_fit = 'Outside Mandate';

with seed(name,website,description,ai_category,founded_year,headquarters,source_name,source_url) as (
 values
('Arintra','https://www.arintra.com','Autonomous medical coding for healthcare providers.','Healthcare AI',2020,'San Francisco / Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Atomicwork','https://www.atomicwork.com','AI-native IT and employee support platform.','Enterprise AI',2022,'San Francisco / Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Clueso','https://www.clueso.io','AI agents that turn product workflows into videos and documentation.','Media & Creativity AI',2023,'Bengaluru / San Francisco','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Composio','https://composio.dev','Infrastructure that lets AI agents take actions across third-party applications.','Developer Tools',2023,'San Francisco / Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Confido Health','https://www.confido.health','Voice and workflow agents for healthcare operations.','Healthcare AI',2022,'United States / India','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Dashverse','https://dashverse.ai','AI tools and applications for comics, video and microdramas.','Media & Creativity AI',2023,'San Francisco / Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Deccan AI','https://www.deccan.ai','Post-training data and evaluation services for AI labs.','AI Data & Evaluation',2024,'Bay Area / Hyderabad','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Ema','https://www.ema.ai','Agentic AI platform for enterprise workflows.','Enterprise AI',2023,'Mountain View / Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Emergent','https://emergent.sh','AI agents that build full-stack applications from natural-language prompts.','Developer Tools',2024,'Bengaluru / San Francisco','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Gnani.ai','https://www.gnani.ai','Voice AI platform built around proprietary speech models.','Voice AI',2016,'Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Hyphenate','https://hyphenate.ai','AI agents for finance close and accounting workflows; formerly Maximor.','Fintech AI',2024,'New York / India','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Mem0','https://mem0.ai','Long-term memory layer for AI agents and applications.','AI Infrastructure',2023,'San Francisco / Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Nanonets','https://nanonets.com','AI document processing and workflow automation.','Enterprise AI',2017,'San Francisco / Pune','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Neysa','https://neysa.ai','GPU cloud and infrastructure platform for AI workloads.','AI Infrastructure',2023,'Mumbai','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('NuPlay AI','https://www.nuplay.ai','Voice and chat agents for enterprise customer workflows; formerly Nurix AI.','Voice AI',2024,'Bengaluru / San Mateo','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Presentations.AI','https://www.presentations.ai','Generates business presentations from prompts and source documents.','Productivity AI',2018,'Bengaluru / San Francisco','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Qure.ai','https://www.qure.ai','AI that analyses medical scans to support clinical workflows.','Healthcare AI',2016,'Mumbai / New York','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('RapidClaims','https://www.rapidclaims.ai','AI-powered medical coding for healthcare providers.','Healthcare AI',2023,'San Francisco / Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Runable','https://runable.com','General-purpose AI agent designed to complete tasks for small businesses.','Enterprise AI',2025,'Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Sarvam AI','https://www.sarvam.ai','Indian-language foundation models and AI applications.','AI Research & Models',2023,'Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Simplismart','https://simplismart.ai','Low-latency, cost-efficient inference infrastructure for AI models.','AI Infrastructure',2022,'Bengaluru / San Francisco','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Smallest.ai','https://smallest.ai','Speech models and real-time voice infrastructure for AI agents.','Voice AI',2023,'Bengaluru / San Francisco','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('SPRY','https://www.spryhealth.ai','AI-native electronic medical records and billing for rehabilitation clinics.','Healthcare AI',2021,'New Jersey / Pune','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Spyne','https://www.spyne.ai','AI tools for automotive retailers, from listing imagery to sales workflows.','Commerce AI',2018,'Gurugram / United States','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Triomics','https://triomics.com','AI software for oncology clinical trials and care workflows.','Healthcare AI',2021,'San Francisco / India','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('TrueFoundry','https://www.truefoundry.com','Control plane and deployment infrastructure for production AI systems.','AI Infrastructure',2021,'San Francisco / Bengaluru','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('UnifyApps','https://www.unifyapps.com','Enterprise integrations and agentic workflow platform.','Enterprise AI',2023,'Gurugram / New York / Dubai','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Eightfold AI','https://eightfold.ai','AI-powered talent intelligence and workforce management platform.','HR AI',2016,'Delhi NCR / United States','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Pixis','https://pixis.ai','AI-powered marketing and campaign optimisation platform.','Marketing AI',2020,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('DevRev','https://devrev.ai','AI platform connecting product development, customer support and revenue workflows.','Enterprise AI',2020,'Palo Alto / Chennai','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('VideoVerse','https://vverse.ai','AI-powered video editing and content production platform.','Media & Creativity AI',2016,'Mumbai','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('CodeRabbit','https://coderabbit.ai','AI code review assistant for software engineering teams.','Developer Tools',2023,'Pune / United States','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Krutrim','https://olakrutrim.com','Indian AI models, applications and cloud infrastructure.','AI Research & Models',2023,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Jiffy.ai','https://jiffy.ai','AI-led automation for enterprise business processes.','Enterprise AI',2018,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Neuron7.ai','https://neuron7.ai','AI-powered service resolution and support intelligence.','Enterprise AI',2020,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('MathCo','https://www.themathcompany.com','AI and advanced analytics solutions for enterprise decision-making.','Enterprise AI',2016,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Leena AI','https://leena.ai','AI assistant for employee experience and enterprise HR workflows.','Enterprise AI',2018,'Delhi NCR','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Entropik','https://entropik.io','AI-based consumer research and experience intelligence.','Research AI',2016,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Avaamo','https://avaamo.ai','Conversational AI assistants for enterprise customer and employee workflows.','Conversational AI',2014,'India / United States','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('SuperOps','https://superops.com','AI-enabled IT management and service operations platform.','IT Operations AI',2020,'Chennai','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Enterpret','https://enterpret.com','AI-powered customer feedback intelligence and product insights.','Customer Intelligence AI',2020,'Bengaluru / United States','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Contlo','https://contlo.com','AI marketing platform for ecommerce and consumer brands.','Marketing AI',2021,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Prismforce','https://prismforce.com','AI-led talent supply and workforce planning for technology services firms.','Workforce AI',2021,'Mumbai','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('NextBillion.ai','https://nextbillion.ai','AI-powered mapping, routing and logistics decision tools.','Logistics AI',2020,'Hyderabad','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Actyv.ai','https://actyv.ai','AI-powered B2B commerce and embedded finance platform.','Fintech AI',2019,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Murf AI','https://murf.ai','AI voice generation and text-to-speech platform.','Voice AI',2020,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Vahan AI','https://vahan.co','AI-enabled recruitment and workforce access platform.','Workforce AI',2016,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Bito AI','https://bito.ai','AI coding assistant for software development teams.','Developer Tools',2021,'Pune / United States','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('OrbitShift','https://orbitshift.ai','AI-powered revenue and sales intelligence for go-to-market teams.','Sales AI',2022,'San Francisco / Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Nektar AI','https://nektar.ai','AI-powered sales productivity and revenue intelligence.','Sales AI',2020,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Myelin Foundry','https://myelinfoundry.com','Edge AI and video intelligence for connected devices and industries.','Edge AI',2019,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('QpiAI','https://qpiai.tech','Quantum computing and AI systems for complex optimisation and simulation.','Quantum AI',2019,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('RagaAI','https://raga.ai','Testing, evaluation and observability tools for AI systems.','AI Data & Evaluation',2022,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Kombai','https://kombai.com','AI tools that convert designs into frontend code.','Developer Tools',2022,'Pune','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('BarRaiser','https://www.barraiser.com','AI-assisted interview intelligence and hiring assessment platform.','HR AI',2020,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Binocs','https://binocs.co','AI-enabled portfolio and investment operations software.','Fintech AI',2022,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('CoRover','https://corover.ai','Conversational AI platform and BharatGPT applications.','Conversational AI',2016,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Phot.AI','https://phot.ai','AI-powered image editing and visual content creation.','Media & Creativity AI',2022,'Delhi NCR','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Scalenut','https://www.scalenut.com','AI-powered content research and marketing workflows.','Marketing AI',2020,'Delhi NCR','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Portkey','https://portkey.ai','AI gateway and observability infrastructure for production applications.','AI Infrastructure',2023,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Beatoven AI','https://beatoven.ai','Generative AI music creation for video and content creators.','Media & Creativity AI',2021,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Slang Labs','https://www.slanglabs.in','Voice and conversational interfaces for apps and digital products.','Voice AI',2017,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Vodex','https://vodex.ai','Voice AI agents for automated business conversations.','Voice AI',2022,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Gushwork','https://www.gushwork.ai','AI marketing agents that help businesses improve visibility in AI search.','Marketing AI',2023,'Bengaluru / New York','AIBoomi','https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Upliance','https://upliance.ai','AI-powered smart kitchen appliance and cooking assistant.','Consumer AI',2021,'Bengaluru','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('ZINI','https://zini.ai','Consumer-facing AI product listed in Inc42''s consumer AI category; product scope requires primary-source verification.','Consumer AI',2017,'Delhi NCR','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/'),
('Astrosure AI','https://astrosure.ai','Consumer AI application listed in Inc42''s consumer AI category; product scope requires primary-source verification.','Consumer AI',2024,'Chennai','Inc42','https://inc42.com/startups/indian-ai-startup-tracker/')
),
inserted as (
 insert into public.startups
  (name,website,description,sector,sub_sector,ai_category,ai_nativity,founded_year,stage,headquarters,mandate_fit,research_confidence,status,product_and_problem,evidence_count,evidence_quality)
 select s.name,s.website,s.description,'AI Native',s.ai_category,s.ai_category,'AI-native',s.founded_year,null,s.headquarters,'Unclear','Low','Discovered',s.description,1,'Secondary-source only'
 from seed s
 where not exists (select 1 from public.startups x where lower(regexp_replace(trim(x.name),'[^a-z0-9]','','gi'))=lower(regexp_replace(trim(s.name),'[^a-z0-9]','','gi')))
 returning id,name,website,description,ai_category
)
insert into public.evidence(startup_id,claim,source_url,source_type,company_reported,retrieved_at,confidence,notes)
select i.id,
       'Company identity and product category listed in a curated Indian AI startup tracker: '||i.description,
       coalesce((select s.source_url from seed s where s.name=i.name limit 1),'https://inc42.com/startups/indian-ai-startup-tracker/'),
       'Curated AI startup tracker',
       false,
       now(),
       'Medium',
       'Secondary-source discovery evidence only. Verify company activity, product details, India operating footprint, founders, funding and traction against primary sources before investment scoring.'
from inserted i;
