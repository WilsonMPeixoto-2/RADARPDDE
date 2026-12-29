// Database fixture only; no production connection or institutional data.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const require = createRequire(resolve(process.cwd(),'package.json'));
const { PGlite } = require('@electric-sql/pglite');
const sql=readFileSync(fileURLToPath(new URL('../consultas/memoria_integral.sql',import.meta.url)),'utf8');
const db=new PGlite();
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const query=async(mes,escola='04.00.001',cut=null)=>{
  const text=sql.replace("'2026-11'::text as mes",`'${mes}'::text as mes`)
    .replace("array['04.00.000']",`array['${escola}']`)
    .replace('null::timestamptz as corte',cut?`'${cut}'::timestamptz as corte`:'null::timestamptz as corte');
  return (await db.query(text)).rows[0];
};
try{
 await db.exec(`
 create schema radar_private;
 create table public.schools(id text);
 insert into public.schools values ('04.00.001'),('04.00.002');
 create table public.verifications(id text,school_id text,competence_id text);
 create table public.registered_invoices(id text,school_id text,competence_id text);
 create table public.pendencies(id text,school_id text,competence_origin text);
 create table public.assets(id text,school_id text,competence_id text);
 create table public.quality_provisional_movements(id text,school_id text,competence_id text);
 create table public.audit_events(table_name text,record_id text,id bigint,action text,new_record jsonb,occurred_at timestamptz,old_record jsonb);
 create table public.pendency_attempts(id text,pendency_id text);
 create table public.pendency_contacts(id text,pendency_id text,school_id text,contact_date date);
 create table radar_private.pdde_provisional_memory_history(table_name text,record_id text,id bigint,action text,new_record jsonb,occurred_at timestamptz);
 create table radar_private.pdde_provisional_memory_baseline(observed_at timestamptz);
 create table radar_private.pdde_financial_memory(school_id text,memory_key text,revision integer,period_start date,period_end date,observed_on date,recorded_at timestamptz,revision_note text,snapshot jsonb);
 create table radar_private.pdde_evidence_runs(run_id text,recorded_at timestamptz,scope_start date,scope_end date,source_refs jsonb);
 create table radar_private.pdde_mail_dispatches(school_code text,run_id text,sent_at timestamptz,sent_subject text,status text,draft_checklist jsonb,draft_subject text,draft_file text,draft_sha256 text,planned_to text,planned_cc text,sent_evidence text);
 create table radar_private.pdde_quality_amounts(school_code text,run_id text,action text,field_no int,category text,reference_cents bigint,demonstrative_cents bigint,delta_cents bigint,status text,notes text,reference_cell text,demonstrative_cell text,demonstrative_formula text,demonstrative_tab_state text);
 create table radar_private.pdde_quality_sources(run_id text,school_code text,document_name text,document_uri text,document_version_at timestamptz,document_sha256 text,primary key(run_id,school_code));
 `);
 const old={
   rodada_documental:'origem-sintetica',contexto:{escopo:'serie trimestral'},
   fontes:[{id:'origem-a',sha256_versao_lida:'a'.repeat(64)}],
   cobertura_medida:{extratos:6},mudancas:[{descricao:'contexto de periodo'}],
   saldos_mensais:[{competencia:'2020-01',saldo_final_centavos:100},{competencia:'2020-02',saldo_final_centavos:200},{competencia:'2020-03',saldo_final_centavos:300}],
   pagamentos:[{id:'p1',data_debito:'2020-01-02',competencia_no_radar:'2020-02',valor_debitado_centavos:10},{id:'p2',data_debito:'2020-02-01',valor_debitado_centavos:20},{id:'p-sem-data'},{id:'p-invalido',data_debito:'2020-02-99'},{id:'p-impossivel',data_debito:'2020-02-30'}],
   creditos_externos:[{id:'c1',data_credito:'2020-02-15',valor_centavos:1000}],
   transferencias_internas:[{id:'t1',data:'2020-01-08',valor_centavos:50},{id:'t2',data:'2020-03-07',valor_centavos:30}],
   caso_comparativo:{competencia:'2020-01',analise:'comparacao sintetica'}
 };
 const newer={...old,saldos_mensais:[{competencia:'2020-01',saldo_final_centavos:111},{competencia:'2020-02',saldo_final_centavos:222}]};
 const insert=(school,key,rev,time,data,start='2020-01-01',end='2020-03-31')=>db.query(
   'insert into radar_private.pdde_financial_memory values ($1,$2,$3,$4,$5,$4,$6,$7,$8)',
   [school,key,rev,start,end,time,'fixture',JSON.stringify(data)]);
 await insert('04.00.001','legacy',1,'2020-04-01T00:00:00Z',old);
 await insert('04.00.001','legacy',2,'2020-04-02T00:00:00Z',newer);
 await insert('04.00.001','income',1,'2020-04-01T00:00:00Z',{programas:{BASIC:{meses:{'2020-01':{valor_centavos:5}}}}});
 await insert('04.00.002','other',1,'2020-04-01T00:00:00Z',{pagamentos:[{id:'exclusivo-outra',data_debito:'2020-01-01'}]});
 const curr=await query('2020-01');
 eq(curr.memoria_financeira.length,1);
 eq(curr.memoria_financeira[0].dados.valor_centavos,5);
 eq(curr.memoria_financeira_legado.length,1);
 const leg=curr.memoria_financeira_legado[0],f=leg.fatos_da_competencia;
 eq(leg.revision,2);eq(leg.snapshot_sha256.length,64);
 eq(f.saldos_mensais.map(x=>x.saldo_final_centavos),[111]);
 eq(f.pagamentos.map(x=>x.id),['p1']);eq(f.creditos_externos,[]);
 eq(f.transferencias_internas.map(x=>x.id),['t1']);eq(f.caso_comparativo.competencia,'2020-01');
 eq(leg.itens_sem_competencia.pagamentos,3);
 eq(leg.contexto_da_revisao.cobertura_medida.extratos,6);
 eq(leg.contexto_da_revisao.fontes[0].id,'origem-a');
 eq(leg.rodada_declarada,'origem-sintetica');
 const feb=(await query('2020-02')).memoria_financeira_legado[0].fatos_da_competencia;
 eq(feb.pagamentos.map(x=>x.id),['p2']);eq(feb.creditos_externos.map(x=>x.id),['c1']);
 eq(feb.caso_comparativo,null);eq(feb.transferencias_internas,[]);
 const mar=(await query('2020-03')).memoria_financeira_legado[0].fatos_da_competencia;
 eq(mar.saldos_mensais,[]); // latest revision removed March; old revision does not reappear
 eq(mar.transferencias_internas.map(x=>x.id),['t2']);
 eq((await query('2020-04')).memoria_financeira_legado,[]);
 eq((await query('2020-01','04.00.002')).memoria_financeira_legado[0].fatos_da_competencia.pagamentos.map(x=>x.id),['exclusivo-outra']);
 eq((await query('2020-01','04.00.001','2020-03-31T23:59:59.999999Z')).memoria_financeira_legado,[]);
 const hist=(await query('2020-01','04.00.001','2020-04-01T00:00:00Z')).memoria_financeira_legado[0];
 eq(hist.revision,1);eq(hist.fatos_da_competencia.saldos_mensais[0].saldo_final_centavos,100);
 assert.notEqual(hist.snapshot_sha256,leg.snapshot_sha256);checks++;
 eq((await query('2020-01','04.00.001','2020-04-02T00:00:00Z')).memoria_financeira_legado[0].revision,2);
 // Draft correlation: same hash/subject/school/exact period, even if checklists differ.
 const mailRun=(id,recorded,start='2020-01-01',end='2020-01-31')=>db.query(
   'insert into radar_private.pdde_evidence_runs values ($1,$2,$3,$4,$5)',
   [id,recorded,start,end,JSON.stringify([{precision:'fixture'}])]);
 await mailRun('draft','2020-02-01T00:00:00Z');
 await mailRun('sent','2020-02-02T00:00:00Z');
 await mailRun('other-period','2020-02-02T00:00:00Z','2020-01-02','2020-01-31');
 const mail=(id,school,subject,status,sent,evidence,checklist)=>db.query(
   'insert into radar_private.pdde_mail_dispatches values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
   [school,id,sent,subject,status,JSON.stringify(checklist),subject,'fixture.docx','a'.repeat(64),null,null,evidence]);
 await mail('draft','04.00.001','Assunto fixture','envio_nao_apurado',null,null,['versao 1']);
 await mail('sent','04.00.001','Assunto fixture','enviado_rodada','2020-02-01T12:00:00Z','evidencia fixture',['versao 2']);
 await mail('other-period','04.00.001','Assunto fixture','enviado_rodada','2020-02-01T12:00:00Z','outro periodo',[]);
 await mail('sent','04.00.002','Assunto fixture','enviado_rodada','2020-02-01T12:00:00Z','outra escola',[]);
 const communications=(await query('2020-01')).comunicacoes;
 eq(communications.length,3);
 const draft=communications.find(x=>x.run_id==='draft'), sent=communications.find(x=>x.run_id==='sent');
 eq(draft.situacao_atual,'envio_nao_apurado');eq(draft.envio_com_evidencia,false);
 eq(draft.draft_sha256,'a'.repeat(64));eq(draft.draft_subject,'Assunto fixture');
 eq(draft.correspondencias_de_arquivo.map(x=>x.run_id),['sent']);
 eq(draft.correspondencias_de_arquivo[0].checklist_igual,false);
 eq(draft.correspondencias_de_arquivo[0].destinatario_planejado_igual,null);
 eq(sent.envio_com_evidencia,true);eq(sent.evidencia_envio_datado,'evidencia fixture');
 eq(sent.precisao_da_rodada,'fixture');
 const before=(await query('2020-01','04.00.001','2020-02-01T23:59:59Z')).comunicacoes;
 eq(before,[]); // send known to catalogue only at later recording
 const at=(await query('2020-01','04.00.001','2020-02-02T00:00:00Z')).comunicacoes;
 eq(at.length,2);eq(at.find(x=>x.run_id==='sent').situacao_atual,null);
 eq(at.find(x=>x.run_id==='sent').evidencia_envio_datado,'evidencia fixture');
 eq(at.find(x=>x.run_id==='sent').checklist_atual,null);
 // Provas locais à revisão. Não associar por coincidência de valor, mês ou arquivo.
 const evento=(tabela,id,n,data,item,acao='INSERT')=>db.query(
   'insert into public.audit_events(table_name,record_id,id,action,new_record,occurred_at) values ($1,$2,$3,$4,$5,$6)',
   [tabela,id,n,acao,JSON.stringify(item),data]);
 const escopo={school_id:'04.00.001',competence_id:'2020-04',program_id:'PROG'};
 const nota={...escopo,id:'n1',row_version:2,verification_id:'f1',amount:17.35,
   payload:{analiseDocumentoFiscal:'primeira leitura'}};
 const ficha={...escopo,id:'f1',row_version:7,bonus_result:'registrado',
   bonification:{criterio:true},analysis:{texto:'anterior'}};
 await evento('verifications','f1',1,'2020-05-01',ficha);
 await evento('registered_invoices','n1',2,'2020-05-02',nota);
 await evento('registered_invoices','outra',3,'2020-05-02',{...nota,id:'outra',school_id:'04.00.002'});
 await evento('registered_invoices','n1',4,'2020-05-10',{...nota,row_version:3,
   payload:{analiseDocumentoFiscal:'retificação'}},'UPDATE');
 await evento('verifications','f1',5,'2020-05-10',{...ficha,row_version:8},'UPDATE');
 const banco={fonte:'cc',papel:'debito_bancario',paginas:[1]};
 const pg={id:'pag1',data_debito:'2020-05-01',evidencias:[banco],despesa_id:'n1',
   versao_despesa_ao_consultar:2,competencia_no_radar:'2020-04',acao_no_demonstrativo:'PROG',
   valor_cadastrado_centavos:1735,valor_debitado_centavos:1740};
 const extrato={id:'cc',sha256_versao_lida:'a'.repeat(64),paginas:2};
 const gravada='2020-05-07T12:10:00.123456Z';
 const piloto={fontes:[extrato,{...extrato,id:'ap'}, {...extrato,id:'dup'}, {...extrato,id:'dup'},
     {id:'semhash',paginas:1}],
   pagamentos:[pg,{...pg,id:'aberto',despesa_id:null,movimento_provisorio:{id:'q1',status:'open'},
     evidencias:[{...banco,papel:'arquivo_consultado_que_se_refere_a_outra_despesa'}]},
     {...pg,id:'semversao',versao_despesa_ao_consultar:null,evidencias:[{...banco,fonte:'dup'}]},
     {...pg,id:'fora',despesa_id:'outra',evidencias:[{...banco,fonte:'semhash'}]},
     {...pg,id:'cedo',versao_despesa_ao_consultar:3,evidencias:[{...banco,paginas:[3]}]},
     {...pg,id:'conflito',valor_cadastrado_centavos:1200,evidencias:[{...banco,paginas:[0]}]},
     {...pg,id:'programa',acao_no_demonstrativo:'DIFERENTE',evidencias:null},
     {...pg,id:'mes',competencia_no_radar:'2020-05',evidencias:[{...banco,paginas:'1'}]}],
   creditos_externos:[{id:'cred',data_credito:'2020-05-02',evidencias:[{...banco,papel:'credito_no_extrato'}]}],
   transferencias_internas:[{id:'transf',data:'2020-05-02',evidencias:[
     {...banco,papel:'lado_conta_corrente'},{...banco,fonte:'ap',papel:'lado_aplicacao'}]},
     {id:'faltante',data:'2020-05-03',evidencias:[{...banco,papel:'lado_conta_corrente'}]}],
   saldos_mensais:[{competencia:'2020-05',evidencias:[
     {...banco,papel:'extrato_conta_corrente_integral'},{...banco,fonte:'ap',papel:'extrato_aplicacao_integral'}]}]};
 await insert('04.00.001','piloto',1,gravada,piloto,'2020-04-01','2020-05-31');
 const rastrear=async corte=>(await query('2020-05','04.00.001',corte)).memoria_financeira_legado[0]?.rastreio_por_item;
 eq(await rastrear('2020-05-07T12:10:00.123455Z'),undefined);
 const linhas=await rastrear(gravada);
 eq(linhas?.length,12);
 const porId=id=>linhas.find(x=>x.id===id);
 const pago=porId('pag1');
 eq(pago.origens_bancarias[0].fonte,'cc');eq(pago.origens_bancarias[0].paginas,[1]);
 eq(pago.origens_bancarias[0].sha256_versao_lida,extrato.sha256_versao_lida);
 eq(pago.despesa.evento,2);eq(pago.despesa.analise_fiscal,'primeira leitura');
 eq(pago.despesa.versao,2);eq(pago.despesa.competencia,'2020-04');
 eq(pago.ficha_na_gravacao.evento,1);eq(pago.ficha_na_gravacao.versao,7);
 eq(pago.ficha_na_gravacao.analise_tecnica.texto,'anterior');
 eq(pago.ficha_na_gravacao.bonificacao.criterio,true);
 eq(pago.despesa_no_corte.versao,2);eq(pago.despesa_no_corte.analise_fiscal_alterada,false);
 eq(porId('aberto').estado_despesa,'provisorio_na_memoria');
 for(const id of ['aberto','semversao','fora','cedo','conflito','programa','mes']){
   const linha=porId(id);
   eq(linha.despesa,null);eq(linha.ficha_na_gravacao,null);eq(linha.despesa_no_corte,null);
   eq(linha.fontes_bancarias_localizadas,false);
 }
 eq(porId('cred').fontes_bancarias_localizadas,true);
 eq(porId('transf').origens_bancarias.length,2);eq(porId('faltante').fontes_bancarias_localizadas,false);
 eq(linhas.find(x=>x.grupo==='saldos_mensais').fontes_bancarias_localizadas,true);
 const depois=(await rastrear(null)).find(x=>x.id==='pag1');
 eq(depois.despesa.versao,2);eq(depois.ficha_na_gravacao.versao,7);
 eq(depois.despesa_no_corte.versao,3);eq(depois.despesa_no_corte.analise_fiscal_alterada,true);
 eq((await query('2020-04')).memoria_financeira_legado[0].rastreio_por_item,[]);
 await evento('registered_invoices','n1',6,'2020-05-16',null,'DELETE');
 eq((await rastrear(null)).find(x=>x.id==='pag1').despesa_no_corte,null);
 eq((await rastrear(null)).find(x=>x.id==='pag1').despesa.evento,2);
 await evento('registered_invoices','n1',7,'2020-05-03',nota);
 const ambiguo=(await rastrear(null)).find(x=>x.id==='pag1');
 eq(ambiguo.estado_despesa,'vinculo_nao_confirmado');eq(ambiguo.despesa,null);
 // A referência de uma reconstrução tardia não pode aparecer no corte original.
 const trilha=async corte=>(await query('2020-01','04.00.001',corte)).versoes_financeiras
   .filter(x=>x.memory_key==='legacy');
 eq((await trilha('2020-04-01T00:00:00Z')).map(x=>x.revision),[1]);
 eq((await trilha(null)).map(x=>x.vigente_no_corte),[false,true]);
 const ref={school_id:'04.00.001',memory_key:'legacy',revision:1,declared_run:'origem-sintetica',
   period_start:'2020-01-01',period_end:'2020-03-31',observed_on:'2020-01-01',
   recorded_at:'2020-04-01 00:00:00+00',snapshot_sha256:hist.snapshot_sha256};
 const indexar=(nome,references)=>db.query(
   'insert into radar_private.pdde_evidence_runs values ($1,$2,$3,$4,$5)',
   [nome,'2020-06-01T00:00:00Z',ref.period_start,ref.period_end,
    JSON.stringify([{role:'memoria_financeira_legado_v1',origem:'radar_private.pdde_financial_memory',
      rotulo_rodada_original:ref.declared_run,fichas:{'04.00.001':{referencias:references}}}])]);
 await indexar('errada',[{...ref,snapshot_sha256:'f'.repeat(64)},{...ref,school_id:'04.00.002'},
   {...ref,recorded_at:'invalido'},{...ref,period_end:'2020-02-29'},{...ref,revision:2}]);
 await indexar('reconstruida',[ref]);
 eq((await trilha('2020-05-31T23:59:59.999999Z'))[0].indices_conferidos,[]);
 const indices=await trilha('2020-06-01T00:00:00Z');
 eq(indices[0].indices_conferidos.map(x=>x.run_id),['reconstruida']);
 eq(indices[1].indices_conferidos,[]);
 eq(indices[0].snapshot_sha256,hist.snapshot_sha256);
 // Histórico anual: jamais tratar os campos 08/09 como movimento do mês.
 const qrun=async(id,recorded,start='2020-01-01',end='2020-12-31')=>mailRun(id,recorded,start,end);
 await qrun('qa1','2020-12-03T10:00:00Z');
 await qrun('qa2','2020-12-04T10:00:00.123456Z');
 await qrun('qa-other-year','2021-01-01T10:00:00Z','2021-01-01','2021-12-31');
 const qsource=(id,school,hash,at)=>db.query('insert into radar_private.pdde_quality_sources values ($1,$2,$3,$4,$5,$6)',[id,school,'sintetico.xlsx','https://example.invalid/documento',at,hash]);
 await qsource('qa1','04.00.001','a'.repeat(64),'2020-12-03T09:00:00Z');
 await qsource('qa2','04.00.001','b'.repeat(64),null);
 await qsource('qa2','04.00.002','c'.repeat(64),'2020-12-04T09:00:00Z');
 await qsource('qa-other-year','04.00.001','d'.repeat(64),null);
 const qa=(id,school,cents,status,ref='B8',cell='D8',formula='=SUM(D2:D7)')=>db.query('insert into radar_private.pdde_quality_amounts values ($1,$2,$3,8,$4,100,$5,$6,$7,$8,$9,$10,$11,$12)',[school,id,'PROG','Custeio',cents,cents===null?null:cents-100,status,'fixture',ref,cell,formula,'existente']);
 await qa('qa1','04.00.001',120,'diverge');
 await qa('qa2','04.00.001',100,'coincide');
 await qa('qa2','04.00.002',999,'diverge');
 await qa('qa-other-year','04.00.001',0,'diverge');
 const qaHist=async(cut=null,mes='2020-11',school='04.00.001')=>query(mes,school,cut);
 const qBefore=await qaHist('2020-12-04T10:00:00.123455Z');
 eq(qBefore.valores_demonstrativos_por_periodo[0].demonstrative_cents,120);
 eq(qBefore.historico_demonstrativos_por_periodo.length,1);
 eq(qBefore.historico_demonstrativos_por_periodo[0].fonte.document_sha256,'a'.repeat(64));
 eq(qBefore.historico_demonstrativos_por_periodo[0].campos[0].vigente_no_corte,true);
 const qAt=await qaHist('2020-12-04T10:00:00.123456Z');
 eq(qAt.valores_demonstrativos_por_periodo[0].demonstrative_cents,100);
 eq(qAt.historico_demonstrativos_por_periodo.map(x=>x.run_id),['qa1','qa2']);
 eq(qAt.historico_demonstrativos_por_periodo[0].campos[0].vigente_no_corte,false);
 const qNew=qAt.historico_demonstrativos_por_periodo[1];
 eq(qNew.fonte.document_sha256,'b'.repeat(64));eq(qNew.fonte.document_version_at,null);
 eq(qNew.campos[0].reference_cell,'B8');eq(qNew.campos[0].demonstrative_cell,'D8');
 eq(qNew.campos[0].demonstrative_formula,'=SUM(D2:D7)');eq(qNew.campos[0].status,'coincide');
 eq(qNew.campos[0].vigente_no_corte,true);
 eq(qNew.scope_start,'2020-01-01');eq(qNew.scope_end,'2020-12-31');
 eq((await qaHist(null,'2021-01')).historico_demonstrativos_por_periodo.map(x=>x.run_id),['qa-other-year']);
 eq((await qaHist(null,'2020-11','04.00.002')).historico_demonstrativos_por_periodo[0].fonte.document_sha256,'c'.repeat(64));
 eq((await qaHist('2020-12-03T09:59:59Z')).historico_demonstrativos_por_periodo,[]);
 // Registro simultâneo de reconferência e pós-correção: o nome não é ordem.
 await qrun('aa-posterior','2020-12-04T10:00:00.123456Z');
 await qsource('aa-posterior','04.00.001','e'.repeat(64),null);
 await qa('aa-posterior','04.00.001',100,'coincide');
 await db.query("update radar_private.pdde_evidence_runs set source_refs=$1 where run_id='aa-posterior'",[JSON.stringify([{role:'comparacao_com',run_id:'qa2'}])]);
 let simultaneo=await qaHist();
 eq(simultaneo.valores_demonstrativos_por_periodo[0].run_id,'aa-posterior');
 eq(simultaneo.historico_demonstrativos_por_periodo.map(x=>x.run_id),['qa1','qa2','aa-posterior']);
 eq(simultaneo.historico_demonstrativos_por_periodo.find(x=>x.run_id==='aa-posterior').antecessores_mesma_gravacao,['qa2']);
 eq(simultaneo.historico_demonstrativos_por_periodo.find(x=>x.run_id==='qa2').campos[0].vigente_no_corte,false);
 eq(simultaneo.historico_demonstrativos_por_periodo.find(x=>x.run_id==='aa-posterior').campos[0].vigente_no_corte,true);
 await qrun('zz-sem-ordem','2020-12-04T10:00:00.123456Z');
 await qsource('zz-sem-ordem','04.00.001','f'.repeat(64),null);
 await qa('zz-sem-ordem','04.00.001',130,'diverge');
 simultaneo=await qaHist();
 eq(simultaneo.valores_demonstrativos_por_periodo,[]);
 eq(simultaneo.historico_demonstrativos_por_periodo.filter(x=>x.campos[0].vigente_no_corte===null).map(x=>x.run_id).sort(),['aa-posterior','zz-sem-ordem']);
 // Ciclo não legitima prevalência nem faz desaparecer valores candidatos.
 await db.query("update radar_private.pdde_evidence_runs set source_refs=$1 where run_id='qa2'",[JSON.stringify([{role:'comparacao_com',run_id:'aa-posterior'}])]);
 simultaneo=await qaHist();
 eq(simultaneo.valores_demonstrativos_por_periodo,[]);
 eq(simultaneo.historico_demonstrativos_por_periodo.filter(x=>x.campos[0].vigente_no_corte===null).length,3);
 // O retrato por corte usa o SQL de produção e a migração normalizada real.
 // Extender somente o schema descartável; as 3 consultas executam no mesmo SELECT.
 await db.exec(`
 alter table public.schools add primary key(id);
 alter table public.schools add column designation text;
 update public.schools set designation=id;
 alter table public.audit_events add primary key(id);
 alter table radar_private.pdde_evidence_runs add primary key(run_id);
 alter table radar_private.pdde_evidence_runs add column kind text default 'radar_pendencias';
 alter table radar_private.pdde_evidence_runs add column observed_on date default '2020-01-01';
 create table public.competences(id text primary key);
 create table public.programs(id text primary key,name text);
 insert into public.competences values ('2020-01');
 insert into public.programs values ('BASIC','Básico');
 create table radar_private.pdde_pendency_snapshots(run_id text,school_code text,competence_origin text,pendency_id text);
 create role anon; create role authenticated; create role service_role;`);
 await db.exec(readFileSync(fileURLToPath(new URL('../../../supabase/migrations/20261229050002_pdde_normalized_financial_memory.sql',import.meta.url)),'utf8'));
 const stamp=async()=>(await db.query('select clock_timestamp()::text t')).rows[0].t;
 const asIso=t=>t.replace(' ','T').replace(/\+00$/,'+00:00');
 const cliPath=fileURLToPath(new URL('../retomar.py',import.meta.url));
 const bundle=async(cut,school='04.00.001')=>{
   const p=JSON.parse(execFileSync('python3',['-B',cliPath,'preparar','--mes','2020-01','--escola',school,'--tarefa','consulta','--programa','BASIC','--corte',asIso(cut)],{encoding:'utf8'}));
   eq(Object.keys(p.consultas),['1_retrato_historico_leitura']);
   return (await db.query(p.consultas['1_retrato_historico_leitura'])).rows[0];
 };
 const formal=(id,prior,recorded)=>db.query(
  `insert into radar_private.pdde_evidence_runs(run_id,recorded_at,scope_start,scope_end,source_refs) values($1,$2,'2020-01-01','2020-01-31',$3)`,
  [id,recorded,JSON.stringify([{role:'memoria_analise_v1',escola:'04.00.001',competencia:'2020-01',tarefa:'consulta',programa:'BASIC',anterior:prior}])]);
 await formal('passagem-1',null,'2020-02-01T00:00:00Z');
 await formal('passagem-2','passagem-1','2020-06-01T00:00:00Z');
 const first=await bundle('2020-04-01T00:00:00Z');
 eq(first.estado,'retrato_por_carimbos_registrados');
 eq(first.retomada[0].pontos_de_retomada[0].candidatos[0].rodada,'passagem-1');
 eq(first.retomada[0].rodadas_identificadas.some(r=>r.run_id==='passagem-2'),false);
 eq(first.memoria_integral[0].memoria_financeira_legado[0].revision,1);
 eq(first.memoria_financeira_normalizada[0].estado,'sem_conta_identificada');
 const batch='atomic-fixture';
 await db.exec(`begin;
 insert into radar_private.pdde_evidence_runs(run_id,recorded_at,scope_start,scope_end,source_refs)
 values ('${batch}',clock_timestamp(),'2020-01-01','2020-01-31','[{"role":"normalizacao_financeira_v1"}]');
 insert into radar_private.pdde_financial_sources(school_id,source_key,document_key,version_key,kind,location,evidence_run_id,observed_on)
 values ('04.00.001','source-a','doc-a','1','relatorio_memoria','fixture','${batch}','2020-02-01'),
        ('04.00.002','source-b','doc-b','1','relatorio_memoria','fixture','${batch}','2020-02-01');
 insert into radar_private.pdde_financial_accounts(school_id,account_key,label,account_kind,source_key,source_locator)
 values ('04.00.001','cc','Conta A','corrente','source-a','linha'),
        ('04.00.002','cc','Conta B','corrente','source-b','linha');
 insert into radar_private.pdde_financial_movement_revisions(school_id,account_key,movement_key,revision,state,effective_on,kind,amount_cents,source_key,source_locator,observed_on,allocation_count,revision_note)
 values ('04.00.001','cc','a1',1,'observado','2020-01-02','deposito',100,'source-a','linha 1','2020-02-01',0,'fixture'),
        ('04.00.002','cc','b1',1,'observado','2020-01-03','deposito',200,'source-b','linha 1','2020-02-01',0,'fixture');
 commit;`);
 const inside=(await db.query("select recorded_at::text t from radar_private.pdde_evidence_runs where run_id='atomic-fixture'")).rows[0].t;
 const afterBatch=await stamp();
 const inBatch=await bundle(inside);
 eq(inBatch.estado,'corte_em_lote_indeterminado');
 eq(inBatch.retomada,null);eq(inBatch.memoria_integral,null);eq(inBatch.memoria_financeira_normalizada,null);
 eq(inBatch.janelas_indeterminadas.length,1);
 const finQuery=note=>execFileSync('python3',['-B',cliPath,'financeiro','--mes','2020-01','--escola','04.00.001','--corte',asIso(inside),...(note?['--nota','nf-nao-confirmada']:[])],{encoding:'utf8'});
 const monthly=(await db.query(finQuery(false))).rows[0];
 eq(monthly.estado,'corte_em_lote_indeterminado');eq(monthly.contas,null);
 const inverse=(await db.query(finQuery(true))).rows[0];
 eq(inverse.estado,'corte_em_lote_indeterminado');eq(inverse.vinculos,null);
 const other=await bundle(inside,'04.00.002');
 eq(other.estado,'corte_em_lote_indeterminado');
 const prior=await bundle((await db.query("select (recorded_at-interval '1 microsecond')::text t from radar_private.pdde_evidence_runs where run_id='atomic-fixture'")).rows[0].t);
 eq(prior.memoria_financeira_normalizada[0].contas,[]);
 eq(prior.retomada[0].pontos_de_retomada[0].candidatos[0].rodada,'passagem-2');
 const full=await bundle(afterBatch);
 eq(full.memoria_financeira_normalizada[0].contas[0].memoria.observed_movements,1);
 eq(full.memoria_financeira_normalizada[0].contas[0].memoria.observed_net_cents,100);
 const future=await bundle('2999-01-01T12:00:00Z');
 eq(future.estado,'corte_futuro');eq(future.retomada,null);eq(future.memoria_integral,null);eq(future.memoria_financeira_normalizada,null);
 const missing=await bundle(afterBatch,'04.99.999');
 eq(missing.estado,'escola_nao_identificada');eq(missing.retomada,null);eq(missing.memoria_integral,null);eq(missing.memoria_financeira_normalizada,null);
 // Uma transação revertida não acrescenta janela, fonte ou movimento.
 await db.exec(`begin; insert into radar_private.pdde_evidence_runs(run_id,recorded_at,scope_start,scope_end,source_refs) values ('rollback-fixture',clock_timestamp(),'2020-01-01','2020-01-31','[{"role":"normalizacao_financeira_v1"}]'); rollback;`);
 eq((await bundle(await stamp())).janelas_indeterminadas,[]);
 eq((await db.query("select count(*)::int n from radar_private.pdde_evidence_runs where run_id='rollback-fixture'")).rows[0].n,0);
  console.log(checks+' verificações SQL de memória financeira e comunicações aprovadas');
}finally{await db.close()}
