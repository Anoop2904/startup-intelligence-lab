# AI Research Engine

## What it does

The Public Signals inbox is the input queue. A workspace member can select **Research with AI** on an individual signal to create a structured, article-led first-pass screening brief.

## Workflow

1. Validate the Supabase session and workspace allowlist.
2. Load the selected public signal from `source_items`.
3. Attempt to extract readable text from its public article URL, with a 12-second fetch timeout.
4. Call the Gemini Interactions API without Google Search grounding.
5. Request a JSON-schema-constrained brief covering company identity, product, customer, business model, distribution, traction signals, funding, competitors, market context, investment thesis, risks and diligence questions.
6. Use the selected article as the source reference. Do not invent additional source URLs or claim that independent web research has been performed.
7. Mark unsupported claims **Unverified** and reduce confidence where independent corroboration is unavailable.
8. Save the result as a draft in `startup_research_reports`.

## Required configuration

Set the following server-side secret in Supabase Edge Function Secrets:

- `GEMINI_API_KEY`

Optional:

- `GEMINI_MODEL`: defaults to `gemini-3.8-flash`.

The current research function uses a 55-second model-request timeout and a compact output budget so it can save a clear success/failure state before the Supabase Edge Function execution limit. Running reports older than five minutes are reconciled as failed on the next report-list or research request. A second request for the same source is rejected while a recent request is still running.

Never put the Gemini key in a `VITE_*` variable, frontend source, GitHub commit, Vercel frontend environment or browser storage. The Gemini Developer API has its own quota and billing configuration; a Google AI Pro app subscription does not by itself guarantee unlimited API usage. Eligible Google AI Pro subscribers may be able to claim the monthly developer credit through the Google Developer Program Benefits page.

## Use

1. Sign in to Startup Intelligence Lab.
2. Open **Public Signals**.
3. Pick a relevant startup article and click **Research with AI**.
4. Review company identity, product wedge, traction and funding claims, source attribution, risks and diligence questions.
5. Open the original source and independently verify material claims before promoting a company into Startup Radar or assigning an investment score.

## Current MVP boundaries

- One public signal is researched per invocation.
- No Google Search grounding or autonomous live-web diligence is used in the current cost-conscious path.
- Article extraction may fail or return incomplete text. In that case, the model receives only the publisher, article title and RSS snippet and must treat unsupported facts as unknown.
- A linked article is not independent corroboration. A publisher repeating a company or investor announcement is not proof that a claim is independently verified.
- Reports remain drafts. Promotion and investment scoring remain manual.
- The source inbox can contain large companies, funding roundups or articles unrelated to an investable startup. The model should flag ambiguous or non-company signals rather than force a startup profile.
- This is an analyst-assistance workflow, not autonomous investment approval.
