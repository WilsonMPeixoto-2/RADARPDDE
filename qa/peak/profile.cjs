'use strict';
// Diagnóstico somente em Supabase descartável, sem copiar dados institucionais.
// EXPLAIN do SELECT interno sob o mesmo papel e identidade da RPC; SHA e hash de
// conteúdo provam qual versão e envelope foram analisados. Não altera a função.
const {auth,read,json,report,pause}=require('./reads.cjs');
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const migration='supabase/migrations/20261218053000_optimize_read_operational_context.sql';
const source=readFileSync(migration,'utf8');
const start=source.indexOf('    with\n');
const end=source.indexOf('    into v_result;',start);
assert.ok(start>=0 && end>start,'SELECT canônico não localizado');
const template=source.slice(start,end).trim();
assert.ok(template.includes('selected_invoice_keys') && template.includes('jsonb_build_object'));
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
function sqlAs(identity,statement){
  const input=[
    'begin isolation level repeatable read read only;',
    "set local role authenticated;",
    "set local statement_timeout='8s';",
    "set local search_path=pg_catalog,public;",
    "set local work_mem='8MB';",
    "set local request.jwt.claims="+quote(JSON.stringify({sub:identity,role:'authenticated'}))+";",
    statement+';',
    'rollback;'
  ].join('\n');
  return execFileSync('docker',['exec','-i','supabase_db_radar-pdde','psql','-X','-qAt','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],
    {input,encoding:'utf8',maxBuffer:8*1024*1024}).trim();
}
function query(month,history){
  assert.match(month,/^\d{4}-\d{2}$/);
  const m=quote(month)+'::text';
  const h='array['+history.map(quote).join(',')+']::text[]';
  return {m,h,select:template.replace(/\bp_competence_id\b/g,m).replace(/\bv_history_statuses\b/g,h)};
}
function planSummary(raw){
  const records=[];
  function visit(n,depth=0){
    const loops=n['Actual Loops']||0;
    records.push({depth,node:n['Node Type'],relation:n['Relation Name']||null,
      subplan:n['Subplan Name']||null,cte:n['CTE Name']||null,loops,
      inclusiveMs:Math.round((n['Actual Total Time']||0)*loops*100)/100,
      rows:n['Actual Rows']||0,filtered:n['Rows Removed by Filter']||0,
      sharedHit:n['Shared Hit Blocks']||0,sharedRead:n['Shared Read Blocks']||0,
      tempRead:n['Temp Read Blocks']||0,tempWritten:n['Temp Written Blocks']||0});
    for(const p of n.Plans||[])visit(p,depth+1);
  }
  visit(raw.Plan);
  return {planningMs:raw['Planning Time'],executionMs:raw['Execution Time'],
    tempRead:raw.Plan['Temp Read Blocks']||0,tempWritten:raw.Plan['Temp Written Blocks']||0,
    nodeCount:records.length,
    // Tempos inclusivos de nós aparentados não devem ser somados.
    nodes:records.sort((a,b)=>b.inclusiveMs-a.inclusiveMs)};
}
async function main(){
  const keys=await auth();
  const identity=JSON.parse(Buffer.from(keys[0].split('.')[1],'base64url')).sub;
  assert.match(identity,/^[0-9a-f-]{36}$/i);
  assert.equal(sqlAs(identity,'select auth.uid()::text'),identity);
  const control=await read(keys,'global',0,'2026-11',true);
  assert.equal(control.valid,true,'RPC real não reproduziu fixture');
  report('PROFILE_CONTROL',{valid:control.valid,rows:control.rows,ms:control.ms});
  const result=[];
  for(const [month,history] of [['2026-11',[]],['2026-10',[]],['2026-11',['Resolvida','Cancelada']]]){
    const q=query(month,history);
    const equality=sqlAs(identity,'select md5(public.read_operational_context('+q.m+','+q.h+')::text)=md5(('+q.select+')::text)');
    assert.equal(equality,'t','SELECT e envelope canônico divergiram');
    for(let round=0;round<3;round++){
      const raw=JSON.parse(sqlAs(identity,'explain (analyze,buffers,format json,timing on,summary on) '+q.select));
      const profile=planSummary(raw[0]);
      const item={month,history,round,parity:true,...profile};
      result.push(item);
      report('PLAN',{month,history,round,parity:true,executionMs:profile.executionMs,
        planningMs:profile.planningMs,tempRead:profile.tempRead,tempWritten:profile.tempWritten,
        top:profile.nodes.slice(0,12)});
      json('rpc-profile',result);
      await pause(500);
    }
  }
  const recovery=await read(keys,'global',0,'2026-11',true);
  assert.equal(recovery.valid,true);
  report('PROFILE_RECOVERY',{valid:recovery.valid,ms:recovery.ms});
}
main().catch(e=>{console.error(e.name, String(e.message).slice(0,240));process.exitCode=1;});
