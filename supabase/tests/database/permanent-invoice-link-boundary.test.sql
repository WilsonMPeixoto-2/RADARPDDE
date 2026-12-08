begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public, pg_catalog;

select plan(25);

-- Synthetic records only. Historical orphans are represented explicitly so a
-- prevention guard cannot silently become a legacy backfill or a blanket lock.
insert into auth.users (id,email) values
 ('00000000-0000-0000-0000-000000000208','permanent-boundary@example.test');
insert into public.user_profiles (user_id,profile_id) values
 ('00000000-0000-0000-0000-000000000208','federal_assistant');
insert into public.competences (id,label,exercise,bonus_deadline) values
 ('2029-01','Janeiro 2029',2029,'2029-02-15');
insert into public.programs (id,name) values ('LINK_BOUNDARY','Programa sintético');
insert into public.schools (id,designation,denomination,cre,initial_competence,inep,cnpj,sici)
 values ('04.99.208','04.99.208','Escola sintética do vínculo','4ª CRE','2029-01',
 '33009208','90.009.208/0001-12','SICI-LINK-208');
insert into public.registered_invoices
 (id,school_id,competence_id,program_id,description,expense_type,invoice_number,amount,payload)
 values ('legacy-orphan-208','04.99.208','2029-01','LINK_BOUNDARY','Registro legado sintético',
 'permanente','LEGACY-208',100,'{}');

create function pg_temp.invoice_input(p_id text,p_type text,p_link text default null)
returns jsonb language sql as $$
 select jsonb_build_object('id',p_id,'school_id','04.99.208','competence_id','2029-01',
  'program_id','LINK_BOUNDARY','source_context_key','2029-01_LINK_BOUNDARY',
  'description','Item sintético','expense_type',p_type,'invoice_number',p_id,
  'amount',100,'linked_asset_id',p_link,'payload',jsonb_build_object('tipo',p_type,'bemId',p_link))
$$;
create function pg_temp.asset_input(p_id text,p_invoice_number text)
returns jsonb language sql as $$
 select jsonb_build_object('id',p_id,'school_id','04.99.208','competence_id','2029-01',
  'description','Bem sintético','expense_type','permanente','invoice_number',p_invoice_number,
  'amount',100,'status','Não encaminhada')
$$;

grant execute on function pg_temp.invoice_input(text,text,text) to authenticated;
grant execute on function pg_temp.asset_input(text,text) to authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000208',true);
set local role authenticated;

select throws_like($$
 select public.save_invoice_with_effects(
  p_invoice=>pg_temp.invoice_input('missing-v1-208','permanente') ||
   jsonb_build_object('verification_id','04.99.208::2029-01::LINK_BOUNDARY'),
  p_verification_patch=>jsonb_build_object('id','04.99.208::2029-01::LINK_BOUNDARY',
   'school_id','04.99.208','competence_id','2029-01','program_id','LINK_BOUNDARY'),
  p_administrative_log=>jsonb_build_object('id','missing-v1-log-208','action','Teste sintético'))
$$,'VALIDATION_ERROR: material permanente exige bem vinculado%',
 'v1 rejects a new permanent invoice without its asset');
select is((select count(*)::integer from public.registered_invoices where id='missing-v1-208'),0,
 'rejected v1 does not persist the invoice');
select is((select count(*)::integer from public.verifications where id='04.99.208::2029-01::LINK_BOUNDARY'),0,
 'rejection also rolls back a monthly context created earlier in the same RPC');
select is((select count(*)::integer from public.administrative_logs where id='missing-v1-log-208'),0,
 'rejection leaves no false administrative log');

select throws_like($$
 select public.save_invoice_with_effects_v2('00000000-0000-0000-0000-000000000209',
  pg_temp.invoice_input('missing-v2-208','permanente'))
$$,'VALIDATION_ERROR: material permanente exige bem vinculado%',
 'v2 cannot bypass the same transactional boundary');
select is((select count(*)::integer from public.registered_invoices where id='missing-v2-208'),0,
 'rejected v2 does not persist the invoice');
set local role postgres;
select is((select count(*)::integer from radar_private.invoice_operation_idempotency
 where operation_key='00000000-0000-0000-0000-000000000209'),0,
 'rejected v2 rolls back its idempotency receipt');
set local role authenticated;

select lives_ok($$select public.save_invoice_with_effects(
 pg_temp.invoice_input('consumption-208','consumo'))$$,'consumption can be created without an asset');
select throws_like($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.invoice_input('consumption-208','permanente'),p_expected_invoice_version=>1)$$,
 'VALIDATION_ERROR: material permanente exige bem vinculado%',
 'classification cannot become permanent without the corresponding asset');
select is((select expense_type from public.registered_invoices where id='consumption-208'),'consumo',
 'rejected classification preserves the prior expense');

select lives_ok($$select public.save_invoice_with_effects(
 pg_temp.invoice_input('linked-208','permanente'),pg_temp.asset_input('asset-208','linked-208'))$$,
 'the legitimate atomic permanent creation remains available');
select is((select linked_asset_id from public.registered_invoices where id='linked-208'),'asset-208',
 'legitimate permanent invoice is linked');
select throws_like($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.invoice_input('linked-208','permanente'),p_expected_invoice_version=>1)$$,
 'VALIDATION_ERROR: material permanente exige bem vinculado%',
 'omitting the link cannot unlink a permanent invoice or delete its asset');
select is((select linked_asset_id from public.registered_invoices where id='linked-208'),'asset-208',
 'rejected unlink preserves the canonical link');
select is((select count(*)::integer from public.assets where id='asset-208'),1,
 'rejected unlink preserves the derived asset');

select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.invoice_input('linked-208','permanente','asset-208') ||
  jsonb_build_object('payload',jsonb_build_object('analiseDocumentoFiscal','Correto','bemId','asset-208')),
 p_expected_invoice_version=>1)$$,
 'technical analysis can preserve an existing link without rewriting the asset');
select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.invoice_input('linked-208','consumo'),
 p_expected_invoice_version=>2,p_expected_asset_version=>1)$$,
 'legitimate reclassification to consumption still removes the derived asset atomically');
select is((select count(*)::integer from public.assets where id='asset-208'),0,
 'legitimate reclassification removed its derived asset');
select is((select expense_type from public.registered_invoices where id='linked-208'),'consumo',
 'legitimate reclassification persisted the new type');

select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.invoice_input('legacy-orphan-208','permanente') ||
  jsonb_build_object('payload',jsonb_build_object('analiseDocumentoFiscal','Não analisado')),
 p_expected_invoice_version=>1)$$,
 'legacy orphan remains editable without fabricating an asset');
select is((select count(*)::integer from public.registered_invoices
 where id='legacy-orphan-208' and expense_type='permanente' and linked_asset_id is null),1,
 'legacy orphan remains visible to integrity monitoring until documented regularization');
select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.invoice_input('legacy-orphan-208','permanente'),
 p_asset=>pg_temp.asset_input('legacy-repaired-208','legacy-orphan-208'),p_expected_invoice_version=>2)$$,
 'documented legacy regularization can create and link the asset in the same RPC');
select is((select linked_asset_id from public.registered_invoices where id='legacy-orphan-208'),
 'legacy-repaired-208','legacy regularization preserves the invoice identity');

select lives_ok($$
 select public.save_invoice_with_effects_v2('00000000-0000-0000-0000-000000000210',
  pg_temp.invoice_input('idempotent-208','permanente'),pg_temp.asset_input('idempotent-asset-208','idempotent-208'));
 select public.save_invoice_with_effects_v2('00000000-0000-0000-0000-000000000210',
  pg_temp.invoice_input('idempotent-208','permanente'),pg_temp.asset_input('idempotent-asset-208','idempotent-208'));
$$,'a repeated legitimate v2 intention remains idempotent');
select is((select count(*)::integer from public.registered_invoices i join public.assets a
 on a.id=i.linked_asset_id where i.id='idempotent-208' and a.id='idempotent-asset-208'),1,
 'idempotent replay leaves exactly one linked invoice/asset pair');

reset role;
select * from finish();
rollback;
