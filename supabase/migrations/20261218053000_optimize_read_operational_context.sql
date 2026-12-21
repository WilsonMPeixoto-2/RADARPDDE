-- RADAR PDDE — otimização cirúrgica da leitura operacional geral e índice FK pendente.
-- Elimina UNIONs de linhas largas/JSONB e spill em disco em public.read_operational_context,
-- preservando integralmente assinatura, SECURITY INVOKER, RLS, grants e paridade de saída.
-- Adiciona também índice de cobertura para quality_provisional_movements.competence_id (FK).
begin;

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
    selected_pendency_keys as materialized (
        select
            p.id,
            p.school_id,
            p.competence_origin,
            p.program_id,
            p.registered_invoice_id
        from public.pendencies p
        where p.competence_origin = p_competence_id
           or p.status in ('Aberta', 'Aguardando reanálise')
           or p.status = any(v_history_statuses)
    ),
    base_asset_keys as materialized (
        select
            a.id,
            a.status
        from public.assets a
        where a.competence_id = p_competence_id
           or a.status in ('Não encaminhada', 'Encaminhada')
    ),
    active_asset_invoice_keys as materialized (
        select
            ri.id,
            ri.school_id,
            ri.competence_id,
            ri.program_id,
            ri.linked_asset_id
        from public.registered_invoices ri
        join base_asset_keys a
          on a.id = ri.linked_asset_id
         and a.status in ('Não encaminhada', 'Encaminhada')
    ),
    pendency_dependency_contexts as materialized (
        select distinct
            p.school_id,
            p.competence_origin as competence_id,
            p.program_id
        from selected_pendency_keys p
        where p.competence_origin <> p_competence_id
    ),
    invoice_dependency_contexts as materialized (
        select school_id, competence_id, program_id
        from pendency_dependency_contexts

        union

        select distinct
            ri.school_id,
            ri.competence_id,
            ri.program_id
        from active_asset_invoice_keys ri
        where ri.competence_id is not null
          and ri.competence_id <> p_competence_id
    ),
    selected_invoice_ids as materialized (
        select ri.id
        from public.registered_invoices ri
        where ri.competence_id = p_competence_id

        union

        select p.registered_invoice_id
        from selected_pendency_keys p
        where p.competence_origin <> p_competence_id
          and p.registered_invoice_id is not null

        union

        select ri.id
        from active_asset_invoice_keys ri

        union

        select ri.id
        from public.registered_invoices ri
        join invoice_dependency_contexts c
          on c.school_id = ri.school_id
         and c.competence_id = ri.competence_id
         and (c.program_id is null or c.program_id = ri.program_id)
    ),
    selected_invoice_keys as materialized (
        select
            ri.id,
            ri.school_id,
            ri.competence_id,
            ri.program_id,
            ri.linked_asset_id
        from public.registered_invoices ri
        join selected_invoice_ids s
          on s.id = ri.id
    ),
    verification_dependency_contexts as materialized (
        select school_id, competence_id, program_id
        from pendency_dependency_contexts

        union

        select distinct
            ri.school_id,
            ri.competence_id,
            ri.program_id
        from selected_invoice_keys ri
        where ri.competence_id is not null
          and ri.competence_id <> p_competence_id
    ),
    selected_verification_ids as materialized (
        select v.id
        from public.verifications v
        where v.competence_id = p_competence_id

        union

        select v.id
        from public.verifications v
        join verification_dependency_contexts c
          on c.school_id = v.school_id
         and c.competence_id = v.competence_id
         and (c.program_id is null or c.program_id = v.program_id)
    ),
    selected_asset_ids as materialized (
        select a.id
        from base_asset_keys a

        union

        select ri.linked_asset_id
        from selected_invoice_keys ri
        where ri.linked_asset_id is not null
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
                        join selected_verification_ids s on s.id = v.id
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
                        from public.registered_invoices ri
                        join selected_invoice_keys s on s.id = ri.id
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
                        from public.pendencies p
                        join selected_pendency_keys s on s.id = p.id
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
                        join selected_pendency_keys p on p.id = pa.pendency_id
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
                        join selected_pendency_keys p on p.id = pc.pendency_id
                        order by pc.id
                    ) pc
                ),
                '[]'::jsonb
            ),
            'assets', coalesce(
                (
                    select jsonb_agg(to_jsonb(a))
                    from (
                        select a.*
                        from public.assets a
                        join selected_asset_ids s on s.id = a.id
                        order by a.id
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
    'Retorna o contexto operacional fechado da competência em leitura set-based por chaves enxutas, sem UNION de linhas completas e com work_mem escopado, preservando Pendências e dependências históricas sob RLS do chamador.';

create index if not exists quality_provisional_movements_competence_id_idx
    on public.quality_provisional_movements (competence_id);

commit;
