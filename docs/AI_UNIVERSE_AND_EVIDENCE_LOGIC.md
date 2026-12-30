# AI Universe, Taxonomy and Evidence Logic

## Company-universe inclusion

Startup Intelligence Lab tracks AI-native and materially AI-enabled companies built by Indian founders or with meaningful product/engineering operations in India. A company may have an overseas legal headquarters and still qualify when its founding team or core product organisation is India-linked.

The universe is not limited by customer type. Consumer, enterprise, vertical applications, AI infrastructure, developer tooling, models, data/evaluation and other AI categories all belong in the main company universe.

## Two independent classifications

### AI nativity
- **AI-native**: AI is the core product or operating model, not an add-on.
- **AI-enabled**: AI materially powers a product, but the business is not primarily an AI product company.
- **AI-adjacent**: AI is a secondary feature or capability.
- **Unclear**: public evidence is insufficient to classify.

### Primary AI category
Each company receives one primary product category, including Consumer AI, Climate AI, Enterprise AI, Healthcare AI, Fintech AI, Voice AI, Developer Tools, AI Infrastructure, AI Research & Models, Industry AI, Media & Creativity AI, Marketing AI, Sales AI, Productivity AI and specialist verticals.

The category is a discovery/filter dimension, not an investment recommendation. **Consumer AI is a filter, not the universe boundary.**

## Discovery and entity resolution

The daily discovery pipeline combines startup publications with category-specific India AI news queries. Article extraction must:
1. Classify the article before extracting companies.
2. Separate startups from investors, public companies, products, people and ecosystem organisations.
3. Preserve an exact supporting quote from the source.
4. Classify AI category and AI nativity separately from sector and investment mandate.
5. Queue candidates for verification rather than automatically promoting every extracted name to a company profile.
6. Avoid treating a company as AI-native based only on marketing language.

## Evidence and confidence

Curated trackers are discovery inputs, not primary verification. Imported profiles are marked **Discovered / Low confidence** and carry a source-linked evidence record. Founder attributions from AIBoomi are secondary-source references; public profiles and contact routes remain unverified until independently checked.

AI-assisted research confidence is capped deterministically by the validated evidence returned:
- Insufficient: no validated claim-level evidence.
- Low: at least one validated evidence claim.
- Medium: at least three validated claims across at least two domains, including independent-source evidence.
- High: at least six validated claims across at least four domains, including at least three independent-source claims and at least one company-reported/primary-source claim.

The model's self-assessed confidence can be lower than this cap, but cannot exceed it. Research confidence describes evidence coverage and source diversity—not company quality or investment attractiveness.

## Funding data provenance

The database keeps two separate concepts:
- **Historical cumulative funding**: the Inc42 tracker amount, where reported, stored in USD with its tracker date and source.
- **Disclosed funding round**: a specific announced round stored as amount + original currency + round type + announcement date + source URL. Do not add INR and USD amounts together or treat a single round as cumulative lifetime funding.

The current verified company updates include:
- AtomCrest — ₹10 crore pre-seed, led by Speciale Invest and co-led by IIMA Ventures (10 Dec 2026).
- CLARC AI — ₹3.25 crore pre-seed, led by MGS Ventures (9 Dec 2026).
- humanizetech.ai — ₹25 crore first institutional round, led by IAN Alpha Fund with IAN Angel Fund participation (15 Dec 2026).
- Companion Labs — $2.5 million seed, led by Peak XV Surge (26 Feb 2026).
- Plutas.ai — ₹12.5 crore seed, led by Next Bharat Ventures (18 Dec 2026).

These are reported round amounts, not valuations. Where a source is secondary media, the evidence row is labelled accordingly and should be rechecked against primary filings or investor/company announcements during diligence.

Founder roles should be sourced separately from founder identity. For example, official company/investor pages support the current AtomCrest, CLARC AI and Plutas.ai founder-role labels. humanizetech.ai's funding coverage corroborates Jagdish Mitra and Raja Roy; do not label other employees as founders without an explicit source.

## Current seed sources

- Inc42, *Indian AI Startup Tracker: 170+ Startups Putting India On The Global AI Map* (20 February 2026): https://inc42.com/startups/indian-ai-startup-tracker/
- AIBoomi, *Introducing Anchor 30: India's AI-native companies at scale* (December 2026): https://aiboomi.org/blogs/introducing-anchor-30-indias-ai-native-companies-at-scale/
- AIBoomi, *Introducing Emerging 30: India's AI-native companies to watch* (December 2026): https://aiboomi.org/blogs/emerging-30-indias-ai-native-companies/

These lists are non-exhaustive and may include overseas headquarters with India-based founders or engineering teams. Company activity, current stage, funding, customer traction and founder roles must be revalidated against primary sources before investment decisions.
