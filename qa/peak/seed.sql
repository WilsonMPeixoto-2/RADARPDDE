-- Apenas no Postgres descartável, com a variável psql local fornecida pelo job.
\if :{?radar_local_qa}
\else
\quit
\endif
begin;
set local radar.disposable_benchmark = 'on';
set local statement_timeout = '90s';
-- Derivada da fixture operacional do repositório. Os únicos dados de calibração são totais.
do $guard$
begin
    if current_setting('radar.disposable_benchmark', true) is distinct from 'on' then
        raise exception 'DISPOSABLE_BENCHMARK_REQUIRED';
    end if;
    if exists(select 1 from public.verifications) or exists(select 1 from public.registered_invoices)
        or exists(select 1 from public.pendencies) or exists(select 1 from public.assets)
        or exists(select 1 from public.pendency_attempts) or exists(select 1 from public.pendency_contacts) then
        raise exception 'BENCHMARK_REQUIRES_EMPTY_OPERATIONAL_TABLES: reset o ambiente descartável';
    end if;
end;
$guard$;

-- A carga é preparação de fixture, não uma jornada Realtime. Evita gerar quase duas
-- mil mensagens durante o seed. O rollback externo restaura todos os triggers.

do $triggers$
declare r record;
begin
    for r in select t.tgname, c.relname from pg_trigger t
        join pg_class c on c.oid = t.tgrelid
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and t.tgname in (
            'verifications_operational_invalidation', 'registered_invoices_operational_invalidation',
            'pendencies_operational_invalidation', 'pendency_attempts_operational_invalidation',
            'pendency_contacts_operational_invalidation', 'assets_operational_invalidation'
        ) loop
        execute format('alter table public.%I disable trigger %I', r.relname, r.tgname);
    end loop;
end;
$triggers$;

insert into public.competences (id, label, exercise, starts_on, ends_on)
select
    format('2026-%s', lpad(month_no::text, 2, '0')),
    format('Competência sintética %s/2026', lpad(month_no::text, 2, '0')),
    2026,
    make_date(2026, month_no, 1),
    (make_date(2026, month_no, 1) + interval '1 month - 1 day')::date
from generate_series(1, 12) as month_no
on conflict (id) do nothing;

insert into public.programs (id, name, description)
values
    ('PERF-P2', 'Programa Sintético 2', 'Fixture de volume operacional.'),
    ('PERF-P3', 'Programa Sintético 3', 'Fixture de volume operacional.')
on conflict (id) do nothing;

insert into public.schools (
    id, designation, denomination, inep, cnpj, sici, cre, ra,
    controller_id, initial_competence, inventory_process
)
select
    format('PERF-ESC-%s', lpad(n::text, 3, '0')),
    format('04.90.%s', lpad(n::text, 3, '0')),
    format('Unidade Sintética %s', lpad(n::text, 3, '0')),
    format('PERFINEP%s', lpad(n::text, 5, '0')),
    format('PERFCNPJ%s', lpad(n::text, 5, '0')),
    format('PERFSICI%s', lpad(n::text, 5, '0')),
    '4ª CRE',
    format('P%s', lpad(n::text, 3, '0')),
    'controller-local',
    '2026-01',
    format('PERF-PROC-%s', lpad(n::text, 3, '0'))
from generate_series(1, 161) as n
on conflict (id) do nothing;

create temporary table perf_school_order on commit drop as
select id, row_number() over (order by id)::integer as rn
from public.schools
where id in ('ESC-LOCAL', 'ESC-OTHER') or id like 'PERF-ESC-%';

-- 163 vínculos BASIC + 163 P2 + 108 P3 = 434 vínculos.
insert into public.school_programs (id, school_id, program_id, active, starts_on)
select format('PERF-SP-BASIC-%s', s.rn), s.id, 'BASIC', true, '2026-01-01'::date
from perf_school_order s
where not exists (
    select 1 from public.school_programs sp
    where sp.school_id = s.id and sp.program_id = 'BASIC'
)
on conflict (school_id, program_id) do nothing;

insert into public.school_programs (id, school_id, program_id, active, starts_on)
select format('PERF-SP-P2-%s', s.rn), s.id, 'PERF-P2', true, '2026-01-01'::date
from perf_school_order s
on conflict (school_id, program_id) do nothing;

insert into public.school_programs (id, school_id, program_id, active, starts_on)
select format('PERF-SP-P3-%s', s.rn), s.id, 'PERF-P3', true, '2026-01-01'::date
from perf_school_order s
where s.rn <= 108
on conflict (school_id, program_id) do nothing;


create temporary table shape(competence_id text primary key, row_count int, nf int, pend int,
    active_n int, waiting_n int, canceled_n int, contexts int, assets_n int, linked_active int,
    nov_verifications int, nov_invoices int) on commit drop;
insert into shape values
    ('2026-01',204,17,50,18,0,5,16,1,1,17,10),
    ('2026-02',198,15,43,17,1,1,15,1,0,15,6),
    ('2026-03',198,14,45,19,0,1,16,0,0,16,6),
    ('2026-04',199,15,43,17,0,1,15,0,0,15,6),
    ('2026-05',189,14,45,16,0,3,12,1,1,12,6),
    ('2026-06',189,32,64,30,3,2,23,0,0,23,13),
    ('2026-07',195,38,70,31,1,7,27,0,0,27,15),
    ('2026-08',326,139,167,89,6,18,54,20,20,65,97),
    ('2026-09',369,355,409,292,10,19,133,55,55,152,272),
    ('2026-10',426,539,452,358,1,33,149,115,115,185,459),
    ('2026-11',434,255,415,325,6,1,158,55,55,434,255),
    ('2026-12',1,1,1,1,0,0,1,0,0,1,1);

insert into public.verifications (
    id, school_id, competence_id, program_id,
    bonification, analysis, bonus_result, payload
)
select
    format('PERF-V-%s-%s', replace(t.competence_id, '-', ''), lpad(n::text, 3, '0')),
    s.id,
    t.competence_id,
    case when n <= 163 then 'BASIC' when n <= 326 then 'PERF-P2' else 'PERF-P3' end,
    jsonb_build_object('extCC','Sim','planejamento','Sim','pesquisaPrecos','Sim'),
    jsonb_build_object('status','Não analisado','source','synthetic'),
    'nao-lancada',
    jsonb_build_object('synthetic', true, 'padding', repeat('v', 185))
from shape t
cross join lateral generate_series(1, t.row_count) as n
join perf_school_order s on s.rn = ((n - 1) % 163) + 1
on conflict (id) do nothing;

create temporary table perf_verification_order on commit drop as
select
    v.id,
    v.school_id,
    v.competence_id,
    v.program_id,
    row_number() over (partition by v.competence_id order by v.id)::integer as competence_rn
from public.verifications v
where v.id like 'PERF-V-%';



-- Distribuir contextos vinculados a pendências e bens antes de completar as NFs livres.
create temporary table invoices_to_seed on commit drop as
select v.*, n, case when n<=t.linked_active or
  (n>t.nov_invoices and n<=t.nov_invoices + t.assets_n-t.linked_active)
  then 'PERF-B-'||t.competence_id||'-'||n end as asset_id,
  n <= t.linked_active as open_asset
from shape t cross join lateral generate_series(1,t.nf) n
join perf_verification_order v on v.competence_id=t.competence_id
 and v.competence_rn=case when n<=t.nov_invoices
 then 1+((n-1+t.contexts)%t.nov_verifications)
 else t.nov_verifications+1+((n-t.nov_invoices-1)%greatest(t.row_count-t.nov_verifications,1)) end;

insert into public.assets(id,school_id,competence_id,description,expense_type,invoice_number,amount,status,inventory_process,notes,payload)
select asset_id,school_id,competence_id,format('Bem sintético %s',n),'permanente',
  format('PERF-NF-%s-%s', replace(competence_id,'-',''),lpad(n::text,3,'0')),
  100+n,case when open_asset then 'Encaminhada' else 'Inventariada' end,
  'PERF-PROC-'||asset_id,repeat('nota ',35),jsonb_build_object('synthetic',true,'padding',repeat('b',330))
from invoices_to_seed where asset_id is not null;
insert into public.registered_invoices (
    id, school_id, competence_id, program_id, verification_id,
    description, expense_type, invoice_number, amount, source_context_key,
    registered_at, linked_asset_id, payload
)
select
    format('PERF-I-%s-%s', replace(v.competence_id, '-', ''), lpad(n::text, 3, '0')),
    v.school_id,
    v.competence_id,
    v.program_id,
    v.id,
    format('Despesa sintética %s/%s', v.competence_id, n),
    case when asset_id is null then 'consumo' else 'permanente' end,
    format('PERF-NF-%s-%s', replace(v.competence_id, '-', ''), lpad(n::text, 3, '0')),
    (100 + n)::numeric(14,2),
    format('%s|%s|%s', v.school_id, v.competence_id, v.program_id),
    now() - ((600 - n) || ' minutes')::interval, asset_id,
    jsonb_build_object('synthetic', true, 'padding', repeat('i', 370))
from invoices_to_seed v;

create temporary table perf_pendency_rows on commit drop as
select t.*, n, case when n<=active_n-waiting_n then 'Aberta'
  when n<=active_n then 'Aguardando reanálise' when n<=pend-canceled_n then 'Resolvida'
  else 'Cancelada' end as status from shape t cross join lateral generate_series(1,t.pend) n;

insert into public.pendencies (
    id, school_id, competence_origin, program_id, document_key, status,
    responsible_area, next_actor, reason, notes, opened_at,
    resolved_at, canceled_at, payload
)
select
    format('PERF-P-%s-%s', replace(r.competence_id, '-', ''), lpad(r.n::text, 3, '0')),
    ctx.school_id,
    r.competence_id,
    ctx.program_id,
    (array['extCC','planejamento','pesquisaPrecos'])[1+(((r.n-1)/r.contexts)%3)],
    r.status,
    'Unidade Escolar',
    case when r.status in ('Aberta','Aguardando reanálise') then 'Controlador' else '' end,
    'Pendência sintética para ensaio de volume operacional.',
    repeat('n', 120),
    now() - ((r.n + 30) || ' days')::interval,
    case when r.status = 'Resolvida' then now() - interval '1 day' end,
    case when r.status = 'Cancelada' then now() - interval '1 day' end,
    jsonb_build_object('synthetic', true, 'padding', repeat('p', 1190))
from perf_pendency_rows r
join perf_verification_order ctx on ctx.competence_id=r.competence_id
  and ctx.competence_rn=1+((r.n-1)%r.contexts);

create temporary table perf_selected_pendencies on commit drop as
select *, row_number() over (order by id)::integer as rn
from public.pendencies
where id like 'PERF-P-%'
  and (competence_origin = '2026-11' or status in ('Aberta','Aguardando reanálise'));

create temporary table perf_nonselected_pendencies on commit drop as
select *, row_number() over (order by id)::integer as rn
from public.pendencies
where id like 'PERF-P-%'
  and competence_origin <> '2026-11'
  and status in ('Resolvida','Cancelada');

insert into public.pendency_attempts (
    id, pendency_id, attempt_number, submitted_at, available_at,
    result, observation, drive_url, errors, payload
)
select
    format('PERF-A-S-%s', lpad(n::text,3,'0')),
    p.id,
    1,
    now() - interval '2 days',
    now() - interval '3 days',
    null,
    repeat('o', 160),
    'https://example.invalid/synthetic',
    '[]'::jsonb,
    jsonb_build_object('synthetic', true, 'padding', repeat('a', 560))
from generate_series(1,189) n
join perf_selected_pendencies p on p.rn = n
on conflict (id) do nothing;

insert into public.pendency_attempts (
    id, pendency_id, attempt_number, submitted_at, available_at,
    result, observation, drive_url, errors, payload
)
select
    format('PERF-A-H-%s', lpad(n::text,3,'0')),
    p.id,
    1,
    now() - interval '15 days',
    now() - interval '16 days',
    'correto',
    repeat('o', 160),
    'https://example.invalid/synthetic-history',
    '[]'::jsonb,
    jsonb_build_object('synthetic', true, 'padding', repeat('a', 560))
from generate_series(1,400) n
join perf_nonselected_pendencies p on p.rn = n
on conflict (id) do nothing;

insert into public.pendency_contacts (
    id, school_id, pendency_id, contact_type, contact_date,
    description, official_charge, payload
)
select
    format('PERF-C-S-%s', lpad(n::text,3,'0')),
    p.school_id,
    p.id,
    'e-mail',
    current_date - n,
    repeat('Contato sintético. ', 18),
    false,
    jsonb_build_object('synthetic', true, 'padding', repeat('c', 1480))
from generate_series(1,1) n
join perf_selected_pendencies p on p.rn = n
on conflict (id) do nothing;

insert into public.pendency_contacts (
    id, school_id, pendency_id, contact_type, contact_date,
    description, official_charge, payload
)
select
    format('PERF-C-H-%s', lpad(n::text,3,'0')),
    p.school_id,
    p.id,
    'e-mail',
    current_date - (n % 30),
    repeat('Contato sintético histórico. ', 16),
    false,
    jsonb_build_object('synthetic', true, 'padding', repeat('c', 1480))
from generate_series(1,138) n
join perf_nonselected_pendencies p on p.rn = ((n - 1) % 138) + 1
on conflict (id) do nothing;


alter table public.verifications enable trigger verifications_operational_invalidation;
alter table public.registered_invoices enable trigger registered_invoices_operational_invalidation;
alter table public.pendencies enable trigger pendencies_operational_invalidation;
alter table public.pendency_attempts enable trigger pendency_attempts_operational_invalidation;
alter table public.pendency_contacts enable trigger pendency_contacts_operational_invalidation;
alter table public.assets enable trigger assets_operational_invalidation;
do $verify$
declare ctx jsonb; n int[];
begin
  n:=array[(select count(*)::int from public.schools),
    (select count(*)::int from public.school_programs),
    (select count(*)::int from public.verifications),
    (select count(*)::int from public.registered_invoices),
    (select count(*)::int from public.pendencies),
    (select count(*)::int from public.pendency_attempts),
    (select count(*)::int from public.pendency_contacts),
    (select count(*)::int from public.assets)];
  if n is distinct from array[163,434,2928,1434,1804,589,139,248] then raise exception 'shape mismatch %',n; end if;
  ctx := public.read_operational_context('2026-11', array[]::text[]);
  n:=array[jsonb_array_length(ctx->'entities'->'verifications'),
    jsonb_array_length(ctx->'entities'->'registeredInvoices'),
    jsonb_array_length(ctx->'entities'->'pendencies'),
    jsonb_array_length(ctx->'entities'->'pendencyAttempts'),
    jsonb_array_length(ctx->'entities'->'pendencyContacts'),
    jsonb_array_length(ctx->'entities'->'assets')];
  raise notice 'November fixture before session contexts % bytes %',n,octet_length(ctx::text);
  if n is distinct from array[962,1146,1303,189,1,247] then raise exception 'November context mismatch %',n; end if;
end
$verify$;
commit;
analyze;
alter role authenticated set statement_timeout = '8s';
alter role authenticated set work_mem = '2184kB';
notify pgrst,'reload config';
create extension if not exists pg_stat_statements;

-- Sonda descartável, invoker. Mostra apenas limites efetivos neste servidor local.
alter role authenticator set work_mem = '2184kB';
create function public.qa_peak_limits() returns jsonb language sql stable security invoker as $$
select jsonb_build_object('role',current_user,'budget',current_setting('statement_timeout'),
  'mem',current_setting('work_mem'), 'limit_ms', (select setting::int from pg_settings where name='statement_timeout'))
$$;
revoke execute on function public.qa_peak_limits() from public,anon;
grant execute on function public.qa_peak_limits() to authenticated;
notify pgrst,'reload schema';
