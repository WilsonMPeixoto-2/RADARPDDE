-- Contrato pós-aplicação para um projeto ou branch Supabase descartável.
do $$
declare
    v_expected text[] := array[
        '202607130001',
        '202607130002',
        '202607130003',
        '202607130004',
        '202607130005',
        '202607130006',
        '202607130007',
        '202607130008',
        '202607140009',
        '20260714180621',
        '20260714220136',
        '20260714220146',
        '202607190001',
        '20260720030046',
        '20260720193000',
        '20260721090000',
        '20260721152515',
        '20260721152634',
        '20260721153758',
        '20260721160056',
        '202607220001',
        '202607220002',
        '202607230001',
        '20260723043129',
        '20260728182226',
        '202608040001',
        '202608050001',
        '202608060001',
        '202608060002',
        '202608060003',
        '20260809165500',
        '20260811181312',
        '20260811190712',
        '20260816205046',
        '20260816214535',
        '20260822040642',
        '20260823003500',
        '20260823010000',
        '20260823032000',
        '20260823045000',
        '20260823050000',
        '20260827130000',
        '20260828023000',
        '20260830223000',
        '20260903175000',
        '20260904040000',
        '20260905231000',
        '20260906062000',
        '20260906065000',
        '20260906072000',
        '20260910201500',
        '20260917011723',
        '20260919234500',
        '20260920013656',
        '20260922234500',
        '20260929143215',
        '20260929213000',
        '20260930003000',
        '20261004132755',
        '20261004210000',
        '20261011193500',
        '20261024120000',
        '20261114000100',
        '20261121000100',
        '20261121000200',
        '20261123000100',
        '20261123000200',
        '20261124000100',
        '20261125064516',
        '20261203193122',
        '20261203194118',
        '20261205013707',
        '20261208030446',
        '20261218053000',
        '20261220152351',
        '20261229020021',
        '20261229020110',
        '20261229050002',
        '20261229050031'
    ];
    v_actual text[];
    v_missing_extensions text[];
    v_version text;
    v_access_definition text;
    v_memory_table text;
    v_memory_function text;
begin
    select coalesce(array_agg(version order by version), array[]::text[])
      into v_actual
      from supabase_migrations.schema_migrations;

    if v_actual is distinct from v_expected then
        raise exception 'MIGRATION_HISTORY_MISMATCH: esperado %, recebido %', v_expected, v_actual;
    end if;

    foreach v_memory_table in array array[
        'pdde_evidence_runs', 'pdde_quality_sources', 'pdde_quality_amounts',
        'pdde_mail_dispatches', 'pdde_pendency_snapshots', 'pdde_financial_memory', 'pdde_consulta_recibos',
        'pdde_provisional_memory_baseline',
        'pdde_financial_sources','pdde_financial_accounts','pdde_financial_statement_revisions',
        'pdde_financial_movement_revisions','pdde_financial_invoice_allocations','pdde_analysis_memory_start'
    ] loop
        if to_regclass('radar_private.' || v_memory_table) is null
           or to_regclass('public.' || v_memory_table) is not null then
            raise exception 'PRIVATE_MEMORY_SCHEMA_MISMATCH: %', v_memory_table;
        end if;
        if not (select relrowsecurity from pg_class where oid=to_regclass('radar_private.' || v_memory_table))
           or exists (select 1 from pg_policies where schemaname='radar_private' and tablename=v_memory_table)
           or has_table_privilege('anon', 'radar_private.' || v_memory_table, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
           or has_table_privilege('authenticated', 'radar_private.' || v_memory_table, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then
            raise exception 'PRIVATE_MEMORY_PERMISSION_MISMATCH: %', v_memory_table;
        end if;
        if v_memory_table <> 'pdde_financial_memory'
           and has_table_privilege('service_role', 'radar_private.' || v_memory_table, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then
            raise exception 'PRIVATE_EVIDENCE_SERVICE_ROLE_GRANT: %', v_memory_table;
        end if;
    end loop;

    if to_regclass('radar_private.pdde_provisional_memory_history') is null
       or has_table_privilege('authenticated','radar_private.pdde_provisional_memory_history','SELECT')
       or has_table_privilege('anon','radar_private.pdde_provisional_memory_history','SELECT')
       or has_table_privilege('service_role','radar_private.pdde_provisional_memory_history','SELECT')
       or not exists (select 1 from pg_trigger where tgrelid='public.quality_provisional_movements'::regclass
          and tgname='quality_provisional_movements_capture_audit' and tgenabled='O') then
        raise exception 'PROVISIONAL_MEMORY_CONTRACT_MISMATCH';
    end if;

    -- A memória financeira normalizada e a fila de fechamento são privadas.
    foreach v_memory_table in array array['pdde_analysis_audit_scope','pdde_analysis_memory_queue'] loop
        if to_regclass('radar_private.' || v_memory_table) is null
           or (select reloptions @> array['security_invoker=true'] from pg_class
               where oid=to_regclass('radar_private.' || v_memory_table)) is not true
           or has_table_privilege('anon','radar_private.'||v_memory_table,'SELECT')
           or has_table_privilege('authenticated','radar_private.'||v_memory_table,'SELECT')
           or has_table_privilege('service_role','radar_private.'||v_memory_table,'SELECT') then
            raise exception 'ANALYSIS_MEMORY_VIEW_MISMATCH: %',v_memory_table;
        end if;
    end loop;
    foreach v_memory_function in array array[
        'radar_private.pdde_financial_period(text,text,date,date,timestamp with time zone)',
        'radar_private.pdde_financial_invoice_links(text,text,timestamp with time zone)',
        'radar_private.pdde_validate_analysis_passage()'
    ] loop
        if to_regprocedure(v_memory_function) is null
           or has_function_privilege('anon',v_memory_function,'EXECUTE')
           or has_function_privilege('authenticated',v_memory_function,'EXECUTE')
           or has_function_privilege('service_role',v_memory_function,'EXECUTE') then
            raise exception 'ANALYSIS_MEMORY_PRIVATE_FUNCTION_MISMATCH: %',v_memory_function;
        end if;
    end loop;
    if (select count(*) from radar_private.pdde_analysis_memory_start)<>1
       or not exists(select 1 from pg_trigger where tgrelid='radar_private.pdde_evidence_runs'::regclass
          and tgname='pdde_analysis_passage_integrity' and tgenabled='O')
       or not exists(select 1 from pg_index where indexrelid=to_regclass('radar_private.pdde_memory_passage_chain_unique')
          and indisunique and indisvalid) then
        raise exception 'ANALYSIS_MEMORY_CLOSURE_CONTRACT_MISMATCH';
    end if;

    v_memory_function := 'radar_private.pdde_consultar(text,text[],text,uuid,text)';
    if to_regprocedure(v_memory_function) is null then
        raise exception 'PRIVATE_READ_RECEIPT_MISSING';
    end if;
    if has_function_privilege('anon',v_memory_function,'EXECUTE')
       or has_function_privilege('authenticated',v_memory_function,'EXECUTE')
       or has_function_privilege('service_role',v_memory_function,'EXECUTE')
       or (select not prosecdef and proconfig @> array['search_path=pg_catalog']
           from pg_proc where oid=to_regprocedure(v_memory_function)) is not true then
        raise exception 'PRIVATE_READ_RECEIPT_CONTRACT_MISMATCH';
    end if;

    foreach v_memory_function in array array[
        'public.list_pdde_financial_memory(text)',
        'public.read_pdde_financial_memory(text,text,integer)',
        'public.save_pdde_financial_memory(text,text,integer,date,date,date,text,jsonb,text)'
    ] loop
        if to_regprocedure(v_memory_function) is null then
            raise exception 'FINANCIAL_MEMORY_RPC_MISSING: %', v_memory_function;
        end if;
        if not has_function_privilege('authenticated',v_memory_function,'EXECUTE')
           or has_function_privilege('anon',v_memory_function,'EXECUTE')
           or (select prosecdef and proconfig @> array['search_path=pg_catalog, radar_private']
               from pg_proc where oid=to_regprocedure(v_memory_function)) is not true then
            raise exception 'FINANCIAL_MEMORY_RPC_CONTRACT_MISMATCH: %', v_memory_function;
        end if;
    end loop;
    if to_regprocedure('radar_private.can_access_pdde_financial_memory(text,boolean)') is null
       or has_function_privilege('authenticated','radar_private.can_access_pdde_financial_memory(text,boolean)','EXECUTE') then
        raise exception 'FINANCIAL_MEMORY_PRIVATE_GUARD_MISMATCH';
    end if;

    select array_agg(required.name order by required.name)
      into v_missing_extensions
      from (values ('pgcrypto'), ('pg_jsonschema'), ('pgtap')) as required(name)
     where not exists (
        select 1 from pg_extension installed where installed.extname = required.name
     );

    if v_missing_extensions is not null then
        raise exception 'EXTENSION_NOT_INSTALLED: %', array_to_string(v_missing_extensions, ', ');
    end if;

    if to_regprocedure('public.save_verification_with_log(jsonb,integer,jsonb)') is null
       or to_regprocedure('public.save_pendency_contact_with_log(jsonb,text,jsonb)') is null
       or to_regprocedure('public.save_pendency_command(text,jsonb,integer,jsonb,jsonb,integer,jsonb)') is null
       or to_regprocedure('public.save_asset_with_log(jsonb,integer,jsonb)') is null
       or to_regprocedure('public.save_asset_with_verification_and_log(jsonb,integer,jsonb,integer,jsonb)') is null
       or to_regprocedure('public.save_program_with_log(jsonb,integer,jsonb)') is null
       or to_regprocedure('public.save_calendar_with_log(jsonb,integer,jsonb)') is null
       or to_regprocedure('public.assign_controller_with_log(jsonb,jsonb)') is null
       or to_regprocedure('public.save_invoice_with_effects(jsonb,jsonb,jsonb,integer,integer,integer,jsonb)') is null
       or to_regprocedure('public.save_service_advisory_with_pendency(jsonb,integer,jsonb,integer,jsonb,jsonb)') is null
       or to_regprocedure('public.register_service_advisory_attempt(jsonb,integer,jsonb,integer,jsonb,jsonb,integer,jsonb)') is null
       or to_regprocedure('public.reanalyze_service_advisory_pendency(jsonb,integer,jsonb,jsonb,jsonb,integer,integer,jsonb)') is null
       or to_regprocedure('public.save_invoice_document_with_pendency(jsonb,integer,jsonb,integer,jsonb,jsonb)') is null
       or to_regprocedure('public.register_invoice_document_attempt(jsonb,integer,jsonb,integer,jsonb,integer,jsonb,jsonb,integer,jsonb)') is null
       or to_regprocedure('public.reanalyze_invoice_document_pendency(jsonb,integer,jsonb,jsonb,jsonb,integer,integer,jsonb)') is null
       or to_regprocedure('public.save_unidentified_expense_with_pendency(jsonb,jsonb,integer,jsonb,jsonb)') is null
       or to_regprocedure('public.retify_verification_with_pendency_cancel(jsonb,integer,jsonb,integer,jsonb,jsonb)') is null then
        raise exception 'ATOMIC_OPERATIONAL_RPC_MISSING';
    end if;

    if to_regprocedure('public.preview_operational_change(jsonb)') is null
       or to_regprocedure('public.apply_operational_change(jsonb,text,uuid)') is null then
        raise exception 'OPERATIONAL_CORRECTION_RPC_MISSING';
    end if;
    if has_function_privilege('anon', 'public.preview_operational_change(jsonb)', 'EXECUTE')
       or has_function_privilege('anon', 'public.apply_operational_change(jsonb,text,uuid)', 'EXECUTE')
       or not has_function_privilege('authenticated', 'public.apply_operational_change(jsonb,text,uuid)', 'EXECUTE') then
        raise exception 'OPERATIONAL_CORRECTION_PRIVILEGES_INVALID';
    end if;
    if to_regprocedure('radar_private.t5_correction_capability(text,text)') is null
       or to_regprocedure('radar_private.t5_rebuild_pendency(jsonb,jsonb,text,text,jsonb,jsonb,date)') is null
       or to_regprocedure('radar_private.t5_lock_plan(jsonb)') is null then
        raise exception 'GRANULAR_CORRECTION_CONTRACT_MISSING';
    end if;
    if has_function_privilege('authenticated', 'radar_private.t5_rebuild_pendency(jsonb,jsonb,text,text,jsonb,jsonb,date)', 'EXECUTE')
       or has_function_privilege('authenticated', 'radar_private.t5_lock_plan(jsonb)', 'EXECUTE') then
        raise exception 'GRANULAR_CORRECTION_PRIVATE_HELPER_EXPOSED';
    end if;
    if exists (
        select 1 from (values
            ('pendencies','pendencies_t5_lock'),
            ('pendency_attempts','pendency_attempts_t5_lock'),
            ('pendency_contacts','pendency_contacts_t5_lock'),
            ('assets','assets_t5_lock'),
            ('registered_invoices','registered_invoices_t5_asset_lock')
        ) required(relation_name,trigger_name)
        where not exists (
            select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid
              join pg_namespace n on n.oid=c.relnamespace
             where n.nspname='public' and c.relname=required.relation_name
               and t.tgname=required.trigger_name and not t.tgisinternal and t.tgenabled<>'D'
        )
    ) then
        raise exception 'GRANULAR_CORRECTION_WRITER_LOCK_MISSING';
    end if;
    if to_regprocedure('public.read_operational_context(text,text[])') is null then
        raise exception 'OPERATIONAL_CONTEXT_READ_MISSING';
    end if;

    if has_function_privilege('anon', 'public.read_operational_context(text,text[])', 'EXECUTE')
       or not has_function_privilege('authenticated', 'public.read_operational_context(text,text[])', 'EXECUTE')
       or not has_function_privilege('service_role', 'public.read_operational_context(text,text[])', 'EXECUTE') then
        raise exception 'OPERATIONAL_CONTEXT_READ_PRIVILEGES_INVALID';
    end if;

    if to_regprocedure('public.read_operational_context_json(text,text[])') is null then
        raise exception 'OPERATIONAL_CONTEXT_JSON_READ_MISSING';
    end if;
    if has_function_privilege('anon', 'public.read_operational_context_json(text,text[])', 'EXECUTE')
       or not has_function_privilege('authenticated', 'public.read_operational_context_json(text,text[])', 'EXECUTE')
       or not has_function_privilege('service_role', 'public.read_operational_context_json(text,text[])', 'EXECUTE')
       or exists (select 1 from pg_proc p, lateral aclexplode(p.proacl) a
           where p.oid = 'public.read_operational_context_json(text,text[])'::regprocedure
               and a.grantee = 0 and a.privilege_type = 'EXECUTE') then
        raise exception 'OPERATIONAL_CONTEXT_JSON_READ_PRIVILEGES_INVALID';
    end if;
    if exists (select 1 from pg_proc p
        where p.oid = 'public.read_operational_context_json(text,text[])'::regprocedure
          and (p.prosecdef or p.provolatile <> 's'
            or pg_catalog.format_type(p.prorettype, null) <> 'json'
            or not (p.proconfig @> array['search_path=pg_catalog, public', 'work_mem=8MB']::text[]))) then
        raise exception 'OPERATIONAL_CONTEXT_JSON_READ_CONFIGURATION_INVALID';
    end if;

    if to_regprocedure('public.read_school_operational_context(text,text,text[])') is null then
        raise exception 'SCHOOL_OPERATIONAL_CONTEXT_READ_MISSING';
    end if;
    if has_function_privilege('anon', 'public.read_school_operational_context(text,text,text[])', 'EXECUTE')
       or not has_function_privilege('authenticated', 'public.read_school_operational_context(text,text,text[])', 'EXECUTE')
       or not has_function_privilege('service_role', 'public.read_school_operational_context(text,text,text[])', 'EXECUTE')
       or exists (select 1 from pg_proc p, lateral aclexplode(p.proacl) a
           where p.oid = 'public.read_school_operational_context(text,text,text[])'::regprocedure
               and a.grantee = 0 and a.privilege_type = 'EXECUTE') then
        raise exception 'SCHOOL_OPERATIONAL_CONTEXT_READ_PRIVILEGES_INVALID';
    end if;
    if exists (select 1 from pg_proc p
        where p.oid = 'public.read_school_operational_context(text,text,text[])'::regprocedure
          and (p.prosecdef or p.provolatile <> 's'
            or p.proconfig is distinct from array['search_path=pg_catalog, public']::text[])) then
        raise exception 'SCHOOL_OPERATIONAL_CONTEXT_READ_CONFIGURATION_INVALID';
    end if;

    if to_regprocedure('public.upsert_team_member_account(jsonb,uuid,text,uuid,jsonb)') is null
       or to_regprocedure('public.deactivate_controller_account(text,text,uuid,jsonb)') is null
       or to_regprocedure('public.deactivate_inventory_member_account(text,uuid,jsonb)') is null then
        raise exception 'TEAM_ACCOUNT_CONTRACT_MISSING';
    end if;

    if has_function_privilege('authenticated', 'public.upsert_team_member_account(jsonb,uuid,text,uuid,jsonb)', 'EXECUTE') then
        raise exception 'TEAM_ACCOUNT_RPC_EXPOSED_TO_AUTHENTICATED';
    end if;

    if to_regprocedure('radar_private.production_integrity_check()') is null
       or to_regprocedure('public.production_integrity_check()') is null then
        raise exception 'PRODUCTION_INTEGRITY_CONTRACT_MISSING';
    end if;

    if has_function_privilege('anon', 'public.production_integrity_check()', 'EXECUTE')
       or has_function_privilege('authenticated', 'public.production_integrity_check()', 'EXECUTE')
       or not has_function_privilege('service_role', 'public.production_integrity_check()', 'EXECUTE') then
        raise exception 'PRODUCTION_INTEGRITY_PRIVILEGES_INVALID';
    end if;

    if to_regprocedure('public.enforce_school_controller_assignment_authorization()') is null then
        raise exception 'SCHOOL_ASSIGNMENT_AUTHORIZATION_FUNCTION_MISSING';
    end if;

    if not exists (
        select 1
          from pg_trigger trigger_definition
          join pg_class relation on relation.oid = trigger_definition.tgrelid
          join pg_namespace relation_schema on relation_schema.oid = relation.relnamespace
         where relation_schema.nspname = 'public'
           and relation.relname = 'schools'
           and trigger_definition.tgname = 'schools_controller_assignment_authorization'
           and not trigger_definition.tgisinternal
    ) then
        raise exception 'SCHOOL_ASSIGNMENT_AUTHORIZATION_TRIGGER_MISSING';
    end if;

    if has_function_privilege('anon', 'public.enforce_school_controller_assignment_authorization()', 'EXECUTE')
       or not has_function_privilege('authenticated', 'public.enforce_school_controller_assignment_authorization()', 'EXECUTE')
       or not has_function_privilege('service_role', 'public.enforce_school_controller_assignment_authorization()', 'EXECUTE') then
        raise exception 'SCHOOL_ASSIGNMENT_AUTHORIZATION_PRIVILEGES_INVALID';
    end if;

    if (select prosecdef from pg_proc where oid = 'public.current_app_role()'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.can_access_school(text)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.can_write_school(text)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.save_invoice_with_effects(jsonb,jsonb,jsonb,integer,integer,integer,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.delete_invoice_with_effects(text,integer,boolean,integer,jsonb,integer,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.save_asset_with_verification_and_log(jsonb,integer,jsonb,integer,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.save_service_advisory_with_pendency(jsonb,integer,jsonb,integer,jsonb,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.register_service_advisory_attempt(jsonb,integer,jsonb,integer,jsonb,jsonb,integer,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.reanalyze_service_advisory_pendency(jsonb,integer,jsonb,jsonb,jsonb,integer,integer,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.save_invoice_document_with_pendency(jsonb,integer,jsonb,integer,jsonb,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.register_invoice_document_attempt(jsonb,integer,jsonb,integer,jsonb,integer,jsonb,jsonb,integer,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.reanalyze_invoice_document_pendency(jsonb,integer,jsonb,jsonb,jsonb,integer,integer,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.save_unidentified_expense_with_pendency(jsonb,jsonb,integer,jsonb,jsonb)'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.production_integrity_check()'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.enforce_school_controller_assignment_authorization()'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.read_operational_context(text,text[])'::regprocedure)
       or (select prosecdef from pg_proc where oid = 'public.read_operational_context_json(text,text[])'::regprocedure) then
        raise exception 'PUBLIC_SECURITY_DEFINER_STILL_EXPOSED';
    end if;

    if to_regprocedure('radar_private.current_app_role()') is null
       or to_regprocedure('radar_private.can_access_school(text)') is null
       or to_regprocedure('radar_private.can_write_school(text)') is null
       or to_regprocedure('radar_private.accessible_school_ids()') is null
       or to_regprocedure('radar_private.writable_school_ids()') is null
       or to_regprocedure('radar_private.inventory_cre_school_ids()') is null
       or to_regprocedure('radar_private.save_invoice_with_effects_impl(jsonb,jsonb,jsonb,integer,integer,integer,jsonb)') is null
       or to_regprocedure('radar_private.delete_invoice_with_effects_impl(text,integer,boolean,integer,jsonb,integer,jsonb)') is null then
        raise exception 'PRIVATE_SECURITY_HELPER_MISSING';
    end if;

    if to_regprocedure('public.inventory_can_access_cre_school(text)') is not null then
        raise exception 'INVENTORY_TRANSIENT_HELPER_STILL_EXPOSED';
    end if;

    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'schools'
          and policyname = 'schools_read'
          and coalesce(qual, '') ilike '%accessible_school_ids%'
          and coalesce(qual, '') ilike '%inventory_cre_school_ids%'
    ) then
        raise exception 'INVENTORY_SCHOOL_READ_SCOPE_MISSING';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'public'
          and tablename = 'assets'
          and policyname = 'assets_update'
          and coalesce(qual, '') ilike '%writable_school_ids%'
          and coalesce(qual, '') ilike '%inventory_cre_school_ids%'
          and coalesce(with_check, '') ilike '%writable_school_ids%'
          and coalesce(with_check, '') ilike '%inventory_cre_school_ids%'
    ) then
        raise exception 'INVENTORY_ASSET_UPDATE_SCOPE_MISSING';
    end if;

    if not exists (
        select 1
          from pg_policies
         where schemaname = 'public'
           and tablename = 'administrative_logs'
           and policyname = 'administrative_logs_read'
           and coalesce(qual, '') ilike '%sme_management%'
           and coalesce(qual, '') ilike '%actor_user_id%'
           and coalesce(qual, '') ilike '%auth.uid%'
           and coalesce(qual, '') ilike '%technical_admin%'
    ) then
        raise exception 'SME_OWN_ADMINISTRATIVE_LOG_SCOPE_MISSING';
    end if;

    if not exists (
        select 1
          from pg_policies
         where schemaname = 'public'
           and tablename = 'administrative_logs'
           and policyname = 'administrative_logs_insert'
           and coalesce(with_check, '') ilike '%actor_user_id%'
           and coalesce(with_check, '') ilike '%auth.uid%'
    ) then
        raise exception 'ADMINISTRATIVE_LOG_AUTHORSHIP_POLICY_MISSING';
    end if;

    if exists (
        select 1
        from pg_policies
        where schemaname = 'public'
          and (
            coalesce(qual, '') ilike '%can_access_school(%'
            or coalesce(qual, '') ilike '%can_write_school(%'
            or coalesce(with_check, '') ilike '%can_access_school(%'
            or coalesce(with_check, '') ilike '%can_write_school(%'
          )
    ) then
        raise exception 'ROW_DEPENDENT_SCHOOL_AUTHORIZATION_STILL_IN_POLICY';
    end if;

    select pg_get_functiondef('radar_private.accessible_school_ids()'::regprocedure)
      into v_access_definition;

    if v_access_definition not ilike '%profile_id = ''inventory''%'
       or v_access_definition not ilike '%join public.assets%'
       or v_access_definition not ilike '%s.cre = up.cre_scope%' then
        raise exception 'INVENTORY_GENERIC_ACCESS_NOT_SCOPED_BY_CRE';
    end if;

    foreach v_version in array v_actual
    loop
        raise notice 'MIGRATION_OK: %', v_version;
    end loop;
end
$$;
