begin;
set local role postgres;

create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public, pg_catalog;

select plan(12);

select ok(
    to_regprocedure('public.read_operational_context(text,text[])') is not null,
    'read_operational_context preserva assinatura canônica'
);

select is(
    (select prosecdef
       from pg_proc
      where oid = to_regprocedure('public.read_operational_context(text,text[])')),
    false,
    'read_operational_context permanece SECURITY INVOKER'
);

select is(
    (select provolatile::text
       from pg_proc
      where oid = to_regprocedure('public.read_operational_context(text,text[])')),
    's',
    'read_operational_context permanece STABLE'
);

select ok(
    (select proconfig @> array['search_path=pg_catalog, public', 'work_mem=8MB']
       from pg_proc
      where oid = to_regprocedure('public.read_operational_context(text,text[])')),
    'read_operational_context fixa search_path e work_mem=8MB apenas no escopo da função'
);

select ok(
    has_function_privilege('authenticated', 'public.read_operational_context(text,text[])', 'EXECUTE')
    and has_function_privilege('service_role', 'public.read_operational_context(text,text[])', 'EXECUTE')
    and not has_function_privilege('anon', 'public.read_operational_context(text,text[])', 'EXECUTE'),
    'grants de execução de read_operational_context preservados'
);

select ok(
    exists (
        select 1
        from pg_indexes
        where schemaname = 'public'
          and tablename = 'quality_provisional_movements'
          and indexname = 'quality_provisional_movements_competence_id_idx'
    ),
    'índice de cobertura quality_provisional_movements_competence_id_idx presente'
);

-- Paridade funcional com dependências históricas, múltiplos status e isolamento RLS.
insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000009911', 'opt-assistant@example.test'),
    ('00000000-0000-0000-0000-000000009912', 'opt-controller-other@example.test');

insert into public.controllers (id, name, email, user_id) values
    ('ctrl-opt-99', 'Controlador Otimização 99', 'opt-controller-other@example.test', '00000000-0000-0000-0000-000000009912');

insert into public.user_profiles (user_id, profile_id, controller_id, cre_scope) values
    ('00000000-0000-0000-0000-000000009911', 'federal_assistant', null, null),
    ('00000000-0000-0000-0000-000000009912', 'controller', 'ctrl-opt-99', '99ª CRE');

insert into public.competences (id, label, exercise, bonus_deadline) values
    ('2026-04', 'Abril de 2026', 2026, '2026-05-15'),
    ('2026-05', 'Maio de 2026', 2026, '2026-06-15')
on conflict (id) do nothing;

insert into public.programs (id, name) values
    ('OPT_BASIC', 'Programa Otimização')
on conflict (id) do nothing;

insert into public.schools (id, designation, denomination, cre, initial_competence, inep, cnpj, sici) values
    ('04.99.911', '04.99.911', 'Escola Otimização CRE4', '4ª CRE', '2026-04', '33999911', '99.999.911/0001-11', 'SICI-OPT-911'),
    ('99.99.912', '99.99.912', 'Escola Otimização CRE99', '99ª CRE', '2026-04', '33999912', '99.999.912/0001-12', 'SICI-OPT-912');

insert into public.verifications (id, school_id, competence_id, program_id, bonification, analysis, payload) values
    ('v-opt-apr', '04.99.911', '2026-04', 'OPT_BASIC', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb),
    ('v-opt-may', '04.99.911', '2026-05', 'OPT_BASIC', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb),
    ('v-opt-cre99', '99.99.912', '2026-05', 'OPT_BASIC', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb);

insert into public.assets (id, school_id, competence_id, description, expense_type, invoice_number, amount, status, payload) values
    ('asset-opt-active', '04.99.911', '2026-04', 'Impressora ativa', 'permanente', 'NF-OPT-1', 1500, 'Encaminhada', '{}'::jsonb),
    ('asset-opt-sibling', '04.99.911', '2026-04', 'Bem irmão inventariado', 'permanente', 'NF-OPT-2', 800, 'Inventariada', '{}'::jsonb);

insert into public.registered_invoices (
    id, school_id, competence_id, program_id, verification_id, source_context_key,
    linked_asset_id, description, expense_type, invoice_number, amount, payload
) values
    ('inv-opt-apr-1', '04.99.911', '2026-04', 'OPT_BASIC', 'v-opt-apr', '2026-04_OPT_BASIC',
        'asset-opt-active', 'NF ativa', 'permanente', 'NF-OPT-1', 1500, '{}'::jsonb),
    ('inv-opt-apr-2', '04.99.911', '2026-04', 'OPT_BASIC', 'v-opt-apr', '2026-04_OPT_BASIC',
        'asset-opt-sibling', 'NF irmã', 'permanente', 'NF-OPT-2', 800, '{}'::jsonb),
    ('inv-opt-may', '04.99.911', '2026-05', 'OPT_BASIC', 'v-opt-may', '2026-05_OPT_BASIC',
        null, 'NF mensal', 'consumo', 'NF-OPT-3', 100, '{}'::jsonb),
    ('inv-opt-cre99', '99.99.912', '2026-05', 'OPT_BASIC', 'v-opt-cre99', '2026-05_OPT_BASIC',
        null, 'NF outra CRE', 'consumo', 'NF-OPT-99', 90, '{}'::jsonb);

insert into public.pendencies (
    id, school_id, competence_origin, program_id, document_key, registered_invoice_id,
    status, responsible_area, next_actor, reason, notes, payload
) values
    ('pend-opt-open', '04.99.911', '2026-04', 'OPT_BASIC', 'notaFiscal', 'inv-opt-apr-1',
        'Aberta', 'GAD', 'Escola', 'Pendência ativa', '', '{}'::jsonb),
    ('pend-opt-canceled', '04.99.911', '2026-04', 'OPT_BASIC', 'notaFiscal', 'inv-opt-apr-2',
        'Cancelada', 'GAD', 'Escola', 'Pendência cancelada', '', '{}'::jsonb);

insert into public.pendency_attempts (id, pendency_id, attempt_number, observation, drive_url, errors, payload) values
    ('att-opt-open', 'pend-opt-open', 1, '', '', '[]'::jsonb, '{}'::jsonb),
    ('att-opt-canceled', 'pend-opt-canceled', 1, '', '', '[]'::jsonb, '{}'::jsonb);

insert into public.pendency_contacts (id, school_id, pendency_id, contact_type, contact_date, description, payload) values
    ('cnt-opt-open', '04.99.911', 'pend-opt-open', 'E-mail', '2026-04-20', 'Contato aberto', '{}'::jsonb);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009911', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

create temp table opt_result as
select public.read_operational_context('2026-05', array[]::text[]) as data;

select ok(
    exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'verifications') x where x->>'id' = 'v-opt-apr')
    and exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'verifications') x where x->>'id' = 'v-opt-may'),
    'inclui verificação mensal e verificação histórica dependente'
);

select ok(
    exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'registeredInvoices') x where x->>'id' = 'inv-opt-apr-1')
    and exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'registeredInvoices') x where x->>'id' = 'inv-opt-apr-2')
    and exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'registeredInvoices') x where x->>'id' = 'inv-opt-may'),
    'preserva NF mensal, NF de bem ativo e NF irmã do contexto dependente'
);

select ok(
    exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'assets') x where x->>'id' = 'asset-opt-active')
    and exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'assets') x where x->>'id' = 'asset-opt-sibling'),
    'preserva bem ativo e bem irmão ligado à NF dependente'
);

select ok(
    exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'pendencies') x where x->>'id' = 'pend-opt-open')
    and not exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'pendencies') x where x->>'id' = 'pend-opt-canceled')
    and exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'pendencyAttempts') x where x->>'id' = 'att-opt-open')
    and exists (select 1 from opt_result, jsonb_array_elements(data->'entities'->'pendencyContacts') x where x->>'id' = 'cnt-opt-open'),
    'sem histórico solicitado retorna apenas pendências ativas com tentativas e contatos'
);

select ok(
    exists (
        select 1
        from jsonb_array_elements(public.read_operational_context('2026-05', array['Cancelada']::text[])->'entities'->'pendencies') x
        where x->>'id' = 'pend-opt-canceled'
    ),
    'com p_history_statuses=[Cancelada] inclui pendência histórica cancelada'
);

-- Troca para controlador de outra CRE: RLS deve isolar integralmente CRE 4.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009912', true);

select ok(
    exists (
        select 1
        from jsonb_array_elements(public.read_operational_context('2026-05', array[]::text[])->'entities'->'registeredInvoices') x
        where x->>'id' = 'inv-opt-cre99'
    )
    and not exists (
        select 1
        from jsonb_array_elements(public.read_operational_context('2026-05', array[]::text[])->'entities'->'registeredInvoices') x
        where x->>'id' = 'inv-opt-may'
    ),
    'controlador de outra CRE recebe apenas sua própria CRE sob SECURITY INVOKER'
);

select * from finish();
rollback;
