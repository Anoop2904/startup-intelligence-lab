# Airtable migration plan and reconciliation

## Source

Airtable base: Startup Intelligence Lab (`appWfxLvX0m0yMxxP`). It remains unchanged and is retained as the rollback/reference system. No source records or tables were deleted or edited.

## Source tables and original record counts

| Airtable table | Source records | Normalized target |
|---|---:|---|
| Startup Radar | 48 | 31 canonical startups, founders, evidence and historical scores |
| Startup Graveyard | 10 | 10 graveyard records |
| Market Trends | 8 | 8 market trend records |
| Investment Research | 6 | 6 research briefs |
| Source Registry | 12 | 12 source records |
| Discovery Queue | 0 | 0 rows |
| Operating Manual | 8 | 8 operating rules |
| **Total** | **92** | **92 crosswalk rows** |

## Completed archival and normalization

1. All 92 records were copied into `airtable_raw_records` using original Airtable table IDs, record IDs, field IDs, created times and the complete cell payload.
2. The batch is recorded in `airtable_import_batches` with ID `2402e501-3964-414c-8601-fb3e4ee6e205`.
3. A normalized first pass created the target rows listed above.
4. `airtable_record_crosswalk` contains 92/92 original records: 75 mapped directly and 17 duplicate Startup Radar rows linked to canonical startups. There are zero raw-only records in this batch.
5. Every original raw payload remains available for audit and future reprocessing.

## Data-quality protections

- Startup Radar duplicate rows were not deleted. A canonical row was selected per normalized startup name; the other source rows map to the same company and retain their full raw payload.
- The legacy `Research Confidence` field was corrupted and was not mapped. Only `Research Confidence (Clean)` was used.
- Evidence and Source URLs were parsed for URLs into evidence records, but all original text (including risk notes mixed into the field) remains in raw staging.
- Imported evidence rows are marked `Unverified`; migration does not imply that sources were re-checked or company metrics independently confirmed.
- Historical Airtable scores were preserved with their breakdown text, but `evidence_complete=false` until they are re-assessed against current evidence.
- Where no canonical relationship could be established, original content is still retained in the raw archive.

## Remaining migration-quality work

- Review ambiguous founder-name parsing and company-name matching in the graveyard and investment research tables.
- Reconcile all source URLs and attachment references field-by-field, and classify source provenance.
- Review the 17 duplicate groups and any historical scores before relying on them for current research prioritisation.
- Keep Airtable and the independent application in parallel until all reconciliation checks and application workflows are accepted.

No Airtable mutation was performed by this migration. Cutover and any future deprecation of Airtable require explicit owner approval.
