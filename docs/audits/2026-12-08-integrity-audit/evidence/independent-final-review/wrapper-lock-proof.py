from pathlib import Path
import os,json,subprocess,time
if (os.environ.get('PGHOST'),os.environ.get('PGPORT'),os.environ.get('PGUSER')) != ('127.0.0.1','55652','postgres') or os.environ.get('RADAR_ALLOW_DISPOSABLE_LOCK_REVIEW')!='true':
 raise SystemExit('Dedicated disposable PostgreSQL and explicit local test flag required')
P=['psql','-X','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose','-d','radar_integrity']
LOCK=202612080404
USER='00000000-0000-0000-0000-000000000404'
SCHOOL='04.99.404'
VID='04.99.404::2036-04::LOCK_REVIEW'
children=[]

def sql(q,app='lock-review-control'):
 p=subprocess.run(P+['-c',q],env=dict(os.environ,PGAPPNAME=app),text=True,capture_output=True,timeout=15)
 if p.returncode: raise RuntimeError(p.stderr)
 return p.stdout.strip()
def start(q,app,live=False):
 p=subprocess.Popen(P,env=dict(os.environ,PGAPPNAME=app),text=True,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 p.stdin.write(q+'\n'); p.stdin.flush()
 if not live:p.stdin.close();p.stdin=None
 children.append(p);return p
def wait(q,expected,optional=None):
 end=time.monotonic()+7
 while time.monotonic()<end:
  if sql(q)==expected:return True
  if optional and optional.poll() is not None:return False
  time.sleep(.03)
 raise RuntimeError('barrier not reached')
def jq(o):return "'"+json.dumps(o).replace("'","''")+"'::jsonb"

if sql("select not exists(select 1 from public.schools) and not exists(select 1 from public.user_profiles) and not exists(select 1 from public.registered_invoices) and not exists(select 1 from public.assets)")!='t':
 raise SystemExit('Empty disposable database required')
assert sql("select md5(pg_get_functiondef('radar_private.save_invoice_with_effects_impl(jsonb,jsonb,jsonb,integer,integer,integer,jsonb)'::regprocedure))") == '38e175c0ddb411014ceee520c868bb74', 'Expected final fiscal definition'
try:
 sql('grant usage on schema auth, extensions to authenticated;')
 sql(f'''insert into auth.users(id,email)values('{USER}','lock-review@example.test');
insert into public.user_profiles(user_id,profile_id)values('{USER}','federal_assistant');
insert into public.competences(id,label,exercise)values('2036-04','Abril2036',2036);
insert into public.programs(id,name)values('LOCK_REVIEW','Programa sintético');
insert into public.schools(id,designation,denomination,cre,initial_competence,inep,cnpj,sici)
values('{SCHOOL}','{SCHOOL}','Escola sintética locks','4ª CRE','2036-04','33999404','90.040.400/0001-01','LOCK-REVIEW');
insert into public.verifications(id,school_id,competence_id,program_id)values('{VID}','{SCHOOL}','2036-04','LOCK_REVIEW');
insert into public.assets(id,school_id,competence_id,description,expense_type,invoice_number,amount,status)
values('lock-review-asset','{SCHOOL}','2036-04','Bem sintético','permanente','LOCK-404',100,'Não encaminhada');
insert into public.registered_invoices(id,school_id,competence_id,program_id,verification_id,source_context_key,linked_asset_id,description,expense_type,invoice_number,amount,payload)
values('lock-review-invoice','{SCHOOL}','2036-04','LOCK_REVIEW','{VID}','2036-04_LOCK_REVIEW','lock-review-asset','Despesa sintética','permanente','LOCK-404',100,'{{}}');
create function public.lock_review_barrier() returns trigger language plpgsql as $$begin
 if new.id='lock-review-invoice' then perform pg_advisory_xact_lock({LOCK});end if;return new;end$$;
create trigger lock_review_barrier before update on public.registered_invoices for each row execute function public.lock_review_barrier();''')
 barrier=start(f'select pg_advisory_lock({LOCK});','lock-review-barrier',True)
 wait("select count(*) from pg_stat_activity a join pg_locks l on a.pid=l.pid where a.application_name='lock-review-barrier' and l.locktype='advisory' and l.granted",'1')
 prefix=f"set statement_timeout='10s';set deadlock_timeout='100ms';set role authenticated;select set_config('request.jwt.claim.sub','{USER}',false);"
 invoice=dict(id='lock-review-invoice',school_id=SCHOOL,competence_id='2036-04',program_id='LOCK_REVIEW',verification_id=VID,linked_asset_id='lock-review-asset',description='Despesa sintética editada',expense_type='permanente',invoice_number='LOCK-404',amount=100,payload={})
 pendency=dict(id='lock-review-pendency',school_id=SCHOOL,competence_origin='2036-04',program_id='LOCK_REVIEW',document_key='notaFiscal',registered_invoice_id='lock-review-invoice',status='Aberta',responsible_area='Escola',next_actor='Escola',reason='Documento sintético incompleto',notes='Revisão sintética',opened_at='2036-04-10T12:00:00Z',payload={'registeredInvoiceId':'lock-review-invoice'})
 wrapper_log=dict(id='lock-review-wrapper-log',school_id=SCHOOL,action='Análise fiscal sintética',details={})
 a=start(prefix+f"select public.save_invoice_document_with_pendency(jsonb_set((select to_jsonb(i)-'row_version'-'created_at'-'updated_at' from public.registered_invoices i where id='lock-review-invoice'),'{{payload,analiseDocumentoFiscal}}',to_jsonb('Incorreto'::text),true),1,jsonb_set((select to_jsonb(v)-'row_version'-'created_at'-'updated_at' from public.verifications v where id='{VID}'),'{{analysis,notaFiscal}}',to_jsonb('Incorreto'::text),true),1,{jq(pendency)},{jq(wrapper_log)});",'lock-review-invoice-writer')
 assert wait("select count(*) from pg_stat_activity where application_name='lock-review-invoice-writer' and wait_event='advisory'",'1',a),a.communicate()
 asset=dict(id='lock-review-asset',school_id=SCHOOL,status='Encaminhada',inventory_process='SYNTHETIC-404')
 verification=dict(id=VID,school_id=SCHOOL,competence_id='2036-04',program_id='LOCK_REVIEW')
 log=dict(id='lock-review-log',school_id=SCHOOL,action='Teste sintético de locks',details={})
 b=start(prefix+f'select public.save_asset_with_verification_and_log({jq(asset)},1,{jq(verification)},1,{jq(log)});','lock-review-inventory-writer')
 waited=wait("select count(*) from pg_stat_activity where application_name='lock-review-inventory-writer' and wait_event_type='Lock'",'1',b)
 barrier.stdin.write(f'select pg_advisory_unlock({LOCK});\n\\q\n');barrier.stdin.close();barrier.stdin=None
 barrier.communicate(timeout=5)
 ao,ae=a.communicate(timeout=15);bo,be=b.communicate(timeout=15)
 result={'candidate_migration_sha256':'6611a554a39c230fbf2e6e69b8bf27f9e0bd38980617fc8a6c6cf9dd29dbfd83','function_md5':sql("select md5(pg_get_functiondef('radar_private.save_invoice_with_effects_impl(jsonb,jsonb,jsonb,integer,integer,integer,jsonb)'::regprocedure))"),'variant':'wrapper-fixed-6611','inventory_waited_on_lock':waited,'invoice_exit':a.returncode,'inventory_exit':b.returncode,'invoice_deadlock':'40P01' in ae,'inventory_deadlock':'40P01' in be,'invoice_error':ae,'inventory_error':be}
 result['state']=json.loads(sql("select json_build_object('invoice_description',(select description from public.registered_invoices where id='lock-review-invoice'),'asset_status',(select status from public.assets where id='lock-review-asset'),'mismatches',(select count(*) from public.registered_invoices i join public.assets a on a.id=i.linked_asset_id where i.id='lock-review-invoice' and (i.school_id,i.competence_id,i.invoice_number) is distinct from(a.school_id,a.competence_id,a.invoice_number)))"))
 assert a.returncode==0,ae
 assert b.returncode!=0 and 'OPTIMISTIC_CONFLICT' in be and '40P01' not in be,be
 retry_version=sql(f"select row_version from public.verifications where id='{VID}'")
 sql(prefix+f'select public.save_asset_with_verification_and_log({jq(asset)},1,{jq(verification)},{retry_version},{jq(log)});')
 result['after_explicit_retry']=json.loads(sql("select json_build_object('asset_status',(select status from public.assets where id='lock-review-asset'),'invoice_analysis',(select payload->>'analiseDocumentoFiscal' from public.registered_invoices where id='lock-review-invoice'),'pendency_count',(select count(*) from public.pendencies where id='lock-review-pendency'),'inventory_log_count',(select count(*) from public.administrative_logs where id='lock-review-log'))"))
 assert result['after_explicit_retry']=={'asset_status':'Encaminhada','invoice_analysis':'Incorreto','pendency_count':1,'inventory_log_count':1}
 print(json.dumps(result,ensure_ascii=False,indent=2))
 (Path(__file__).resolve().parent/'wrapper-lock-6611.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
finally:
 for p in children:
  if p.poll() is None:p.kill();p.wait(timeout=5)
