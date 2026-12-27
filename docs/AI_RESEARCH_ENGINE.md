# AI Research Engine

## What it does

The Public Signals inbox is the input queue. A workspace member can select **Research with AI** on an individual signal to produce a draft company diligence brief.

Workflow:

1. Load the selected public signal from `source_items`.
2. Optionally extract readable text from its public article URL.
3. Use the OpenAI Responses API with the hosted `web_search` tool to independently research the company.
4. Request a strict structured output covering company identity, product, customer, business model, distribution, traction, funding, competitors, market context, investment thesis, risks and diligence questions.
5. Collect URL citation annotations returned by web search. Claim-level source URLs that do not match the source article or returned citation URLs are downgraded to **Unverified**.
6. Persist the result in `startup_research_reports` and render it in the Public Signals workspace.

The engine does not automatically promote a company into Startup Radar or assign an investment score. Human review remains required.

## Required configuration

Set the following server-side secret in the Supabase project:

- `OPENAI_API_KEY`: an OpenAI API key with access to the Responses API and web search.

Optional:

- `OPENAI_MODEL`: model identifier. Defaults to `gpt-6.2-sol`; override with `gpt-6.3-astra` for higher-effort research.

Add these under the Supabase project's Edge Function secrets. Never put the API key in a `VITE_*` variable, frontend source, GitHub commit, or browser storage. API usage is billed by the API account separately from a ChatGPT subscription.

## Use

1. Sign in to Startup Intelligence Lab.
2. Open **Public Signals**.
3. Pick a relevant article and click **Research with AI**.
4. Review the generated draft, especially company identity, traction, funding, evidence citations and diligence questions.
5. Keep unsupported claims marked Unverified. Do not treat an AI-generated thesis as an investment recommendation.

## Current MVP boundaries

- One public signal is researched per invocation.
- Web search is used for independent, current corroboration.
- Reports are saved as drafts; promotion and scoring remain manual.
- The current source inbox includes general startup, technology and funding articles. It can include large companies or stories that are not investable startups. The identity classifier is expected to flag these rather than silently treating every article as an early-stage company.
- This is an analyst-assistance workflow, not autonomous investment approval.
