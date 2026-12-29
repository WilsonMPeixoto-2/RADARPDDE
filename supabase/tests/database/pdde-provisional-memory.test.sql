begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path=extensions,public,pg_catalog;
select plan(13);
insert into auth.users(id,email) values ('00000000-0000-0000-0000-000000000987','memory-provisional@example.test');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000987',true);
insert into public.competences(id,label,exercise,bonus_deadline) values ('2028-09','Setembro de 2028',2028,'2028-10-15');
insert into public.schools(id,designation,denomination,cre,initial_competence,inep,cnpj,sici)
values ('04.99.987','04.99.987','Escola Teste Memória','4ª CRE','2028-09','33008987','90.008.987/0001-31','SICI-MEMORY-987');
insert into public.quality_provisional_movements(id,school_id,competence_id,amount,description)
values ('00000000-0000-0000-0000-000000000987','04.99.987','2028-09',200,'antes');
select is((select count(*) from public.audit_events where table_name='quality_provisional_movements' and record_id='00000000-0000-0000-0000-000000000987' and action='INSERT'),1::bigint,'inclusão real auditada');
select is((select count(*) from radar_private.pdde_provisional_memory_baseline where record_id='00000000-0000-0000-0000-000000000987'),0::bigint,'nova inclusão não fabrica marco');
update public.quality_provisional_movements set description='depois',amount=250 where id='00000000-0000-0000-0000-000000000987';
select is((select new_record->>'description' from public.audit_events where record_id='00000000-0000-0000-0000-000000000987' and table_name='quality_provisional_movements' and action='UPDATE'),'depois','atualização preserva conteúdo');
select is((select old_record->>'amount' from public.audit_events where record_id='00000000-0000-0000-0000-000000000987' and table_name='quality_provisional_movements' and action='UPDATE'),'200.00','valor anterior preservado');
select is((select new_record->>'row_version' from public.audit_events where record_id='00000000-0000-0000-0000-000000000987' and table_name='quality_provisional_movements' and action='UPDATE'),'2','versão posterior preservada');
delete from public.quality_provisional_movements where id='00000000-0000-0000-0000-000000000987';
select is((select action from radar_private.pdde_provisional_memory_history where record_id='00000000-0000-0000-0000-000000000987' order by occurred_at desc,id desc nulls last limit 1),'DELETE','exclusão não elimina histórico');
select is((select count(*) from radar_private.pdde_provisional_memory_history where record_id='00000000-0000-0000-0000-000000000987'),3::bigint,'três eventos preservados');
-- Simula uma linha observada na instalação, sem gerar evento INSERT.
insert into radar_private.pdde_provisional_memory_baseline values
('00000000-0000-0000-0000-000000000988','2028-09-30T12:00:00Z',
 jsonb_build_object('id','00000000-0000-0000-0000-000000000988','school_id','04.99.987','competence_id','2028-09','row_version',9));
select is((select action from radar_private.pdde_provisional_memory_history where record_id='00000000-0000-0000-0000-000000000988'),'OBSERVACAO_INICIAL','baseline distinto de inserção');
select is((select count(*) from radar_private.pdde_provisional_memory_history where record_id='00000000-0000-0000-0000-000000000988' and occurred_at<'2028-09-30T12:00:00Z'),0::bigint,'não inventa histórico anterior');
select ok(not has_table_privilege('authenticated','radar_private.pdde_provisional_memory_baseline','select'),'baseline sem exposição ao cliente');
select ok(not has_table_privilege('authenticated','radar_private.pdde_provisional_memory_history','select'),'histórico privado sem exposição ao cliente');
select ok(not has_table_privilege('service_role','radar_private.pdde_provisional_memory_baseline','select'),'baseline sem exposição ao serviço API');
select ok(not has_table_privilege('service_role','radar_private.pdde_provisional_memory_history','select'),'histórico sem exposição ao serviço API');
select * from finish();
rollback;
