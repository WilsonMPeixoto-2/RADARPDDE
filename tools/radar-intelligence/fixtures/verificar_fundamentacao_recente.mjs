import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const require=createRequire(resolve(process.cwd(),'package.json'));
const {PGlite}=require('@electric-sql/pglite');
const root=fileURLToPath(new URL('../../..',import.meta.url));
const db=new PGlite();
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const q=async(s,p=[]) => (await db.query(s,p)).rows;
const base=(n,extra={})=>({tipo:'evento_auditoria_recente',event_id:n,escola:'04.99.001',competencia:'2026-11',programa:'BASIC',classificacao:'alteracao_registrada',origens_catalogo:[],mudancas_registradas:{},detalhes_registrados:{},...extra});
const origin=[{run_id:'fixture-origin',role:'triagem',proof:'identidade'}];
const note={antes:'texto inicial',depois:'texto revisado'};
const row=async(id,items,ts='2026-12-29T12:00:00Z',role='memoria_eventos_recentes_v1')=>q('insert into radar_private.pdde_evidence_runs values($1,$2,$3)',[id,ts,JSON.stringify([{role,itens:items}])]);
const get=async(cut,all=false)=>q(execFileSync('python3',['-B',root+'/tools/radar-intelligence/consulta.py','fundamentacao_recente','--mes','2026-11',...(all?['--todas']:['--escola','04.99.001']),...(cut?['--corte',cut]:[])],{encoding:'utf8'}));
try{
 await db.exec('create schema radar_private; create table radar_private.pdde_evidence_runs(run_id text primary key,recorded_at timestamptz,source_refs jsonb); create table public.audit_events(id bigint primary key, table_name text,record_id text,action text,occurred_at timestamptz,old_record jsonb,new_record jsonb)');
 const a=base(1,{detalhes_registrados:{motivo:note},origens_catalogo:origin});
 const b=base(2,{mudancas_registradas:{notes:{antes:'  ',depois:'registro'}},detalhes_registrados:{observacao:{antes:null,depois:' '}}});
 const c=base(3,{origens_catalogo:origin});
 const d=base(4,{detalhes_registrados:{observacao:{antes:null,depois:'   '}}});
 const e=base(5,{classificacao:'somente_versao_ou_timestamp',detalhes_registrados:{observacao:note}});
 const f=base(6,{detalhes_registrados:{motivo:{antes:'removido',depois:null}}});
 const g=base(7,{envio_verificado:{run_id:'mail',sent_at:'2026-12-22',subject:'fixture'},detalhes_registrados:{observacao:note}});
 const h=base(8,{detalhes_registrados:{errosAtuais:{antes:[],depois:['erro']}}});
 await row('batch',[a,b,c,d,e,f,g,h,base(9),base(10,{escola:'04.99.002'}),base(11,{competencia:'2026-10'}),base(13,{origens_catalogo:[null,{}],envio_verificado:{run_id:'mail'},detalhes_registrados:{errosAtuais:{antes:[null],depois:[' ']}}})]);
 await row('duplicate',[a,base(9,{competencia:'2026-10',escola:'04.99.002'})],'2026-12-29T12:10:00Z');
 await row('irrelevant',[base(12)],'2026-12-29T12:00:00Z','outro');
 const before=await get('2026-12-29T11:59:59Z');eq(before.length,0);eq((await get('2099-01-01T00:00:00Z')).length,0);
 const first=await get('2026-12-29T12:00:00Z');eq(first.length,10);
 eq(first[0].estado_documental,'texto_e_referencia_registrados');eq(first[0].textos_registrados,{'detalhes.motivo':note});
 eq(first[1].estado_documental,'texto_registrado_sem_referencia_individual');eq(first[1].textos_registrados,{'mudancas.notes':{antes:'  ',depois:'registro'}});
 eq(first[2].estado_documental,'referencia_sem_texto_direto');eq(first[3].estado_documental,'sem_texto_ou_referencia_individual');
 eq(first[4].estado_documental,'somente_metadados_ou_classificacao_nao_comprovada');eq(first[5].textos_registrados,{'detalhes.motivo':{antes:'removido',depois:null}});
 eq(first[6].estado_documental,'texto_e_referencia_registrados');eq(first[7].textos_registrados,{'detalhes.errosAtuais':{antes:[],depois:['erro']}});
 const last=await get();eq(last.length,10);eq(Number(last[0].referencias),2);eq(last[0].textos_registrados,first[0].textos_registrados);
 eq(last[8].estado_documental,'variantes_em_conflito');eq(last[8].escola,null);eq(last[8].variantes_em_conflito.length,2);
 eq(last[8].textos_registrados,{});eq(last[8].origens_catalogo,null);
 eq(last[9].estado_documental,'sem_texto_ou_referencia_individual');eq((await get(null,true)).length,11);

 // Exact audit adjacency as a separate chronologic annotation, not attribution.
 const raw=async(id,record,oldValue,newValue,ts='2026-12-28T11:00:00Z')=>{
  await q('insert into public.audit_events values($1,$2,$3,$4,$5,$6,$7)',[id,'pendency_attempts',record,'UPDATE',ts,JSON.stringify(oldValue),JSON.stringify(newValue)]);
  const [h]=await q("select encode(sha256(convert_to(old_record::text,'UTF8')),'hex') old_sha,encode(sha256(convert_to(new_record::text,'UTF8')),'hex') new_sha from public.audit_events where id=$1",[id]);
  return base(id,{table_name:'pendency_attempts',record_id:record,action:'UPDATE',occurred_at:ts,old_sha:h.old_sha,new_sha:h.new_sha,versao_anterior:String(oldValue.row_version),versao_posterior:String(newValue.row_version)});
 };
 const v1={row_version:1,payload:{status:'aguardando'}},
       v2={row_version:2,payload:{status:'analisada'}},
       v3={row_version:3,result:'incorreto',analyzed_at:'2026-12-28T11:00:00Z',payload:{status:'analisada',observacaoAnalise:'Conferir prova sintética.',resultado:'incorreto'}};
 const linkText={detalhes_registrados:{observacaoAnalise:{antes:null,depois:'Conferir prova sintética.'}}};
 const start=await raw(20,'t1',v1,v2),end={...(await raw(21,'t1',v2,v3)),...linkText};
 await row('seq-start',[start],'2026-12-29T12:20:00Z');
 await row('seq-end',[end],'2026-12-29T12:30:00Z');
 const find=(rows,id)=>rows.find(x=>x.evento===String(id));
 const cut=await get('2026-12-29T12:25:00Z');eq(find(cut,20).sucessor_auditoria,null);
 const after=await get('2026-12-29T12:30:00Z');
 const seq=find(after,20);
 eq(seq.estado_documental,'sem_texto_ou_referencia_individual');
 eq(seq.sucessor_auditoria.estado,'sucessor_exato_indexado');eq(Number(seq.sucessor_auditoria.evento),21);
 eq(Number(seq.sucessor_auditoria.intervalo_ms),0);eq(seq.sucessor_auditoria.versao_posterior,'3');
 eq(seq.sucessor_auditoria.texto_reanalise_posterior,'Conferir prova sintética.');
 eq(seq.sucessor_auditoria.resultado_reanalise_posterior,'incorreto');
 eq(seq.sucessor_auditoria.data_reanalise_posterior,'2026-12-28T11:00:00Z');
 eq(seq.textos_registrados,{});
 // Future conflict suppresses the successor; replay before the conflict is still valid.
 await row('seq-conflict',[{...end,detalhes_registrados:{observacaoAnalise:{antes:null,depois:'diferente'}}}],'2026-12-29T12:40:00Z');
 eq(find(await get(),20).sucessor_auditoria,null);
 eq(Number(find(await get('2026-12-29T12:35:00Z'),20).sucessor_auditoria.evento),21);
 // Unindexed intermediate event may never be skipped, even if state later matches.
 const x=await raw(30,'t2',v1,v2);await raw(31,'t2',v2,v2);
 const y={...(await raw(32,'t2',v2,v3)),...linkText};await row('gap',[x,y]);
 eq(find(await get(),30).sucessor_auditoria,null);
 // Same record/version but other school must not expose successor content.
 const z=await raw(40,'t3',v1,v2),zz={...(await raw(41,'t3',v2,v3)),escola:'04.99.002',...linkText};await row('scope',[z,zz]);
 eq(find(await get(),40).sucessor_auditoria,null);
 // SHA mismatch or different actual preimage rejects inference.
 const k=await raw(50,'t4',v1,v2),kk={...(await raw(51,'t4',v2,v3)),old_sha:'0'.repeat(64),...linkText};await row('hash',[k,kk]);
 eq(find(await get(),50).sucessor_auditoria,null);
 const l=await raw(60,'t5',v1,v2),ll={...(await raw(61,'t5',{...v2,payload:{status:'diferente'}},v3)),...linkText};await row('old',[l,ll]);
 eq(find(await get(),60).sucessor_auditoria,null);
 // Catalog text that does not match exact canonical successor is not relayed.
 const m=await raw(70,'t6',v1,v2),mm={...(await raw(71,'t6',v2,v3)),detalhes_registrados:{observacaoAnalise:{antes:null,depois:'texto incompatível'}}};await row('note',[m,mm]);
 const safe=find(await get(),70).sucessor_auditoria;eq(Number(safe.evento),71);eq(safe.texto_reanalise_posterior,undefined);
 // Changed version metadata is not trusted.
 const nn=await raw(80,'t7',v1,v2),oo={...(await raw(81,'t7',v2,v3)),versao_anterior:'99',...linkText};await row('version',[nn,oo]);
 eq(find(await get(),80).sucessor_auditoria,null);
 console.log(JSON.stringify({status:'passed',checks}));
}finally{await db.close()}
