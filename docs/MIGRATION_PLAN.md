# Airtable migration plan

1. Freeze schema changes during export; keep the existing Airtable base operational.
2. Export all seven tables as raw JSON/CSV, preserving record IDs, field names and original values.
3. Archive immutable raw exports outside the public repository; never commit secrets or private exports.
4. Load raw records into staging tables in Supabase.
5. Normalize startups, founders, sources, evidence, scores, queue items and operating-manual records.
6. Preserve legacy/corrupted fields verbatim; do not map the legacy Research Confidence field into the clean confidence field.
7. Reconcile row counts, duplicate groups, URLs, attachments and representative records.
8. Run both systems in parallel and compare daily outputs.
9. Cut over only after reconciliation and explicit owner approval. Retain Airtable for rollback.

No Airtable data is migrated by this initial scaffold.
