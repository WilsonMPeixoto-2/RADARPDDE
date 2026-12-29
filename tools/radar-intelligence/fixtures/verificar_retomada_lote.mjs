// Fixture inteiramente sintética, PostgreSQL descartável, nenhuma conexão institucional.
import { createRequire } from 'node:module';
import {resolve} from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(resolve(process.cwd(),'package.json'));
const {PGlite}=require('@electric-sql/pglite');
const sql=fs.readFileSync(new URL('../consultas/retomada.sql',import.meta.url),'utf8');
const db=new PGlite();
const render=(s,codes)=>s.replace("array['04.00.000']","array["+codes.map(x=>"'"+x+"'").join(",")+"]").replace("null::text as programa","'BASIC'::text as programa");
const canon=(x)=>{if(Array.isArray(x))return x.map(canon).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).filter(([k])=>k!=='consultado_em').sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canon(v)]));return x};
try{
 await db.exec(`create schema radar_private;create table public.schools(id text primary key,designation text);
 create table radar_private.pdde_evidence_runs(run_id text primary key,kind text,observed_on date,scope_start date,scope_end date,title text,fingerprint_sha256 text,source_refs jsonb,recorded_at timestamptz default now());
 create table radar_private.pdde_pendency_snapshots(run_id text,school_code text,competence_origin text,pendency_id text);
 create table radar_private.pdde_mail_dispatches(run_id text,school_code text);
 create table radar_private.pdde_quality_sources(run_id text,school_code text);`);
 const codes=Array.from({length:27},(_,i)=>'04.99.'+String(i+1).padStart(3,'0'));
 for(const c of codes)await db.query('insert into schools values($1,$1)',[c]);
 const seed=async(id,refs,scope=['2026-01-01','2026-12-31'])=>db.query("insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,source_refs) values($1,'radar_pendencias','2026-12-29',$2,$3,$4)",[id,...scope,JSON.stringify(refs)]);
 for(let i=0;i<24;i++){
  const dados=Array.from({length:60},(_,j)=>({school_id:codes[j%27],competence_id:j%4===0?'2026-10':'2026-11',program_id:j%2?'BASIC':'PROEC',id:'n'+i+'-'+j,payload:'x'.repeat(256)}));
  await seed('rodada-'+i,[{role:'despesas',dados},{role:'inventario_parcial_v1',posicoes:[{escola:codes[1],id:'p'+i}]},{role:'despesas_em_outubro_com_pagamento_em_novembro',dados:[{escola:codes[2],competencia:'2026-10',id:'cross'+i}]}]);
 }
 for(let i=0;i<2;i++)await seed('relatorio-'+i,[{role:'relatorio_historico_reconstruido_v1',fichas:Object.fromEntries(codes.map(c=>[c,{escola:c,programa:'BASIC',texto:'x'.repeat(4000),ref:i}]))}]);
 await seed('textos',[{role:'textos_operacionais',dados:[{id:'p1',competencia:'2026-11'},{id:'p2'},{id:'ausente'},{escola:codes[0],id:'p1',competencia:'2026-11'}]}]);
 await db.exec("insert into radar_private.pdde_pendency_snapshots values('textos','04.99.001','2026-11','p1'),('textos','04.99.002','2026-11','p2'),('textos','04.99.002','2026-11','p2')");
 await seed('pass1',[{role:'memoria_analise_v1',escola:codes[0],competencia:'2026-11',programa:'BASIC',tarefa:'consulta',anterior:null}]);
 await seed('pass2',[{role:'memoria_analise_v1',escola:codes[0],competencia:'2026-11',programa:'BASIC',tarefa:'consulta',anterior:'pass1'}]);
 await seed('individual',[{role:'minuta_revisao_documental',escola:codes[2]}]);
 await seed('marco',[{role:'marco_continuidade_v1'},{role:'despesas',dados:[{escola:codes[0],id:'invisivel'}]}]);
 await seed('fora',[{role:'despesas',dados:[{escola:codes[0],id:'fora'}]}],['2026-01-01','2026-02-28']);
 const started=performance.now();
 const bulk=(await db.query(render(sql,codes))).rows;
 const elapsed=performance.now()-started;
 const individual=[];
 for(const c of codes) individual.push(...(await db.query(render(sql,[c]))).rows);
 assert.deepEqual(canon(bulk),canon(individual));
 assert.equal(bulk.length,27);
 const all=bulk.flatMap(x=>x.rodadas_identificadas.flatMap(y=>y.memoria));
 assert.equal(all.length,1188);
 assert.equal(bulk[0].rodadas_identificadas.flatMap(x=>x.memoria).length,54);
 assert.equal(bulk[0].estado_retomada,'retomada_formal_disponivel');
 assert.equal(bulk[0].pontos_de_retomada[0].candidatos[0].rodada,'pass2');
 assert.equal(all.filter(x=>x.dados.id==='p2'&&x.papel==='textos_operacionais').length,1);
 assert.equal(all.filter(x=>x.dados.id==='ausente'||x.dados.id==='invisivel'||x.dados.id==='fora').length,0);
 assert.equal(all.filter(x=>x.escopo==='pagamento_novembro_origem_outubro').length,24);
 assert.equal(all.filter(x=>x.tipo==='ficha').length,54);
 assert.equal(all.filter(x=>x.tipo==='registro_individual').length,1);
 console.log('Retomada: 27 escolas, 1188 referências, paridade integral dos recortes individuais; '+Math.round(elapsed)+' ms (sintético, sem limiar temporal).');
}finally{await db.close()}
