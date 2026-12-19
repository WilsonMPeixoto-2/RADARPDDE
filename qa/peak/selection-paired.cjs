'use strict';
// Contraprova de uma única hipótese no runner descartável: substituir seleção e
// releitura das avaliações por uma passagem sob a mesma RLS. Sem migrations.
const {auth,read,wave,stats,report,json,pause}=require('./reads.cjs');
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const source=readFileSync('supabase/migrations/20261218053000_optimize_read_operational_context.sql','utf8').replace(/\r\n/g,'\n');
const start=source.indexOf('create or replace function public.read_operational_context(');
const end=source.indexOf('$function$;',start);
assert.ok(start>=0&&end>start);
const published=source.slice(start,end+'$function$;'.length);
const candidate=published.replace(
 /    selected_verification_ids as materialized \([\s\S]*?\n    \),\n    selected_asset_ids/,
 `    selected_verification_ids as materialized (
        select v.*
        from public.verifications v
        where v.competence_id = p_competence_id
           or exists (
                select 1
                from verification_dependency_contexts c
                where c.school_id = v.school_id
                  and c.competence_id = v.competence_id
                  and (c.program_id is null or c.program_id = v.program_id)
           )
    ),
    selected_asset_ids`
).replace(
 /select v\.\*\n\s+from public\.verifications v\n\s+join selected_verification_ids s on s\.id = v\.id\n\s+order by v\.id/,
 'select v.*\n                        from selected_verification_ids v\n                        order by v.id'
);
assert.notEqual(candidate,published);
assert.ok(candidate.includes('from selected_verification_ids v') && !candidate.includes('join selected_verification_ids s'));
assert.ok(candidate.includes('security invoker') && candidate.includes("set work_mem = '8MB'"));
const db=input=>execFileSync('docker',['exec','-i','supabase_db_radar-pdde','psql','-X','-qAt','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',maxBuffer:4*1024*1024}).trim();
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
async function hashes(keys){
  const output=[];
  for(const key of keys){
    const user=JSON.parse(Buffer.from(key.split('.')[1],'base64url')).sub;
    assert.match(user,/^[0-9a-f-]{36}$/i);
    const claims=quote(JSON.stringify({sub:user,role:'authenticated'}));
    for(const [m,h] of [['2026-11',[]],['2026-10',[]],['2026-11',['Resolvida','Cancelada']]]){
      output.push(db("begin read only; set local role authenticated; set local request.jwt.claims="+claims+"; set local statement_timeout='8s'; select md5(public.read_operational_context("+quote(m)+",array["+h.map(quote).join(',')+"]::text[])::text); rollback;"));
    }
  }
  return output;
}
function stat(){return JSON.parse(db(readFileSync('qa/peak/stats.sql','utf8')))}
function sum(a,key){return a.filter(x=>x.rpc==='global').reduce((acc,x)=>acc+x[key],0)}
async function run(){
  const keys=await auth();
  const output=[];
  let baseline;
  try{
    for(const [idx,variant] of ['published','candidate','candidate','published'].entries()){
      db(variant==='published'?published:candidate);
      const control=await read(keys,'global',0,'2026-11',true);
      assert.equal(control.valid,true,'controle RPC/RLS');
      if(idx<2){
        const digest=await hashes(keys);
        assert.equal(digest.length,12);
        if(idx===0)baseline=digest;
        else assert.deepEqual(digest,baseline,'conteúdo da RPC divergente em papel autenticado');
        report('PARITY',{variant,identities:4,contexts:3,exact:true});
      }
      const before=stat();
      for(const [n,mode] of [[1,'global'],[26,'mixed'],[50,'global'],[50,'mixed']]){
        const rows=await wave(keys,n,mode,idx<2?0:1);
        const summary={idx,variant,n,mode,...stats(rows),pool:rows.filter(x=>x.code==='PGRST003').length};
        report('SELECTION_PAIR',summary);
        output.push({...summary,rows});
        json('selection-paired',output);
        await pause(1000);
      }
      const after=stat();
      const calls=sum(after,'calls')-sum(before,'calls');
      report('SELECTION_PG',{idx,variant,calls,meanMs:Math.round((sum(after,'totalExecMs')-sum(before,'totalExecMs'))/Math.max(1,calls)),tempWritten:sum(after,'tempWrite')-sum(before,'tempWrite'),sharedRead:sum(after,'blocksRead')-sum(before,'blocksRead')});
    }
  } finally {db(published);}
  const recovery=await read(keys,'global',0,'2026-11',true);
  assert.equal(recovery.valid,true);
  report('SELECTION_RECOVERY',{valid:true,ms:recovery.ms});
}
run().catch(e=>{console.error(e.name,String(e.message).slice(0,250));process.exitCode=1;});
