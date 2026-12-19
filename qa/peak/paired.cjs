'use strict';
// Só o runner local descartável. Alternar a função mantém idênticos servidor, volume, CLI, pool e papéis.
const {auth,read,wave,stats,report,pause,json}=require('./reads.cjs');
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const db=input=>execFileSync('docker',['exec','-i','supabase_db_radar-pdde','psql','-X','-qAt','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],
  {input,encoding:'utf8'}).trim();
const old='supabase/migrations/20260929143215_read_operational_context.sql';
const published='supabase/migrations/20261218053000_optimize_read_operational_context.sql';
function install(file){
  const s=readFileSync(file,'utf8');
  const start=s.indexOf('create or replace function public.read_operational_context(');
  const end=s.indexOf('$function$;');
  if(start<0||end<start) throw Error('Definição não encontrada');
  db(s.slice(start,end+'$function$;'.length));
  const v=db("select coalesce(array_to_string(proconfig,','),'') from pg_proc where oid='public.read_operational_context(text,text[])'::regprocedure;");
  if(v.includes('work_mem')!==(file===published))throw Error('Definição fora do contrato');
}
function summary(rows){
  const result=stats(rows);
  result.pool=rows.filter(x=>x.code==='PGRST003').length;
  return result;
}
async function bounded(keys,n,mode,round,limit){
  let next=0;
  const items=[],t=performance.now();
  await Promise.all(Array.from({length:limit},async()=>{
    while(next<n){
      const j=next++;
      const queueMs=Math.round(performance.now()-t);
      const r=await read(keys,mode==='global'||(j+round)%2===0?'global':'school',
        j+round*17,(round+j)%4===2?'2026-10':'2026-11',false);
      items.push({...r,j,queueMs,endToEndMs:Math.round(performance.now()-t)});
    }
  }));
  return items;
}
async function run(){
  const keys=await auth(),series=[];
  // Compara o JSON completo no mesmo banco local, incluindo histórico.
  let control;
  for(const [idx,file] of [published,old,old,published].entries()){
    install(file);
    const label=file===published?'published':'previous';
    const sig=db("select md5(public.read_operational_context(m,s)::text) from (values ('2026-10',array[]::text[]),('2026-11',array[]::text[]),('2026-11',array['Resolvida','Cancelada'])) as t(m,s) order by m,cardinality(s);");
    if(!control)control=sig;
    if(sig!==control||sig.split('\n').length!==3)throw Error('Divergência de conteúdo');
    for(const kind of ['school','global']){
      const r=await read(keys,kind,0,'2026-11',true);
      if(!r.valid)throw Error('Falhou controle RLS '+kind);
    }
    const st=()=>JSON.parse(db(readFileSync('qa/peak/stats.sql','utf8')));
    const before=st();
    // Mesmo mês, ordem e unidade a cada par. As duas passagens usam escolas distintas.
    const rep=idx<2?0:1;
    for(const [n,mode] of [[26,'mixed'],[50,'mixed'],[26,'global'],[50,'global']]){
      const rows=await wave(keys,n,mode,rep);
      const summaryRow={idx,label,mode,n,...summary(rows)};
      report('PAIR',summaryRow);
      series.push({idx,label,n,mode,rep,rows});
      json('paired',series);
      await pause(850);
    }
    const after=st();
    const delta=(arr,k)=>arr.filter(x=>x.rpc==='global').reduce((a,x)=>a+x[k],0);
    const diff=k=>delta(after,k)-delta(before,k);
    report('PG_PAIR',{idx,label,parity:true,calls:diff('calls'),read:diff('tempRead'),written:diff('tempWrite'),
      meanMs:Math.round(diff('totalExecMs')/Math.max(diff('calls'),1))});
  }
  for(const mode of ['mixed','global']){
    for(const rep of [0,1]){
      const rows=await bounded(keys,50,mode,rep,5);
      const total=stats(rows.map(x=>({...x,ms:x.endToEndMs})));
      report('LIMITED',{mode,rep,limit:5,...summary(rows),totalP95:total.p95,totalMax:total.max});
      json('limited-'+mode+rep,rows);
      await pause(850);
    }
  }
  const check=await read(keys,'global',0,'2026-11',true);
  report('RESTORED',check);
  if(!check.valid)throw Error('Recuperação não confirmada');
}
run().catch(e=>{console.error(e.name,e.message.slice(0,160));process.exitCode=1;})
  .finally(()=>install(published));