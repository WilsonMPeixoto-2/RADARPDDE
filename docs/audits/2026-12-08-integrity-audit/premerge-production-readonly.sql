begin transaction isolation level repeatable read read only;
set local statement_timeout='30s';
set local lock_timeout='3s';
with memory as (select 'pdde_evidence_runs' as table_name, count(*) as row_count, md5(coalesce(string_agg(to_jsonb(t)::text, E'\n' order by to_jsonb(t)::text),'')) as content_digest from radar_private.pdde_evidence_runs t
union all
select 'pdde_quality_sources' as table_name, count(*) as row_count, md5(coalesce(string_agg(to_jsonb(t)::text, E'\n' order by to_jsonb(t)::text),'')) as content_digest from radar_private.pdde_quality_sources t
union all
select 'pdde_quality_amounts' as table_name, count(*) as row_count, md5(coalesce(string_agg(to_jsonb(t)::text, E'\n' order by to_jsonb(t)::text),'')) as content_digest from radar_private.pdde_quality_amounts t
union all
select 'pdde_mail_dispatches' as table_name, count(*) as row_count, md5(coalesce(string_agg(to_jsonb(t)::text, E'\n' order by to_jsonb(t)::text),'')) as content_digest from radar_private.pdde_mail_dispatches t
union all
select 'pdde_pendency_snapshots' as table_name, count(*) as row_count, md5(coalesce(string_agg(to_jsonb(t)::text, E'\n' order by to_jsonb(t)::text),'')) as content_digest from radar_private.pdde_pendency_snapshots t
union all
select 'pdde_financial_memory' as table_name, count(*) as row_count, md5(coalesce(string_agg(to_jsonb(t)::text, E'\n' order by to_jsonb(t)::text),'')) as content_digest from radar_private.pdde_financial_memory t)
select jsonb_build_object(
'observed_at',clock_timestamp(),
'transaction_read_only',current_setting('transaction_read_only'),
'migrations',(select jsonb_agg(jsonb_build_object('version',version,'name',name,'statements_md5',md5(coalesce(array_to_string(statements,E'\n'),''))) order by version) from supabase_migrations.schema_migrations),
'fiscal_function_definition_md5',md5(pg_get_functiondef('radar_private.save_invoice_with_effects_impl(jsonb,jsonb,jsonb,integer,integer,integer,jsonb)'::regprocedure)),
'integrity',public.production_integrity_check(),
'memory',(select jsonb_agg(to_jsonb(memory) order by table_name) from memory)
) as integrity_snapshot;
commit;
