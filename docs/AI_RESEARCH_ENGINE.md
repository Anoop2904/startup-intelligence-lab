# AI Research Engine

## What it does

The Public Signals inbox is the discovery queue. A workspace member can select **Research with AI** on an individual signal to create a live-web, structured first-pass VC screening brief.

## Production workflow

1. Validate the Supabase Auth session and active workspace allowlist.
2. Load the selected public signal from `source_items`.
3. Attempt to extract the public article text (12-second timeout). The article is used as a discovery lead, not as the only research source.
4. Call the OpenAI Responses API using `gpt-6-luna`, with the built-in `web_search` tool and strict JSON-schema output.
5. Limit the response to three web-search tool calls and use low search context to keep research costs predictable.
6. Collect source URLs from OpenAI's search citations and returned source metadata. Evidence URLs suggested by the model are retained only when they match a URL returned by the search tool.
7. Save the structured report, citations, token usage, search-call count and estimated API cost in `startup_research_reports`.
8. Keep the report as a draft. Human review is required before promotion into Startup Radar or investment scoring.

## Required configuration

Set the following server-side secret in Supabase Dashboard → Edge Functions → Secrets:

- `OPENAI_API_KEY`: a project API key from the OpenAI Platform.

Optional:

- `OPENAI_MODEL`: defaults to `gpt-6-luna`. The default model is selected for focused, high-volume research at low token cost.

Never put the OpenAI key in a `VITE_*` variable, frontend source, GitHub, Vercel frontend environment or browser storage. Do not paste a key into chat or commit it to the repository.

## Cost model

The default configuration uses the official standard rates for `gpt-6-luna`: $0.10 per million input tokens and $0.50 per million output tokens. Hosted web search is $10 per 1,000 search actions. The function caps web-search tool calls at three per report; the search component is therefore at most $0.03 per run if all three calls are search actions. Token costs are additional.

The report stores an estimate using the provider-reported token usage plus the observed number of web-search actions. This is an estimate, not a substitute for the OpenAI Platform usage dashboard or invoice. Actual billing can vary with returned search context and any provider pricing changes.

OpenAI API billing is separate from a ChatGPT subscription. Create and fund the API project only with the amount you intend to use. A monthly hard spend limit may be configured for the project or key where the platform permits it.

## Use

1. Sign in to Startup Intelligence Lab.
2. Open **Public Signals**.
3. Select a startup-relevant public signal and click **Research with AI**.
4. Review company identity, founders, product, customer, business model, market, traction, funding, competitors, risks and diligence questions.
5. Open the source links and verify material claims before promoting the company or assigning an investment score.

## Evidence and current MVP boundaries

- The engine performs live web research, but it is an analyst-assistance workflow—not autonomous investment approval or a complete commercial due-diligence report.
- Company-reported, investor-reported and third-party sourced claims must remain distinguishable.
- Lack of public information is not proof of weak performance.
- Search citations are retained only from URLs returned by OpenAI. Model-generated URLs that do not match the source allowlist are downgraded to **Unverified**.
- The research output is one startup per invocation. Duplicate requests for the same signal are blocked while a recent run is active.
- A 70-second OpenAI request timeout leaves time for the Edge Function to save a failed state before Supabase's wall-clock limit. Old abandoned runs are reconciled as failed on the next report-list or research request.
- No report is automatically promoted into Startup Radar or assigned an investment score.
