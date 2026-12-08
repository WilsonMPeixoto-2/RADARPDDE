-- Verificação periódica, agregada e somente leitura da integridade de Production.
do $$
declare
    v_result jsonb;
    v_checks jsonb;
    v_status text;
    v_total_issues numeric;
    v_sum numeric := 0;
    v_count numeric;
    v_code text;
    v_failed_checks text;
    v_expected_codes constant text[] := array[
        'active_controllers_without_user_id',
        'active_inventory_without_user_id',
        'active_schools_without_active_controller',
        'active_user_profiles_without_auth_user',
        'active_user_profiles_with_inactive_profile',
        'controller_profiles_without_valid_controller',
        'inventory_profiles_without_valid_member',
        'controller_profile_user_id_mismatch',
        'inventory_profile_user_id_mismatch',
        'users_with_multiple_active_profiles',
        'active_controllers_sharing_user_id',
        'active_inventory_members_sharing_user_id',
        'active_school_programs_with_inactive_endpoint',
        'resolved_pendencies_without_resolved_at',
        'canceled_pendencies_without_canceled_at',
        'open_pendencies_on_inactive_school_or_program',
        'inventoried_assets_missing_inventory_metadata',
        'non_inventoried_assets_with_inventory_metadata',
        'permanent_invoices_without_linked_asset',
        'linked_invoice_asset_context_mismatch'
    ];
begin
    v_result := public.production_integrity_check();
    if jsonb_typeof(v_result) is distinct from 'object' then
        raise exception 'PRODUCTION_INTEGRITY_CONTRACT_INVALID: payload';
    end if;

    if (v_result -> 'schemaVersion') is distinct from '1'::jsonb then
        raise exception 'PRODUCTION_INTEGRITY_SCHEMA_INVALID: expected_numeric_version_1';
    end if;

    v_checks := v_result -> 'checks';
    if jsonb_typeof(v_checks) is distinct from 'object' then
        raise exception 'PRODUCTION_INTEGRITY_CONTRACT_INVALID: checks_object_required';
    end if;
    if (select count(*) from jsonb_object_keys(v_checks)) <> cardinality(v_expected_codes)
       or exists (select 1 from jsonb_object_keys(v_checks) code where not (code = any(v_expected_codes))) then
        raise exception 'PRODUCTION_INTEGRITY_CONTRACT_INVALID: exact_check_set_required';
    end if;

    foreach v_code in array v_expected_codes loop
        if jsonb_typeof(v_checks -> v_code) is distinct from 'number' then
            raise exception 'PRODUCTION_INTEGRITY_CONTRACT_INVALID: check_count_type';
        end if;
        v_count := (v_checks ->> v_code)::numeric;
        if v_count < 0 or v_count > 9007199254740991 or v_count <> trunc(v_count) then
            raise exception 'PRODUCTION_INTEGRITY_CONTRACT_INVALID: nonnegative_safe_integer_required';
        end if;
        v_sum := v_sum + v_count;
    end loop;

    if jsonb_typeof(v_result -> 'totalIssues') is distinct from 'number' then
        raise exception 'PRODUCTION_INTEGRITY_CONTRACT_INVALID: total_type';
    end if;
    v_total_issues := (v_result ->> 'totalIssues')::numeric;
    if v_total_issues < 0 or v_total_issues > 9007199254740991
       or v_total_issues <> trunc(v_total_issues) or v_total_issues <> v_sum then
        raise exception 'PRODUCTION_INTEGRITY_CONTRACT_INVALID: total_must_equal_check_sum';
    end if;
    v_status := v_result ->> 'status';
    if v_status is distinct from (case when v_total_issues = 0 then 'healthy' else 'issues_detected' end) then
        raise exception 'PRODUCTION_INTEGRITY_CONTRACT_INVALID: status_must_match_total';
    end if;

    if v_total_issues <> 0 then
        select string_agg(code || '=' || (v_checks ->> code), ', ' order by code)
        into v_failed_checks
        from unnest(v_expected_codes) code
        where (v_checks ->> code)::numeric > 0;
        raise exception 'PRODUCTION_INTEGRITY_FAILED: status=issues_detected, totalIssues=%, checks=%',
            v_total_issues, v_failed_checks;
    end if;

    raise notice 'PRODUCTION_INTEGRITY_HEALTHY: schemaVersion=1, checks=%, totalIssues=0',
        cardinality(v_expected_codes);
end
$$;
