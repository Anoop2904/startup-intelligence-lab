# Airtable migration plan and reconciliation

## Source

Airtable base: Startup Intelligence Lab (appWfxLvX0m0yMxxP). It remains unchanged and is retained as the rollback/reference system. No source records or tables were deleted or edited.

## Source tables and original record counts

| Airtable table | Source records | Normalized target |
|---|---:|---|
| Startup Radar | 48 | 31 canonical startups, founders, evidence and historical scores |
| Startup Graveyard | 10 | 10 graveyard records |
| Market Trends | 8 | 8 market trend records |
| Investment Research | 6 | 6 research briefs |
| Source Registry | 12 | 12 original source records |
| Discovery Queue | 0 | 0 rows |
| Operating Manual | 8 | 8 operating rules |
| **Total** | **92** | **92 crosswalk rows** |

## Completed archival and normalization

1. All 92 records were copied into airtable_raw_records using original Airtable table IDs, record IDs, creation times, field IDs and the complete cell payload.
2. The batch is recorded in airtable_import_batches with ID 2402e501-3964-414c-8601-fb3e4ee6e205.
3. A normalized first pass created the target rows listed above.
4. airtable_record_crosswalk contains 92/92 original records: 75 mapped directly and 17 duplicate Startup Radar rows linked to canonical startups. There are zero raw-only records in this batch.
5. Every original raw payload remains available for audit and future reprocessing.

## Data-quality protections

- Startup Radar duplicate rows were not deleted. A canonical row was selected per normalized startup name; the other source rows map to the same company and retain their full raw payload.
- The legacy Research Confidence field was corrupted and was not mapped. Only Research Confidence (Clean) was used.
- Evidence and Source URLs were parsed for URLs into evidence records, but all original text (including risk notes mixed into the field) remains in raw staging.
- Imported evidence rows are marked Unverified; migration does not imply that sources were re-checked or company metrics independently confirmed.
- Historical Airtable scores were preserved with their breakdown text, but evidence_complete=false until reassessed against current evidence.
- Four additional source records (YourStory, Business Standard, ET Entrepreneur and The Hindu BusinessLine) were added for the public collector; Business Standard was marked inactive after its feeds returned HTTP 403. The active collector uses the existing Inc42 record plus YourStory, ET Entrepreneur and The Hindu BusinessLine. These are operational sources, not original Airtable records.

## Public signal collector

The Supabase daily-discovery Edge Function was smoke-tested successfully. It fetched 164 article entries from six RSS feeds, and the first run wrote 126 deduplicated article records to source_items. A second run completed with zero new inserts because those article URLs were already present. The collector does not automatically create or score startup records.

A daily Supabase Cron job named startup-intelligence-daily-discovery is active at 03:30 UTC (09:00 Asia/Kolkata). The run log is stored in research_runs.

## Remaining migration-quality work

- Review ambiguous founder-name parsing and company-name matching in graveyard and investment research tables.
- Reconcile source URLs and attachments field-by-field, and classify source provenance.
- Review the 17 duplicate groups and historical scores before relying on them for current research prioritisation.
- Keep Airtable and the independent application in parallel until all reconciliation checks and application workflows are accepted.

No Airtable mutation was performed by this migration. Cutover and any future deprecation of Airtable require explicit owner approval.
