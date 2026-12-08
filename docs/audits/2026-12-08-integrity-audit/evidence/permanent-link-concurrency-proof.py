"""Synthetic proof, only on the audit's disposable loopback PostgreSQL cluster."""
import json
import os
import subprocess
import time

if (os.environ.get('PGHOST'), os.environ.get('PGPORT'), os.environ.get('PGUSER')) != ('127.0.0.1', '55439', 'postgres'):
    raise SystemExit('Requires the dedicated disposable audit PostgreSQL endpoint.')

ARGS = ['psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose', '-d', 'radar_integrity']
USER = '00000000-0000-0000-0000-000000008208'
SCHOOL = '04.99.828'
INVOICE = 'permanent-link-race-invoice'
ASSET = 'permanent-link-race-asset'
LOCK = 202612080208
children = []
barrier = None

def sql(query, app='permanent-link-race-control'):
    result = subprocess.run(ARGS + ['-c', query], env=dict(os.environ, PGAPPNAME=app),
                            text=True, capture_output=True, timeout=25)
    if result.returncode:
        raise RuntimeError(result.stderr)
    return result.stdout.strip()

def wait_for(query, expected):
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        if sql(query) == expected:
            return
        time.sleep(0.05)
    raise AssertionError('Controlled PostgreSQL barrier was not reached.')

def start(query, app):
    child = subprocess.Popen(ARGS, env=dict(os.environ, PGAPPNAME=app), text=True,
                             stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    child.stdin.write(query)
    child.stdin.close()
    child.stdin = None
    children.append(child)
    return child

def quote(value):
    return "'" + json.dumps(value).replace("'", "''") + "'::jsonb"

def command(valid):
    invoice = dict(id=INVOICE, school_id=SCHOOL, competence_id='2034-01', program_id='LINK_RACE',
                   description='Despesa sintética de concorrência', expense_type='permanente',
                   invoice_number='RACE-208', amount=100, payload={})
    asset = dict(id=ASSET, school_id=SCHOOL, competence_id='2034-01', description='Bem sintético',
                 expense_type='permanente', invoice_number='RACE-208', amount=100, status='Não encaminhada')
    log = dict(id='permanent-link-race-valid-log' if valid else 'permanent-link-race-invalid-log',
               school_id=SCHOOL, action='Teste sintético', details={})
    key = '00000000-0000-0000-0000-000000008209' if valid else '00000000-0000-0000-0000-000000008210'
    return ("set statement_timeout='20s'; set role authenticated; "
            f"select set_config('request.jwt.claim.sub','{USER}',false); "
            f"select public.save_invoice_with_effects_v2('{key}',{quote(invoice)},"
            f"{quote(asset) if valid else 'null'},null,null,null,null,{quote(log)});")

# Refuse any populated institutional or shared dataset before creating fixtures.
if sql("select current_database()='radar_integrity' "
       "and not exists(select 1 from public.schools) "
       "and not exists(select 1 from public.user_profiles) "
       "and not exists(select 1 from public.registered_invoices) "
       "and not exists(select 1 from public.assets)") != 't':
    raise SystemExit('Requires an empty isolated audit database; refusing existing operational data.')

try:
    sql(f"""
      insert into auth.users(id,email) values ('{USER}','permanent-link-race@example.test');
      insert into public.user_profiles(user_id,profile_id) values ('{USER}','federal_assistant');
      insert into public.competences(id,label,exercise) values ('2034-01','Janeiro 2034',2034);
      insert into public.programs(id,name) values ('LINK_RACE','Programa sintético concorrente');
      insert into public.schools(id,designation,denomination,cre,initial_competence,inep,cnpj,sici)
        values ('{SCHOOL}','{SCHOOL}','Escola sintética concorrente','4ª CRE','2034-01',
                '33999828','90.009.828/0001-12','SICI-RACE-828');
      create function public.permanent_link_race_barrier() returns trigger language plpgsql as $fn$
      begin
        if new.id='{INVOICE}' then perform pg_advisory_xact_lock({LOCK}); end if;
        return new;
      end $fn$;
      create trigger permanent_link_race_barrier before insert on public.registered_invoices
        for each row execute function public.permanent_link_race_barrier();
    """)
    barrier = subprocess.Popen(ARGS, env=dict(os.environ, PGAPPNAME='permanent-link-barrier'),
                               text=True, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    barrier.stdin.write(f'select pg_advisory_lock({LOCK});\n')
    barrier.stdin.flush()
    wait_for("select count(*) from pg_locks l join pg_stat_activity a on a.pid=l.pid "
             "where a.application_name='permanent-link-barrier' and l.locktype='advisory' and l.granted", '1')
    invalid = start(command(False), 'permanent-link-race-invalid')
    wait_for("select count(*) from pg_stat_activity where application_name='permanent-link-race-invalid' "
             "and wait_event='advisory'", '1')
    valid = start(command(True), 'permanent-link-race-valid')
    wait_for("select count(*) from pg_stat_activity where application_name in "
             "('permanent-link-race-invalid','permanent-link-race-valid') and wait_event='advisory'", '2')
    barrier.stdin.write(f'select pg_advisory_unlock({LOCK});\n\\q\n')
    barrier.stdin.close()
    barrier.stdin = None
    barrier.communicate(timeout=5)
    invalid_out, invalid_error = invalid.communicate(timeout=25)
    valid_out, valid_error = valid.communicate(timeout=25)
    counts = json.loads(sql(f"""select json_build_object(
      'linked_pairs',(select count(*) from public.registered_invoices i join public.assets a
                       on a.id=i.linked_asset_id where i.id='{INVOICE}' and a.id='{ASSET}'),
      'orphans',(select count(*) from public.registered_invoices where school_id='{SCHOOL}'
                  and expense_type='permanente' and linked_asset_id is null),
      'valid_logs',(select count(*) from public.administrative_logs where id='permanent-link-race-valid-log'),
      'invalid_logs',(select count(*) from public.administrative_logs where id='permanent-link-race-invalid-log'),
      'receipts',(select count(*) from radar_private.invoice_operation_idempotency where actor_user_id='{USER}'))"""))
    print(json.dumps(dict(scenario='two real sessions, same absent invoice, controlled INSERT barrier',
                         valid_committed=valid.returncode==0, malformed_rejected=invalid.returncode!=0, **counts), ensure_ascii=False))
    assert valid.returncode == 0, valid_error
    assert invalid.returncode != 0, invalid_out
    assert 'VALIDATION_ERROR' in invalid_error or '23505' in invalid_error, invalid_error
    assert counts == dict(linked_pairs=1,orphans=0,valid_logs=1,invalid_logs=0,receipts=1), counts

    # A context update held by another transaction must be observed after the
    # lock is released; the writer cannot accept the old context snapshot.
    sql(f"""
      insert into public.programs(id,name) values ('LINK_RACE_OTHER','Outro programa sintético');
      insert into public.verifications(id,school_id,competence_id,program_id)
        values ('link-race-verification','{SCHOOL}','2034-01','LINK_RACE');
    """)
    holder = subprocess.Popen(ARGS, env=dict(os.environ, PGAPPNAME='invoice-context-lock-holder'),
                              text=True, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    children.append(holder)
    holder.stdin.write("begin; update public.verifications set program_id='LINK_RACE_OTHER' "
                       "where id='link-race-verification';\n")
    holder.stdin.flush()
    wait_for("select count(*) from pg_stat_activity where application_name='invoice-context-lock-holder' "
             "and state='idle in transaction'", '1')
    context_invoice = dict(id='invoice-context-race',school_id=SCHOOL,competence_id='2034-01',
                           program_id='LINK_RACE',verification_id='link-race-verification',
                           source_context_key='2034-01_LINK_RACE',description='Contexto sintético',
                           expense_type='consumo',invoice_number='CONTEXT-RACE',amount=100,payload={})
    context_key = '00000000-0000-0000-0000-000000008211'
    prefix = ("set statement_timeout='20s'; set role authenticated; "
              f"select set_config('request.jwt.claim.sub','{USER}',false); ")
    context_client = start(prefix + f"select public.save_invoice_with_effects_v2('{context_key}',"
                           f"{quote(context_invoice)});", 'invoice-context-race')
    wait_for("select count(*) from pg_stat_activity where application_name='invoice-context-race' "
             "and wait_event_type='Lock'", '1')
    holder.stdin.write('commit;\n\\q\n')
    holder.stdin.close()
    holder.stdin = None
    holder.communicate(timeout=5)
    context_out, context_error = context_client.communicate(timeout=25)
    context_counts = json.loads(sql(f"""select json_build_object(
      'invoices',(select count(*) from public.registered_invoices where id='invoice-context-race'),
      'receipts',(select count(*) from radar_private.invoice_operation_idempotency
                  where operation_key='{context_key}'))"""))
    print(json.dumps(dict(scenario='concurrent verification context change',
                         stale_context_rejected=context_client.returncode!=0,**context_counts)))
    assert context_client.returncode != 0, context_out
    assert 'VALIDATION_ERROR: avaliação e despesa' in context_error, context_error
    assert context_counts == dict(invoices=0,receipts=0), context_counts
    context_invoice.update(program_id='LINK_RACE_OTHER',source_context_key='2034-01_LINK_RACE_OTHER')
    sql(prefix + f"select public.save_invoice_with_effects_v2('{context_key}',{quote(context_invoice)});")
    assert sql("select program_id from public.registered_invoices where id='invoice-context-race'") == 'LINK_RACE_OTHER'
    print(json.dumps(dict(scenario='explicit context refresh after rejection',corrected_intent_committed=True)))
finally:
    for child in children + ([barrier] if barrier else []):
        if child.poll() is None:
            child.kill()
            child.wait(timeout=5)
    sql(f"""
      drop trigger if exists permanent_link_race_barrier on public.registered_invoices;
      drop function if exists public.permanent_link_race_barrier();
      delete from radar_private.invoice_operation_idempotency where actor_user_id='{USER}';
      delete from public.administrative_logs where school_id='{SCHOOL}';
      delete from public.registered_invoices where school_id='{SCHOOL}';
      delete from public.assets where school_id='{SCHOOL}';
      delete from public.verifications where school_id='{SCHOOL}';
      delete from public.schools where id='{SCHOOL}';
      delete from public.programs where id in ('LINK_RACE','LINK_RACE_OTHER');
      delete from public.competences where id='2034-01';
      delete from auth.users where id='{USER}';
    """)
