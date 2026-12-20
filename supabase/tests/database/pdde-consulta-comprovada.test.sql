-- Somente no banco descartável de testes. Nenhuma escola real.
begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public, pg_catalog;

select plan(23);
select ok((select relrowsecurity from pg_class where oid='radar_private.pdde_consulta_recibos'::regclass),
    'registro privado com RLS');
select ok(not exists (
    select from unnest(array['anon','authenticated','service_role']) as a(papel)
    where has_table_privilege(papel,'radar_private.pdde_consulta_recibos','SELECT,INSERT,UPDATE,DELETE')
       or has_function_privilege(papel,'radar_private.pdde_consultar(text,text[],text,uuid,text)','EXECUTE')),
    'nenhum papel da API pode consultar ou fabricar comprovantes');
select ok((select not prosecdef from pg_proc where oid=
    'radar_private.pdde_consultar(text,text[],text,uuid,text)'::regprocedure), 'sem elevação de privilégios');

insert into public.competences (id,label,exercise,bonus_deadline)
    values ('2026-11','Novembro de 2026',2026,'2026-12-15') on conflict (id) do nothing;
insert into public.programs (id,name) values ('PROVA_RI','Programa de teste');
insert into public.schools (id,designation,denomination,cre,initial_competence,inep,cnpj,sici,email,active) values
    ('04.99.961','04.99.961','Teste A','4ª CRE','2026-11','33999961','99.999.961/0001-61','SICI-RI-961','a@example.invalid',true),
    ('04.99.962','04.99.962','Teste B','4ª CRE','2026-11','33999962','99.999.962/0001-62','SICI-RI-962','b@example.invalid',true);
insert into public.verifications (id,school_id,competence_id,program_id,bonification,analysis,payload)
    select 'vf-'||id,id,'2026-11','PROVA_RI','{}','{}','{}' from public.schools where id in ('04.99.961','04.99.962');
insert into public.pendencies (id,school_id,competence_origin,program_id,document_key,status,responsible_area,
    next_actor,reason,notes,payload)
    select 'pd-'||id,id,'2026-11','PROVA_RI','extCC','Aberta','Escola','Escola','Ausência','Incluir extrato.',
        '{"observacao":"Incluir extrato.","competenciaOrigem":"2026-11","status":"Aberta","proximoAtor":"Escola"}'
    from public.schools where id in ('04.99.961','04.99.962');

create temp table esc as select array['04.99.961','04.99.962']::text[] ids;
select ok((select bool_and(comprovante is null and revisao is null and ocorrencias is null)
    from radar_private.pdde_consultar('2026-11',(select ids from esc),'resumo')), 'resumo não libera minuta');
select is((select controle from radar_private.pdde_consultar('2026-11',(select ids from esc),'minuta')),
    'exige_comprovante_da_ficha', 'exige recibo do servidor');
select is((select controle from radar_private.pdde_consultar('2026-11',array['04.99.961','04.99.961'],'ficha')),
    'verificar_escopo_ou_acesso','escopo duplicado não passa');
create temp table inicial as select * from radar_private.pdde_consultar('2026-11',(select ids from esc),'ficha');
select ok((select count(*)=2 and count(distinct comprovante)=1 and bool_and(ocorrencias->0->>'pedido' is null)
    from inicial),'uma ficha para o conjunto sem liberar pedidos');
select is((select controle from radar_private.pdde_consultar('2026-11',array['04.99.961'],'minuta',
    (select comprovante from inicial limit 1))), 'comprovante_incompativel', 'escopo diferente recusado');
create temp table primeira as select * from radar_private.pdde_consultar('2026-11',array['04.99.962','04.99.961'],
    'minuta',(select comprovante from inicial limit 1));
select is((select count(*) from primeira where ocorrencias->0->>'pedido'='Incluir extrato.'),
    2::bigint, 'duas escolas com solicitação, em qualquer ordem');
select ok((select bool_and(modo='minuta' and controle='ok' and origem=(select comprovante from inicial limit 1))
    from radar_private.pdde_consultar('2026-11',(select ids from esc),'conferir',(select comprovante from primeira limit 1))),
    'outra consulta pode revalidar o comprovante de uso e identificar a ficha');
select is((select controle from radar_private.pdde_consultar('2026-11',(select ids from esc),'relatorio',
    (select comprovante from primeira limit 1))), 'comprovante_incompativel', 'recibo de uso não substitui a ficha');

-- O novo envio ainda não atesta regularização e já suspende a cobrança.
update public.pendencies set status='Aguardando reanálise',next_actor='Controlador',responsible_area='Controlador',
    payload=payload||'{"status":"Aguardando reanálise","proximoAtor":"Controlador"}'::jsonb,
    row_version=row_version+1 where id='pd-04.99.961';
select ok((select count(*)=3 and bool_and(controle='desatualizada' and revisao is null and ocorrencias is null)
    from unnest(array['minuta','relatorio','preparar_alteracao']) as a(uso)
    cross join lateral radar_private.pdde_consultar('2026-11',(select ids from esc),uso,
        (select comprovante from inicial limit 1)) q),'nenhum uso passa com a ficha antiga');
select is((select controle from radar_private.pdde_consultar('2026-11',(select ids from esc),'conferir',
    (select comprovante from primeira limit 1))), 'desatualizada', 'minuta anterior perdeu validade');
create temp table espera as select * from radar_private.pdde_consultar('2026-11',(select ids from esc),'ficha');
select ok((select cobertura->>'reanalise'='1' and ocorrencias='[]'::jsonb from
    radar_private.pdde_consultar('2026-11',(select ids from esc),'minuta',(select comprovante from espera limit 1))
    where escola='04.99.961'),'aguardando reanálise sem cobrança');
update public.pendencies set status='Resolvida',next_actor='',responsible_area='',
    payload=payload||'{"status":"Resolvida","proximoAtor":""}'::jsonb,row_version=row_version+1 where id='pd-04.99.961';
create temp table nova as select * from radar_private.pdde_consultar('2026-11',(select ids from esc),'ficha');
select is((select controle from radar_private.pdde_consultar('2026-11',(select ids from esc),'minuta',
    (select comprovante from espera limit 1))),'desatualizada','resolução retroativa invalida a reanálise anterior');
select is((select string_agg(escola,',') from radar_private.pdde_consultar('2026-11',(select ids from esc),'minuta',
    (select comprovante from nova limit 1)) where jsonb_array_length(ocorrencias)>0),
    '04.99.962','apenas a segunda unidade permanece na minuta');
update public.pendencies set status='Aberta',next_actor='Escola',responsible_area='Escola',
    payload=payload||'{"status":"Aberta","proximoAtor":"Escola"}'::jsonb,row_version=row_version+1 where id='pd-04.99.961';
select is((select controle from radar_private.pdde_consultar('2026-11',(select ids from esc),'minuta',
    (select comprovante from inicial limit 1))),'desatualizada','reabertura não ressuscita comprovante antigo');
select is((select ocorrencias->0->>'id' from radar_private.pdde_consultar('2026-11',array['04.99.961'],'ficha')),
    'pd-04.99.961','reabertura mantém o ID original');
create temp table retomada as select * from radar_private.pdde_consultar('2026-11',(select ids from esc),'ficha');
insert into public.school_programs (id,school_id,program_id,active,starts_on)
    values ('sp-prova-ri','04.99.961','PROVA_RI',true,'2026-11-01');
select is((select controle from radar_private.pdde_consultar('2026-11',(select ids from esc),'conferir',
    (select comprovante from retomada limit 1))),'desatualizada','vínculo aplicável altera a revisão do conjunto');
create temp table vinculada as select * from radar_private.pdde_consultar('2026-11',array['04.99.961'],'ficha');
select is((select contexto->'vinculos'->0->>'program_id' from vinculada),
    'PROVA_RI','a ficha mostra os vínculos do mês');
set local timezone = 'America/Sao_Paulo';
set local datestyle = 'SQL, DMY';
select is((select controle from radar_private.pdde_consultar('2026-11',array['04.99.961'],'relatorio',
    (select comprovante from vinculada))), 'ok','o fuso e o formato local não invalidam a leitura de outra conta');
update public.pendencies set notes='Ajuste interno da equipe.',row_version=row_version+1 where id='pd-04.99.961';
create temp table divergencia as select * from radar_private.pdde_consultar('2026-11',array['04.99.961'],'ficha');
select ok((select controle='revisao_pendente' and ocorrencias is null and contexto is null from
    radar_private.pdde_consultar('2026-11',array['04.99.961'],'minuta',(select comprovante from divergencia))),
    'ficha e texto divergentes impedem cobrança');
select is((select controle from radar_private.pdde_consultar('2026-11',array['04.99.961'],'conferir',
    (select id from radar_private.pdde_consulta_recibos where origem=(select comprovante from divergencia)))),
    'comprovante_incompativel','um comprovante de bloqueio nunca valida uma entrega');
select * from finish();
rollback;
