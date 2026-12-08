-- Observational counterexample, not an acceptance test for future permissions.
-- Run only in the mission's empty disposable database with synthetic fixtures.
-- The transaction is always rolled back; no hosted institutional row is used.
begin;
set local role postgres;
do $$ begin
 if current_database() <> 'radar_integrity'
    or exists(select 1 from public.schools)
    or exists(select 1 from public.registered_invoices) then
   raise exception 'EMPTY_DISPOSABLE_DATABASE_REQUIRED';
 end if;
end $$;
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-000000000410','direct-table-scope@example.test');
insert into public.user_profiles(user_id,profile_id) values
 ('00000000-0000-0000-0000-000000000410','federal_assistant');
insert into public.competences(id,label,exercise) values ('2038-01','Janeiro 2038',2038);
insert into public.programs(id,name) values ('DIRECT_SCOPE','Programa sintético');
insert into public.schools(id,designation,denomination,cre,initial_competence,inep,cnpj,sici)
 values ('04.99.410','04.99.410','Escola sintética de escopo','4ª CRE','2038-01',
 '33999410','90.041.000/0001-01','DIRECT-410');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000410',true);
set local role authenticated;
insert into public.registered_invoices
 (id,school_id,competence_id,program_id,description,expense_type,invoice_number,amount,payload)
 values ('direct-scope-create','04.99.410','2038-01','DIRECT_SCOPE','Sintética','permanente','SYNTHETIC-410-A',100,'{}'),
 ('direct-scope-update','04.99.410','2038-01','DIRECT_SCOPE','Sintética','consumo','SYNTHETIC-410-B',100,'{}');
update public.registered_invoices set expense_type='permanente' where id='direct-scope-update';
select jsonb_build_object(
 'role',current_user,
 'insertPrivilege',has_table_privilege(current_user,'public.registered_invoices','INSERT'),
 'updatePrivilege',has_table_privilege(current_user,'public.registered_invoices','UPDATE'),
 'rowSecurityEnabled',(select relrowsecurity from pg_class where oid='public.registered_invoices'::regclass),
 'syntheticDirectInsertPersisted',(select linked_asset_id is null and expense_type='permanente'
  from public.registered_invoices where id='direct-scope-create'),
 'syntheticDirectUpdatePersisted',(select linked_asset_id is null and expense_type='permanente'
  from public.registered_invoices where id='direct-scope-update'));
rollback;
