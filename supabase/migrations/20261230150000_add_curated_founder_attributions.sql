with founder_source(company_name,founder_names,source_url) as (
 values
('Arintra',array['Nitesh Shroff','Preeti Bhargava']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Atomicwork',array['Vijay Rayapati','Kiran Darisi','Parsuram Vijayasankar']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Clueso',array['Akash Anand','Prajwal Prakash','Neel Balar']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Composio',array['Soham Ganatra','Karan Vaidya']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Confido Health',array['Chetan Reddy','Vichar Shroff']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Dashverse',array['Sanidhya Narain','Lalith Gudipati','Soumyadeep Mukherjee']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Deccan AI',array['Rukesh Reddy']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Ema',array['Surojit Chatterjee','Souvik Sen']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Emergent',array['Mukund Jha','Madhav Jha']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Gnani.ai',array['Ganesh Gopalan','Ananth Nagaraj','Bharath Shankar']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Hyphenate',array['Ramnandan Krishnamurthy','Ajay Krishna Amudan']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Mem0',array['Taranjeet Singh','Deshraj Yadav']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Nanonets',array['Sarthak Jain','Prathamesh Juvatkar']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Neysa',array['Sharad Sanghi','Anindya Das']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('NuPlay AI',array['Mukesh Bansal']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Presentations.AI',array['Sumanth Raghavendra','Ravi Kasthuri','Dhruv Saxena']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Qure.ai',array['Prashant Warier','Pooja Rao']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('RapidClaims',array['Dushyant Mishra','Abhinay Vyas','Jot Sarup Singh']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Runable',array['Umesh Kumar','Saksham Sarda']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Sarvam AI',array['Vivek Raghavan','Pratyush Kumar']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Simplismart',array['Amritanshu Jain','Devansh Ghatak']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Smallest.ai',array['Sudarshan Kamath','Akshat Mandloi']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('SPRY',array['Brijraj Bhuptani','Riyaz Rehman']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Spyne',array['Sanjay Varnwal','Deepti Prasad']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Triomics',array['Sarim Khan','Hrituraj Singh']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('TrueFoundry',array['Nikunj Bajaj','Abhishek Choudhary','Anuraag Gutgutia']::text[],'https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/'),
('Adopt AI',array['Deepak Anchala','Rahul Bhattacharya','Anirudh Badam']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Aqqrue',array['Surya Suresh','Jugal Choksi','Ashfakh Rithu']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Arrowhead',array['Devyani Gupta','Vengadanathan Srinivasan']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('August AI',array['Anuruddh Mishra']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('BioStack',array['Sanat Mishra','Parth Patwa']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Bolna',array['Maitreya Wagh','Prateek Sachan']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Bridgetown Research',array['Harsh Sahai']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Coral AI',array['Ajay Shrihari','Aniket Mohanty']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Curium',array['Ameet Deshpande','Vishvak Murahari','Karthik Narasimhan']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Dextr AI',array['Sajid Shariff','Scott Arnold']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Gushwork',array['Nayrhit Bhattacharya','Adithya Venkatesh']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('kim.cc',array['Sachin Jaiswal','Phani Yedavilli','Kaushik Barodiya']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Lucio',array['Vasu Aggarwal','Darsan Guruvayurappan']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Matiks',array['Sudhanshu Bhatia','Mohan Kumar','Sushant Timmapur']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Metaforms',array['Akshat Tyagi','Arjun Santhoshkumar']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('NeoSapien',array['Dhananjay Yadav','Aryan Yadav']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('PipeShift',array['Arko Chattopadhyay','Enrique Ferrao','Pranav Reddy']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('ProLearn',array['Ravneet Singh']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Ringg AI',array['Siddharth Shankar Tripathi','Utkarsh Shukla','Kali Charan Vemuru']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('rumik',array['Rohan Chaudhary']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Singulr AI',array['Shiv Agarwal','Abhijit Sharma']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Soket AI Labs',array['Abhishek Upperwal','Mayank Singh']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('SuperLiving',array['Manavdeep Singh Grover','Gurjot Kaur']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Synthio Labs',array['Supreet Deshpande','Sahitya Sridhar','Rajashekar Vasantha']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Thesys',array['Rabi Shanker Guha','Parikshit Deshmukh']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Trupeer',array['Shivali Goyal','Pritish Gupta']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/'),
('Zoca',array['Ashish Verma','Robin Chauhan']::text[],'https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/')
),
founder_rows as (
 select s.id as startup_id,fs.company_name,unnest(fs.founder_names) as founder_name,fs.source_url
 from founder_source fs join public.startups s on lower(s.name)=lower(fs.company_name)
),
inserted as (
 insert into public.founders(startup_id,name,role,contact_confidence)
 select fr.startup_id,fr.founder_name,'Co-founder','Not researched'
 from founder_rows fr
 where not exists(select 1 from public.founders f where f.startup_id=fr.startup_id and lower(f.name)=lower(fr.founder_name))
 returning startup_id
),
grouped as (
 select startup_id,string_agg(founder_name,', ' order by founder_name) names,min(source_url) source_url
 from founder_rows group by startup_id
)
update public.startups s
set founder_background='Founders reported by a curated AIBoomi AI-native company list: '||g.names||
'. Secondary-source attribution only; individual roles, current status and contact routes require verification. Source: '||g.source_url,
updated_at=now()
from grouped g
where s.id=g.startup_id and nullif(trim(s.founder_background),'') is null;
