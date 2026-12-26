# Airtable migration plan

## Source

Existing Airtable base: Startup Intelligence Lab. Preserve the source base as the operational reference until the migration is reconciled and the owner approves cutover.

## Source tables and target mapping

- Startup Radar → startups, founders, evidence, startup_scores; preserve every original row in airtable_raw_records.
- Startup Graveyard → startup_graveyard, with links to canonical startups where a match is reliable; preserve all raw source fields.
- Market Trends → market_trends and linked sources / evidence.
- Investment Research → investment_research, linked to startups and evidence where possible.
- Source Registry → sources.
- Discovery Queue → discovery_queue.
- Operating Manual → operating_manual_rules.

## Safe migration procedure

1. Read the operating manual and source registry before running any discovery automation.
2. Export all seven tables as raw JSON, preserving Airtable record IDs, table IDs, field names, attachments and original values.
3. Create an airtable_import_batches row and archive every source record in airtable_raw_records before normalization.
4. Normalize into target tables with a source-record crosswalk. Preserve unmatched or ambiguous records in raw staging instead of forcing a mapping.
5. Preserve legacy/corrupted fields verbatim. In particular, do not map legacy Research Confidence into the clean confidence field; use only the clean confidence field when valid.
6. Reconcile row counts, duplicate groups, URLs, attachment references, field values and representative records by table.
7. Run both systems in parallel and compare daily research outputs.
8. Cut over only after reconciliation and explicit owner approval. Retain Airtable for rollback.

## Known legacy data caveats

- Startup Radar historically had 48 rows, 31 distinct startup names and 17 duplicate pairs/groups. Do not delete duplicates during import; preserve them and create a deduplication review list.
- The legacy Research Confidence field contained corrupted values; the separate clean field is authoritative when valid.
- Evidence and Source URLs sometimes contains risk notes instead of URLs. Retain the full raw payload and classify values during normalization rather than discarding them.
- Do not infer missing values or convert unverified claims into confirmed facts.

No Airtable data is migrated by the initial schema setup. No Airtable source data is changed or deleted by this project.
