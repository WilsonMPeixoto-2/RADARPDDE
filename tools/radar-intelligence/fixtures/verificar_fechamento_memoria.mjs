// PostgreSQL WASM descartável. Nunca executar contra dados institucionais.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(resolve(process.cwd(),'package.json'));
const {PGlite}=require('@electric-sql/pglite');
const root=fileURLToPath(new URL('../../../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
const db=new PGlite();
let n=0;
const yes=(v,msg)=>{assert(v,msg);n++};
const equal=(a,b,msg)=>{assert.deepEqual(a,b,msg);n++};
const reject=async(f,pattern)=>{await assert.rejects(f,pattern);n++};
const ids={school:'04.99.987',other:'04.99.988',mes:'2026-11',program:'BASIC'};
const past='2026-01-01T00:00:00Z';
let seq=0;
const now=()=>new Date().toISOString();
const obj=(id,school=ids.school,program=ids.program,version=1)=>({id,school_id:school,competence_origin:ids.mes,program_id:program,row_version:version});
const evt=async(table,id,action,old,newer)=>{
 const r=await db.query('insert into public.audit_events(table_name,record_id,action,old_record,new_record,occurred_at) values($1,$2,$3,$4::jsonb,$5::jsonb,clock_timestamp()) returning id,occurred_at',[table,id,action,old?JSON.stringify(old):null,newer?JSON.stringify(newer):null]);return Number(r.rows[0].id);
};
const ref=(id,program=ids.program,previous=null)=>({
 role:'memoria_analise_v1',contrato:2,escola:ids.school,competencia:ids.mes,programa:program,tarefa:'analise_tecnica',
 rodada:id,anterior:previous,executor:'agente-sintetico',observado_em:past,analisado_em:now(),estado:'concluida',
 proximo_ato:'Aguardar nova entrega',fontes:[{id:'f',estado:'reutilizada',versao:'1',localizacao:'sintetica',observacao:'valor teste'}],
 conclusoes:[{id:'c',fontes:['f'],analise:'teste',decisao:'teste',estado:'comprovada',regra:'regra teste',regra_sha256:'a'.repeat(64)}],
 criterios_verificados:[{conclusao:'c',tipo:'fonte_regra_atual',sha256:'a'.repeat(64)}],operacoes:[],aprendizados:[],sem_novo_aprendizado:'teste',lacunas:[]
});
const insert=async(v)=>db.query("insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs) values($1,'radar_pendencias','2026-12-29','2026-11-01','2026-11-30','Teste',repeat('a',64),$2::jsonb)",[v.rodada,JSON.stringify([v])]);
const op=(event,record,table='pendencies',action='UPDATE',before=1,after=2)=>({conclusao:'c',registro:record,tabela:table,evento_auditoria:event,acao_auditoria:action,antes:before,depois:after,estado:'confirmada',releitura:'id/versão relidos'});
const queue=()=>db.query('select event_id,escola,competencia,programa,estado_memoria from radar_private.pdde_analysis_memory_queue order by event_id');
try{
 await db.exec("create role anon;create role authenticated;create role service_role;create table public.audit_events(id bigint generated always as identity primary key,table_name text,record_id text,action text,old_record jsonb,new_record jsonb,occurred_at timestamptz);create index audit_events_record_idx on public.audit_events(table_name,record_id,occurred_at desc);"+read('supabase/migrations/20261203193122_pdde_operational_evidence.sql'));
 // Historical event and passage predate installation; no synthetic backlog.
 const pre=await evt('pendencies','p0','INSERT',null,obj('p0'));
 const old=ref('legacy','QUALITY');delete old.contrato;await insert(old);
 await db.exec(read('supabase/migrations/20261229050031_pdde_analysis_memory_closure.sql'));
 equal((await queue()).rows.length,0,'install does not create synthetic historical debt');
 // Human operation continues independently from passage (no business table trigger).
 const initial=await evt('pendencies','p1','INSERT',null,obj('p1'));
 const update=await evt('pendencies','p1','UPDATE',obj('p1'),obj('p1',ids.school,ids.program,2));
 const attempt=await evt('pendency_attempts','t1','INSERT',null,{id:'t1',pendency_id:'p1',row_version:1});
 const other=await evt('pendencies','p2','UPDATE',obj('p2',ids.other),obj('p2',ids.other,ids.program,2));
 const noScope=await evt('pendency_attempts','t2','INSERT',null,{id:'t2',pendency_id:'unknown',row_version:1});
 const noProgram=await evt('assets','b1','INSERT',null,{id:'b1',school_id:ids.school,competence_id:ids.mes,row_version:1});
 let rows=(await queue()).rows;
 equal(rows.length,6);
 yes(rows.some(x=>Number(x.event_id)===attempt&&x.escola===ids.school&&x.programa===ids.program),'parent scope as of event');
 yes(rows.some(x=>Number(x.event_id)===noScope&&x.estado_memoria==='recorte_nao_identificado'),'unknown parent is not inferred');
 yes(rows.some(x=>Number(x.event_id)===noProgram&&x.programa===null),'asset without program remains unassigned');
 yes(rows.every(x=>x.estado_memoria!=='passagem_vinculada'),'no assumption of AI action');
 const invalid=ref('bad-other');invalid.operacoes=[op(other,'p2')];
 await reject(()=>insert(invalid),/Evento\/versão\/recorte/);
 const invalid2=ref('bad-version');invalid2.operacoes=[op(update,'p1','pendencies','UPDATE',1,99)];
 await reject(()=>insert(invalid2),/Evento\/versão\/recorte/);
 const invalid3=ref('bad-table');invalid3.operacoes=[op(update,'p1','verifications')];
 await reject(()=>insert(invalid3),/Evento\/versão\/recorte/);
 const invalid4=ref('bad-program');invalid4.operacoes=[op(noProgram,'b1','assets','INSERT',null,1)];
 await reject(()=>insert(invalid4),/Evento\/versão\/recorte/);
 const invalid5=ref('bad-proof');invalid5.conclusoes[0].fontes=['inexistente'];
 await reject(()=>insert(invalid5),/referência de fonte ausente/);
 const invalid6=ref('bad-final');invalid6.lacunas=[{descricao:'falta documento',material:true}];
 await reject(()=>insert(invalid6),/Não concluir/);
 const invalid7=ref('bad-legacy');delete invalid7.contrato;
 await reject(()=>insert(invalid7),/contrato de fechamento v2/);
 const invalid8=ref('bad-predecessor',ids.program,'legacy');
 await reject(()=>insert(invalid8),/Antecessor ausente/);
 const valid=ref('passagem-1');valid.operacoes=[op(update,'p1'),op(attempt,'t1','pendency_attempts','INSERT',null,1)];
 // Ensure event time is no later than analysis time from database.
 valid.analisado_em=(await db.query('select clock_timestamp() as t')).rows[0].t.toISOString();
 await insert(valid);n++;
 rows=(await queue()).rows;
 equal(rows.filter(x=>x.estado_memoria==='passagem_vinculada').length,2);
 yes(rows.some(x=>Number(x.event_id)===initial&&x.estado_memoria==='sem_passagem_vinculada'),'later version does not silently cover a prior event');
 const newroot=ref('duplicate-root');
 await reject(()=>insert(newroot),/unique constraint/);
 const next=ref('passagem-2',ids.program,'passagem-1');await insert(next);n++;
 const branch=ref('duplicate-child',ids.program,'passagem-1');
 await reject(()=>insert(branch),/unique constraint/);
 const assigned=ref('asset-unknown','SEM_PROGRAMA');assigned.operacoes=[op(noProgram,'b1','assets','INSERT',null,1)];
 assigned.analisado_em=(await db.query('select clock_timestamp() as t')).rows[0].t.toISOString();
 await insert(assigned);n++;
 equal((await queue()).rows.filter(x=>x.estado_memoria==='passagem_vinculada').length,3);
 await reject(()=>db.query("update radar_private.pdde_evidence_runs set title='alterado' where run_id='passagem-1'"),/imutável/);
 await reject(()=>db.query("delete from radar_private.pdde_evidence_runs where run_id='legacy'"),/imutável/);
 const acl=(await db.query("select has_table_privilege('authenticated','radar_private.pdde_analysis_memory_queue','select') as aut,has_table_privilege('anon','radar_private.pdde_analysis_memory_start','select') as anon,has_table_privilege('service_role','radar_private.pdde_analysis_audit_scope','select') as service")).rows[0];
 equal(acl,{aut:false,anon:false,service:false});
 equal(Number((await db.query('select count(*) n from public.audit_events')).rows[0].n),7,'all audit events preserved');
 console.log(n+' verificações PostgreSQL da fila e fechamento aprovadas');
} finally {await db.close();}
