begin transaction read only;
set local statement_timeout = '15s';
with totals as (
  select run_id, school_code, field_no, category,
    count(*) filter (where action = 'TOTAL') as total_rows,
    count(*) filter (where action <> 'TOTAL') as action_rows,
    count(*) filter (where action <> 'TOTAL' and reference_cents is null) as missing_reference,
    count(*) filter (where action <> 'TOTAL' and demonstrative_cents is null) as missing_demonstrative,
    sum(reference_cents) filter (where action <> 'TOTAL') as reference_sum,
    max(reference_cents) filter (where action = 'TOTAL') as reference_total,
    sum(demonstrative_cents) filter (where action <> 'TOTAL') as demonstrative_sum,
    max(demonstrative_cents) filter (where action = 'TOTAL') as demonstrative_total
  from radar_private.pdde_quality_amounts group by run_id,school_code,field_no,category
), revisions as (
  select school_id,memory_key,min(revision) as first_revision,max(revision) as last_revision,count(*) as revision_count
  from radar_private.pdde_financial_memory group by school_id,memory_key
)
select current_timestamp as observed_at,
 jsonb_build_object(
 'source_rows', (select count(*) from radar_private.pdde_quality_sources),
 'sources_without_hash', (select count(*) from radar_private.pdde_quality_sources where document_sha256 is null),
 'sources_without_uri', (select count(*) from radar_private.pdde_quality_sources where nullif(btrim(document_uri),'') is null),
 'sources_without_version_timestamp', (select count(*) from radar_private.pdde_quality_sources where document_version_at is null),
 'amount_rows', (select count(*) from radar_private.pdde_quality_amounts),
 'amount_rows_not_checked', (select count(*) from radar_private.pdde_quality_amounts where status='nao_conferido'),
 'amount_rows_preserving_blank', (select count(*) from radar_private.pdde_quality_amounts where reference_cents is null or demonstrative_cents is null),
 'source_field_category_groups', (select count(*) from totals),
 'groups_without_one_total', (select count(*) from totals where total_rows <> 1),
 'reference_total_mismatches_complete_groups', (select count(*) from totals where total_rows=1 and missing_reference=0 and reference_total is not null and reference_sum is distinct from reference_total),
 'demonstrative_total_mismatches_complete_groups', (select count(*) from totals where total_rows=1 and missing_demonstrative=0 and demonstrative_total is not null and demonstrative_sum is distinct from demonstrative_total),
 'groups_with_incomplete_reference', (select count(*) from totals where missing_reference>0 or reference_total is null),
 'groups_with_incomplete_demonstrative', (select count(*) from totals where missing_demonstrative>0 or demonstrative_total is null),
 'snapshot_nonpositive_source_versions', (select count(*) from radar_private.pdde_pendency_snapshots where source_version <=0),
 'memory_revision_sequence_gaps', (select count(*) from revisions where first_revision<>1 or last_revision<>revision_count),
 'financial_memory_rows', (select count(*) from radar_private.pdde_financial_memory)
 ) as coverage_and_integrity;
commit;
