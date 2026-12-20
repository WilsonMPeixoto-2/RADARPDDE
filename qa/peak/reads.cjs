'use strict';
// Acesso restrito à pilha descartável no runner. Nunca registrar senhas, tokens ou corpos.
const { writeFileSync,mkdirSync }=require('node:fs');
const { setTimeout: pause }=require('node:timers/promises');
const base='http://127.0.0.1:54321';
const { PEAK_ANON: apikey, RADAR_AUTH_FIXTURE_PASSWORD: password }=process.env;
if(process.env.RUNNER_ENVIRONMENT!=='github-hosted'||!apikey||!password||process.env.PEAK_HOST!==base)
  throw Error('Local runner only');
mkdirSync('peak-metrics',{recursive:true});
const json=(name,item)=>writeFileSync('peak-metrics/'+name+'.json',JSON.stringify(item,null,1));
const report=(k,v)=>console.log('PEAK_'+k+' '+JSON.stringify(v));
async function post(route,body,key) {
  return fetch(base+route,{method:'POST',redirect:'error',signal:AbortSignal.timeout(45000),
    headers:{apikey,'content-type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
    body:JSON.stringify(body)});
}
async function auth(){
  const keys=[];
  for (let n=1;n<=4;n++){
    const r=await post('/auth/v1/token?grant_type=password',{email:'operational-'+n+'@radar.local',password});
    if(!r.ok) throw Error('Login local retornou '+r.status);
    const token=(await r.json()).access_token;
    if(!token) throw Error('Login vazio');
    keys.push(token);
  }
  const r=await post('/rest/v1/rpc/qa_peak_limits',{},keys[0]);
  if(!r.ok)throw Error('Sonda local indisponível '+r.status);
  const settings=await r.json();
  report('LIMITS',settings);
  if(settings.role!=='authenticated'||settings.limit_ms!==8000||settings.mem!=='2184kB')throw Error('Orçamento incorreto');
  return keys;
}
const fmt=n=>String(n).padStart(3,'0');
const signature=data=>Object.fromEntries(Object.entries(data.entities).map(([k,x])=>[k,x.length]));
const canonical={verifications:962,registeredInvoices:1146,pendencies:1303,pendencyAttempts:189,pendencyContacts:1,assets:247};
async function read(keys,kind,i,month,check,globalRpc='read_operational_context'){
  const school=kind==='school',unit='PERF-ESC-'+fmt(1+(i*7)%88);
  const rpc=school?'read_school_operational_context':globalRpc;
  const args={p_competence_id:month,p_history_statuses:[],...(school?{p_school_id:unit}:{})};
  const t=performance.now();
  try {
    const r=await post('/rest/v1/rpc/'+rpc,args,keys[i%keys.length]);
    const headersMs=Math.round(performance.now()-t);
    const b=await r.arrayBuffer();
    const elapsed=Math.round(performance.now()-t);
    const obs={kind,month,status:r.status,headersMs,ms:elapsed,bytes:b.byteLength};
    if(!r.ok) {
      let code;
      try{code=JSON.parse(Buffer.from(b)).code}catch{}
      obs.code=/^[A-Z0-9]{4,12}$/.test(code||'')?code:'http';
    }else if(check){
      const d=JSON.parse(Buffer.from(b));
      obs.rows=signature(d);
      obs.valid=d.competenceId===month&&Object.keys(canonical).every(k=>Array.isArray(d.entities[k]))
        &&(school? d.schoolId===unit&&d.entities.verifications.length>0
          :month!=='2026-11'||Object.keys(canonical).every(k=>obs.rows[k]===canonical[k]));
    }
    return obs;
  }catch(e){return {kind,month,status:0,ms:Math.round(performance.now()-t),code:e.name};}
}
function stats(rows) {
  const sorted=rows.filter(x=>x.status===200).map(x=>x.ms).sort((a,b)=>a-b);
  const pct=n=>sorted[Math.ceil(sorted.length*n)-1]??null;
  return {n:rows.length,ok:sorted.length,p50:pct(.5),p95:pct(.95),max:pct(1),
    tmo:rows.filter(x=>x.code==='57014').length,f5:rows.filter(x=>x.status>=500).length,
    over8:rows.filter(x=>x.ms>8000).length,transport:rows.filter(x=>!x.status).length};
}
async function wave(keys,n,mode,round,globalRpc='read_operational_context') {
  return Promise.all(Array.from({length:n},(_,j)=>read(keys,
    mode==='global'||(j+round)%2===0?'global':'school',j+round*17,
    (round+j)%4===2?'2026-10':'2026-11',false,globalRpc)));
}
async function run(){
  const keys=await auth();
  const before=[],samples=[];
  for(const month of ['2026-11','2026-10'])for(const kind of ['global','school'])
    before.push(await read(keys,kind,0,month,true));
  report('CONTROL',before);json('before',before);
  if(before.some(x=>!x.valid))throw Error('Controle falhou');
  for(const [n,mode,reps] of [[1,'mixed',8],[4,'mixed',4],[8,'mixed',4],[12,'mixed',4],
    [20,'mixed',4],[26,'mixed',4],[8,'global',3],[16,'global',3],[26,'global',3],[32,'mixed',3],[40,'mixed',3],[50,'mixed',3],[32,'global',3],[40,'global',3],[50,'global',3]]){
    const group=[];
    for(let rep=0;rep<reps;rep++) {
      const rows=await wave(keys,n,mode,rep);
      group.push(...rows);samples.push(...rows.map(x=>({...x,n,mode,rep})));
      await pause(500);
    }
    report('GROUP',{n,mode,reps,global:stats(group.filter(x=>x.kind==='global')),school:stats(group.filter(x=>x.kind==='school'))});
    json('bursts',samples);
  }
  await pause(2000);
  const recovery=await Promise.all(['global','school'].map(k=>read(keys,k,0,'2026-11',true)));
  report('RECOVERY',recovery);json('after',recovery);
  if(recovery.some(x=>!x.valid))throw Error('Recuperação não confirmada');
}
module.exports={auth,read,stats,wave,json,report,pause};
if(require.main===module)run().catch(e=>{console.error(e.name,e.message.slice(0,90));process.exitCode=1});
