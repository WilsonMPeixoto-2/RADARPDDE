// Disposable PostgreSQL WASM; no institutional data or credentials.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(resolve(process.cwd(),'package.json'));
const { PGlite }=require('@electric-sql/pglite');
const root=fileURLToPath(new URL('../../../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
const db=new PGlite();
const orig=read('tools/radar-intelligence/consultas/retomada.sql');
const cov=read('tools/radar-intelligence/consultas/cobertura_memoria.sql');
const migrations=read('supabase/migrations/20261203193122_pdde_operational_evidence.sql');
const scopes=['2026-09','2026-10','2026-11','2026-12'];
const schoolIds=['04.99.987','04.99.988','04.99.989'];
const A=schoolIds[0],B=schoolIds[1],C=schoolIds[2];
const row=(role,fields)=>({role,...fields});
const make=(id,period,refs)=>({id,period,refs});
const fixtures=[
 make('dados-outubro-novembro',['2026-10-01','2026-11-30'],[
   row('despesas',{dados:[{school_id:A,competence_id:'2026-11',id:'certo',valor:100},{school_id:A,competence_id:'2026-10',id:'out-mes'},{school_id:B,competence_id:'2026-11',id:'outra-escola'}]}),
   row('despesas_em_outubro_com_pagamento_em_novembro',{dados:[{school_id:A,competence_origin:'2026-10',id:'pagamento-nov'}]}),
   row('textos_operacionais',{dados:[{id:'p1',competencia:'2026-11'},{id:'p2'},{id:'ausente'}]}),
   row('inventario_parcial_v1',{posicoes:[{escola:A,id:'sem-mes'}]}),
   row('conferencia_minutas_novembro',{achados:[{school_code:A,id:'achado'}]}),
   row('minutas_versionadas_2026_12_22',{minutas:[{codigo:B,id:'minuta'}]}) ]),
 make('relatorio-antigo',['2026-11-01','2026-11-30'],[
   row('memoria_reconstruida_v1',{fichas:{[A]:{historico:true}}}),
   row('minuta_revisao_documental',{escola:A}),
   row('memoria_analise_v1',{escola:B,competencia:'2026-11',programa:'BASIC',tarefa:'consulta',anterior:null})]),
 make('marco-ignore',['2026-10-01','2026-11-30'],[
   row('marco_continuidade_v1',{}),row('despesas',{dados:[{escola:C,id:'nao-contar'}]})]),
 make('vinculos-apenas',['2026-09-01','2026-09-30'],[row('outro',{})]),
 ...[
   ['competencia-exata',{competencia:'2026-10'},'2026-10'],
   ['mes-exato',{mes:'2026-11'},'2026-11'],
   ['competence-id',{competence_id:'2026-10'},'2026-10'],
   ['origem-exata',{competence_origin:'2026-11'},'2026-11'],
   ['concordantes',{competencia:'2026-10',mes:' 2026-10 '},'2026-10'],
   ['conflitantes',{competencia:'2026-10',mes:'2026-11'},null],
   ['invalida',{competencia:'2026-13'},null],
   ['fora-da-rodada',{competencia:'2026-09'},null],
   ['ausente',{},null],
   ['vazio',{competencia:' ',mes:'2026-11'},'2026-11']
 ].map(([id,fields])=>make('ficha-'+id,['2026-10-01','2026-11-30'],[
   row('relatorio_historico_reconstruido_v1',{fichas:{[A]:{...fields,escola:A,id}}})
 ]))
];
try{
  await db.exec("create role anon;create role authenticated;create role service_role;create table public.schools(id text primary key,designation text);create table public.programs(id text primary key,name text);insert into public.programs values('BASIC','PDDE Básico');"+migrations);
  await db.exec(`create table radar_private.pdde_financial_sources(school_id text,source_key text,evidence_run_id text,recorded_at timestamptz,batch_id text);
 create table radar_private.pdde_financial_statement_revisions(school_id text,source_key text,period_start date,period_end date,recorded_at timestamptz,batch_id text);
 create table radar_private.pdde_financial_movement_revisions(school_id text,source_key text,effective_on date,competence_id text,recorded_at timestamptz,batch_id text);`);
  for(const s of schoolIds) await db.query('insert into public.schools values($1,$1)',[s]);
  for(const f of fixtures) await db.query("insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs) values($1,'radar_pendencias','2026-12-29',$2,$3,$1,repeat('a',64),$4::jsonb)",[f.id,...f.period,JSON.stringify(f.refs)]);
  // Read only fixture: directly seed the minimum required evidence fields.
  await db.query("insert into radar_private.pdde_pendency_snapshots(run_id,pendency_id,school_code,competence_origin,program_id,document_key,status,reason,source_version,source_updated_at) values('dados-outubro-novembro','p1',$1,'2026-11','BASIC','doc1','Aberta','teste',1,now()),('dados-outubro-novembro','p2',$2,'2026-10','BASIC','doc2','Aberta','teste',1,now()),('vinculos-apenas','p3',$3,'2026-09','BASIC','doc3','Aberta','teste',1,now())",[A,B,C]);
  // New financial references: exact source/run, school, separate bank
  // date and institutional competence; multiple versions are not sums.
  await db.exec(`
   insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs,recorded_at)
   values ('fin-lote','radar_pendencias','2026-12-01','2026-10-01','2026-11-30','fixture',repeat('f',64),'[]','2026-12-01T00:00:00Z');
   insert into radar_private.pdde_financial_sources values
    ('${A}','source-a','fin-lote','2026-12-01T00:00:00Z',null),
    ('${B}','source-b','fin-lote','2026-12-01T00:00:00Z',null),
    ('${C}','source-c','fin-lote','2026-12-01T00:00:00Z','future-batch');
   insert into radar_private.pdde_financial_statement_revisions values
    ('${A}','source-a','2026-10-01','2026-10-31','2026-12-01T00:10:00Z',null),
    ('${B}','source-b','2026-11-01','2026-11-30','2026-12-01T00:10:00Z',null),
    ('${C}','source-c','2026-11-01','2026-11-30','2026-12-01T00:10:00Z','future-batch');
   insert into radar_private.pdde_financial_movement_revisions values
    ('${A}','source-a','2026-11-05','2026-10','2026-12-01T00:10:00Z',null),
    ('${A}','source-a','2026-11-05','2026-10','2026-12-01T02:10:00Z',null),
    ('${B}','source-b','2026-11-07',null,'2026-12-01T00:10:00Z',null),
    ('${C}','source-c','2026-11-10','2026-11','2026-12-01T00:10:00Z','future-batch');
  `);
  const query=cov.replace("'2026-01'::text as inicio","'2026-09'::text as inicio");
  const rows=(await db.query(query)).rows;
  assert.equal(rows.length,4);
  for(const mes of scopes){
    const expected={escolas:schoolIds.length,escolas_vinculadas:0,escolas_com_conteudo:0,pares_escola_rodada:0,referencias:0,referencias_mes_confirmado:0,escolas_mes_confirmado:0,referencias_pagamento_novembro:0,referencias_periodo_sem_mes_item:0,passagens:0,escolas_com_passagem:0};
    for(const escola of schoolIds){
      const q=orig.replace("'2026-11'::text as mes","'"+mes+"'::text as mes").replace("array['04.00.000']","array['"+escola+"']");
      const x=(await db.query(q)).rows[0];
      const rounds=x.rodadas_identificadas;
      const refs=rounds.flatMap(v=>v.memoria);
      const active=refs.filter(v=>v.tipo==='passagem');
      expected.escolas_vinculadas+=Number(rounds.length>0);
      expected.escolas_com_conteudo+=Number(refs.length>0);
      expected.pares_escola_rodada+=rounds.length;
      expected.referencias+=refs.length;
      expected.referencias_mes_confirmado+=refs.filter(v=>v.escopo==='competencia_confirmada_no_item').length;
      expected.escolas_mes_confirmado+=Number(refs.some(v=>v.escopo==='competencia_confirmada_no_item'));
      expected.referencias_pagamento_novembro+=refs.filter(v=>v.escopo==='pagamento_novembro_origem_outubro').length;
      expected.referencias_periodo_sem_mes_item+=refs.filter(v=>['mes_nao_identificado_no_item','periodo_declarado_na_rodada','competencia_ambigua_no_item'].includes(v.escopo)).length;
      expected.passagens+=active.length;
      expected.escolas_com_passagem+=Number(active.length>0);
    }
    const cur=rows.find(r=>r.mes===mes);
    for(const [k,v] of Object.entries(expected))assert.equal(Number(cur[k]),v,mes+' '+k);
  }
  const getLinked=async(school,mes,cut=null)=>{
    let q=orig.replace("'2026-11'::text as mes","'"+mes+"'::text as mes").replace("array['04.00.000']","array['"+school+"']");
    if(cut)q=q.replace('null::timestamptz as corte',"'"+cut+"'::timestamptz as corte");
    const r=(await db.query(q)).rows[0].rodadas_identificadas.find(r=>r.run_id==='fin-lote');
    return r?Object.fromEntries(r.vinculos.map(x=>[x.tipo,Number(x.quantidade)])):{};
  };
  assert.deepEqual(await getLinked(A,'2026-10'),{posicao_financeira_periodo_fonte:1,movimento_financeiro_competencia_declarada:2});
  assert.deepEqual(await getLinked(A,'2026-11'),{movimento_financeiro_data_bancaria:2});
  assert.deepEqual(await getLinked(B,'2026-11'),{posicao_financeira_periodo_fonte:1,movimento_financeiro_data_bancaria:1});
  assert.deepEqual(await getLinked(B,'2026-10'),{});
  assert.deepEqual(await getLinked(C,'2026-11'),{});
  assert.deepEqual(await getLinked(A,'2026-10','2026-12-01T01:00:00Z'),{posicao_financeira_periodo_fonte:1,movimento_financeiro_competencia_declarada:1});
  assert.deepEqual(await getLinked(A,'2026-11','2026-12-01T00:00:00Z'),{});
  const oct=rows.find(r=>r.mes==='2026-10'),nov=rows.find(r=>r.mes==='2026-11');
  assert.equal(Number(oct.escolas_com_memoria_financeira),1);
  assert.equal(Number(oct.versoes_posicao_financeira),1);
  assert.equal(Number(oct.versoes_movimento_data_bancaria),0);
  assert.equal(Number(oct.versoes_movimento_competencia),2);
  assert.equal(Number(nov.escolas_com_memoria_financeira),2);
  assert.equal(Number(nov.versoes_posicao_financeira),1);
  assert.equal(Number(nov.versoes_movimento_data_bancaria),3);
  assert.equal(Number(nov.versoes_movimento_competencia),0);
  console.log('Vínculos financeiros: 15 verificações independentes, dois eixos distintos, corte, escola e lote não publicado.');
  // Independent expected behaviour, not derived from the coverage SQL.
  const expectedMonths={
    'competencia-exata':'2026-10','mes-exato':'2026-11','competence-id':'2026-10',
    'origem-exata':'2026-11','concordantes':'2026-10','vazio':'2026-11'
  };
  for(const mes of ['2026-10','2026-11']){
    const q=orig.replace("'2026-11'::text as mes","'"+mes+"'::text as mes").replace("array['04.00.000']","array['"+A+"']");
    const result=(await db.query(q)).rows[0];
    const found=result.rodadas_identificadas.filter(r=>r.run_id.startsWith('ficha-')).flatMap(r=>r.memoria);
    const byId=Object.fromEntries(found.map(v=>[v.dados.id,v]));
    for(const [id,expected] of Object.entries(expectedMonths)){
      if(expected===mes) assert.equal(byId[id]?.escopo,'competencia_confirmada_no_item',id+' '+mes);
      else assert.equal(byId[id],undefined,id+' cannot bleed into '+mes);
    }
    assert.equal(byId.conflitantes.escopo,'competencia_ambigua_no_item');
    assert.equal(byId.invalida.escopo,'competencia_ambigua_no_item');
    assert.equal(byId['fora-da-rodada'].escopo,'competencia_ambigua_no_item');
    assert.equal(byId.ausente.escopo,'periodo_declarado_na_rodada');
    for(const v of found){
      const original=fixtures.find(x=>x.id==='ficha-'+v.dados.id).refs[0].fichas[A];
      assert.deepEqual(v.dados,original);
    }
  }
  console.log('10 fichas multimensais: confirmação única, sem vazamento, conflitos e conteúdo preservados.');
  const one=(await db.query(query.replace('null::text[] as escolas',"array['"+C+"']::text[] as escolas"))).rows;
  assert.equal(Number(one[0].escolas),1);
  assert.equal(Number(one[0].escolas_vinculadas),1);
  assert.equal(Number(one[0].referencias),0);
  assert.equal(Number(one[1].escolas_vinculadas),0);
  console.log('4 competências x 3 escolas: agregados iguais à consulta original; filtro de escola e ausência de conteúdo comprovados.');
  // Stress synthetic: 163 schools, 52 annual rounds, 50 rows of memory per round and 1 KiB payload per item.
  await db.exec("insert into public.schools select '04.98.'||lpad(i::text,3,'0'),'04.98.'||lpad(i::text,3,'0') from generate_series(1,160) i");
  await db.exec(`insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
select 'stress-'||i,'radar_pendencias','2026-12-29','2026-01-01','2026-12-31','Stress',repeat('a',64),jsonb_build_array(jsonb_build_object('role','despesas','dados',
(select jsonb_agg(jsonb_build_object('school_id','04.98.'||lpad(j::text,3,'0'),'competence_id','2026-'||lpad((i%12+1)::text,2,'0'),'payload',repeat('x',1024))) from generate_series(1,50) j)))
from generate_series(1,52) i;`);
  const start=performance.now();
  const large=(await db.query(cov)).rows;
  assert.equal(large.length,12);
  assert(large.every(r=>Number(r.escolas)===163));
  assert.equal(large.reduce((sum,r)=>sum+Number(r.referencias),0),2600+rows.reduce((sum,r)=>sum+Number(r.referencias),0));
  console.log('163 escolas / 12 meses / 52 rodadas sintéticas: '+Math.round(performance.now()-start)+' ms, 12 linhas agregadas, sem conteúdo individual.');
} finally {await db.close();}
