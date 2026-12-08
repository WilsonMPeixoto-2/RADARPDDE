-- Real relational boundaries; all rows are synthetic and transaction-local.
begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public, pg_catalog;
select plan(40);

insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-000000000308','invoice-context@example.test');
insert into public.user_profiles(user_id,profile_id) values
 ('00000000-0000-0000-0000-000000000308','federal_assistant');
insert into public.competences(id,label,exercise) values
 ('2035-01','Janeiro 2035',2035),('2035-02','Fevereiro 2035',2035);
insert into public.programs(id,name) values ('CTX_P','Programa P'),('CTX_Q','Programa Q');
insert into public.schools(id,designation,denomination,cre,initial_competence,inep,cnpj,sici) values
 ('04.99.308','04.99.308','Escola contexto A','4ª CRE','2035-01','33999308','90.030.800/0001-01','CTX-A'),
 ('04.99.309','04.99.309','Escola contexto B','4ª CRE','2035-01','33999309','90.030.900/0001-01','CTX-B');
-- IDs need not be inferred from text: the actual relational columns govern.
insert into public.verifications(id,school_id,competence_id,program_id) values
 ('CTX-A-JAN-P','04.99.308','2035-01','CTX_P'),
 ('CTX-B-JAN-P','04.99.309','2035-01','CTX_P'),
 ('CTX-A-FEB-P','04.99.308','2035-02','CTX_P'),
 ('CTX-A-JAN-Q','04.99.308','2035-01','CTX_Q');
insert into public.assets(id,school_id,competence_id,description,expense_type,invoice_number,amount,status)
 values ('ctx-foreign-asset','04.99.309','2035-01','Bem sintético de outra escola','permanente',
         'ctx-foreign-link',100,'Não encaminhada');

create function pg_temp.context_invoice(p_id text,p_verification text default 'CTX-A-JAN-P',
 p_type text default 'consumo',p_link text default null)
returns jsonb language sql as $$
 select jsonb_build_object('id',p_id,'school_id','04.99.308','competence_id','2035-01',
  'program_id','CTX_P','verification_id',p_verification,'source_context_key','2035-01_CTX_P',
  'description','Despesa sintética','expense_type',p_type,'invoice_number',p_id,
  'amount',100,'linked_asset_id',p_link,'payload','{}'::jsonb)
$$;
create function pg_temp.context_asset(p_id text,p_invoice_number text,p_competence text default '2035-01')
returns jsonb language sql as $$
 select jsonb_build_object('id',p_id,'school_id','04.99.308','competence_id',p_competence,
  'description','Bem sintético','expense_type','permanente','invoice_number',p_invoice_number,
  'amount',100,'status','Não encaminhada')
$$;
grant execute on function pg_temp.context_invoice(text,text,text,text) to authenticated;
grant execute on function pg_temp.context_asset(text,text,text) to authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000308',true);
set local role authenticated;

select throws_like($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-wrong-school','CTX-B-JAN-P'))$$,
 'VALIDATION_ERROR: avaliação e despesa devem compartilhar escola, competência e programa%',
 'no-patch RPC rejects a verification from another school');
select is((select count(*)::integer from public.registered_invoices where id='ctx-wrong-school'),0,
 'rejected school context leaves no invoice');
select throws_like($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-wrong-month','CTX-A-FEB-P'))$$,
 'VALIDATION_ERROR: avaliação e despesa devem compartilhar escola, competência e programa%',
 'no-patch RPC rejects a verification from another competence');
select is((select count(*)::integer from public.registered_invoices where id='ctx-wrong-month'),0,
 'rejected competence leaves no invoice');
select throws_like($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-wrong-program','CTX-A-JAN-Q'))$$,
 'VALIDATION_ERROR: avaliação e despesa devem compartilhar escola, competência e programa%',
 'no-patch RPC rejects a verification from another program');
select is((select count(*)::integer from public.registered_invoices where id='ctx-wrong-program'),0,
 'rejected program leaves no invoice');
select throws_like($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-wrong-patch','CTX-A-JAN-Q'),
 p_verification_patch=>' {"id":"CTX-A-JAN-Q","analysis":{"notaFiscal":"Incorreto"}}'::jsonb,
 p_expected_verification_version=>1)$$,
 'VALIDATION_ERROR: avaliação e despesa devem compartilhar escola, competência e programa%',
 'patch RPC also rejects a verification from another program');
select isnt((select analysis->>'notaFiscal' from public.verifications where id='CTX-A-JAN-Q'),
 'Incorreto','rejected patch does not contaminate another program analysis');

select throws_like($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-foreign-link','CTX-A-JAN-P','permanente','ctx-foreign-asset'))$$,
 'VALIDATION_ERROR: nota e bem devem compartilhar escola, competência e número fiscal%',
 'an existing linked asset must belong to the actual invoice context');
select is((select count(*)::integer from public.registered_invoices where id='ctx-foreign-link'),0,
 'rejected foreign-school asset link leaves no invoice');
select throws_like($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-asset-month','CTX-A-JAN-P','permanente'),
 pg_temp.context_asset('ctx-asset-wrong-month','ctx-asset-month','2035-02'))$$,
 'VALIDATION_ERROR: nota e bem devem compartilhar escola, competência e número fiscal%',
 'asset payload cannot create a different competence from its invoice');
select is((select count(*)::integer from public.assets where id='ctx-asset-wrong-month'),0,
 'invalid asset context rolls back the asset created earlier in the RPC');
select throws_like($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-asset-number','CTX-A-JAN-P','permanente'),
 pg_temp.context_asset('ctx-asset-wrong-number','OUTRO-NUMERO'))$$,
 'VALIDATION_ERROR: nota e bem devem compartilhar escola, competência e número fiscal%',
 'asset payload cannot silently associate a different fiscal number');
select is((select count(*)::integer from public.assets where id='ctx-asset-wrong-number'),0,
 'invalid fiscal identity rolls back the new asset');

select lives_ok($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-valid','CTX-A-JAN-P','permanente'),
 pg_temp.context_asset('ctx-valid-asset','ctx-valid'))$$,
 'matching verification and asset contexts remain a valid atomic creation');
select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-valid','CTX-A-JAN-P','permanente','ctx-valid-asset'),
 p_expected_invoice_version=>1)$$,
 'analysis can retain an existing matching asset without an asset rewrite');
select lives_ok($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-shared','CTX-A-JAN-Q','permanente','ctx-valid-asset') ||
 '{"program_id":"CTX_Q","source_context_key":"2035-01_CTX_Q","invoice_number":"ctx-valid"}'::jsonb)$$,
 'sharing a valid fiscal asset across programs is not turned into a blanket one-to-one constraint');
select throws_like($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-valid','CTX-A-JAN-P','permanente'),
 p_asset=>pg_temp.context_asset('ctx-valid-asset','ctx-valid','2035-02'),
 p_expected_invoice_version=>2,p_expected_asset_version=>1)$$,
 'VALIDATION_ERROR: nota e bem devem compartilhar escola, competência e número fiscal%',
 'editing an existing asset cannot move its competence away from the linked invoice');
select is((select competence_id||':'||row_version from public.assets where id='ctx-valid-asset'),
 '2035-01:1','rejected context edit restores the existing asset and its version');
select is((select row_version from public.registered_invoices where id='ctx-valid'),2,
 'rejected asset edit also restores the invoice version');
select throws_like($$select public.save_invoice_with_effects_v2(
 '00000000-0000-0000-0000-000000000310',pg_temp.context_invoice('ctx-v2-invalid','CTX-B-JAN-P'))$$,
 'VALIDATION_ERROR: avaliação e despesa devem compartilhar escola, competência e programa%',
 'v2 applies the same verification context boundary');
set local role postgres;
select is((select count(*)::integer from radar_private.invoice_operation_idempotency
 where operation_key='00000000-0000-0000-0000-000000000310'),0,
 'invalid verification context leaves no idempotency receipt');
set local role authenticated;
select throws_like($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-valid','CTX-A-JAN-P','permanente') || '{"invoice_number":"ctx-renamed"}'::jsonb,
 p_asset=>pg_temp.context_asset('ctx-valid-asset','ctx-renamed'),
 p_expected_invoice_version=>2,p_expected_asset_version=>1)$$,
 'VALIDATION_ERROR: %',
 'shared asset cannot be renamed through one invoice leaving the other program inconsistent');
select is((select invoice_number from public.assets where id='ctx-valid-asset'),'ctx-valid',
 'rejected shared-context edit preserves the asset fiscal number');
select is((select invoice_number from public.registered_invoices where id='ctx-valid'),'ctx-valid',
 'rejected shared-context edit preserves the edited invoice fiscal number');
select is((select count(*)::integer from public.registered_invoices i join public.assets a on a.id=i.linked_asset_id
 where a.id='ctx-valid-asset' and i.invoice_number is distinct from a.invoice_number),0,
 'all invoices sharing the asset remain fiscally coherent');
select throws_like($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-valid','CTX-A-FEB-P','permanente') ||
 '{"competence_id":"2035-02","source_context_key":"2035-02_CTX_P"}'::jsonb,
 p_asset=>pg_temp.context_asset('ctx-valid-asset','ctx-valid','2035-02'),
 p_expected_invoice_version=>2,p_expected_asset_version=>1)$$,
 'VALIDATION_ERROR: alteração do bem compartilhado exige contexto fiscal coerente%',
 'moving one invoice and its shared asset cannot strand another program in the old competence');
select is((select competence_id from public.assets where id='ctx-valid-asset'),'2035-01',
 'shared-context rejection restores the asset competence');
select is((select competence_id from public.registered_invoices where id='ctx-valid'),'2035-01',
 'shared-context rejection restores the edited invoice competence');
select throws_like($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-valid','CTX-B-JAN-P','permanente') ||
 '{"school_id":"04.99.309"}'::jsonb,
 p_asset=>pg_temp.context_asset('ctx-valid-asset','ctx-valid') || '{"school_id":"04.99.309"}'::jsonb,
 p_expected_invoice_version=>2,p_expected_asset_version=>1)$$,
 'VALIDATION_ERROR: bem existente pertence a outra escola%',
 'an existing shared asset cannot migrate to a different school through invoice editing');
select is((select school_id from public.assets where id='ctx-valid-asset'),'04.99.308',
 'rejected school change preserves the existing shared asset');
select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-valid','CTX-A-JAN-P','permanente'),
 p_asset=>pg_temp.context_asset('ctx-valid-asset','ctx-valid') ||
 '{"notes":"Observação sintética legítima","amount":250}'::jsonb,
 p_expected_invoice_version=>2,p_expected_asset_version=>1)$$,
 'shared assets still permit non-context notes and amount updates');
select is((select jsonb_build_object('notes',notes,'amount',amount) from public.assets where id='ctx-valid-asset'),
 '{"notes":"Observação sintética legítima","amount":250}'::jsonb,
 'legitimate non-context changes persist on the shared asset');
select is((select amount from public.registered_invoices where id='ctx-shared'),100::numeric,
 'a shared asset does not force each program invoice to equal the asset amount');
select lives_ok($$select public.save_invoice_with_effects(
 pg_temp.context_invoice('ctx-single','CTX-A-JAN-P','permanente'),
 pg_temp.context_asset('ctx-single-asset','ctx-single'))$$,
 'a separate single-invoice asset can still be created');
select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-single','CTX-A-JAN-P','permanente') ||
 '{"invoice_number":"ctx-single-renamed"}'::jsonb,
 p_asset=>pg_temp.context_asset('ctx-single-asset','ctx-single-renamed'),
 p_expected_invoice_version=>1,p_expected_asset_version=>1)$$,
 'a fiscal number can be corrected jointly when no other invoice is made inconsistent');
select is((select i.invoice_number||':'||a.invoice_number
 from public.registered_invoices i join public.assets a on a.id=i.linked_asset_id where i.id='ctx-single'),
 'ctx-single-renamed:ctx-single-renamed','the legitimate fiscal correction persists on both records');
select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-single','CTX-A-FEB-P','permanente') ||
 '{"competence_id":"2035-02","source_context_key":"2035-02_CTX_P","invoice_number":"ctx-single-renamed"}'::jsonb,
 p_asset=>pg_temp.context_asset('ctx-single-asset','ctx-single-renamed','2035-02'),
 p_expected_invoice_version=>2,p_expected_asset_version=>2)$$,
 'a single invoice and asset may move together to a matching verification competence');
select is((select i.competence_id||':'||a.competence_id
 from public.registered_invoices i join public.assets a on a.id=i.linked_asset_id where i.id='ctx-single'),
 '2035-02:2035-02','legitimate competence correction preserves the relational context');
select lives_ok($$select public.save_invoice_with_effects(
 p_invoice=>pg_temp.context_invoice('ctx-shared','CTX-A-JAN-Q','permanente','ctx-valid-asset') ||
 '{"program_id":"CTX_Q","source_context_key":"2035-01_CTX_Q","invoice_number":"ctx-valid"}'::jsonb,
 p_expected_invoice_version=>1)$$,
 'another program may keep its shared link after a legitimate asset-only change');
set local role postgres;
select * from finish();
rollback;
