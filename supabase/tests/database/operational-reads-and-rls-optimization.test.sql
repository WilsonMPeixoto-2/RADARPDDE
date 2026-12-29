begin;
set local role postgres;

create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public, pg_catalog;

select plan(37);

-- Contratos de segurança e configuração preservados nas RPCs e helpers privados.
select ok(
    (select prosecdef and provolatile = 's'
       from pg_proc
      where oid = 'radar_private.accessible_school_ids()'::regprocedure)
    and (select prosecdef and provolatile = 's'
           from pg_proc
          where oid = 'radar_private.writable_school_ids()'::regprocedure)
    and (select prosecdef and provolatile = 's'
           from pg_proc
          where oid = 'radar_private.inventory_cre_school_ids()'::regprocedure),
    'helpers privados de escopo permanecem SECURITY DEFINER e STABLE'
);

select ok(
    has_function_privilege('authenticated', 'radar_private.accessible_school_ids()', 'EXECUTE')
    and has_function_privilege('authenticated', 'radar_private.writable_school_ids()', 'EXECUTE')
    and has_function_privilege('authenticated', 'radar_private.inventory_cre_school_ids()', 'EXECUTE')
    and not has_function_privilege('anon', 'radar_private.accessible_school_ids()', 'EXECUTE')
    and not has_function_privilege('anon', 'radar_private.writable_school_ids()', 'EXECUTE')
    and not has_function_privilege('anon', 'radar_private.inventory_cre_school_ids()', 'EXECUTE'),
    'grants dos helpers privados de RLS permanecem estritos'
);

select ok(
    (select not prosecdef
        and provolatile = 's'
        and proconfig @> array['search_path=pg_catalog, public', 'work_mem=8MB']
       from pg_proc
      where oid = 'public.read_operational_context(text,text[])'::regprocedure),
    'read_operational_context preserva SECURITY INVOKER, STABLE e work_mem=8MB'
);

select ok(
    (select not prosecdef
        and provolatile = 's'
        and pg_catalog.format_type(prorettype, null) = 'json'
        and proconfig @> array['search_path=pg_catalog, public', 'work_mem=8MB']
       from pg_proc
      where oid = 'public.read_operational_context_json(text,text[])'::regprocedure),
    'read_operational_context_json preserva SECURITY INVOKER, STABLE, returns json e work_mem=8MB'
);

select ok(
    has_function_privilege('authenticated', 'public.read_operational_context_json(text,text[])', 'EXECUTE')
    and has_function_privilege('service_role', 'public.read_operational_context_json(text,text[])', 'EXECUTE')
    and not has_function_privilege('anon', 'public.read_operational_context_json(text,text[])', 'EXECUTE')
    and not exists (
        select 1
          from pg_proc p, lateral aclexplode(p.proacl) a
         where p.oid = 'public.read_operational_context_json(text,text[])'::regprocedure
           and a.grantee = 0
           and a.privilege_type = 'EXECUTE'
    ),
    'grants de read_operational_context_json permanecem estritos'
);

select ok(
    (select not prosecdef
        and provolatile = 's'
        and proconfig = array['search_path=pg_catalog, public']::text[]
       from pg_proc
      where oid = 'public.read_school_operational_context(text,text,text[])'::regprocedure),
    'read_school_operational_context preserva SECURITY INVOKER, STABLE e search_path exato'
);

-- Massa multi-perfil, multi-CRE, com programa NULL, bem irmão, histórico e contato geral.
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000009951', 'opt75-admin@example.test'),
    ('00000000-0000-0000-0000-000000009952', 'opt75-ctrl-cre4@example.test'),
    ('00000000-0000-0000-0000-000000009953', 'opt75-ctrl-blank-cre@example.test'),
    ('00000000-0000-0000-0000-000000009954', 'opt75-inv-cre4@example.test'),
    ('00000000-0000-0000-0000-000000009955', 'opt75-no-profile@example.test');

insert into public.controllers (id, name, email, user_id) values
    ('ctrl-opt75-4', 'Controlador Opt75 CRE4', 'opt75-ctrl-cre4@example.test', '00000000-0000-0000-0000-000000009952'),
    ('ctrl-opt75-blank', 'Controlador Opt75 Sem CRE', 'opt75-ctrl-blank-cre@example.test', '00000000-0000-0000-0000-000000009953');

insert into public.inventory_team_members (id, name, email, user_id) values
    ('inv-opt75-4', 'Inventário Opt75 CRE4', 'opt75-inv-cre4@example.test', '00000000-0000-0000-0000-000000009954');

insert into public.user_profiles (user_id, profile_id, controller_id, inventory_member_id, cre_scope) values
    ('00000000-0000-0000-0000-000000009951', 'technical_admin', null, null, null),
    ('00000000-0000-0000-0000-000000009952', 'controller', 'ctrl-opt75-4', null, '4ª CRE'),
    ('00000000-0000-0000-0000-000000009953', 'controller', 'ctrl-opt75-blank', null, '   '),
    ('00000000-0000-0000-0000-000000009954', 'inventory', null, 'inv-opt75-4', '4ª CRE');

insert into public.competences (id, label, exercise, bonus_deadline) values
    ('2026-06', 'Junho de 2026', 2026, '2026-07-15'),
    ('2026-07', 'Julho de 2026', 2026, '2026-08-15'),
    ('2026-08', 'Agosto de 2026', 2026, '2026-09-15')
on conflict (id) do nothing;

insert into public.programs (id, name) values
    ('OPT75_A', 'Programa A Opt75'),
    ('OPT75_B', 'Programa B Opt75')
on conflict (id) do nothing;

insert into public.schools (id, designation, denomination, cre, initial_competence, inep, cnpj, sici) values
    ('OPT75-CRE4-A', '04.99.951', 'Escola Opt75 CRE4 A', '4ª CRE', '2026-06', '33999951', '95.000.000/0951-00', 'OPT75951'),
    ('OPT75-CRE4-B', '04.99.952', 'Escola Opt75 CRE4 B', '4ª CRE', '2026-06', '33999952', '95.000.000/0952-00', 'OPT75952'),
    ('OPT75-CRE8-A', '08.99.953', 'Escola Opt75 CRE8 A', '8ª CRE', '2026-06', '33999953', '95.000.000/0953-00', 'OPT75953');

insert into public.user_school_scopes (user_id, school_id, can_write) values
    ('00000000-0000-0000-0000-000000009952', 'OPT75-CRE8-A', false),
    ('00000000-0000-0000-0000-000000009953', 'OPT75-CRE8-A', true),
    ('00000000-0000-0000-0000-000000009955', 'OPT75-CRE4-B', false);

insert into public.verifications (id, school_id, competence_id, program_id, bonification, analysis, payload) values
    ('v75-jun-a', 'OPT75-CRE4-A', '2026-06', 'OPT75_A', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb),
    ('v75-jun-b', 'OPT75-CRE4-A', '2026-06', 'OPT75_B', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb),
    ('v75-jul-a', 'OPT75-CRE4-A', '2026-07', 'OPT75_A', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb),
    ('v75-aug-a', 'OPT75-CRE4-A', '2026-08', 'OPT75_A', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb),
    ('v75-cre8-aug', 'OPT75-CRE8-A', '2026-08', 'OPT75_A', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb);

insert into public.assets (id, school_id, competence_id, description, expense_type, invoice_number, amount, status, payload) values
    ('a75-active', 'OPT75-CRE4-A', '2026-07', 'Bem ativo Opt75', 'permanente', 'NF75-1', 1200, 'Encaminhada', '{}'::jsonb),
    ('a75-sibling', 'OPT75-CRE4-A', '2026-07', 'Bem irmão inventariado Opt75', 'permanente', 'NF75-2', 900, 'Inventariada', '{}'::jsonb),
    ('a75-unrelated-old', 'OPT75-CRE4-A', '2026-06', 'Bem antigo fora do recorte', 'permanente', 'NF75-OLD', 300, 'Inventariada', '{}'::jsonb);

insert into public.registered_invoices (
    id, school_id, competence_id, program_id, verification_id, source_context_key,
    linked_asset_id, description, expense_type, invoice_number, amount, payload
) values
    ('i75-jun-a', 'OPT75-CRE4-A', '2026-06', 'OPT75_A', 'v75-jun-a', '2026-06_OPT75_A', null, 'NF jun A', 'consumo', 'NF75-JA', 100, '{}'::jsonb),
    ('i75-jun-b', 'OPT75-CRE4-A', '2026-06', 'OPT75_B', 'v75-jun-b', '2026-06_OPT75_B', null, 'NF jun B', 'consumo', 'NF75-JB', 200, '{}'::jsonb),
    ('i75-jul-1', 'OPT75-CRE4-A', '2026-07', 'OPT75_A', 'v75-jul-a', '2026-07_OPT75_A', 'a75-active', 'NF bem ativo', 'permanente', 'NF75-1', 1200, '{}'::jsonb),
    ('i75-jul-2', 'OPT75-CRE4-A', '2026-07', 'OPT75_A', 'v75-jul-a', '2026-07_OPT75_A', 'a75-sibling', 'NF bem irmão', 'permanente', 'NF75-2', 900, '{}'::jsonb),
    ('i75-aug', 'OPT75-CRE4-A', '2026-08', 'OPT75_A', 'v75-aug-a', '2026-08_OPT75_A', null, 'NF mensal', 'consumo', 'NF75-M', 50, '{}'::jsonb),
    ('i75-cre8', 'OPT75-CRE8-A', '2026-08', 'OPT75_A', 'v75-cre8-aug', '2026-08_OPT75_A', null, 'NF CRE8', 'consumo', 'NF75-8', 75, '{}'::jsonb);

-- Pendência histórica com program_id NULL + pendência com program_id específico no mesmo contexto
-- testa ausência de duplicação nos LEFT JOINs de idc_all_programs + idc_by_program e vdc_*.
insert into public.pendencies (
    id, school_id, competence_origin, program_id, document_key, registered_invoice_id,
    status, responsible_area, next_actor, reason, notes, payload
) values
    ('p75-jun-wild', 'OPT75-CRE4-A', '2026-06', null, 'extCC', null, 'Aberta', 'GAD', 'Escola', 'Escopo amplo', '', '{}'::jsonb),
    ('p75-jun-spec', 'OPT75-CRE4-A', '2026-06', 'OPT75_A', 'notaFiscal', 'i75-jun-a', 'Aberta', 'GAD', 'Escola', 'Sobreposição programa', '', '{}'::jsonb),
    ('p75-jun-resolved', 'OPT75-CRE4-A', '2026-06', 'OPT75_B', 'notaFiscal', 'i75-jun-b', 'Resolvida', 'GAD', 'Escola', 'Histórico encerrado', '', '{}'::jsonb);

insert into public.pendency_attempts (id, pendency_id, attempt_number, observation, drive_url, errors, payload) values
    ('pa75-wild', 'p75-jun-wild', 1, '', '', '[]'::jsonb, '{}'::jsonb),
    ('pa75-resolved', 'p75-jun-resolved', 1, '', '', '[]'::jsonb, '{}'::jsonb);

insert into public.pendency_contacts (id, school_id, pendency_id, contact_type, contact_date, description, payload) values
    ('pc75-wild', 'OPT75-CRE4-A', 'p75-jun-wild', 'E-mail', '2026-06-20', 'Contato vinculado', '{}'::jsonb),
    ('pc75-general', 'OPT75-CRE4-A', null, 'E-mail', '2026-06-21', 'Contato geral sem pendência', '{}'::jsonb);

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);

-- Usuário sem sub -> conjuntos vazios.
select set_config('request.jwt.claim.sub', '', true);
select is(radar_private.accessible_school_ids(), array[]::text[], 'sem usuário autenticado retorna leitura vazia');
select is(radar_private.writable_school_ids(), array[]::text[], 'sem usuário autenticado retorna escrita vazia');
select is(radar_private.inventory_cre_school_ids(), array[]::text[], 'sem usuário autenticado retorna CRE inventário vazia');

-- Controlador com cre_scope em branco: apenas escopo explícito.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009953', true);
select is(
    (select coalesce(array_agg(x order by x), array[]::text[]) from unnest(radar_private.accessible_school_ids()) x where x like 'OPT75-%'),
    array['OPT75-CRE8-A']::text[],
    'controlador com cre_scope em branco lê apenas escopo explícito'
);
select is(
    (select coalesce(array_agg(x order by x), array[]::text[]) from unnest(radar_private.writable_school_ids()) x where x like 'OPT75-%'),
    array['OPT75-CRE8-A']::text[],
    'controlador com cre_scope em branco escreve apenas escopo explícito gravável'
);

-- Usuário sem perfil ativo: apenas escopo explícito somente leitura.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009955', true);
select is(
    (select coalesce(array_agg(x order by x), array[]::text[]) from unnest(radar_private.accessible_school_ids()) x where x like 'OPT75-%'),
    array['OPT75-CRE4-B']::text[],
    'usuário sem perfil ativo preserva leitura de escopo explícito'
);
select is(
    (select coalesce(array_agg(x order by x), array[]::text[]) from unnest(radar_private.writable_school_ids()) x where x like 'OPT75-%'),
    array[]::text[],
    'usuário sem perfil ativo com can_write=false não ganha escrita'
);

-- Inventário CRE 4: leitura genérica apenas na escola com bem; exceção de Inventário cobre toda CRE 4.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009954', true);
select is(
    (select coalesce(array_agg(x order by x), array[]::text[]) from unnest(radar_private.accessible_school_ids()) x where x like 'OPT75-%'),
    array['OPT75-CRE4-A']::text[],
    'inventário preserva leitura genérica apenas onde há bem na CRE'
);
select is(
    (select coalesce(array_agg(x order by x), array[]::text[]) from unnest(radar_private.inventory_cre_school_ids()) x where x like 'OPT75-%'),
    array['OPT75-CRE4-A', 'OPT75-CRE4-B']::text[],
    'inventário preserva visão integral da própria CRE para patrimônio'
);

-- Controlador CRE 4 + escopo somente leitura em CRE 8.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009952', true);
select is(
    (select coalesce(array_agg(x order by x), array[]::text[]) from unnest(radar_private.accessible_school_ids()) x where x like 'OPT75-%'),
    array['OPT75-CRE4-A', 'OPT75-CRE4-B', 'OPT75-CRE8-A']::text[],
    'controlador CRE 4 lê toda a CRE e escopo explícito'
);
select is(
    (select coalesce(array_agg(x order by x), array[]::text[]) from unnest(radar_private.writable_school_ids()) x where x like 'OPT75-%'),
    array['OPT75-CRE4-A', 'OPT75-CRE4-B']::text[],
    'controlador CRE 4 escreve na própria CRE sem promover escopo somente leitura'
);

create temp table opt75_global as
select public.read_operational_context('2026-08', array[]::text[]) as data;

create temp table opt75_school as
select public.read_school_operational_context('OPT75-CRE4-A', '2026-08', array[]::text[]) as data;

-- Sem duplicatas mesmo com sobreposição de wildcard (program_id NULL) + programa específico.
select is(
    (select array_agg(x->>'id' order by x->>'id')
       from opt75_global, jsonb_array_elements(data->'entities'->'verifications') x
      where x->>'id' like 'v75-%'),
    array['v75-aug-a', 'v75-cre8-aug', 'v75-jul-a', 'v75-jun-a', 'v75-jun-b']::text[],
    'read_operational_context retorna avaliações únicas sem duplicar sobreposição wildcard + programa'
);

select is(
    (select array_agg(x->>'id' order by x->>'id')
       from opt75_global, jsonb_array_elements(data->'entities'->'registeredInvoices') x
      where x->>'id' like 'i75-%'),
    array['i75-aug', 'i75-cre8', 'i75-jul-1', 'i75-jul-2', 'i75-jun-a', 'i75-jun-b']::text[],
    'read_operational_context retorna NFs únicas incluindo mensal, ativa, irmã e wildcard'
);

select is(
    (select array_agg(x->>'id' order by x->>'id')
       from opt75_global, jsonb_array_elements(data->'entities'->'assets') x
      where x->>'id' like 'a75-%'),
    array['a75-active', 'a75-sibling']::text[],
    'read_operational_context inclui bem ativo e bem irmão sem incluir bem histórico não vinculado'
);

select is(
    (select array_agg(x->>'id' order by x->>'id')
       from opt75_global, jsonb_array_elements(data->'entities'->'pendencyAttempts') x
      where x->>'id' like 'pa75-%'),
    array['pa75-wild']::text[],
    'read_operational_context limita tentativas às pendências selecionadas'
);

select is(
    (select array_agg(x->>'id' order by x->>'id')
       from opt75_global, jsonb_array_elements(data->'entities'->'pendencyContacts') x
      where x->>'id' like 'pc75-%'),
    array['pc75-wild']::text[],
    'read_operational_context exclui contato geral sem pendência'
);

-- Paridade exata entre partição escolar da RPC global e read_school_operational_context otimizada.
select is(
    (select data->'entities' from opt75_school),
    (
        select jsonb_object_agg(
            e.key,
            coalesce((
                select jsonb_agg(item order by item->>'id')
                  from jsonb_array_elements(e.value) item
                 where item->>'school_id' = 'OPT75-CRE4-A'
                    or (e.key = 'pendencyAttempts' and item->>'pendency_id' in (
                        select p->>'id'
                          from jsonb_array_elements(g.data->'entities'->'pendencies') p
                         where p->>'school_id' = 'OPT75-CRE4-A'
                    ))
            ), '[]'::jsonb)
        )
        from opt75_global g,
             jsonb_each(g.data->'entities') e
    ),
    'read_school_operational_context otimizada coincide byte a byte com a partição escolar da RPC global'
);

select is(
    (
        select array_agg(x->>'id' order by x->>'id')
          from jsonb_array_elements(
              public.read_operational_context('2026-08', array['Resolvida']::text[])->'entities'->'pendencyAttempts'
          ) x
         where x->>'id' like 'pa75-%'
    ),
    array['pa75-resolved', 'pa75-wild']::text[],
    'histórico Resolvida inclui tentativa encerrada sem perder tentativa ativa'
);

-- Validação de entrada e paridade exata (::jsonb) entre read_operational_context_json e read_operational_context.
select throws_ok(
    $$ select public.read_operational_context_json(null, array[]::text[]) $$,
    'P0001',
    'INVALID_OPERATIONAL_CONTEXT: informe uma competência mensal válida',
    'read_operational_context_json rejeita competência nula'
);

select throws_ok(
    $$ select public.read_operational_context_json('2026-13', array[]::text[]) $$,
    'P0001',
    'INVALID_OPERATIONAL_CONTEXT: informe uma competência mensal válida',
    'read_operational_context_json rejeita competência inválida'
);

select throws_ok(
    $$ select public.read_operational_context_json('2026-08', array['Aberta']::text[]) $$,
    'P0001',
    'INVALID_OPERATIONAL_CONTEXT: estado histórico de Pendência inválido',
    'read_operational_context_json rejeita estado histórico inválido'
);

select is(
    public.read_operational_context_json('2026-08')::jsonb,
    (select data from opt75_global),
    'read_operational_context_json preserva default de p_history_statuses na assinatura de 1 argumento'
);

select is(
    public.read_operational_context_json('2026-08', null)::jsonb,
    public.read_operational_context('2026-08', null),
    'read_operational_context_json trata p_history_statuses nulo com paridade exata'
);

select is(
    public.read_operational_context_json('2026-08', array[]::text[])::jsonb,
    (select data from opt75_global),
    'read_operational_context_json coincide com read_operational_context para controlador (2026-08 sem histórico)'
);

select is(
    public.read_operational_context_json('2026-08', array['Resolvida']::text[])::jsonb,
    public.read_operational_context('2026-08', array['Resolvida']::text[]),
    'read_operational_context_json coincide com read_operational_context para controlador (2026-08 com Resolvida)'
);

select is(
    public.read_operational_context_json('2026-06', array['Resolvida', 'Cancelada']::text[])::jsonb,
    public.read_operational_context('2026-06', array['Resolvida', 'Cancelada']::text[]),
    'read_operational_context_json coincide com read_operational_context para controlador (2026-06 com histórico)'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009951', true);
select is(
    public.read_operational_context_json('2026-08', array['Resolvida', 'Cancelada']::text[])::jsonb,
    public.read_operational_context('2026-08', array['Resolvida', 'Cancelada']::text[]),
    'read_operational_context_json coincide com read_operational_context para technical_admin'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009954', true);
select is(
    public.read_operational_context_json('2026-08', array[]::text[])::jsonb,
    public.read_operational_context('2026-08', array[]::text[]),
    'read_operational_context_json coincide com read_operational_context para inventory'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009955', true);
select is(
    public.read_operational_context_json('2026-08', array[]::text[])::jsonb,
    public.read_operational_context('2026-08', array[]::text[]),
    'read_operational_context_json coincide com read_operational_context para usuário sem perfil ativo (coleções vazias)'
);

-- Policies de leitura operacional usam Hashed SubPlan set-based (unnest) sem regredir contratos de RLS.
select is(
    (
        select count(*)::integer
          from pg_policies
         where schemaname = 'public'
           and policyname in (
               'assets_read',
               'pendencies_read',
               'pendency_contacts_read',
               'pendency_attempts_read',
               'registered_invoices_read',
               'school_programs_read',
               'schools_read',
               'verifications_read'
           )
           and coalesce(qual, '') ilike '%unnest(%'
           and coalesce(qual, '') ilike '%accessible_school_ids%'
           and coalesce(qual, '') not ilike '%can_access_school(%'
    ),
    8,
    'todas as 8 policies operacionais de leitura usam Hashed SubPlan com unnest(accessible_school_ids)'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009954', true);
select is(
    (
        select array[
            coalesce((select string_agg(s.id, ',' order by s.id) from public.schools s where s.id like 'OPT75-%'), ''),
            coalesce((select string_agg(distinct p.school_id, ',' order by p.school_id) from public.pendencies p where p.school_id like 'OPT75-%'), '')
        ]
    ),
    array['OPT75-CRE4-A,OPT75-CRE4-B', 'OPT75-CRE4-A']::text[],
    'RLS via Hashed SubPlan preserva visibilidade patrimonial da CRE inteira em schools e restrição a escolas com bem em pendencies'
);

select * from finish();
rollback;
