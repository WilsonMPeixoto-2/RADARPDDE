from pathlib import Path
import os, json, subprocess, hashlib, re

ROOT=Path(__file__).resolve().parents[5]
RECOVERY=Path(__file__).resolve().parent
TARGET='radar_private.save_invoice_with_effects_impl(jsonb,jsonb,jsonb,integer,integer,integer,jsonb)'
DATABASE=os.environ.get('PGDATABASE','')
if not re.fullmatch(r'[a-zA-Z0-9_]+',DATABASE): raise SystemExit('Explicit local PGDATABASE required')
if (os.environ.get('PGHOST') != '127.0.0.1'
 or os.environ.get('PGPORT') != '55439'
 or os.environ.get('PGUSER') != 'postgres'
 or DATABASE != 'radar_recovery_local72_independent'
 or any(os.environ.get(key) for key in ('PGHOSTADDR','PGSERVICE','PGSERVICEFILE'))
 or os.environ.get('RADAR_ALLOW_DISPOSABLE_FUNCTION_RECOVERY')!='true'):
 raise SystemExit('Dedicated local disposable function recovery only')

def sql(query):
 p=subprocess.run(['psql','-X','-qAt','-v','ON_ERROR_STOP=1','-d',DATABASE],input=query,text=True,capture_output=True)
 if p.returncode: raise RuntimeError(p.stderr)
 return p.stdout

def obj(query):
 return json.loads(sql(query).strip())

def h(value):
 return hashlib.sha256(json.dumps(value,sort_keys=True,separators=(',',':')).encode()).hexdigest()

# Capture the reconstructed local definition before writes. JSON keeps the
# function's trailing newline distinct from psql's output separator. This
# in-memory value is the sole restoration source; no production artifact is
# loaded, exported or embedded in this proof.
assert obj("select jsonb_build_object('address',host(inet_server_addr()),'port',inet_server_port(),'database',current_database())") == {'address':'127.0.0.1','port':55439,'database':DATABASE}
original=obj("select to_jsonb(pg_get_functiondef('"+TARGET+"'::regprocedure));")
assert hashlib.md5(original.encode()).hexdigest()=='501237c356338518652676642a1402f3', 'Expected original local definition required before any fixture or candidate write'
baseline_versions=obj('select jsonb_agg(version order by version) from supabase_migrations.schema_migrations;')
expected_versions=sorted(p.name.split('_',1)[0] for p in (ROOT/'supabase/migrations').glob('*.sql') if p.name!='20261208030446_permanent_invoice_rpc_link_integrity.sql')
assert len(baseline_versions)==72 and baseline_versions==expected_versions, 'Reconstructed 72-migration baseline required'

catalog_sql=(ROOT/'supabase/verification/remote-integrity-metadata.sql').read_text()
# Only the unchanged canonical object-catalog CTEs are used here. The 72-version
# local history is checked above and its rows are included in the data digest.
catalog_sql='with\nrelations as ('+catalog_sql.split('relations as (',1)[1]
catalog_sql='\n'.join(line for line in catalog_sql.splitlines() if not line.lstrip().startswith("'migrations',"))
# Catalog-only comparison never copies institutional data; this DB is synthetic.
def snapshot():
 catalog=obj(catalog_sql)
 for key in ('observed_at','transaction_read_only','server_version'):
  catalog.pop(key,None)
 data=obj("""do $proof$ declare r record; d text; n bigint; begin
 create temporary table if not exists recovery_digests(name text,rows bigint,digest text) on commit preserve rows;
 truncate recovery_digests;
 for r in select n.nspname s,c.relname t from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname in ('public','radar_private','auth','supabase_migrations') and c.relkind in ('r','p') order by 1,2 loop
 execute format('select count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E''\\n'' order by to_jsonb(t)::text),'''')) from %I.%I t',r.s,r.t) into n,d;
 insert into recovery_digests values(r.s||'.'||r.t,n,d);
 end loop;
 end $proof$;
 select jsonb_agg(to_jsonb(d) order by name) from recovery_digests d;""")
 function=obj("select jsonb_build_object('oid',p.oid,'definition_md5',md5(pg_get_functiondef(p.oid)),'acl',p.proacl,'owner',pg_get_userbyid(p.proowner),'config',p.proconfig,'security_definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'parallel',p.proparallel,'leakproof',p.proleakproof,'cost',p.procost,'rows',p.prorows,'result',pg_get_function_result(p.oid),'arguments',pg_get_function_arguments(p.oid),'language',l.lanname) from pg_proc p join pg_language l on l.oid=p.prolang where p.oid='"+TARGET+"'::regprocedure;")
 return {'catalog':catalog,'data':data,'function':function}

# Real relations with wholly synthetic rows; include a permanent legacy orphan
# and a linked pair so no-data-change evidence is not based on empty tables.
# Generic PostgreSQL harness: match schema visibility needed by synthetic Auth/pgTAP.
# This is never a Production privilege change.
assert sql("select not exists(select 1 from public.schools) and not exists(select 1 from public.user_profiles) and not exists(select 1 from public.registered_invoices) and not exists(select 1 from public.assets)").strip() == 't', 'Empty disposable operational tables required'
sql('grant usage on schema extensions, auth to authenticated;')
sql('''begin;
insert into auth.users(id,email) values ('00000000-0000-0000-0000-000000000303','ddl-recovery@example.test');
insert into public.user_profiles(user_id,profile_id) values ('00000000-0000-0000-0000-000000000303','federal_assistant');
insert into public.competences(id,label,exercise,bonus_deadline) values ('2030-03','Março 2030',2030,'2030-04-15');
insert into public.programs(id,name) values ('DDL_RECOVERY','Programa sintético DDL');
insert into public.schools(id,designation,denomination,cre,initial_competence,inep,cnpj,sici)
 values ('04.99.303','04.99.303','Escola sintética DDL','4ª CRE','2030-03','33009303','90.009.303/0001-12','SICI-DDL-303');
insert into public.assets(id,school_id,competence_id,description,expense_type,invoice_number,amount,status)
 values('ddl-asset-303','04.99.303','2030-03','Bem sintético DDL','permanente','DDL-303',100,'Não encaminhada');
insert into public.registered_invoices(id,school_id,competence_id,program_id,linked_asset_id,description,expense_type,invoice_number,amount,payload)
 values('ddl-linked-303','04.99.303','2030-03','DDL_RECOVERY','ddl-asset-303','Registro sintético DDL','permanente','DDL-303',100,'{}'),
 ('ddl-legacy-303','04.99.303','2030-03','DDL_RECOVERY',null,'Legado sintético DDL','permanente','DDL-LEGACY-303',25,'{}');
commit;''')
before=snapshot()
assert before['function']['definition_md5']=='501237c356338518652676642a1402f3'
assert hashlib.md5(original.encode()).hexdigest()==before['function']['definition_md5']
candidate=(ROOT/'supabase/migrations/20261208030446_permanent_invoice_rpc_link_integrity.sql').read_text()
assert hashlib.sha256(candidate.encode()).hexdigest() == '6611a554a39c230fbf2e6e69b8bf27f9e0bd38980617fc8a6c6cf9dd29dbfd83'
sql(candidate)
after=snapshot()
assert before['data']==after['data'], 'candidate DDL must not modify any synthetic institutional row'
metadata=lambda f:{k:v for k,v in f.items() if k!='definition_md5'}
assert metadata(before['function'])==metadata(after['function']), 'candidate must preserve function identity/properties/ACL'

def catalog_except_target(c):
 c=json.loads(json.dumps(c))
 for f in c['functions']:
  if f['schema_name']=='radar_private' and f['name']=='save_invoice_with_effects_impl': f['definition_md5']='EXPECTED_BODY_CHANGE'
 return c
assert catalog_except_target(before['catalog'])==catalog_except_target(after['catalog']), 'only target function body may change'
# Reapplying this definition in this disposable proof changes no data or catalog.
# This does not authorize replaying an applied hosted migration.
sql(candidate)
assert snapshot()==after, 'reapplication must preserve definition, metadata and rows'
regressions=[]
for name in ('permanent-invoice-link-boundary.test.sql','invoice-context-boundary.test.sql'):
 p=subprocess.run(['psql','-X','-qAt','-v','ON_ERROR_STOP=1','-d',DATABASE,'-f',str(ROOT/'supabase/tests/database'/name)],capture_output=True,text=True)
 taps=[line for line in p.stdout.splitlines() if re.match(r'^(?:not )?ok \d+',line)]
 bad=[line for line in taps if line.startswith('not ok')]
 assert p.returncode==0 and not bad,(name,p.stderr,bad)
 regressions.append({'suite':name,'passed':len(taps),'failed':len(bad)})
assert snapshot()['data']==after['data'], 'regression transactions must restore the fixture data'
# A valid post-change RPC remains compatible with restoration of the original
# definition. Restoration preserves this new row; it is not data recovery.
sql('''begin;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000303',true);
set local role authenticated;
select public.save_invoice_with_effects_v2('00000000-0000-0000-0000-000000000304',
 jsonb_build_object('id','ddl-post-change-303','school_id','04.99.303','competence_id','2030-03','program_id','DDL_RECOVERY','description','Despesa sintética posterior','expense_type','consumo','invoice_number','DDL-POST-303','amount',55,'payload','{}'::jsonb));
commit;''')
post_write=snapshot()
assert post_write['data']!=after['data'], 'a real synthetic RPC must have persisted the new write'
sql('begin;\n'+original+';\ncommit;')
restored=snapshot()
assert restored['function']==before['function'], 'restoration must recover exact original function and properties'
assert restored['catalog']==before['catalog'], 'restoration must recover all object metadata'
assert restored['data']==post_write['data'], 'DDL restoration must not erase or alter any rows'
assert obj("select jsonb_build_object('existing_linked',exists(select 1 from public.registered_invoices where id='ddl-linked-303' and linked_asset_id='ddl-asset-303'),'legacy_orphan',exists(select 1 from public.registered_invoices where id='ddl-legacy-303' and linked_asset_id is null),'post_change',exists(select 1 from public.registered_invoices where id='ddl-post-change-303'))") == {'existing_linked':True,'legacy_orphan':True,'post_change':True}
report={
 'check':'fiscal-function-definition-recovery','environment':'PostgreSQL17 local disposable, wholly synthetic data',
 'scope':'one function definition only; not an institutional data backup',
 'source_commit_at_execution':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
 'source_fiscal_commit':'e76bd4b56a29b33a272e8d60b8313238368d397b',
 'proof_script_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
 'generic_pg_limitations':['Local 72-version history is preserved; this proof does not apply migrations','No Auth HTTP/PostgREST/Realtime','No hosted DDL event-trigger proof','Schema-usage grants only in disposable pgTAP harness'],
 'baseline_migration_count':len(baseline_versions),
 'baseline_versions_match_versioned_original_files':True,
 'original_definition_source':'pg_get_functiondef from local rebuilt 72-migration baseline, JSON-decoded in memory before candidate application',
 'production_ddl_artifact_loaded_or_exported':False,
 'local_definition_sha256':hashlib.sha256(original.encode()).hexdigest(),
 'local_definition_with_one_extra_transport_newline_sha256':hashlib.sha256((original+'\n').encode()).hexdigest(),
 'candidate_migration_sha256':hashlib.sha256(candidate.encode()).hexdigest(),
 'original_and_restored_definition_md5':before['function']['definition_md5'],
 'candidate_definition_md5':after['function']['definition_md5'],
 'local_original_matches_expected_definition_md5':True,
 'candidate_changed_only_target_function_body':True,
 'function_oid_owner_acl_signature_config_and_properties_preserved':True,
 'candidate_preserved_all_rows':True,
 'candidate_reapplication_preserved_definition_metadata_and_rows':True,
 'row_digest_tables':len(before['data']),
 'row_digest_schemas':sorted({r['name'].split('.')[0] for r in before['data']}),
 'original_catalog_sha256':h(before['catalog']),
 'restored_catalog_sha256':h(restored['catalog']),
 'before_and_after_candidate_data_sha256':h(before['data']),
 'post_write_and_after_restore_data_sha256':h(post_write['data']),
 'valid_write_after_candidate_persisted':True,
 'restoration_preserved_valid_post_change_write':True,
 'original_function_and_all_catalog_metadata_restored':True,
 'regression_tests':regressions,
 'production_written':False,
 'institutional_backup_availability_verified':False,
 'institutional_data_recovery_verified':False
}
(RECOVERY/'local-baseline-proof.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(report,indent=2,ensure_ascii=False))
