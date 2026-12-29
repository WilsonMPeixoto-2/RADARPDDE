// Teste PostgreSQL WASM descartável; execute de pasta com @electric-sql/pglite.
// Usa a migration real de evidências e a nova migration, com cadastro/eventos
// de teste mínimos. A suíte pgTAP complementa no schema Supabase integral.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { PGlite } = require('@electric-sql/pglite');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const db = new PGlite();
let checks = 0;
const eq = (actual, expected, title) => { assert.deepEqual(actual, expected, title); checks += 1; };
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
async function reject(sql, pattern) {
  try { await db.exec(sql); assert.fail('Aceitou condição inválida: ' + pattern); }
  catch (err) { assert.match(err.message, pattern); checks += 1; }
}
const A='04.99.901', B='04.99.902', ACC='cc-opaca', PERIOD=['2039-04-01','2039-04-30'];
const moment = async () => (await q('select clock_timestamp()::text as t'))[0].t;
const period = async (cut, interval = PERIOD) => (await q(
  'select radar_private.pdde_financial_period($1,$2,$3::date,$4::date,$5::timestamptz) as data',
  [A, ACC, ...interval, cut]))[0].data;
const invoice = async (id, cut) => (await q(
  'select radar_private.pdde_financial_invoice_links($1,$2,$3::timestamptz) as data',
  [A, id, cut]))[0].data;
const rendered = async (cut, note) => (await q(execFileSync('python3',['-B',path.join(root,'tools/radar-intelligence/retomar.py'),'financeiro','--escola',A,'--mes','2039-04','--corte',cut.replace(' ','T').replace(/\+00$/,'+00:00'),...(note?['--nota',note]:[])],{encoding:'utf8'})))[0];
const movement = (key,rev,kind,cents,locator,count=0,day='2039-04-02',state='observado',source='statement-v1') =>
  "insert into radar_private.pdde_financial_movement_revisions(school_id,account_key,movement_key,revision,state,effective_on,competence_id,program_id,kind,amount_cents,source_key,source_locator,observed_on,allocation_count,revision_note) values " +
  "('" + A + "','" + ACC + "','" + key + "'," + rev + ",'" + state + "','" + day + "','2039-04',null," + (kind === null ? 'null' : "'" + kind + "'") + "," + (cents === null ? 'null' : cents) + ",'" + source + "','" + locator + "','2039-05-01'," + count + ",'fixture')";
const alloc = (key, rev, id, version, event, cents, locator='comprovante linha 1') =>
  "insert into radar_private.pdde_financial_invoice_allocations values ('" + A + "','" + ACC + "','" + key + "'," + rev + ",'" + id + "'," + version + "," + event + "," + cents + ",'receipt-v1','" + locator + "')";
const statement = (rev,coverage,opening,closing,n,source='statement-v1') =>
  "insert into radar_private.pdde_financial_statement_revisions(school_id,account_key,period_start,period_end,revision,source_key,source_locator,observed_on,opening_cents,closing_cents,reported_movement_count,coverage,revision_note) values ('" + A + "','" + ACC + "','2039-04-01','2039-04-30'," + rev + ",'" + source + "','p. 1-3','2039-05-01'," + (opening??'null') + "," + (closing??'null') + "," + (n??'null') + ",'" + coverage + "','fixture')";
try {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create table public.schools(id text primary key);
    create table public.competences(id text primary key);
    create table public.programs(id text primary key);
    create table public.audit_events(id bigint primary key,table_name text not null,record_id text not null,
      action text not null,old_record jsonb,new_record jsonb,occurred_at timestamptz not null default clock_timestamp());
    insert into public.schools values ('${A}'),('${B}');
    insert into public.competences values ('2039-04');
    insert into public.programs values ('BASIC');`);
  await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261203193122_pdde_operational_evidence.sql'),'utf8'));
  await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261229050002_pdde_normalized_financial_memory.sql'),'utf8'));
  await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261229050031_pdde_analysis_memory_closure.sql'),'utf8'));
  eq((await q('select count(*)::int n from radar_private.pdde_financial_movement_revisions'))[0].n,0,'sem backfill');
  const before = await moment();
  await db.exec(`insert into radar_private.pdde_evidence_runs values('fixture-run','radar_pendencias','2039-05-01','2039-04-01','2039-04-30','Teste sintético','${'a'.repeat(64)}','[]',clock_timestamp());
    insert into radar_private.pdde_financial_sources(school_id,source_key,document_key,version_key,kind,location,evidence_run_id,observed_on) values
      ('${A}','statement-v1','doc-1','1','extrato_bancario','fixture-doc1','fixture-run','2039-05-01'),
      ('${A}','statement-v2','doc-1','2','extrato_bancario','fixture-doc1','fixture-run','2039-05-02'),
      ('${A}','receipt-v1','doc-2','1','comprovante_pagamento','fixture-doc2','fixture-run','2039-05-01'),
      ('${A}','report-v1','doc-3','1','relatorio_memoria','fixture-doc3','fixture-run','2039-05-01');
    insert into radar_private.pdde_financial_accounts(school_id,account_key,label,account_kind,source_key,source_locator)
      values ('${A}','${ACC}','Conta sintética','corrente','statement-v1','cabeçalho');
    insert into public.audit_events(id,table_name,record_id,action,new_record) values
      (1,'registered_invoices','nf-1','INSERT','{"id":"nf-1","school_id":"${A}","program_id":"BASIC","row_version":1,"amount":100.00}'),
      (2,'registered_invoices','nf-2','INSERT','{"id":"nf-2","school_id":"${A}","row_version":1,"amount":60.00}'),
      (3,'registered_invoices','nf-3','INSERT','{"id":"nf-3","school_id":"${A}","row_version":1,"amount":30.00}'),
      (4,'registered_invoices','nf-outro','INSERT','{"id":"nf-outro","school_id":"${B}","row_version":1,"amount":10.00}');`);
  eq(await period(before),null,'conta não conhecida no corte');
  eq((await rendered(before)).contas,[],'CLI não revela conta cadastrada após o corte');
  eq((await rendered(before)).estado,'sem_conta_identificada','CLI distingue ausência histórica');
  eq((await rendered(before,'nf-1')).vinculos.observed_links,0,'CLI nota sem vínculo anterior');
  await db.exec(statement(1,'parcial',null,null,null,'report-v1'));
  const partialCut=await moment();
  const partial=await period(partialCut);
  eq(partial.reconciliation,'cobertura_parcial','sem declarar cobertura');
  eq(partial.observed_net_cents,null,'ausência não prova zero');
  eq(partial.reconciled_totals_by_kind_cents,null,'ausência não prova categorias zero');
  await reject(statement(2,'integral',0,0,0,'report-v1'),/FINANCIAL_COVERAGE_REQUIRES_STATEMENT/);
  await db.exec('begin;'+movement('payment-1',1,'pagamento',-6000,'line-2',1)+';'+alloc('payment-1',1,'nf-1',1,1,6000)+';commit;');
  await db.exec('begin;'+movement('payment-2',1,'pagamento',-4000,'line-3',1)+';'+alloc('payment-2',1,'nf-1',1,1,4000)+';commit;');
  await db.exec('begin;'+movement('payment-3',1,'pagamento',-9000,'line-4',2)+';'+alloc('payment-3',1,'nf-2',1,2,6000)+';'+alloc('payment-3',1,'nf-3',1,3,3000)+';commit;');
  await db.exec([
    movement('repasse',1,'repasse',100000,'line-1'),
    movement('transferencia',1,'transferencia_interna',-2000,'line-5'),
    movement('rendimento',1,'rendimento',125,'line-6'),
    movement('deposito',1,'deposito',500,'line-7'),
    movement('devolucao',1,'devolucao',-1000,'line-8'),
    movement('ressarcimento',1,'ressarcimento',250,'line-9'),
    movement('unknown',1,'nao_identificado',-75,'line-10'),
    statement(2,'integral',10000,88800,10)
  ].join(';')+';');
  const known=await moment();
  const data=await period(known);
  eq(data.observed_movements,10,'contagem de movimentos sem repetir alocações');
  eq(data.reconciliation,'aritmetica_confere','abertura + débitos/créditos = fechamento');
  eq(data.reconciled_net_cents,78800,'centavos exatos');
  eq(data.observed_totals_by_kind_cents.pagamento,-19000,'pagamento sem multiplicar NF');
  eq(data.observed_totals_by_kind_cents.transferencia_interna,-2000,'transferência separada');
  eq(data.observed_totals_by_kind_cents.repasse,100000,'repasse separado de depósito');
  eq(data.observed_totals_by_kind_cents.juros_credito,null,'categoria ausente não provada');
  eq(data.reconciled_totals_by_kind_cents,null,'natureza desconhecida impede certificação das categorias');
  eq(data.statement.source.document_key,'doc-1','proveniência efetivamente recuperada');
  eq(data.observed_totals_by_kind_cents.rendimento,125,'rendimento');
  eq(data.observed_totals_by_kind_cents.devolucao,-1000,'devolução não é despesa');
  const reverse=await invoice('nf-1',known);
  eq(reverse.observed_links,2,'duas parcelas vinculadas à mesma NF');
  eq(reverse.observed_debits_allocated_cents,10000,'total de duas parcelas');
  eq(reverse.observed_credits_allocated_cents,null,'sem crédito observado não equivale a zero');
  eq((await invoice('nf-2',known)).observed_debits_allocated_cents,6000,'uma transação pode pagar duas NFs');
  eq((await invoice('nf-desconhecida',known)).observed_net_allocated_cents,null,'NF sem vínculos não é quitação zero');
  eq(await period(partialCut),partial,'corte anterior preserva posição original');
  // Troca retroativa de data; consulta deve escolher a revisão antes de filtrar o mês.
  await db.exec(movement('unknown',2,'tarifa',-75,'line-corrigida',0,'2039-05-02','observado','statement-v2'));
  const moved=await moment();
  eq((await period(moved)).observed_movements,9,'movimento saiu da competência financeira anterior');
  eq((await period(moved)).reconciliation,'quantidade_divergente','contagem de extrato antigo divergente');
  const may=await period(moved,['2039-05-01','2039-05-31']);
  eq(may.observed_movements,1,'movimento não foi duplicado');
  eq(may.reconciliation,'sem_extrato_periodo_exato','sem extrapolar saldo');
  eq(await period(known),data,'revisão mantém corte histórico');
  eq((await rendered(known)).contas[0].memoria,data,'CLI reproduz posição anterior após retificação');
  eq((await rendered(moved)).contas[0].memoria.observed_movements,9,'CLI aplica novo corte à mesma competência');
  eq((await rendered(known,'nf-1')).vinculos,reverse,'CLI reproduz vínculos financeiros históricos');
  eq((await rendered('2999-12-01T12:00:00Z')).estado,'corte_futuro','CLI recusa corte futuro');
  eq((await rendered('2999-12-01T12:00:00Z')).contas,[],'CLI corte futuro sem contas');
  eq((await rendered('2999-12-01T12:00:00Z','nf-1')).vinculos,null,'CLI corte futuro sem vínculos');
  await db.exec(movement('unknown',3,'tarifa',-75,'line-corrigida-2',0,'2039-04-02','observado','statement-v2'));
  const reconciled=await period(await moment());
  eq(reconciled.reconciled_totals_by_kind_cents.tarifa,-75,'categoria classificada');
  eq(reconciled.reconciled_totals_by_kind_cents.juros_credito,0,'zero derivado somente de cobertura integral conciliada');
  // Rejeita alterações sorrateiras, fontes duplicadas e relações sem prova.
  await reject(movement('duplicate',1,'repasse',100000,'line-1'),/FINANCIAL_SOURCE_LINE_ALREADY_LINKED/);
  await reject(movement('unknown',5,'tarifa',-75,'line-99'),/FINANCIAL_MEMORY_REVISION_CONFLICT/);
  await reject(movement('absent',1,null,null,'line-99',0,'2039-04-02','retirado'),/FINANCIAL_WITHDRAWAL_WITHOUT_PREVIOUS_OBSERVATION/);
  await reject(movement('invalid-sign',1,'pagamento',100,'line-invalid'),/check constraint/);
  await reject(movement('incomplete',1,'pagamento',-100,'line-incomplete',1),/FINANCIAL_ALLOCATION_SET_INCOMPLETE/);
  await reject(alloc('payment-1',1,'nf-2',1,2,1),/FINANCIAL_MOVEMENT_OVERALLOCATED/);
  await reject('begin;'+movement('wrong-school',1,'pagamento',-100,'line-wrong',1)+';'+alloc('wrong-school',1,'nf-outro',1,4,100)+';commit;', /FINANCIAL_INVOICE_VERSION_NOT_PROVEN/);
  await db.exec('rollback;');
  await reject('begin;'+movement('too-much',1,'pagamento',-100,'line-excess',1)+';'+alloc('too-much',1,'nf-1',1,1,101)+';commit;', /FINANCIAL_MOVEMENT_OVERALLOCATED/);
  await db.exec('rollback;');
  await reject('update radar_private.pdde_financial_movement_revisions set revision_note=\'oops\'',/FINANCIAL_MEMORY_APPEND_ONLY/);
  await reject('delete from radar_private.pdde_financial_invoice_allocations',/FINANCIAL_MEMORY_APPEND_ONLY/);
  await reject('truncate radar_private.pdde_financial_invoice_allocations',/FINANCIAL_MEMORY_APPEND_ONLY/);
  await db.exec(movement('deposito',2,null,null,'line-withdrawn',0,'2039-04-02','retirado','statement-v2'));
  eq((await period(await moment())).observed_movements,9,'retirada não exclui revisão histórica');
  eq(await period(known),data,'posição antes da retirada permanece imutável');
  // Extrato completo sem nenhum movimento: zero explícito, não presumido.
  await db.exec("insert into radar_private.pdde_financial_statement_revisions(school_id,account_key,period_start,period_end,revision,source_key,source_locator,observed_on,opening_cents,closing_cents,reported_movement_count,coverage,revision_note) values ('"+A+"','"+ACC+"','2039-06-01','2039-06-30',1,'statement-v2','zero confirmado','2039-07-01',0,0,0,'integral','fixture')");
  const empty=await period(await moment(),['2039-06-01','2039-06-30']);
  eq(empty.reconciled_net_cents,0,'extrato e saldos confirmaram zero');
  eq(empty.observed_net_cents,null,'sem linha de movimento observada');
  for(const role of ['anon','authenticated','service_role']) {
    const acl=await q("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='radar_private' and c.relname in ('pdde_financial_sources','pdde_financial_accounts','pdde_financial_statement_revisions','pdde_financial_movement_revisions','pdde_financial_invoice_allocations') and (not c.relrowsecurity or has_table_privilege($1,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'))",[role]);
    eq(acl[0].n,0,role+' sem acesso direto; RLS ativa');
    eq((await q("select has_function_privilege($1,'radar_private.pdde_financial_period(text,text,date,date,timestamptz)','EXECUTE') ok",[role]))[0].ok,false,role+' sem EXECUTE');
  }
  console.log(JSON.stringify({status:'ok',checks,engine:'PGlite PostgreSQL WASM',fixture:'sintética; sem produção'}));
} finally { await db.close(); }
