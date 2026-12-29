begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path=extensions,public,radar_private,pg_catalog;
select plan(12);
-- Synthetic event only: no operational school/verification rows are changed.
insert into public.audit_events(table_name,record_id,action,old_record,new_record,occurred_at)
values ('pendencies','fixture-memory-closure-1','UPDATE',
 '{"id":"fixture-memory-closure-1","school_id":"04.99.946","competence_origin":"2026-11","program_id":"BASIC","row_version":1}',
 '{"id":"fixture-memory-closure-1","school_id":"04.99.946","competence_origin":"2026-11","program_id":"BASIC","row_version":2}',clock_timestamp());
select is((select estado_memoria from radar_private.pdde_analysis_memory_queue where record_id='fixture-memory-closure-1'),
 'sem_passagem_vinculada','evento observado automaticamente, sem imputar autoria');
select is((select programa from radar_private.pdde_analysis_memory_queue where record_id='fixture-memory-closure-1'),
 'BASIC','recorte exato');
select ok(not has_table_privilege('anon','radar_private.pdde_analysis_memory_queue','select'),'anon não lê fila');
select ok(not has_table_privilege('authenticated','radar_private.pdde_analysis_audit_scope','select'),'usuário API não lê evidência privada');
select ok(not has_table_privilege('service_role','radar_private.pdde_analysis_memory_start','select'),'service role sem leitura do marco privado');

create temporary table fixture_passage(ref jsonb);
insert into fixture_passage values(jsonb_build_object(
 'role','memoria_analise_v1','contrato',2,'escola','04.99.946','competencia','2026-11','programa','BASIC',
 'tarefa','analise_tecnica','rodada','fixture-memory-passagem-1','anterior',null,'executor','fixture',
 'observado_em','2026-12-01T00:00:00Z','analisado_em',clock_timestamp(),'estado','concluida','proximo_ato','conferir novidade',
 'fontes',jsonb_build_array(jsonb_build_object('id','f','estado','reutilizada','versao','1','localizacao','fixture','observacao','teste')),
 'conclusoes',jsonb_build_array(jsonb_build_object('id','c','fontes',jsonb_build_array('f'),'analise','teste','decisao','teste','estado','comprovada','regra','teste','regra_sha256',repeat('a',64))),
 'criterios_verificados',jsonb_build_array(jsonb_build_object('conclusao','c','tipo','fonte_regra_atual')),
 'operacoes',jsonb_build_array(jsonb_build_object('conclusao','c','registro','fixture-memory-closure-1','tabela','pendencies',
 'evento_auditoria',(select max(id) from public.audit_events where record_id='fixture-memory-closure-1'),
 'acao_auditoria','UPDATE','antes',1,'depois',2,'estado','confirmada','releitura','fixture')),
 'lacunas','[]'::jsonb,'aprendizados','[]'::jsonb,'sem_novo_aprendizado','fixture'));
select throws_ok($$insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
 select 'fixture-memory-passagem-1','radar_pendencias','2026-12-29','2026-11-01','2026-11-30','fixture',repeat('a',64),
 jsonb_build_array(jsonb_set(ref,'{operacoes,0,depois}','99')) from fixture_passage$$,
 '23514','Evento/versão/recorte não correspondem à operação confirmada','versão errada não produz passagem');
select throws_ok($$insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
 select 'fixture-memory-passagem-1','radar_pendencias','2026-12-29','2026-11-01','2026-11-30','fixture',repeat('a',64),
 jsonb_build_array(jsonb_set(ref,'{programa}','"QUALITY"')) from fixture_passage$$,
 '23514','Evento/versão/recorte não correspondem à operação confirmada','outro programa não produz passagem');
select throws_ok($$insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
 select 'fixture-memory-passagem-1','radar_pendencias','2026-12-29','2026-11-01','2026-11-30','fixture',repeat('a',64),
 jsonb_build_array(ref-'contrato') from fixture_passage$$,
 '23514','Nova passagem exige contrato de fechamento v2','novo formato obrigatório, sem retrocertificação');
insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
 select 'fixture-memory-passagem-1','radar_pendencias','2026-12-29','2026-11-01','2026-11-30','fixture',repeat('a',64),jsonb_build_array(ref) from fixture_passage;
select is((select estado_memoria from radar_private.pdde_analysis_memory_queue where record_id='fixture-memory-closure-1'),'passagem_vinculada','passagem válida fecha vínculo');
select throws_ok($$update radar_private.pdde_evidence_runs set title='outro' where run_id='fixture-memory-passagem-1'$$,
 '23514','Passagem de memória é imutável; registre uma sucessora','não sobrescrever');
select throws_ok($$delete from radar_private.pdde_evidence_runs where run_id='fixture-memory-passagem-1'$$,
 '23514','Passagem de memória é imutável; registre uma sucessora','não apagar');
select is((select count(*) from public.audit_events where record_id='fixture-memory-closure-1'),1::bigint,'evento original preservado');
select * from finish();
rollback;
