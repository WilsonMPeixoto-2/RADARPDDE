-- RADAR PDDE — otimização das leituras operacionais (global e escolar) e dos helpers set-based de RLS.
-- Reduz leituras repetidas das tabelas operacionais, elimina subplans correlacionados em
-- pendency_attempts e evita ramos desnecessários nos helpers radar_private.*_school_ids(),
-- preservando integralmente assinaturas, SECURITY INVOKER, RLS, grants e paridade de saída.
begin;

create or replace function radar_private.accessible_school_ids()
returns text[]
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public', 'radar_private'
as $function$
declare
    v_user_id uuid := auth.uid();
    v_app_role text;
    v_cre_scope text;
    v_result text[];
begin
    if v_user_id is null then
        return array[]::text[];
    end if;

    select up.profile_id, up.cre_scope
      into v_app_role, v_cre_scope
      from public.user_profiles up
      join public.profiles p
        on p.id = up.profile_id
       and p.active = true
     where up.user_id = v_user_id
       and up.active = true
     order by p.priority asc
     limit 1;

    -- Perfis globais preservam leitura de todas as escolas.
    -- user_school_scopes.school_id referencia public.schools(id), logo é subconjunto.
    if v_app_role in ('technical_admin', 'sme_management', 'federal_assistant') then
        select coalesce(array_agg(s.id order by s.id), array[]::text[])
          into v_result
          from public.schools s;
        return v_result;
    end if;

    -- Controlador lê toda a CRE ativa e escopos escolares explícitos.
    if v_app_role = 'controller'
       and v_cre_scope is not null
       and btrim(v_cre_scope) <> '' then
        select coalesce(array_agg(allowed.school_id order by allowed.school_id), array[]::text[])
          into v_result
          from (
              select s.id as school_id
                from public.schools s
               where s.cre = v_cre_scope

              union

              select uss.school_id
                from public.user_school_scopes uss
               where uss.user_id = v_user_id
          ) allowed;
        return v_result;
    end if;

    -- Semântica histórica de can_access_school para Inventário:
    -- escola da própria CRE somente quando já existe ao menos um bem,
    -- além dos escopos explícitos.
    if v_app_role = 'inventory'
       and v_cre_scope is not null
       and btrim(v_cre_scope) <> '' then
        select coalesce(array_agg(allowed.school_id order by allowed.school_id), array[]::text[])
          into v_result
          from (
              select s.id as school_id
                from public.schools s
                join public.assets a on a.school_id = s.id
                join public.user_profiles up
                  on up.user_id = v_user_id
                 and up.profile_id = 'inventory'
                 and up.active = true
                join public.profiles p
                  on p.id = up.profile_id
                 and p.active = true
               where up.cre_scope is not null
                 and btrim(up.cre_scope) <> ''
                 and s.cre = up.cre_scope

              union

              select uss.school_id
                from public.user_school_scopes uss
               where uss.user_id = v_user_id
          ) allowed;
        return v_result;
    end if;

    -- Escopo escolar explícito continua concedendo leitura independentemente do perfil.
    select coalesce(array_agg(distinct uss.school_id order by uss.school_id), array[]::text[])
      into v_result
      from public.user_school_scopes uss
     where uss.user_id = v_user_id;

    return v_result;
end;
$function$;

create or replace function radar_private.writable_school_ids()
returns text[]
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public', 'radar_private'
as $function$
declare
    v_user_id uuid := auth.uid();
    v_app_role text;
    v_cre_scope text;
    v_result text[];
begin
    if v_user_id is null then
        return array[]::text[];
    end if;

    select up.profile_id, up.cre_scope
      into v_app_role, v_cre_scope
      from public.user_profiles up
      join public.profiles p
        on p.id = up.profile_id
       and p.active = true
     where up.user_id = v_user_id
       and up.active = true
     order by p.priority asc
     limit 1;

    -- Administrador técnico e Assistente Federal preservam escrita global.
    if v_app_role in ('technical_admin', 'federal_assistant') then
        select coalesce(array_agg(s.id order by s.id), array[]::text[])
          into v_result
          from public.schools s;
        return v_result;
    end if;

    -- Controlador preserva escrita colaborativa em toda a própria CRE e escopos graváveis.
    if v_app_role = 'controller'
       and v_cre_scope is not null
       and btrim(v_cre_scope) <> '' then
        select coalesce(array_agg(allowed.school_id order by allowed.school_id), array[]::text[])
          into v_result
          from (
              select s.id as school_id
                from public.schools s
               where s.cre = v_cre_scope

              union

              select uss.school_id
                from public.user_school_scopes uss
               where uss.user_id = v_user_id
                 and uss.can_write = true
          ) allowed;
        return v_result;
    end if;

    -- Escrita explícita continua válida para qualquer usuário autenticado.
    select coalesce(array_agg(distinct uss.school_id order by uss.school_id), array[]::text[])
      into v_result
      from public.user_school_scopes uss
     where uss.user_id = v_user_id
       and uss.can_write = true;

    return v_result;
end;
$function$;

create or replace function radar_private.inventory_cre_school_ids()
returns text[]
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public', 'radar_private'
as $function$
declare
    v_user_id uuid := auth.uid();
    v_app_role text;
    v_cre_scope text;
    v_result text[];
begin
    if v_user_id is null then
        return array[]::text[];
    end if;

    select up.profile_id, up.cre_scope
      into v_app_role, v_cre_scope
      from public.user_profiles up
      join public.profiles p
        on p.id = up.profile_id
       and p.active = true
     where up.user_id = v_user_id
       and up.active = true
     order by p.priority asc
     limit 1;

    if v_app_role <> 'inventory'
       or v_app_role is null
       or v_cre_scope is null
       or btrim(v_cre_scope) = '' then
        return array[]::text[];
    end if;

    select coalesce(array_agg(s.id order by s.id), array[]::text[])
      into v_result
      from public.schools s
     where s.cre = v_cre_scope;

    return v_result;
end;
$function$;

revoke all on function radar_private.accessible_school_ids() from public, anon;
revoke all on function radar_private.writable_school_ids() from public, anon;
revoke all on function radar_private.inventory_cre_school_ids() from public, anon;
grant execute on function radar_private.accessible_school_ids() to authenticated, service_role;
grant execute on function radar_private.writable_school_ids() to authenticated, service_role;
grant execute on function radar_private.inventory_cre_school_ids() to authenticated, service_role;

-- Substitui varredura linear ScalarArrayOpExpr (= ANY(text[])) por Hashed SubPlan
-- (IN (SELECT unnest((SELECT ...)))) nas policies de leitura, preservando InitPlan único,
-- avaliação lazy em scans vazios, plano de joins original e lookup hash O(1) por tupla,
-- sem alterar o conjunto autorizado nem enfraquecer RLS.
alter policy assets_read on public.assets
using (
    school_id in (
        select unnest(
            (select radar_private.accessible_school_ids() || radar_private.inventory_cre_school_ids())
        )
    )
);

alter policy pendencies_read on public.pendencies
using (
    school_id in (
        select unnest((select radar_private.accessible_school_ids()))
    )
);

alter policy pendency_contacts_read on public.pendency_contacts
using (
    school_id in (
        select unnest((select radar_private.accessible_school_ids()))
    )
);

alter policy pendency_attempts_read on public.pendency_attempts
using (
    exists (
        select 1
        from public.pendencies p
        where p.id = pendency_attempts.pendency_id
          and p.school_id in (
              select unnest((select radar_private.accessible_school_ids()))
          )
    )
);

alter policy registered_invoices_read on public.registered_invoices
using (
    school_id in (
        select unnest((select radar_private.accessible_school_ids()))
    )
);

alter policy school_programs_read on public.school_programs
using (
    school_id in (
        select unnest(
            (select radar_private.accessible_school_ids() || radar_private.inventory_cre_school_ids())
        )
    )
);

alter policy schools_read on public.schools
using (
    id in (
        select unnest(
            (select radar_private.accessible_school_ids() || radar_private.inventory_cre_school_ids())
        )
    )
);

alter policy verifications_read on public.verifications
using (
    school_id in (
        select unnest((select radar_private.accessible_school_ids()))
    )
);

create or replace function public.read_operational_context(
    p_competence_id text,
    p_history_statuses text[] default array[]::text[]
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = pg_catalog, public
set work_mem = '8MB'
as $function$
declare
    v_history_statuses text[] := coalesce(p_history_statuses, array[]::text[]);
    v_result jsonb;
begin
    if p_competence_id is null
        or p_competence_id !~ '^\d{4}-(0[1-9]|1[0-2])$' then
        raise exception 'INVALID_OPERATIONAL_CONTEXT: informe uma competência mensal válida';
    end if;

    if exists (
        select 1
        from unnest(v_history_statuses) as requested(status)
        where requested.status not in ('Resolvida', 'Cancelada')
    ) then
        raise exception 'INVALID_OPERATIONAL_CONTEXT: estado histórico de Pendência inválido';
    end if;

    with
    selected_pendencies as materialized (
            select p.*
            from public.pendencies p
            where p.competence_origin = p_competence_id
               or p.status in ('Aberta', 'Aguardando reanálise')
               or p.status = any(v_history_statuses)
        ),
        base_assets as materialized (
            select a.*
            from public.assets a
            where a.competence_id = p_competence_id
               or a.status in ('Não encaminhada', 'Encaminhada')
        ),
        active_asset_ids as materialized (
            select a.id
            from base_assets a
            where a.status in ('Não encaminhada', 'Encaminhada')
        ),
        active_asset_invoice_contexts as materialized (
            select distinct
                ri.school_id,
                ri.competence_id,
                ri.program_id
            from public.registered_invoices ri
            join active_asset_ids aa
              on aa.id = ri.linked_asset_id
            where ri.competence_id is not null
              and ri.competence_id <> p_competence_id
        ),
        pendency_dependency_contexts as materialized (
            select distinct
                p.school_id,
                p.competence_origin as competence_id,
                p.program_id
            from selected_pendencies p
            where p.competence_origin <> p_competence_id
        ),
        pendency_linked_invoice_ids as materialized (
            select distinct p.registered_invoice_id as id
            from selected_pendencies p
            where p.competence_origin <> p_competence_id
              and p.registered_invoice_id is not null
        ),
        invoice_dependency_contexts as materialized (
            select school_id, competence_id, program_id
            from pendency_dependency_contexts

            union

            select school_id, competence_id, program_id
            from active_asset_invoice_contexts
        ),
        idc_all_programs as materialized (
            select distinct school_id, competence_id
            from invoice_dependency_contexts
            where program_id is null
        ),
        idc_by_program as materialized (
            select distinct school_id, competence_id, program_id
            from invoice_dependency_contexts
            where program_id is not null
        ),
        selected_invoices as materialized (
            select ri.*
            from public.registered_invoices ri
            left join pendency_linked_invoice_ids pli
              on pli.id = ri.id
            left join active_asset_ids aa
              on aa.id = ri.linked_asset_id
            left join idc_all_programs ca
              on ca.school_id = ri.school_id
             and ca.competence_id = ri.competence_id
            left join idc_by_program cp
              on cp.school_id = ri.school_id
             and cp.competence_id = ri.competence_id
             and cp.program_id = ri.program_id
            where ri.competence_id = p_competence_id
               or pli.id is not null
               or aa.id is not null
               or ca.school_id is not null
               or cp.school_id is not null
        ),
        verification_dependency_contexts as materialized (
            select school_id, competence_id, program_id
            from pendency_dependency_contexts

            union

            select distinct
                ri.school_id,
                ri.competence_id,
                ri.program_id
            from selected_invoices ri
            where ri.competence_id is not null
              and ri.competence_id <> p_competence_id
        ),
        vdc_all_programs as materialized (
            select distinct school_id, competence_id
            from verification_dependency_contexts
            where program_id is null
        ),
        vdc_by_program as materialized (
            select distinct school_id, competence_id, program_id
            from verification_dependency_contexts
            where program_id is not null
        ),
        extra_asset_ids as materialized (
            select distinct ri.linked_asset_id as id
            from selected_invoices ri
            where ri.linked_asset_id is not null
              and not exists (
                  select 1
                  from base_assets ba
                  where ba.id = ri.linked_asset_id
              )
        )
        select jsonb_build_object(
            'competenceId', p_competence_id,
            'entities', jsonb_build_object(
                'verifications', coalesce(
                    (
                        select jsonb_agg(to_jsonb(v))
                        from (
                            select v.*
                            from public.verifications v
                            left join vdc_all_programs va
                              on va.school_id = v.school_id
                             and va.competence_id = v.competence_id
                            left join vdc_by_program vp
                              on vp.school_id = v.school_id
                             and vp.competence_id = v.competence_id
                             and vp.program_id = v.program_id
                            where v.competence_id = p_competence_id
                               or va.school_id is not null
                               or vp.school_id is not null
                            order by v.id
                        ) v
                    ),
                    '[]'::jsonb
                ),
                'registeredInvoices', coalesce(
                    (
                        select jsonb_agg(to_jsonb(ri))
                        from (
                            select ri.*
                            from selected_invoices ri
                            order by ri.id
                        ) ri
                    ),
                    '[]'::jsonb
                ),
                'pendencies', coalesce(
                    (
                        select jsonb_agg(to_jsonb(p))
                        from (
                            select p.*
                            from selected_pendencies p
                            order by p.id
                        ) p
                    ),
                    '[]'::jsonb
                ),
                'pendencyAttempts', coalesce(
                    (
                        select jsonb_agg(to_jsonb(pa))
                        from (
                            select pa.*
                            from public.pendency_attempts pa
                            join selected_pendencies sp
                              on sp.id = pa.pendency_id
                            order by pa.id
                        ) pa
                    ),
                    '[]'::jsonb
                ),
                'pendencyContacts', coalesce(
                    (
                        select jsonb_agg(to_jsonb(pc))
                        from (
                            select pc.*
                            from public.pendency_contacts pc
                            join selected_pendencies sp
                              on sp.id = pc.pendency_id
                            order by pc.id
                        ) pc
                    ),
                    '[]'::jsonb
                ),
                'assets', coalesce(
                    (
                        select jsonb_agg(to_jsonb(a))
                        from (
                            select combined.*
                            from (
                                select ba.*
                                from base_assets ba

                                union all

                                select ea.*
                                from public.assets ea
                                join extra_asset_ids e on e.id = ea.id
                            ) combined
                            order by combined.id
                        ) a
                    ),
                    '[]'::jsonb
                )
            )
        )
    into v_result;

    return v_result;
end;
$function$;

revoke all on function public.read_operational_context(text, text[])
    from public, anon, authenticated;
grant execute on function public.read_operational_context(text, text[])
    to authenticated, service_role;

comment on function public.read_operational_context(text, text[]) is
    'Retorna o contexto operacional fechado da competência em leitura set-based de passagem enxuta por tabela, sem UNION de linhas completas e com work_mem escopado, preservando Pendências e dependências históricas sob RLS do chamador.';

create or replace function public.read_operational_context_json(
    p_competence_id text,
    p_history_statuses text[] default array[]::text[]
)
returns json
language plpgsql
stable
security invoker
set search_path = pg_catalog, public
set work_mem = '8MB'
as $function$
declare
    v_history_statuses text[] := coalesce(p_history_statuses, array[]::text[]);
    v_result json;
begin
    if p_competence_id is null
        or p_competence_id !~ '^\d{4}-(0[1-9]|1[0-2])$' then
        raise exception 'INVALID_OPERATIONAL_CONTEXT: informe uma competência mensal válida';
    end if;

    if exists (
        select 1
        from unnest(v_history_statuses) as requested(status)
        where requested.status not in ('Resolvida', 'Cancelada')
    ) then
        raise exception 'INVALID_OPERATIONAL_CONTEXT: estado histórico de Pendência inválido';
    end if;

    with
    selected_pendencies as materialized (
            select
                p.id,
                p.school_id,
                p.competence_origin,
                p.program_id,
                p.registered_invoice_id,
                row_to_json(p) as row_json
            from public.pendencies p
            where p.competence_origin = p_competence_id
               or p.status in ('Aberta', 'Aguardando reanálise')
               or p.status = any(v_history_statuses)
        ),
        base_assets as materialized (
            select
                a.id,
                a.status,
                row_to_json(a) as row_json
            from public.assets a
            where a.competence_id = p_competence_id
               or a.status in ('Não encaminhada', 'Encaminhada')
        ),
        active_asset_ids as materialized (
            select a.id
            from base_assets a
            where a.status in ('Não encaminhada', 'Encaminhada')
        ),
        active_asset_invoice_contexts as materialized (
            select distinct
                ri.school_id,
                ri.competence_id,
                ri.program_id
            from public.registered_invoices ri
            join active_asset_ids aa
              on aa.id = ri.linked_asset_id
            where ri.competence_id is not null
              and ri.competence_id <> p_competence_id
        ),
        pendency_dependency_contexts as materialized (
            select distinct
                p.school_id,
                p.competence_origin as competence_id,
                p.program_id
            from selected_pendencies p
            where p.competence_origin <> p_competence_id
        ),
        pendency_linked_invoice_ids as materialized (
            select distinct p.registered_invoice_id as id
            from selected_pendencies p
            where p.competence_origin <> p_competence_id
              and p.registered_invoice_id is not null
        ),
        invoice_dependency_contexts as materialized (
            select school_id, competence_id, program_id
            from pendency_dependency_contexts

            union

            select school_id, competence_id, program_id
            from active_asset_invoice_contexts
        ),
        idc_all_programs as materialized (
            select distinct school_id, competence_id
            from invoice_dependency_contexts
            where program_id is null
        ),
        idc_by_program as materialized (
            select distinct school_id, competence_id, program_id
            from invoice_dependency_contexts
            where program_id is not null
        ),
        selected_invoices as materialized (
            select
                ri.id,
                ri.school_id,
                ri.competence_id,
                ri.program_id,
                ri.linked_asset_id,
                row_to_json(ri) as row_json
            from public.registered_invoices ri
            left join pendency_linked_invoice_ids pli
              on pli.id = ri.id
            left join active_asset_ids aa
              on aa.id = ri.linked_asset_id
            left join idc_all_programs ca
              on ca.school_id = ri.school_id
             and ca.competence_id = ri.competence_id
            left join idc_by_program cp
              on cp.school_id = ri.school_id
             and cp.competence_id = ri.competence_id
             and cp.program_id = ri.program_id
            where ri.competence_id = p_competence_id
               or pli.id is not null
               or aa.id is not null
               or ca.school_id is not null
               or cp.school_id is not null
        ),
        verification_dependency_contexts as materialized (
            select school_id, competence_id, program_id
            from pendency_dependency_contexts

            union

            select distinct
                ri.school_id,
                ri.competence_id,
                ri.program_id
            from selected_invoices ri
            where ri.competence_id is not null
              and ri.competence_id <> p_competence_id
        ),
        vdc_all_programs as materialized (
            select distinct school_id, competence_id
            from verification_dependency_contexts
            where program_id is null
        ),
        vdc_by_program as materialized (
            select distinct school_id, competence_id, program_id
            from verification_dependency_contexts
            where program_id is not null
        ),
        extra_asset_ids as materialized (
            select distinct ri.linked_asset_id as id
            from selected_invoices ri
            where ri.linked_asset_id is not null
              and not exists (
                  select 1
                  from base_assets ba
                  where ba.id = ri.linked_asset_id
              )
        )
        select json_build_object(
            'competenceId', p_competence_id,
            'entities', json_build_object(
                'verifications', coalesce(
                    (
                        select json_agg(row_to_json(v) order by v.id)
                        from public.verifications v
                        left join vdc_all_programs va
                          on va.school_id = v.school_id
                         and va.competence_id = v.competence_id
                        left join vdc_by_program vp
                          on vp.school_id = v.school_id
                         and vp.competence_id = v.competence_id
                         and vp.program_id = v.program_id
                        where v.competence_id = p_competence_id
                           or va.school_id is not null
                           or vp.school_id is not null
                    ),
                    '[]'::json
                ),
                'registeredInvoices', coalesce(
                    (
                        select json_agg(ri.row_json order by ri.id)
                        from selected_invoices ri
                    ),
                    '[]'::json
                ),
                'pendencies', coalesce(
                    (
                        select json_agg(p.row_json order by p.id)
                        from selected_pendencies p
                    ),
                    '[]'::json
                ),
                'pendencyAttempts', coalesce(
                    (
                        select json_agg(row_to_json(pa) order by pa.id)
                        from public.pendency_attempts pa
                        join selected_pendencies sp
                          on sp.id = pa.pendency_id
                    ),
                    '[]'::json
                ),
                'pendencyContacts', coalesce(
                    (
                        select json_agg(row_to_json(pc) order by pc.id)
                        from public.pendency_contacts pc
                        join selected_pendencies sp
                          on sp.id = pc.pendency_id
                    ),
                    '[]'::json
                ),
                'assets', coalesce(
                    (
                        select json_agg(a.row_json order by a.id)
                        from (
                            select ba.id, ba.row_json
                            from base_assets ba

                            union all

                            select ea.id, row_to_json(ea) as row_json
                            from public.assets ea
                            join extra_asset_ids e on e.id = ea.id
                        ) a
                    ),
                    '[]'::json
                )
            )
        )
    into v_result;

    return v_result;
end;
$function$;

revoke all on function public.read_operational_context_json(text, text[])
    from public, anon, authenticated;
grant execute on function public.read_operational_context_json(text, text[])
    to authenticated, service_role;

comment on function public.read_operational_context_json(text, text[]) is
    'Retorna o mesmo contexto operacional fechado da competência em JSON textual direto (json_build_object + json_agg(row_to_json)), evitando a construção/ordenação intermediária de árvores JSONB antes da serialização HTTP do PostgREST, preservando paridade exata de dados, SECURITY INVOKER, work_mem escopado e RLS do chamador.';

create or replace function public.read_school_operational_context(
    p_school_id text,
    p_competence_id text,
    p_history_statuses text[] default array[]::text[]
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = pg_catalog, public
as $function$
declare
    v_school_id text := nullif(btrim(p_school_id), '');
    v_history_statuses text[];
    v_envelope jsonb;
    v_entities jsonb;
begin
    if v_school_id is null then
        raise exception 'INVALID_SCHOOL_OPERATIONAL_CONTEXT: informe uma escola';
    end if;
    if p_competence_id is null
        or p_competence_id !~ '^\d{4}-(0[1-9]|1[0-2])$' then
        raise exception 'INVALID_SCHOOL_OPERATIONAL_CONTEXT: informe uma competência mensal válida';
    end if;
    if exists (
        select 1 from unnest(p_history_statuses) as requested(status)
        where requested.status is null or requested.status not in ('Resolvida', 'Cancelada')
    ) then
        raise exception 'INVALID_SCHOOL_OPERATIONAL_CONTEXT: estado histórico de Pendência inválido';
    end if;
    select coalesce(array_agg(distinct status order by status), array[]::text[])
        into v_history_statuses from unnest(p_history_statuses) as requested(status);

    v_envelope := jsonb_build_object(
        'schemaVersion', 1,
        'schoolId', v_school_id,
        'competenceId', p_competence_id,
        'historyStatuses', to_jsonb(v_history_statuses),
        'coverage', jsonb_build_object(
            'kind', 'competence-and-dependencies',
            'complete', true,
            'contacts', 'selected-pendencies',
            'collections', jsonb_build_array('verifications', 'registeredInvoices',
                'pendencies', 'pendencyAttempts', 'pendencyContacts', 'assets')
        ),
        'fallback', null
    );

    -- FKs por ID não garantem escola comum. Inspecionar os dois sentidos evita
    -- omitir dependências locais selecionadas pela RPC global via raiz estrangeira.
    -- O guard é conservador: considera relações visíveis de qualquer competência
    -- da escola, inclusive as que não estão na cobertura mensal solicitada.
    -- Destino oculto por RLS também é não isolável; nunca consultar como DEFINER.
    if exists (
        select 1 from public.registered_invoices i
        where i.school_id = v_school_id and (
            (i.linked_asset_id is not null and not exists (
                select 1 from public.assets a where a.id = i.linked_asset_id and a.school_id = v_school_id
            )) or (i.verification_id is not null and not exists (
                select 1 from public.verifications v where v.id = i.verification_id and v.school_id = v_school_id
            ))
        )
    ) or exists (
        select 1 from public.pendencies p
        where p.school_id = v_school_id and p.registered_invoice_id is not null
          and not exists (select 1 from public.registered_invoices i
              where i.id = p.registered_invoice_id and i.school_id = v_school_id)
    ) or exists (
        select 1 from public.pendency_contacts c
        where c.school_id = v_school_id and c.pendency_id is not null
          and not exists (select 1 from public.pendencies p
              where p.id = c.pendency_id and p.school_id = v_school_id)
    ) or exists (
        select 1 from public.assets a
        join public.registered_invoices i on i.linked_asset_id = a.id
        where a.school_id = v_school_id and i.school_id <> v_school_id
    ) or exists (
        select 1 from public.verifications v
        join public.registered_invoices i on i.verification_id = v.id
        where v.school_id = v_school_id and i.school_id <> v_school_id
    ) or exists (
        select 1 from public.registered_invoices i
        join public.pendencies p on p.registered_invoice_id = i.id
        where i.school_id = v_school_id and p.school_id <> v_school_id
    ) or exists (
        select 1 from public.pendencies p
        join public.pendency_contacts c on c.pendency_id = p.id
        where p.school_id = v_school_id and c.school_id <> v_school_id
    ) then
        return jsonb_set(v_envelope, '{coverage,complete}', 'false'::jsonb)
            || jsonb_build_object('entities', null,
                'fallback', jsonb_build_object('kind', 'global', 'reason', 'NON_ISOLATABLE_RELATION'));
    end if;

    -- Mesmo fechamento da RPC global, restringindo raízes e dependências à escola
    -- em passagem enxuta por tabela, sem UNION de linhas completas.
    with
    selected_pendencies as materialized (
        select p.*
        from public.pendencies p
        where p.school_id = v_school_id
          and (
              p.competence_origin = p_competence_id
              or p.status in ('Aberta', 'Aguardando reanálise')
              or p.status = any(v_history_statuses)
          )
    ),
    base_assets as materialized (
        select a.*
        from public.assets a
        where a.school_id = v_school_id
          and (
              a.competence_id = p_competence_id
              or a.status in ('Não encaminhada', 'Encaminhada')
          )
    ),
    active_asset_ids as materialized (
        select a.id
        from base_assets a
        where a.status in ('Não encaminhada', 'Encaminhada')
    ),
    active_asset_invoice_contexts as materialized (
        select distinct
            ri.competence_id,
            ri.program_id
        from public.registered_invoices ri
        join active_asset_ids aa
          on aa.id = ri.linked_asset_id
        where ri.school_id = v_school_id
          and ri.competence_id is not null
          and ri.competence_id <> p_competence_id
    ),
    pendency_dependency_contexts as materialized (
        select distinct
            p.competence_origin as competence_id,
            p.program_id
        from selected_pendencies p
        where p.competence_origin <> p_competence_id
    ),
    pendency_linked_invoice_ids as materialized (
        select distinct p.registered_invoice_id as id
        from selected_pendencies p
        where p.competence_origin <> p_competence_id
          and p.registered_invoice_id is not null
    ),
    invoice_dependency_contexts as materialized (
        select competence_id, program_id
        from pendency_dependency_contexts

        union

        select competence_id, program_id
        from active_asset_invoice_contexts
    ),
    idc_all_programs as materialized (
        select distinct competence_id
        from invoice_dependency_contexts
        where program_id is null
    ),
    idc_by_program as materialized (
        select distinct competence_id, program_id
        from invoice_dependency_contexts
        where program_id is not null
    ),
    selected_invoices as materialized (
        select ri.*
        from public.registered_invoices ri
        left join pendency_linked_invoice_ids pli
          on pli.id = ri.id
        left join active_asset_ids aa
          on aa.id = ri.linked_asset_id
        left join idc_all_programs ca
          on ca.competence_id = ri.competence_id
        left join idc_by_program cp
          on cp.competence_id = ri.competence_id
         and cp.program_id = ri.program_id
        where ri.school_id = v_school_id
          and (
              ri.competence_id = p_competence_id
              or pli.id is not null
              or aa.id is not null
              or ca.competence_id is not null
              or cp.competence_id is not null
          )
    ),
    verification_dependency_contexts as materialized (
        select competence_id, program_id
        from pendency_dependency_contexts

        union

        select distinct
            ri.competence_id,
            ri.program_id
        from selected_invoices ri
        where ri.competence_id is not null
          and ri.competence_id <> p_competence_id
    ),
    vdc_all_programs as materialized (
        select distinct competence_id
        from verification_dependency_contexts
        where program_id is null
    ),
    vdc_by_program as materialized (
        select distinct competence_id, program_id
        from verification_dependency_contexts
        where program_id is not null
    ),
    extra_asset_ids as materialized (
        select distinct ri.linked_asset_id as id
        from selected_invoices ri
        where ri.linked_asset_id is not null
          and not exists (
              select 1
              from base_assets ba
              where ba.id = ri.linked_asset_id
          )
    )
    select jsonb_build_object(
        'verifications', coalesce(
            (
                select jsonb_agg(to_jsonb(v))
                from (
                    select v.*
                    from public.verifications v
                    left join vdc_all_programs va
                      on va.competence_id = v.competence_id
                    left join vdc_by_program vp
                      on vp.competence_id = v.competence_id
                     and vp.program_id = v.program_id
                    where v.school_id = v_school_id
                      and (
                          v.competence_id = p_competence_id
                          or va.competence_id is not null
                          or vp.competence_id is not null
                      )
                    order by v.id
                ) v
            ),
            '[]'::jsonb
        ),
        'registeredInvoices', coalesce(
            (
                select jsonb_agg(to_jsonb(ri))
                from (
                    select ri.*
                    from selected_invoices ri
                    order by ri.id
                ) ri
            ),
            '[]'::jsonb
        ),
        'pendencies', coalesce(
            (
                select jsonb_agg(to_jsonb(p))
                from (
                    select p.*
                    from selected_pendencies p
                    order by p.id
                ) p
            ),
            '[]'::jsonb
        ),
        'pendencyAttempts', coalesce(
            (
                select jsonb_agg(to_jsonb(pa))
                from (
                    select pa.*
                    from public.pendency_attempts pa
                    join selected_pendencies sp
                      on sp.id = pa.pendency_id
                    order by pa.id
                ) pa
            ),
            '[]'::jsonb
        ),
        'pendencyContacts', coalesce(
            (
                select jsonb_agg(to_jsonb(pc))
                from (
                    select pc.*
                    from public.pendency_contacts pc
                    join selected_pendencies sp
                      on sp.id = pc.pendency_id
                    where pc.school_id = v_school_id
                    order by pc.id
                ) pc
            ),
            '[]'::jsonb
        ),
        'assets', coalesce(
            (
                select jsonb_agg(to_jsonb(a))
                from (
                    select combined.*
                    from (
                        select ba.*
                        from base_assets ba

                        union all

                        select ea.*
                        from public.assets ea
                        join extra_asset_ids e on e.id = ea.id
                        where ea.school_id = v_school_id
                    ) combined
                    order by combined.id
                ) a
            ),
            '[]'::jsonb
        )
    ) into v_entities;

    return v_envelope || jsonb_build_object('entities', v_entities);
end;
$function$;

revoke all on function public.read_school_operational_context(text, text, text[])
    from public, anon, authenticated;
grant execute on function public.read_school_operational_context(text, text, text[])
    to authenticated, service_role;

comment on function public.read_school_operational_context(text, text, text[]) is
    'Envelope v1 do fechamento operacional de uma escola/competência/históricos sob RLS. Arrays completos apenas nessa cobertura; contatos gerais excluídos. Relações não isoláveis retornam entities=null e fallback global, sem aplicação parcial.';

commit;
