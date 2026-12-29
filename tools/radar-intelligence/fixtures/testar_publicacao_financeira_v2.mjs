import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const require=createRequire(resolve(process.cwd(),'package.json'));
const {PGlite}=require('@electric-sql/pglite');
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite(), base=fileURLToPath(new URL('../../..',import.meta.url));
let checks=0; const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++};
const q=async(s,p=[]) => (await db.query(s,p)).rows;
const run=async(s,p=[])=>db.query(s,p);
const A='04.99.001',B='04.99.002';
const origin='old-run';
const t={
 sources:'pdde_financial_sources',accounts:'pdde_financial_accounts',
 statements:'pdde_financial_statement_revisions',movements:'pdde_financial_movement_revisions',
 allocations:'pdde_financial_invoice_allocations'
};
const stamp=async()=>(await q('select clock_timestamp()::text t'))[0].t;
const source=(school,key)=>({school_id:school,source_key:key,document_key:key,version_key:'1',kind:'relatorio_memoria',location:'fixture',evidence_run_id:origin,observed_on:'2020-02-01'});
const acct=(school,key)=>({school_id:school,account_key:'cc',label:'fixture',account_kind:'corrente',source_key:key,source_locator:'linha'});
const move=(school,key,rev=1,amount=100,src='source-a',count=0)=>({school_id:school,account_key:'cc',movement_key:key,revision:rev,state:'observado',effective_on:'2020-01-02',competence_id:null,program_id:null,kind:count?'pagamento':'deposito',amount_cents:amount,source_key:src,source_locator:'linha-'+key+'-'+rev,observed_on:'2020-02-01',allocation_count:count,revision_note:'fixture'});
const st=(school,src,rev=1)=>({school_id:school,account_key:'cc',period_start:'2020-01-01',period_end:'2020-01-31',revision:rev,source_key:src,source_locator:'extrato',observed_on:'2020-02-01',opening_cents:0,closing_cents:100,reported_movement_count:null,coverage:'parcial',revision_note:'fixture'});
const alloc=(school,key,rev,id,event)=>({school_id:school,account_key:'cc',movement_key:key,movement_revision:rev,invoice_id:id,invoice_revision:1,invoice_audit_event_id:event,allocated_cents:100,source_key:'source-a',source_locator:'linha-pag'});
const empty=()=>({sources:[],accounts:[],statements:[],movements:[],allocations:[]});
const insert=async(table,row)=>run('insert into radar_private.'+table+'('+Object.keys(row).join(',')+') values('+Object.keys(row).map((_,i)=>'$'+(i+1)).join(',')+')',Object.values(row));
const hash=async(payload)=> {
 const arr=Object.entries(t).map(([kind,table],i)=>"'"+kind+"',(select coalesce(jsonb_agg(obj order by obj::text collate \"C\"),'[]'::jsonb) from (select to_jsonb(r)-array['recorded_at','batch_id'] obj from jsonb_populate_recordset(null::radar_private."+table+",$"+(i+1)+"::jsonb) r) s)");
 return (await q("select encode(sha256(convert_to(jsonb_build_object("+arr.join(',')+")::text,'UTF8')),'hex') h",Object.keys(t).map(k=>JSON.stringify(payload[k]))))[0].h;
};
const preview=async(p)=>(await q('select radar_private.pdde_financial_manifest_preview($1::jsonb) r',[JSON.stringify(p)]))[0].r;
const open=async(id,p)=>{
 const expected=await preview(p);
 eq(expected.sha256,await hash(p),'prévia vs cálculo independente');
 await insert('pdde_financial_batches',{batch_id:id,expected_sha256:expected.sha256});
};
const seal=async(id)=>insert('pdde_financial_batch_seals',{batch_id:id});
const stage=async(id,p)=>{await db.exec('begin');await open(id,p);for(const [kind,table] of Object.entries(t))for(const row of p[kind])await insert(table,{...row,batch_id:id});await seal(id);await db.exec('commit')};
const publish=async(id)=>insert('pdde_financial_publications',{batch_id:id});
const cli=async(school,cut,note)=> {
 const fmt=cut?.replace(' ','T').replace(/\+00$/,'+00:00');
 const sql=execFileSync('python3',['-B',base+'/tools/radar-intelligence/retomar.py','financeiro','--mes','2020-01','--escola',school,...(fmt?['--corte',fmt]:[]),...(note?['--nota',note]:[])],{encoding:'utf8'});
 return (await q(sql))[0];
};
const period=async(school,cut)=> (await q("select radar_private.pdde_financial_period($1,'cc','2020-01-01','2020-01-31',$2::timestamptz) r",[school,cut]))[0].r;
const reject=async(f,pat)=>{try{await f();assert.fail('accepted '+pat)}catch(e){assert.match(e.message,pat);checks++;try{await db.exec('rollback')}catch{}}};
try{
 await db.exec(`create role anon;create role authenticated;create role service_role;
 create table public.schools(id text primary key);
 insert into public.schools values ('${A}'),('${B}'),('04.99.003');
 create table public.competences(id text primary key);
 create table public.programs(id text primary key);
 create table public.audit_events(id bigint primary key,table_name text not null,record_id text not null,action text not null,old_record jsonb,new_record jsonb,occurred_at timestamptz not null default clock_timestamp());`);
 for(const f of ['20261203193122_pdde_operational_evidence.sql','20261229050002_pdde_normalized_financial_memory.sql'])
 await db.exec(fs.readFileSync(base+'/supabase/migrations/'+f,'utf8'));
 await db.query("insert into radar_private.pdde_evidence_runs values($1,'radar_pendencias','2020-02-01','2020-01-01','2020-01-31','fixture',$2,'[{\"role\":\"normalizacao_financeira_v1\"}]',clock_timestamp())",[origin,'a'.repeat(64)]);
 const C='04.99.003';await insert(t.sources,source(C,'legacy-source'));await insert(t.accounts,acct(C,'legacy-source'));
 await insert(t.movements,move(C,'legacy',1,55,'legacy-source'));
 const oldCut=await stamp();
 const old=await period(C,oldCut);
 await db.exec(fs.readFileSync(base+'/docs/radar-intelligence/development/publicacao-financeira-v2/CANDIDATO_SQL.sql','utf8'));
 const afterLegacy=await period(C,oldCut);
 eq(afterLegacy.observed_net_cents,old.observed_net_cents);eq(afterLegacy.movement_revisions[0].recorded_at,old.movement_revisions[0].recorded_at);eq(afterLegacy.movement_revisions[0].available_by,null);
 await reject(()=>insert(t.sources,source(A,'no-batch')),/FINANCIAL_BATCH_REQUIRED/);
 // Hash mismatch aborts all rows and frees the keys.
 const p=empty();p.sources.push(source(A,'source-a'),source(B,'source-b'));p.accounts.push(acct(A,'source-a'),acct(B,'source-b'));
 p.statements.push(st(A,'source-a'),st(B,'source-b'));
 p.movements.push(move(A,'deposit',1,100,'source-a'),move(B,'deposit',1,200,'source-b'));
 await reject(async()=>{await db.exec('begin');await insert('pdde_financial_batches',{batch_id:'bad',expected_sha256:'0'.repeat(64)});await insert(t.sources,{...p.sources[0],batch_id:'bad'});await seal('bad');await db.exec('commit')},/FINANCIAL_BATCH_MANIFEST_MISMATCH/);
 eq((await q("select count(*)::int n from radar_private.pdde_financial_sources where school_id=$1",[A]))[0].n,0);
 eq((await preview(p)).counts,{sources:2,accounts:2,statements:2,movements:2,allocations:0});
 await reject(()=>preview({...p,unexpected:[]}),/FINANCIAL_MANIFEST_INVALID_SHAPE/);
 await reject(()=>preview({...p,movements:[1]}),/FINANCIAL_MANIFEST_INVALID_ROW/);
 await reject(()=>preview({...p,sources:[{...p.sources[0],recorded_at:'2020-01-01'}]}),/FINANCIAL_MANIFEST_UNKNOWN_FIELD/);
 // Must not publish from the same transaction, even after correct staging.
 await reject(async()=>{await db.exec('begin');await open('same',p);for(const [k,table] of Object.entries(t))for(const row of p[k])await insert(table,{...row,batch_id:'same'});await seal('same');await publish('same')},/FINANCIAL_PUBLICATION_REQUIRES_LATER_TRANSACTION/);
 eq((await q("select count(*)::int n from radar_private.pdde_financial_batches where batch_id='same'"))[0].n,0);
 // An unsealed batch cannot commit; deliberate constraint flushing doesn't
 // permit extra rows after the exact manifest is sealed.
 await reject(async()=>{await db.exec('begin');await open('unsealed',p);await db.exec('commit')},/FINANCIAL_BATCH_NOT_SEALED/);
 await reject(async()=>{await db.exec('begin');await open('sealed',p);for(const [k,table] of Object.entries(t))for(const row of p[k])await insert(table,{...row,batch_id:'sealed'});await seal('sealed');await db.exec('set constraints all immediate');await insert(t.sources,{...source(A,'extra'),batch_id:'sealed'})},/FINANCIAL_BATCH_ALREADY_SEALED/);
 // Source evidence must be a prior record, not a catalog run created
 // during the same staging transaction and exposed before publication.
 await reject(async()=>{await db.exec('begin');const fake=empty();fake.sources.push({...source(A,'during'),evidence_run_id:'during-run'});await open('during',fake);
   await run("insert into radar_private.pdde_evidence_runs values('during-run','radar_pendencias','2020-02-01','2020-01-01','2020-01-31','fixture',$1,'[]',clock_timestamp())",['b'.repeat(64)]);
   await insert(t.sources,{...fake.sources[0],batch_id:'during'})},/FINANCIAL_BATCH_SOURCE_RUN_MUST_PREEXIST/);
 await stage('batch1',p);
 const staged=await stamp();
 eq(await period(A,staged),null);eq(await period(B,staged),null);
 eq((await cli(A,staged)).estado,'sem_conta_identificada');eq((await cli(A,null)).contas,[]);
 await reject(()=>insert(t.sources,{...source(A,'late'),batch_id:'batch1'}),/FINANCIAL_BATCH_NOT_OPEN_IN_TRANSACTION/);
 const premature=empty();premature.movements.push(move(A,'deposit',2,110,'source-a'));
 await reject(()=>stage('premature',premature),/FINANCIAL_BATCH_(SOURCE|ACCOUNT|PREDECESSOR)_UNPUBLISHED/);
 await publish('batch1');
 const available=(await q("select available_by::text t from radar_private.pdde_financial_publications where batch_id='batch1'"))[0].t;
 const before=(await q("select (available_by-interval '1 microsecond')::text t from radar_private.pdde_financial_publications where batch_id='batch1'"))[0].t;
 eq(await period(A,before),null);eq(await period(B,before),null);
 eq((await period(A,available)).observed_net_cents,100);
 eq((await period(B,available)).observed_net_cents,200);
 eq((await cli(A,available)).contas[0].memoria.observed_net_cents,100);
 eq((await period(A,available)).statement.available_by,(await period(A,available)).movement_revisions[0].available_by);
 const inv=await q("select manifest_sha256,manifest_counts from radar_private.pdde_financial_publications where batch_id='batch1'");
 eq(inv[0].manifest_sha256,await hash(p));eq(inv[0].manifest_counts,{sources:2,accounts:2,statements:2,movements:2,allocations:0});
 // New batch reuses a published source without moving the prior cutoff.
 const next=empty();next.movements.push(move(A,'deposit',2,110,'source-a'));
 await stage('batch2',next);
 eq((await period(A,await stamp())).observed_net_cents,100);
 const blocked=empty();blocked.movements.push(move(A,'deposit',3,120,'source-a'));
 await reject(()=>stage('blocked',blocked),/FINANCIAL_BATCH_PREDECESSOR_UNPUBLISHED/);
 await publish('batch2');
 const later=await stamp();
 eq((await period(A,later)).observed_net_cents,110);
 eq((await period(A,available)).observed_net_cents,100);
 eq((await period(B,later)).observed_net_cents,200);
 // New movement reusing a legacy source does not extend the old window.
 const legacyNext=empty();legacyNext.movements.push(move(C,'legacy',2,56,'legacy-source'));
 await stage('legacy-next',legacyNext);
 eq((await cli(C,oldCut)).contas[0].memoria.observed_net_cents,55);
 await publish('legacy-next');
 eq((await cli(C,oldCut)).contas[0].memoria.observed_net_cents,55);
 eq((await cli(C,null)).contas[0].memoria.observed_net_cents,56);
 // Publication is immutable; replay doesn't create a second marker.
 await reject(()=>publish('batch2'),/duplicate key/);
 await reject(()=>db.exec("update radar_private.pdde_financial_publications set available_by=now()"),/FINANCIAL_MEMORY_APPEND_ONLY/);
 await reject(()=>db.exec("delete from radar_private.pdde_financial_batches"),/FINANCIAL_MEMORY_APPEND_ONLY/);
 // A payment with allocation is invisible in both directions until publication.
 await run("insert into public.audit_events(id,table_name,record_id,action,new_record) values (1,'registered_invoices','nf1','INSERT',$1)",[JSON.stringify({id:'nf1',school_id:A,row_version:1,amount:1.0})]);
 const payment=empty();payment.movements.push(move(A,'payment',1,-100,'source-a',1));payment.allocations.push(alloc(A,'payment',1,'nf1',1));
 await stage('payment-batch',payment);
 const links=async(cut)=>(await q("select radar_private.pdde_financial_invoice_links($1,'nf1',$2::timestamptz) r",[A,cut]))[0].r;
 eq((await links(await stamp())).observed_links,0);
 eq((await cli(A,null,'nf1')).vinculos.observed_links,0);
 await publish('payment-batch');eq((await links(await stamp())).observed_links,1);
 eq((await links(later)).observed_links,0);
 eq((await cli(A,null,'nf1')).vinculos.observed_links,1);
 // Allocation cannot be added to an already published movement.
 const badAllocation=empty();badAllocation.allocations.push(alloc(A,'payment',1,'nf-other',1));
 await reject(()=>stage('allocation-cross',badAllocation),/FINANCIAL_BATCH_ALLOCATION_CROSS_BATCH/);
 // Missing allocation invalidates the whole staged transaction, even if sealed.
 const incomplete=empty();incomplete.movements.push(move(A,'incomplete',1,-100,'source-a',1));
 await reject(()=>stage('incomplete',incomplete),/FINANCIAL_ALLOCATION_SET_INCOMPLETE/);
 eq((await q("select count(*)::int n from radar_private.pdde_financial_batches where batch_id='incomplete'"))[0].n,0);

 for(const role of ['anon','authenticated','service_role']) {
  for(const table of ['pdde_financial_batches','pdde_financial_batch_seals','pdde_financial_publications'])eq((await q("select has_table_privilege($1,'radar_private."+table+"','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') ok",[role]))[0].ok,false);
  eq((await q("select has_function_privilege($1,'radar_private.pdde_financial_batch_inventory(text)','EXECUTE') ok",[role]))[0].ok,false);
 }
 console.log(JSON.stringify({checks,status:'passed',engine:'PGlite disposable'}));
}finally{await db.close();}
