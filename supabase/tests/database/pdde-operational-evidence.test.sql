begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public, pg_catalog;
select plan(42);

select has_table('radar_private','pdde_evidence_runs','rodadas históricas existem no schema privado');
select has_table('radar_private','pdde_quality_sources','fontes documentais existem no schema privado');
select has_table('radar_private','pdde_quality_amounts','valores conferidos existem no schema privado');
select has_table('radar_private','pdde_mail_dispatches','evidências de envio existem no schema privado');
select has_table('radar_private','pdde_pendency_snapshots','posições históricas existem no schema privado');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='radar_private' and c.relname in ('pdde_evidence_runs','pdde_quality_sources',
  'pdde_quality_amounts','pdde_mail_dispatches','pdde_pendency_snapshots') and c.relrowsecurity),5,
  'as cinco tabelas conservam RLS habilitada');
select is((select count(*)::int from pg_policies where schemaname='radar_private'
  and tablename in ('pdde_evidence_runs','pdde_quality_sources','pdde_quality_amounts',
  'pdde_mail_dispatches','pdde_pendency_snapshots')),0,'não há política que exponha a memória ao SDK');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace,
  lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
  where n.nspname='radar_private' and c.relname in ('pdde_evidence_runs','pdde_quality_sources',
  'pdde_quality_amounts','pdde_mail_dispatches','pdde_pendency_snapshots') and a.grantee=0),0,
  'PUBLIC não recebe privilégios de tabela');
select ok(not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='radar_private' and c.relname in ('pdde_evidence_runs','pdde_quality_sources',
  'pdde_quality_amounts','pdde_mail_dispatches','pdde_pendency_snapshots')
  and has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')),
  'anon não recebe leitura nem escrita da memória');
select ok(not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='radar_private' and c.relname in ('pdde_evidence_runs','pdde_quality_sources',
  'pdde_quality_amounts','pdde_mail_dispatches','pdde_pendency_snapshots')
  and has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')),
  'authenticated não recebe leitura nem escrita da memória');
select ok(not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='radar_private' and c.relname in ('pdde_evidence_runs','pdde_quality_sources',
  'pdde_quality_amounts','pdde_mail_dispatches','pdde_pendency_snapshots')
  and has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')),
  'service_role não contorna a revogação explícita da memória');
select ok(has_schema_privilege('authenticated','radar_private','USAGE'),
  'helpers funcionais já autorizados conservam uso do schema privado');
select ok(not has_schema_privilege('anon','radar_private','USAGE'),
  'anon permanece sem uso do schema privado');

select lives_ok($$insert into radar_private.pdde_evidence_runs
  (run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs) values
  ('synthetic-pdde-memory-a','qualidade_bloco_2','2090-02-01','2090-01-01','2090-01-31','Rodada sintética A',repeat('a',64),'[]'),
  ('synthetic-pdde-memory-b','radar_pendencias','2090-02-02','2090-01-01','2090-01-31','Rodada sintética B',repeat('b',64),'[]')$$,
  'duas rodadas independentes podem preservar posições históricas');
select throws_ok($$update radar_private.pdde_evidence_runs set kind='inexistente'
  where run_id='synthetic-pdde-memory-a'$$,'23514',null,'tipo de rodada inválido é rejeitado');
select throws_ok($$update radar_private.pdde_evidence_runs set scope_end='2089-12-31'
  where run_id='synthetic-pdde-memory-a'$$,'23514',null,'período invertido é rejeitado');
select throws_ok($$update radar_private.pdde_evidence_runs set source_refs='{}'
  where run_id='synthetic-pdde-memory-a'$$,'23514',null,'fontes precisam ser coleção JSON');
select throws_ok($$update radar_private.pdde_evidence_runs set fingerprint_sha256='hash-inválido'
  where run_id='synthetic-pdde-memory-a'$$,'23514',null,'impressão digital malformada é rejeitada');
select lives_ok($$insert into radar_private.pdde_quality_sources
  (run_id,school_code,school_name,batch,document_name,document_sha256)
  values ('synthetic-pdde-memory-a','99.99.901','Unidade exclusivamente sintética',1,'sintetico.xlsx',repeat('c',64))$$,
  'fonte conserva escola, rodada e identidade documental');
select throws_ok($$insert into radar_private.pdde_quality_sources
  (run_id,school_code,school_name,batch) values
  ('synthetic-pdde-memory-a','99.99.901','Duplicada',1)$$,'23505',null,'fonte não duplica na mesma rodada');
select throws_ok($$insert into radar_private.pdde_quality_sources
  (run_id,school_code,school_name,batch) values
  ('synthetic-run-missing','99.99.902','Órfã sintética',1)$$,'23503',null,'fonte não aponta para rodada inexistente');
select throws_ok($$insert into radar_private.pdde_quality_sources
  (run_id,school_code,school_name,batch) values
  ('synthetic-pdde-memory-a','INVÁLIDO','Identidade inválida',1)$$,'23514',null,'formato da identidade escolar é verificado');
select lives_ok($$insert into radar_private.pdde_quality_amounts
  (run_id,school_code,action,field_no,category,reference_cents,reference_cell,
   demonstrative_cents,demonstrative_cell,delta_cents,status) values
  ('synthetic-pdde-memory-a','99.99.901','MATCH',8,'Custeio',9007199254740993,'A1',9007199254740993,'B1',0,'coincide'),
  ('synthetic-pdde-memory-a','99.99.901','EMPTY',8,'Custeio',null,'A2',0,'B2',0,'vazio_zero'),
  ('synthetic-pdde-memory-a','99.99.901','DIFF',9,'Capital',150000,'A3',149950,'B3',-50,'diverge'),
  ('synthetic-pdde-memory-a','99.99.901','UNKNOWN',9,'Capital',null,null,null,null,null,'nao_conferido')$$,
  'centavos, vazio versus zero, diferença e falta de conferência têm representações próprias');
select is((select demonstrative_cents from radar_private.pdde_quality_amounts
  where run_id='synthetic-pdde-memory-a' and action='MATCH'),9007199254740993::bigint,
  'centavos acima da precisão exata de Number permanecem inteiros no PostgreSQL');
select is((select delta_cents from radar_private.pdde_quality_amounts
  where run_id='synthetic-pdde-memory-a' and action='UNKNOWN'),null::bigint,
  'não conferido não vira diferença zero');
select ok((select reference_cents is null and demonstrative_cents=0 and status='vazio_zero'
  from radar_private.pdde_quality_amounts where run_id='synthetic-pdde-memory-a' and action='EMPTY'),
  'célula vazia permanece distinta do valor zero');
select throws_ok($$update radar_private.pdde_quality_amounts set delta_cents=50
  where run_id='synthetic-pdde-memory-a' and action='DIFF'$$,'23514',null,'delta deve corresponder aos centavos registrados');
select throws_ok($$update radar_private.pdde_quality_amounts set status='coincide'
  where run_id='synthetic-pdde-memory-a' and action='DIFF'$$,'23514',null,'diferença não pode ser declarada coincidência');
select throws_ok($$update radar_private.pdde_quality_amounts set delta_cents=0
  where run_id='synthetic-pdde-memory-a' and action='UNKNOWN'$$,'23514',null,'não conferido rejeita delta preenchido');
select throws_ok($$insert into radar_private.pdde_quality_amounts
  (run_id,school_code,action,field_no,category,status)
  values ('synthetic-pdde-memory-a','99.99.902','UNKNOWN',8,'Custeio','nao_conferido')$$,
  '23503',null,'valor não perde vínculo com sua fonte escolar');
select throws_ok($$delete from radar_private.pdde_quality_sources
  where run_id='synthetic-pdde-memory-a' and school_code='99.99.901'$$,
  '23503',null,'fonte com comparação não pode ser removida deixando órfãos');
select lives_ok($$insert into radar_private.pdde_pendency_snapshots
  (run_id,pendency_id,school_code,competence_origin,program_id,document_key,status,source_version,source_updated_at)
  values ('synthetic-pdde-memory-a','synthetic-pendency-901','99.99.901','2090-01',null,'extCC','Aberta',1,'2090-02-01Z')$$,
  'programa nulo da origem é preservado sem inventar ação integrada');
select is((select program_id from radar_private.pdde_pendency_snapshots
  where run_id='synthetic-pdde-memory-a' and pendency_id='synthetic-pendency-901'),null::text,
  'leitura do snapshot distingue programa ausente');
select throws_ok($$insert into radar_private.pdde_pendency_snapshots
  select * from radar_private.pdde_pendency_snapshots
  where run_id='synthetic-pdde-memory-a' and pendency_id='synthetic-pendency-901'$$,
  '23505',null,'snapshot não duplica a identidade na mesma rodada');
select lives_ok($$insert into radar_private.pdde_pendency_snapshots
  (run_id,pendency_id,school_code,competence_origin,program_id,document_key,status,source_version,source_updated_at)
  values ('synthetic-pdde-memory-b','synthetic-pendency-901','99.99.901','2090-01',null,'extCC','Resolvida',2,'2090-02-02Z')$$,
  'nova rodada preserva nova versão sem sobrescrever a posição anterior');
select lives_ok($$insert into radar_private.pdde_mail_dispatches
  (run_id,school_code,school_name,batch,draft_subject,draft_file,draft_sha256,draft_checklist,status)
  values ('synthetic-pdde-memory-a','99.99.901','Unidade sintética',1,'Assunto sintético','sintetico.eml',repeat('d',64),'[]','envio_nao_apurado')$$,
  'rascunho não equivale a envio comprovado');
select throws_ok($$update radar_private.pdde_mail_dispatches set status='enviado_rodada',sent_at='2090-02-01Z'
  where run_id='synthetic-pdde-memory-a' and school_code='99.99.901'$$,
  '23514',null,'envio sem assunto e evidência é rejeitado');
select lives_ok($$update radar_private.pdde_mail_dispatches set status='enviado_rodada',sent_at='2090-02-01Z',
  sent_subject='Assunto sintético',sent_evidence='Referência exclusivamente sintética'
  where run_id='synthetic-pdde-memory-a' and school_code='99.99.901'$$,
  'envio confirmado conserva os três campos de evidência');
set local role authenticated;
select throws_ok($$delete from radar_private.pdde_evidence_runs where run_id='synthetic-pdde-memory-a'$$,
  '42501',null,'usuário comum não apaga memória privada por SQL direto');
set local role postgres;
select is((select count(*)::int from radar_private.pdde_evidence_runs
  where run_id in ('synthetic-pdde-memory-a','synthetic-pdde-memory-b')),2,
  'negação preserva as duas rodadas');
select throws_ok($$delete from radar_private.pdde_evidence_runs where run_id='synthetic-pdde-memory-a'$$,
  '23503',null,'rodada com dependentes não desaparece silenciosamente');
select is((select count(*)::int from pg_tables where schemaname='public'
  and tablename in ('pdde_evidence_runs','pdde_quality_sources','pdde_quality_amounts',
  'pdde_mail_dispatches','pdde_pendency_snapshots')),0,'as cinco tabelas não são duplicadas na API pública');

select * from finish();
rollback;
