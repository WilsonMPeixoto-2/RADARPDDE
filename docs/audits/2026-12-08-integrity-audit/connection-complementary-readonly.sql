-- One-off complementary diagnosis for the integrity mission.
-- Output contains only counts/booleans. It is NOT a new healthy/unhealthy gate.
-- A nonzero count needs contextual investigation, especially explicit scopes
-- and intentionally unvalidated constraints. No row, ID or fiscal value is output.
begin read only;
set local statement_timeout = '30s';

select jsonb_build_object(
    'diagnostic', 'connection-complementary-readonly',
    'schemaVersion', 1,
    'counts', jsonb_build_object(
        'active_controllers_without_matching_active_profile', (
            select count(*) from public.controllers c
            where c.active is true and c.user_id is not null
              and not exists (
                  select 1 from public.user_profiles up
                  where up.user_id = c.user_id and up.controller_id = c.id
                    and up.profile_id = 'controller' and up.active is true
              )
        ),
        'active_inventory_members_without_matching_active_profile', (
            select count(*) from public.inventory_team_members m
            where m.active is true and m.user_id is not null
              and not exists (
                  select 1 from public.user_profiles up
                  where up.user_id = m.user_id and up.inventory_member_id = m.id
                    and up.profile_id = 'inventory' and up.active is true
              )
        ),
        'explicit_school_scopes_without_active_profile', (
            select count(*) from public.user_school_scopes s
            where not exists (
                select 1 from public.user_profiles up
                join public.profiles p on p.id = up.profile_id
                where up.user_id = s.user_id and up.active is true and p.active is true
            )
        ),
        'invoice_verification_context_mismatch', (
            select count(*) from public.registered_invoices i
            join public.verifications v on v.id = i.verification_id
            where (i.school_id, i.competence_id, i.program_id)
                is distinct from (v.school_id, v.competence_id, v.program_id)
        ),
        'pendency_invoice_context_mismatch', (
            select count(*) from public.pendencies p
            join public.registered_invoices i on i.id = p.registered_invoice_id
            where (p.school_id, p.competence_origin, p.program_id)
                is distinct from (i.school_id, i.competence_id, i.program_id)
        ),
        'invalid_or_not_ready_indexes', (
            select count(*) from pg_index i
            join pg_class c on c.oid = i.indrelid
            join pg_namespace n on n.oid = c.relnamespace
            where n.nspname in ('public', 'radar_private')
              and (not i.indisvalid or not i.indisready)
        ),
        'unvalidated_constraints', (
            select count(*) from pg_constraint c
            join pg_namespace n on n.oid = c.connamespace
            where n.nspname in ('public', 'radar_private') and not c.convalidated
        ),
        'disabled_application_triggers', (
            select count(*) from pg_trigger t
            join pg_class c on c.oid = t.tgrelid
            join pg_namespace n on n.oid = c.relnamespace
            where n.nspname in ('public', 'radar_private')
              and not t.tgisinternal and t.tgenabled = 'D'
        ),
        'public_tables_without_rls', (
            select count(*) from pg_class c
            join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
        ),
        'private_tables_with_client_dml_privilege', (
            select count(*) from pg_class c
            join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'radar_private' and c.relkind in ('r', 'p')
              and (has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE')
                or has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE'))
        )
    ),
    'monitor_executable_by_anon', has_function_privilege('anon', 'public.production_integrity_check()', 'EXECUTE'),
    'monitor_executable_by_authenticated', has_function_privilege('authenticated', 'public.production_integrity_check()', 'EXECUTE')
);

rollback;
