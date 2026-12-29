"""Concurrency proof in a disposable PostgreSQL 17 service. Never use production."""
import json
import os
import re
import subprocess
import time
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
if os.environ.get('RADAR_PUBLICATION_DISPOSABLE')!='yes' or os.environ.get('PGHOST')!='127.0.0.1' or os.environ.get('PGDATABASE')!='financial_candidate':
    raise SystemExit('Only the explicitly selected loopback candidate database is allowed.')
BASE=ROOT/'supabase/migrations'
CAND=ROOT/'docs/radar-intelligence/development/publicacao-financeira-v2/CANDIDATO_SQL.sql'
T={'sources':'pdde_financial_sources','accounts':'pdde_financial_accounts','statements':'pdde_financial_statement_revisions','movements':'pdde_financial_movement_revisions','allocations':'pdde_financial_invoice_allocations'}
A='04.99.001'
checks=0

def check(value, expected, msg):
    global checks
    assert value==expected, f'{msg}: {value!r} != {expected!r}'
    checks+=1

def lit(value):return "'"+str(value).replace("'","''")+"'"
def js(value):return lit(json.dumps(value,ensure_ascii=False))+'::jsonb'

def psql(sql, *, name='radar-fixture-control', error=None, timeout=35):
    env=dict(os.environ,PGAPPNAME=name,PGOPTIONS='-c statement_timeout=25000 -c lock_timeout=20000')
    r=subprocess.run(['psql','-X','-qAt','-v','ON_ERROR_STOP=1'],input=sql,text=True,capture_output=True,env=env,timeout=timeout)
    if error:
      assert r.returncode!=0 and re.search(error,r.stderr),f'Rejected wrong reason: {r.stderr}'
      return r.stderr
    assert r.returncode==0,r.stderr
    return r.stdout.strip()

def start(sql,name):
    env=dict(os.environ,PGAPPNAME=name,PGOPTIONS='-c statement_timeout=25000 -c lock_timeout=20000')
    p=subprocess.Popen(['psql','-X','-qAt','-v','ON_ERROR_STOP=1'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
    p.stdin.write(sql);p.stdin.close();p.stdin=None
    return p

def wait_for_sleep(name,proc):
    end=time.monotonic()+15
    while time.monotonic()<end:
      assert proc.poll() is None,'Concurrent writer exited early'
      if psql(f"select exists(select 1 from pg_stat_activity where application_name={lit(name)} and wait_event='PgSleep');")=='t':return
      time.sleep(.10)
    raise AssertionError('Writer did not enter its barrier')

def finish(proc, expected=None):
    out,err=proc.communicate(timeout=35)
    if expected:assert proc.returncode!=0 and re.search(expected,err),err
    else:assert proc.returncode==0,err
    return out.strip()

def payload():return {k:[] for k in T}
def move(rev,amount):
    return dict(school_id=A,account_key='cc',movement_key='depos',revision=rev,state='observado',effective_on='2020-01-02',competence_id=None,program_id=None,kind='deposito',amount_cents=amount,source_key='source-a',source_locator=f'linha-{rev}',observed_on='2020-02-01',allocation_count=0,revision_note='fixture')
def stage_sql(batch,p,hold=False):
    expected=json.loads(psql(f"select radar_private.pdde_financial_manifest_preview({js(p)});"))
    sql=f"begin; insert into radar_private.pdde_financial_batches(batch_id,expected_sha256) values({lit(batch)},{lit(expected['sha256'])});\n"
    for key,table in T.items():
      if not p[key]:continue
      cols=list(p[key][0]);fields=','.join(cols)
      assert all(set(x)==set(cols) for x in p[key])
      sql+=f"insert into radar_private.{table}({fields},batch_id) select {fields},{lit(batch)} from jsonb_populate_recordset(null::radar_private.{table},{js(p[key])});\n"
    sql+=f"insert into radar_private.pdde_financial_batch_seals(batch_id) values({lit(batch)});\n"
    if hold:sql+="select pg_sleep(4);\n"
    return sql+"commit;\n"

def net(cut='statement_timestamp()'):
    return psql(f"select radar_private.pdde_financial_period('{A}','cc','2020-01-01','2020-01-31',{cut})->>'observed_net_cents';")

def publish_sql(batch,hold=False):
    return f"begin; insert into radar_private.pdde_financial_publications(batch_id) values({lit(batch)}) on conflict do nothing returning available_by::text;"+("select pg_sleep(4);" if hold else "")+"commit;"

def main():
    psql(f"""
      create role anon;create role authenticated;create role service_role;
      create table public.schools(id text primary key);insert into public.schools values('{A}');
      create table public.competences(id text primary key);create table public.programs(id text primary key);
      create table public.audit_events(id bigint primary key,table_name text not null,record_id text not null,action text not null,old_record jsonb,new_record jsonb,occurred_at timestamptz not null default clock_timestamp());
    """)
    psql((BASE/'20261203193122_pdde_operational_evidence.sql').read_text())
    psql((BASE/'20261229050002_pdde_normalized_financial_memory.sql').read_text())
    psql("insert into radar_private.pdde_evidence_runs values('origin','radar_pendencias','2020-02-01','2020-01-01','2020-01-31','fixture',repeat('a',64),'[]','2020-02-01');")
    psql(CAND.read_text())
    base=payload()
    base['sources']=[dict(school_id=A,source_key='source-a',document_key='doc-a',version_key='v1',kind='relatorio_memoria',location='fixture',evidence_run_id='origin',observed_on='2020-02-01')]
    base['accounts']=[dict(school_id=A,account_key='cc',label='fixture',account_kind='corrente',source_key='source-a',source_locator='cab')]
    base['movements']=[move(1,100)]
    psql(stage_sql('base',base))
    check(net(),'','lote gravado, não publicado: não aparece')
    first=psql(publish_sql('base'))
    check(net(),'100','publicação posterior disponibiliza versão 1')
    check(net(f"{lit(first)}::timestamptz"),'100','corte da disponibilidade anterior')
    # Two independent transactions contend for the same movement revision.
    a=payload();a['movements']=[move(2,110)]
    b=payload();b['movements']=[move(2,120)]
    name='radar-fixture-stage-a'
    pa=start(stage_sql('a',a,hold=True),name)
    try:
      wait_for_sleep(name,pa)
      check(net(),'100','leitor não recebe transação não confirmada')
      t=time.monotonic();pb=start(stage_sql('b',b), 'radar-fixture-stage-b')
      finish(pa)
      finish(pb,r'FINANCIAL_BATCH_PREDECESSOR_UNPUBLISHED|FINANCIAL_MEMORY_REVISION_CONFLICT')
      check(time.monotonic()-t>=1,True,'duas sessões concorreram pelo lock')
      check(psql("select count(*) from radar_private.pdde_financial_batches where batch_id='b';"),'0','perdedor não deixa lote ou chave bloqueada')
      check(net(),'100','versão 2 confirmada mas não publicada')
      check(psql("select count(*) from radar_private.pdde_financial_movement_revisions where movement_key='depos' and revision=2;"),'1','somente uma revisão 2 persistiu')
    finally:
      if pa.poll() is None:pa.kill();pa.communicate()
    name='radar-fixture-publish-a'
    p1=start(publish_sql('a',hold=True),name)
    try:
      wait_for_sleep(name,p1)
      check(net(),'100','publicação em transação não confirmada continua invisível')
      p2=start(publish_sql('a'),'radar-fixture-publish-b')
      out=finish(p1);finish(p2)
      observed=out.splitlines()[0]
      check(psql("select count(*) from radar_private.pdde_financial_publications where batch_id='a';"),'1','duas publicações concorrentes idempotentes')
      check(psql("select available_by::text from radar_private.pdde_financial_publications where batch_id='a';"),observed,'timestamp original preservado')
      check(net(),'110','somente versão vencedora aparece')
      check(net(f"{lit(first)}::timestamptz"),'100','reutilização de fonte não altera retrato anterior')
      check(net(f"({lit(observed)}::timestamptz - interval '1 microsecond')"),'100','corte um microssegundo anterior mantém a versão antiga')
      check(net(f"{lit(observed)}::timestamptz"),'110','publicação observada recuperável por corte')
    finally:
      if p1.poll() is None:p1.kill();p1.communicate()
    print(json.dumps({'status':'passed','checks':checks,'engine':'PostgreSQL 17 disposable','concurrency':'two independent sessions + reader'}))

if __name__=='__main__':main()
