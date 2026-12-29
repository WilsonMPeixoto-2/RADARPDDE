begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path=extensions,public,radar_private,pg_catalog;
select plan(28);

insert into public.competences(id,label,exercise,bonus_deadline)
 values ('2039-04','Abril de 2039',2039,'2039-05-15');
insert into public.schools(id,designation,denomination,cre,initial_competence,inep,cnpj,sici) values
 ('04.99.947','04.99.947','Escola Teste Memória Financeira','4ª CRE','2039-04','33009947','90.009.947/0001-31','SICI-FIN-947'),
 ('04.99.948','04.99.948','Escola Teste de Escopo','4ª CRE','2039-04','33009948','90.009.948/0001-31','SICI-FIN-948');
select is((select count(*) from radar_private.pdde_financial_movement_revisions where school_id='04.99.947'),0::bigint,'migration não inventa movimentos');
create temporary table cuts (label text primary key, instant timestamptz);
insert into cuts values('before',clock_timestamp());
insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
 values ('fixture-p0-fin','radar_pendencias','2039-05-01','2039-04-01','2039-04-30','Teste sintético',repeat('a',64),'[]');
insert into radar_private.pdde_financial_sources(school_id,source_key,document_key,version_key,kind,location,evidence_run_id,observed_on) values
 ('04.99.947','extrato-1','doc-1','v1','extrato_bancario','fixture-1','fixture-p0-fin','2039-05-01'),
 ('04.99.947','extrato-2','doc-1','v2','extrato_bancario','fixture-1','fixture-p0-fin','2039-05-02'),
 ('04.99.947','comprovante-1','doc-2','v1','comprovante_pagamento','fixture-2','fixture-p0-fin','2039-05-01'),
 ('04.99.947','relatorio-1','doc-3','v1','relatorio_memoria','fixture-3','fixture-p0-fin','2039-05-01');
insert into radar_private.pdde_financial_accounts(school_id,account_key,label,account_kind,source_key,source_locator)
 values ('04.99.947','cc-ficticia','Conta sintética','corrente','extrato-1','cabeçalho');
select is(radar_private.pdde_financial_period('04.99.947','cc-ficticia','2039-04-01','2039-04-30',(select instant from cuts where label='before')),null::jsonb,'corte anterior não inventa conta');

-- Evento sintético com mesmo formato da trilha canônica; não se cria NF operacional.
insert into public.audit_events(table_name,record_id,action,new_record) values
 ('registered_invoices','fixture-fin-nf1','INSERT','{"id":"fixture-fin-nf1","school_id":"04.99.947","row_version":1,"amount":100.00}'),
 ('registered_invoices','fixture-fin-nf2','INSERT','{"id":"fixture-fin-nf2","school_id":"04.99.947","row_version":1,"amount":60.00}'),
 ('registered_invoices','fixture-fin-nf3','INSERT','{"id":"fixture-fin-nf3","school_id":"04.99.947","row_version":1,"amount":30.00}'),
 ('registered_invoices','fixture-fin-outro','INSERT','{"id":"fixture-fin-outro","school_id":"04.99.948","row_version":1,"amount":10.00}');

insert into radar_private.pdde_financial_statement_revisions(school_id,account_key,period_start,period_end,revision,source_key,source_locator,observed_on,coverage,revision_note)
 values('04.99.947','cc-ficticia','2039-04-01','2039-04-30',1,'relatorio-1','p. 1','2039-05-01','parcial','fixture');
insert into cuts values('partial',clock_timestamp());
select is(radar_private.pdde_financial_period('04.99.947','cc-ficticia','2039-04-01','2039-04-30',(select instant from cuts where label='partial'))->>'reconciliation','cobertura_parcial','extrato parcial explicitado');
select is(radar_private.pdde_financial_period('04.99.947','cc-ficticia','2039-04-01','2039-04-30',(select instant from cuts where label='partial'))->>'observed_net_cents',null::text,'ausência não vira zero');
select throws_ok($$insert into radar_private.pdde_financial_statement_revisions(school_id,account_key,period_start,period_end,revision,source_key,source_locator,observed_on,opening_cents,closing_cents,reported_movement_count,coverage,revision_note)
 values('04.99.947','cc-ficticia','2039-04-01','2039-04-30',2,'relatorio-1','p. 1','2039-05-01',0,0,0,'integral','fixture')$$,
 '23514','FINANCIAL_COVERAGE_REQUIRES_STATEMENT','relatório não pode certificar integralidade do extrato');

insert into radar_private.pdde_financial_movement_revisions(school_id,account_key,movement_key,revision,state,effective_on,kind,amount_cents,source_key,source_locator,observed_on,allocation_count,revision_note) values
 ('04.99.947','cc-ficticia','pay1',1,'observado','2039-04-02','pagamento',-6000,'extrato-1','linha 1','2039-05-01',1,'fixture'),
 ('04.99.947','cc-ficticia','pay2',1,'observado','2039-04-03','pagamento',-4000,'extrato-1','linha 2','2039-05-01',1,'fixture'),
 ('04.99.947','cc-ficticia','pay3',1,'observado','2039-04-04','pagamento',-9000,'extrato-1','linha 3','2039-05-01',2,'fixture'),
 ('04.99.947','cc-ficticia','repasse',1,'observado','2039-04-01','repasse',100000,'extrato-1','linha 4','2039-05-01',0,'fixture'),
 ('04.99.947','cc-ficticia','rendimento',1,'observado','2039-04-30','rendimento',125,'extrato-1','linha 5','2039-05-01',0,'fixture'),
 ('04.99.947','cc-ficticia','transferencia',1,'observado','2039-04-05','transferencia_interna',-2000,'extrato-1','linha 6','2039-05-01',0,'fixture'),
 ('04.99.947','cc-ficticia','deposito',1,'observado','2039-04-06','deposito',500,'extrato-1','linha 7','2039-05-01',0,'fixture'),
 ('04.99.947','cc-ficticia','devolucao',1,'observado','2039-04-07','devolucao',-1000,'extrato-1','linha 8','2039-05-01',0,'fixture'),
 ('04.99.947','cc-ficticia','ressarcimento',1,'observado','2039-04-08','ressarcimento',250,'extrato-1','linha 9','2039-05-01',0,'fixture'),
 ('04.99.947','cc-ficticia','unknown',1,'observado','2039-04-09','nao_identificado',-75,'extrato-1','linha 10','2039-05-01',0,'fixture');
insert into radar_private.pdde_financial_invoice_allocations
 select '04.99.947','cc-ficticia',x.movement,1,x.invoice,1,a.id,x.cents,'comprovante-1','p. 1'
 from (values ('pay1','fixture-fin-nf1',6000),('pay2','fixture-fin-nf1',4000),
 ('pay3','fixture-fin-nf2',6000),('pay3','fixture-fin-nf3',3000)) x(movement,invoice,cents)
 join public.audit_events a on a.record_id=x.invoice and a.table_name='registered_invoices';
-- Forçar a conferência que ocorreria no COMMIT; depois restaurar modo da aplicação.
set constraints financial_movements_complete_allocations immediate;
set constraints financial_movements_complete_allocations deferred;
insert into radar_private.pdde_financial_statement_revisions(school_id,account_key,period_start,period_end,revision,source_key,source_locator,observed_on,opening_cents,closing_cents,reported_movement_count,coverage,revision_note)
 values('04.99.947','cc-ficticia','2039-04-01','2039-04-30',2,'extrato-1','p. 1-3','2039-05-01',10000,88800,10,'integral','fixture');
insert into cuts values('known',clock_timestamp());
create temporary table result_fin as
 select radar_private.pdde_financial_period('04.99.947','cc-ficticia','2039-04-01','2039-04-30',(select instant from cuts where label='known')) j;
select is((select (j->>'observed_movements')::bigint from result_fin),10::bigint,'cada movimento conta uma vez');
select is((select j->>'reconciliation' from result_fin),'aritmetica_confere','saldo conciliado');
select is((select (j->>'reconciled_net_cents')::bigint from result_fin),78800::bigint,'saldo em centavos');
select is((select (j #>> '{observed_totals_by_kind_cents,pagamento}')::bigint from result_fin),-19000::bigint,'pagamentos não multiplicados por associações');
select is((select (j #>> '{observed_totals_by_kind_cents,transferencia_interna}')::bigint from result_fin),-2000::bigint,'transferência não é despesa');
select is((select j->>'reconciled_totals_by_kind_cents' from result_fin),null::text,'movimento não identificado impede certificar categorias');
select is((radar_private.pdde_financial_invoice_links('04.99.947','fixture-fin-nf1',(select instant from cuts where label='known'))->>'observed_links')::bigint,2::bigint,'dois pagamentos para uma NF');
select is((radar_private.pdde_financial_invoice_links('04.99.947','fixture-fin-nf1',(select instant from cuts where label='known'))->>'observed_net_allocated_cents')::bigint,-10000::bigint,'duas parcelas não duplicam valor fiscal');
select is((radar_private.pdde_financial_invoice_links('04.99.947','fixture-fin-nf2',(select instant from cuts where label='known'))->>'observed_debits_allocated_cents')::bigint,6000::bigint,'uma transação pode vincular duas NFs');
select is(radar_private.pdde_financial_invoice_links('04.99.947','sem-prova',(select instant from cuts where label='known'))->>'observed_net_allocated_cents',null::text,'sem vínculo não prova valor pago zero');

select throws_ok($$insert into radar_private.pdde_financial_movement_revisions(school_id,account_key,movement_key,revision,state,effective_on,kind,amount_cents,source_key,source_locator,observed_on,allocation_count,revision_note)
 values('04.99.947','cc-ficticia','duplicate',1,'observado','2039-04-01','repasse',100000,'extrato-1','linha 4','2039-05-01',0,'fixture')$$,
 '23505','FINANCIAL_SOURCE_LINE_ALREADY_LINKED','linha da mesma versão não duplica movimento');
select throws_ok($$insert into radar_private.pdde_financial_invoice_allocations select '04.99.947','cc-ficticia','pay1',1,'fixture-fin-nf2',1,id,1,'comprovante-1','p. 1' from public.audit_events
 where record_id='fixture-fin-nf2' and table_name='registered_invoices'$$,
 '23514','FINANCIAL_MOVEMENT_OVERALLOCATED','alocação tardia não reescreve memória');
insert into radar_private.pdde_financial_movement_revisions(school_id,account_key,movement_key,revision,state,effective_on,kind,amount_cents,source_key,source_locator,observed_on,allocation_count,revision_note)
 values('04.99.947','cc-ficticia','teste-invalid',1,'observado','2039-05-01','pagamento',-100,'extrato-2','linha extra','2039-05-01',1,'fixture');
select throws_ok($$insert into radar_private.pdde_financial_invoice_allocations select '04.99.947','cc-ficticia','teste-invalid',1,'fixture-fin-outro',1,id,100,'comprovante-1','p. 1' from public.audit_events
 where record_id='fixture-fin-outro' and table_name='registered_invoices'$$,
 '23514','FINANCIAL_INVOICE_VERSION_NOT_PROVEN','não vincula NF de outra escola');
select throws_ok($$insert into radar_private.pdde_financial_invoice_allocations select '04.99.947','cc-ficticia','teste-invalid',1,'fixture-fin-nf1',1,id,101,'comprovante-1','p. 1' from public.audit_events
 where record_id='fixture-fin-nf1' and table_name='registered_invoices'$$,
 '23514','FINANCIAL_MOVEMENT_OVERALLOCATED','não aloca acima do débito');
-- Completar o conjunto de alocações válido para não deixar fixture inconsistente.
insert into radar_private.pdde_financial_invoice_allocations select '04.99.947','cc-ficticia','teste-invalid',1,'fixture-fin-nf1',1,id,100,'comprovante-1','p. 1' from public.audit_events
 where record_id='fixture-fin-nf1' and table_name='registered_invoices';
set constraints financial_movements_complete_allocations immediate;
select throws_ok($$insert into radar_private.pdde_financial_movement_revisions(school_id,account_key,movement_key,revision,state,effective_on,kind,amount_cents,source_key,source_locator,observed_on,allocation_count,revision_note)
 values('04.99.947','cc-ficticia','incomplete',1,'observado','2039-04-01','pagamento',-100,'extrato-1','linha diferente','2039-05-01',1,'fixture')$$,
 '23514','FINANCIAL_ALLOCATION_SET_INCOMPLETE','restrição diferida exige conjunto completo');
set constraints financial_movements_complete_allocations deferred;
select throws_ok($$update radar_private.pdde_financial_movement_revisions set revision_note='mudança' where school_id='04.99.947'$$,
 '55000','FINANCIAL_MEMORY_APPEND_ONLY','revisão imutável');
select throws_ok($$delete from radar_private.pdde_financial_invoice_allocations where school_id='04.99.947'$$,
 '55000','FINANCIAL_MEMORY_APPEND_ONLY','alocação imutável');
select throws_ok($$truncate radar_private.pdde_financial_invoice_allocations$$,
 '55000','FINANCIAL_MEMORY_APPEND_ONLY','truncamento proibido');

insert into radar_private.pdde_financial_movement_revisions(school_id,account_key,movement_key,revision,state,effective_on,kind,amount_cents,source_key,source_locator,observed_on,allocation_count,revision_note)
 values('04.99.947','cc-ficticia','unknown',2,'observado','2039-05-02','tarifa',-75,'extrato-2','linha corrigida','2039-05-02',0,'fixture');
select is((radar_private.pdde_financial_period('04.99.947','cc-ficticia','2039-04-01','2039-04-30',clock_timestamp())->>'observed_movements')::bigint,9::bigint,'data corrigida não mantém cópia implícita no mês anterior');
select is(radar_private.pdde_financial_period('04.99.947','cc-ficticia','2039-04-01','2039-04-30',(select instant from cuts where label='known')),(select j from result_fin),'corte anterior preservado');
insert into radar_private.pdde_financial_statement_revisions(school_id,account_key,period_start,period_end,revision,source_key,source_locator,observed_on,opening_cents,closing_cents,reported_movement_count,coverage,revision_note)
 values('04.99.947','cc-ficticia','2039-06-01','2039-06-30',1,'extrato-2','saldo zero','2039-07-01',0,0,0,'integral','fixture');
select is((radar_private.pdde_financial_period('04.99.947','cc-ficticia','2039-06-01','2039-06-30',clock_timestamp())->>'reconciled_net_cents')::bigint,0::bigint,'zero comprovado não é lacuna');

select ok(not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join (values ('anon'),('authenticated'),('service_role')) v(role)
 where n.nspname='radar_private' and c.relname in ('pdde_financial_sources','pdde_financial_accounts','pdde_financial_statement_revisions','pdde_financial_movement_revisions','pdde_financial_invoice_allocations')
 and (not c.relrowsecurity or has_table_privilege(v.role,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'))),'RLS ativa e tabelas sem privilégios API');
select ok(not exists(select 1 from (values ('anon'),('authenticated'),('service_role')) v(role)
 where has_function_privilege(v.role,'radar_private.pdde_financial_period(text,text,date,date,timestamptz)','EXECUTE')
 or has_function_privilege(v.role,'radar_private.pdde_financial_invoice_links(text,text,timestamptz)','EXECUTE')),'consultas privadas sem EXECUTE API');
select * from finish();
rollback;
