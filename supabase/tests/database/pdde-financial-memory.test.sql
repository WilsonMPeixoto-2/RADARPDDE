-- Reconciled historical RPCs; all identities and payloads below are synthetic.
begin;
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public, pg_catalog;
select plan(48);

select has_table('radar_private','pdde_financial_memory','memória financeira permanece privada');
select ok(to_regclass('public.pdde_financial_memory') is null,'não há tabela financeira no schema público');
select ok((select relrowsecurity from pg_class where oid='radar_private.pdde_financial_memory'::regclass),'RLS está habilitada');
select is((select count(*)::integer from pg_policies where schemaname='radar_private' and tablename='pdde_financial_memory'),0,'não há política permissiva de acesso direto');
select ok(not has_table_privilege('authenticated','radar_private.pdde_financial_memory','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'),'authenticated não acessa diretamente a tabela');
select ok(not has_table_privilege('anon','radar_private.pdde_financial_memory','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'),'anon não acessa diretamente a tabela');
select ok(not has_function_privilege('authenticated','radar_private.can_access_pdde_financial_memory(text,boolean)','EXECUTE'),'helper privado não é um endpoint autenticado');
select ok(not has_function_privilege('anon','public.list_pdde_financial_memory(text)','EXECUTE')
  and not has_function_privilege('anon','public.read_pdde_financial_memory(text,text,integer)','EXECUTE')
  and not has_function_privilege('anon','public.save_pdde_financial_memory(text,text,integer,date,date,date,text,jsonb,text)','EXECUTE'),
  'anon não executa nenhuma das três RPCs');
select is((select count(*)::integer from pg_proc where oid in (
  'public.list_pdde_financial_memory(text)'::regprocedure,
  'public.read_pdde_financial_memory(text,text,integer)'::regprocedure,
  'public.save_pdde_financial_memory(text,text,integer,date,date,date,text,jsonb,text)'::regprocedure)
  and prosecdef and proconfig @> array['search_path=pg_catalog, radar_private']),3,
  'as três autoridades históricas mantêm search_path controlado');

insert into auth.users (id,email) values
 ('20000000-0000-4000-8000-000000000901','financial-federal@example.test'),
 ('20000000-0000-4000-8000-000000000902','financial-controller@example.test'),
 ('20000000-0000-4000-8000-000000000903','financial-sme@example.test'),
 ('20000000-0000-4000-8000-000000000904','financial-inactive@example.test'),
 ('20000000-0000-4000-8000-000000000905','financial-inventory@example.test'),
 ('20000000-0000-4000-8000-000000000906','financial-no-profile@example.test'),
 ('20000000-0000-4000-8000-000000000907','financial-admin@example.test'),
 ('20000000-0000-4000-8000-000000000908','financial-other-cre@example.test'),
 ('20000000-0000-4000-8000-000000000909','financial-reader@example.test');
insert into public.controllers (id,name,user_id) values
 ('synthetic-financial-controller','Controlador sintético','20000000-0000-4000-8000-000000000902'),
 ('synthetic-financial-other','Outra CRE sintética','20000000-0000-4000-8000-000000000908'),
 ('synthetic-financial-reader','Leitor explícito sintético','20000000-0000-4000-8000-000000000909');
insert into public.inventory_team_members (id,name,user_id) values
 ('synthetic-financial-inventory','Inventário sintético','20000000-0000-4000-8000-000000000905');
insert into public.user_profiles (user_id,profile_id,controller_id,inventory_member_id,cre_scope,active) values
 ('20000000-0000-4000-8000-000000000901','federal_assistant',null,null,null,true),
 ('20000000-0000-4000-8000-000000000902','controller','synthetic-financial-controller',null,'4ª CRE',true),
 ('20000000-0000-4000-8000-000000000903','sme_management',null,null,null,true),
 ('20000000-0000-4000-8000-000000000904','federal_assistant',null,null,null,false),
 ('20000000-0000-4000-8000-000000000905','inventory',null,'synthetic-financial-inventory','4ª CRE',true),
 ('20000000-0000-4000-8000-000000000907','technical_admin',null,null,null,true),
 ('20000000-0000-4000-8000-000000000908','controller','synthetic-financial-other',null,'5ª CRE',true),
 ('20000000-0000-4000-8000-000000000909','controller','synthetic-financial-reader',null,'9ª CRE',true);
insert into public.schools (id,designation,denomination,cre,inep,cnpj,sici) values
 ('99.98.901','99.98.901','Unidade financeira exclusivamente sintética','4ª CRE','33009901','90.009.901/0001-00','SYNTHETIC-FINANCIAL-901');
insert into public.user_school_scopes (user_id,school_id,can_write) values
 ('20000000-0000-4000-8000-000000000905','99.98.901',true),
 ('20000000-0000-4000-8000-000000000909','99.98.901',false);

set local role authenticated;
select set_config('request.jwt.claim.sub','',true);
select throws_ok($$select public.list_pdde_financial_memory('99.98.901')$$,'42501','AUTHORIZATION_DENIED','sem identidade não há leitura');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000906',true);
select throws_ok($$select public.read_pdde_financial_memory('99.98.901','synthetic-memory')$$,'42501','AUTHORIZATION_DENIED','usuário sem perfil não lê');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000904',true);
select throws_ok($$select public.list_pdde_financial_memory('99.98.901')$$,'42501','AUTHORIZATION_DENIED','perfil inativo não lê');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000903',true);
select throws_ok($$select public.list_pdde_financial_memory('99.98.901')$$,'42501','AUTHORIZATION_DENIED','SME não recebe nova permissão por esta reconciliação');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000905',true);
select throws_ok($$select public.list_pdde_financial_memory('99.98.901')$$,'42501','AUTHORIZATION_DENIED','inventário não contorna a restrição de perfil com escopo escolar');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000908',true);
select throws_ok($$select public.list_pdde_financial_memory('99.98.901')$$,'42501','AUTHORIZATION_DENIED','controlador de outra CRE não lê');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-memory',0,'2090-01-01','2090-01-31','2090-02-01','Teste','{"contexto":{"unidade":{"id":"99.98.901"}}}','Teste')$$,
 '42501','AUTHORIZATION_DENIED','controlador de outra CRE não grava');

select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000901',true);
select is(public.list_pdde_financial_memory('99.98.901')->'records','[]'::jsonb,'coleção inicialmente vazia é explícita');
select is(public.list_pdde_financial_memory('99.98.901')->>'can_write','true','assistente possui escrita institucional prevista');
select is(public.read_pdde_financial_memory('99.98.901','synthetic-memory'),null::jsonb,'memória ausente não é inventada');
select is(public.save_pdde_financial_memory('99.98.901','synthetic-memory',0,'2090-01-01','2090-01-31','2090-02-01',' Rodada inicial ',
 '{"contexto":{"unidade":{"id":"99.98.901"}},"saldo_centavos":9007199254740993,"sem_evidencia":null}',' Evidência sintética inicial ')->>'revision','1',
 'primeira gravação cria revisão um');
select is(public.read_pdde_financial_memory('99.98.901','synthetic-memory')->>'title','Rodada inicial','título é normalizado antes da persistência');
select is(public.read_pdde_financial_memory('99.98.901','synthetic-memory')#>>'{snapshot,saldo_centavos}','9007199254740993','JSONB preserva o inteiro monetário sem perda');
select is(public.read_pdde_financial_memory('99.98.901','synthetic-memory')#>'{snapshot,sem_evidencia}','null'::jsonb,'ausência comprovada permanece nula, não zero');
select is(public.read_pdde_financial_memory('99.98.901','synthetic-memory')->>'recorded_by','20000000-0000-4000-8000-000000000901','autoria vem da sessão e não de argumento fornecido');
select is(public.save_pdde_financial_memory('99.98.901','synthetic-memory',0,'2090-01-01','2090-01-31','2090-02-01','Rodada inicial',
 '{"contexto":{"unidade":{"id":"99.98.901"}},"saldo_centavos":9007199254740993,"sem_evidencia":null}','Evidência sintética inicial')->>'revision','1',
 'repetição idêntica pelo mesmo ator devolve a revisão persistida');
select is(jsonb_array_length(public.list_pdde_financial_memory('99.98.901')->'records'),1,'repetição não duplica revisão');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-memory',0,'2090-01-01','2090-01-31','2090-02-01','Conflito',
 '{"contexto":{"unidade":{"id":"99.98.901"}}}','Conflito')$$,'40001','OPTIMISTIC_CONFLICT','base antiga com outro conteúdo não sobrescreve a revisão');
select is(public.save_pdde_financial_memory('99.98.901','synthetic-memory',1,'2090-01-01','2090-01-31','2090-02-02','Rodada revista',
 '{"contexto":{"unidade":{"id":"99.98.901"}},"saldo_centavos":150000}','Evidência sintética nova')->>'revision','2',
 'nova evidência cria revisão dois');
select is(public.read_pdde_financial_memory('99.98.901','synthetic-memory')->>'revision','2','leitura sem revisão retorna a mais recente');
select is(public.read_pdde_financial_memory('99.98.901','synthetic-memory',1)->>'title','Rodada inicial','histórico anterior permanece recuperável');
select is(jsonb_array_length(public.list_pdde_financial_memory('99.98.901')->'records'),2,'listagem preserva as duas versões');
select ok(not (public.list_pdde_financial_memory('99.98.901')#>'{records,0}') ? 'snapshot','listagem não duplica o conteúdo integral dos snapshots');
select throws_ok($$select * from radar_private.pdde_financial_memory$$,'42501',null,'tabela continua negada mesmo ao ator autorizado da RPC');
select throws_ok($$delete from radar_private.pdde_financial_memory where school_id='99.98.901'$$,'42501',null,'não há exclusão direta autenticada da história');

select throws_ok($$select public.save_pdde_financial_memory('99.98.901','INVALID KEY',0,'2090-01-01','2090-01-31','2090-02-01','Teste','{"contexto":{"unidade":{"id":"99.98.901"}}}','Teste')$$,'22023','VALIDATION_ERROR','chave malformada é recusada');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-invalid',null,'2090-01-01','2090-01-31','2090-02-01','Teste','{"contexto":{"unidade":{"id":"99.98.901"}}}','Teste')$$,'22023','VALIDATION_ERROR','revisão esperada nula é recusada');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-invalid',0,'2090-02-01','2090-01-31','2090-02-01','Teste','{"contexto":{"unidade":{"id":"99.98.901"}}}','Teste')$$,'22023','VALIDATION_ERROR','período invertido é recusado');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-invalid',0,'2090-01-01','2090-01-31','2090-02-01','Teste','{"contexto":{"unidade":{"id":"99.98.999"}}}','Teste')$$,'22023','VALIDATION_ERROR','snapshot de outra escola não pode ser registrado');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-invalid',0,'2090-01-01','2090-01-31','2090-02-01','Teste','[]','Teste')$$,'22023','VALIDATION_ERROR','snapshot precisa ser objeto');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-invalid',0,'2090-01-01','2090-01-31','2090-02-01','Teste',jsonb_build_object('contexto',jsonb_build_object('unidade',jsonb_build_object('id','99.98.901')),'blob',repeat('x',524288)),'Teste')$$,'22023','VALIDATION_ERROR','payload acima do limite é recusado');

select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000902',true);
select is(public.list_pdde_financial_memory('99.98.901')->>'can_write','true','controlador da CRE pode operar mesmo fora da carteira pessoal');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-memory',1,'2090-01-01','2090-01-31','2090-02-02','Rodada revista','{"contexto":{"unidade":{"id":"99.98.901"}},"saldo_centavos":150000}','Evidência sintética nova')$$,
 '40001','OPTIMISTIC_CONFLICT','replay de outro ator não recebe idempotência da autoria anterior');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000909',true);
select is(public.list_pdde_financial_memory('99.98.901')->>'can_write','false','escopo explícito de leitura não concede escrita');
select throws_ok($$select public.save_pdde_financial_memory('99.98.901','synthetic-read-only',0,'2090-01-01','2090-01-31','2090-02-01','Teste','{"contexto":{"unidade":{"id":"99.98.901"}}}','Teste')$$,
 '42501','AUTHORIZATION_DENIED','guard de escrita respeita escopo somente de leitura');
select set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000907',true);
select is(public.list_pdde_financial_memory('99.98.901')->>'can_write','true','admin técnico preserva acesso previsto na migration original');

reset role;
select is((select count(*)::integer from radar_private.pdde_financial_memory where school_id='99.98.901'),2,'tentativas inválidas não deixaram registros parciais');
select throws_ok($$delete from public.schools where id='99.98.901'$$,'23503',null,'história financeira impede escola órfã por exclusão');
select ok(not exists(select 1 from radar_private.pdde_financial_memory where school_id='99.98.901' and (recorded_at is null or recorded_by is null)),'registros criados pela RPC possuem autoria e instante');

select * from finish();
rollback;
