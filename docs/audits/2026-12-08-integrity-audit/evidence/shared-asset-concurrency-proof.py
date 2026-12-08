"""Two real RPC transactions, synthetic fixtures, loopback audit PostgreSQL only."""
import json
import os
import subprocess
import time

if (os.environ.get('PGHOST'), os.environ.get('PGPORT'), os.environ.get('PGUSER')) != ('127.0.0.1', '55439', 'postgres'):
    raise SystemExit('Requires the dedicated disposable audit PostgreSQL endpoint.')
ARGS = ['psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose', '-d', 'radar_integrity']
USER = '00000000-0000-0000-0000-000000000409'
SCHOOL = '04.99.409'
ASSET = 'shared-race-asset'
LOCK = 202612080409
children = []

def sql(query, app='shared-race-control'):
    p = subprocess.run(ARGS + ['-c', query], env=dict(os.environ, PGAPPNAME=app), text=True,
                       capture_output=True, timeout=20)
    if p.returncode:
        raise RuntimeError(p.stderr)
    return p.stdout.strip()

def start(query, app, live=False):
    p = subprocess.Popen(ARGS, env=dict(os.environ, PGAPPNAME=app), text=True,
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    children.append(p)
    p.stdin.write(query + '\n')
    p.stdin.flush()
    if not live:
        p.stdin.close()
        p.stdin = None
    return p

def wait_for(query, expected):
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        if sql(query) == expected:
            return
        time.sleep(.03)
    raise AssertionError('Controlled PostgreSQL barrier was not reached.')

def barrier():
    p = start(f'select pg_advisory_lock({LOCK});', 'shared-race-barrier', True)
    wait_for("select count(*) from pg_locks l join pg_stat_activity a on a.pid=l.pid "
             "where a.application_name='shared-race-barrier' and l.locktype='advisory' and l.granted", '1')
    return p

def release(p):
    p.stdin.write(f'select pg_advisory_unlock({LOCK});\n\\q\n')
    p.stdin.close()
    p.stdin = None
    p.communicate(timeout=5)

def quote(obj):
    return "'" + json.dumps(obj).replace("'", "''") + "'::jsonb"

def command(attach, number='SYNTH-OLD', key_suffix=1, notes=None):
    invoice = dict(id='shared-race-b' if attach else 'shared-race-a', school_id=SCHOOL,
                   competence_id='2037-04', program_id='SHARED_B' if attach else 'SHARED_A',
                   verification_id='shared-context-b' if attach else 'shared-context-a',
                   source_context_key='2037-04_SHARED_B' if attach else '2037-04_SHARED_A',
                   linked_asset_id=ASSET, description='Despesa sintética compartilhada',
                   expense_type='permanente', invoice_number=number, amount=100, payload={})
    asset = dict(id=ASSET, school_id=SCHOOL, competence_id='2037-04', invoice_number=number,
                 description='Bem sintético compartilhado', expense_type='permanente', amount=250,
                 status='Não encaminhada', notes=notes or '')
    key = '00000000-0000-0000-0000-' + f'{4090 + key_suffix:012}'
    log = dict(id='shared-race-log-' + str(key_suffix), school_id=SCHOOL, action='Teste sintético', details={})
    return (f"select public.save_invoice_with_effects_v2('{key}',{quote(invoice)},"
            f"{'null' if attach else quote(asset)},null,{'null' if attach else '1'},"
            f"{'null' if attach else '1'},null,{quote(log)});")

PREFIX = ("set statement_timeout='15s'; set deadlock_timeout='100ms'; set role authenticated; "
          f"select set_config('request.jwt.claim.sub','{USER}',false);")

def fixture():
    sql(f"""insert into auth.users(id,email) values('{USER}','shared-race@example.test');
    insert into public.user_profiles(user_id,profile_id) values('{USER}','federal_assistant');
    insert into public.competences(id,label,exercise) values('2037-04','Abril 2037',2037);
    insert into public.programs(id,name) values('SHARED_A','Programa sintético A'),('SHARED_B','Programa sintético B');
    insert into public.schools(id,designation,denomination,cre,initial_competence,inep,cnpj,sici)
    values('{SCHOOL}','{SCHOOL}','Escola sintética compartilhada','4ª CRE','2037-04','33999409','90.040.900/0001-01','SHARED-409');
    insert into public.verifications(id,school_id,competence_id,program_id) values
    ('shared-context-a','{SCHOOL}','2037-04','SHARED_A'),('shared-context-b','{SCHOOL}','2037-04','SHARED_B');
    insert into public.assets(id,school_id,competence_id,description,expense_type,invoice_number,amount,status)
    values('{ASSET}','{SCHOOL}','2037-04','Bem sintético','permanente','SYNTH-OLD',250,'Não encaminhada');
    insert into public.registered_invoices(id,school_id,competence_id,program_id,verification_id,linked_asset_id,
    source_context_key,description,expense_type,invoice_number,amount,payload)
    values('shared-race-a','{SCHOOL}','2037-04','SHARED_A','shared-context-a','{ASSET}',
    '2037-04_SHARED_A','Despesa sintética','permanente','SYNTH-OLD',100,'{{}}');""")

def cleanup():
    sql(f"""drop trigger if exists shared_asset_race_barrier on public.assets;
    drop function if exists public.shared_asset_race_barrier();
    delete from radar_private.invoice_operation_idempotency where actor_user_id='{USER}';
    delete from public.administrative_logs where school_id='{SCHOOL}';
    delete from public.registered_invoices where school_id='{SCHOOL}';
    delete from public.assets where school_id='{SCHOOL}';
    delete from public.verifications where school_id='{SCHOOL}';
    delete from public.schools where id='{SCHOOL}';
    delete from public.programs where id in ('SHARED_A','SHARED_B');
    delete from public.competences where id='2037-04';
    delete from auth.users where id='{USER}';""")

def state():
    return json.loads(sql(f"""select json_build_object(
    'invoices',(select count(*) from public.registered_invoices where school_id='{SCHOOL}'),
    'mismatches',(select count(*) from public.registered_invoices i join public.assets a on a.id=i.linked_asset_id
     where i.school_id='{SCHOOL}' and (i.school_id,i.competence_id,i.invoice_number)
     is distinct from (a.school_id,a.competence_id,a.invoice_number)),
    'asset_number',(select invoice_number from public.assets where id='{ASSET}'),
    'receipts',(select count(*) from radar_private.invoice_operation_idempotency where actor_user_id='{USER}'),
    'logs',(select count(*) from public.administrative_logs where school_id='{SCHOOL}'))"""))

if sql("select current_database()='radar_integrity' and not exists(select 1 from public.schools) "
       "and not exists(select 1 from public.user_profiles) and not exists(select 1 from public.registered_invoices) "
       "and not exists(select 1 from public.assets)") != 't':
    raise SystemExit('Requires an empty isolated audit database; refusing existing operational data.')

try:
    # Mutation owns FOR UPDATE before another program tries to attach.
    fixture()
    sql(f"""create function public.shared_asset_race_barrier() returns trigger language plpgsql as $$begin
    if new.id='{ASSET}' then perform pg_advisory_xact_lock({LOCK}); end if; return new; end$$;
    create trigger shared_asset_race_barrier before update on public.assets
    for each row execute function public.shared_asset_race_barrier();""")
    gate = barrier()
    changing = start(PREFIX + command(False, 'SYNTH-NEW', 1), 'shared-race-changing')
    wait_for("select count(*) from pg_stat_activity where application_name='shared-race-changing' and wait_event='advisory'", '1')
    attaching = start(PREFIX + command(True, 'SYNTH-OLD', 2), 'shared-race-attaching')
    wait_for("select count(*) from pg_stat_activity where application_name='shared-race-attaching' and wait_event_type='Lock'", '1')
    release(gate)
    _, ce = changing.communicate(timeout=20)
    _, ae = attaching.communicate(timeout=20)
    observed = state()
    print(json.dumps(dict(scenario='context mutation owns the asset before stale attachment',
                         mutation_committed=changing.returncode == 0,
                         stale_attachment_rejected=attaching.returncode != 0,
                         no_deadlock='40P01' not in ce + ae, **observed)))
    assert changing.returncode == 0, ce
    assert attaching.returncode != 0 and 'VALIDATION_ERROR: nota e bem' in ae, ae
    assert observed == dict(invoices=1, mismatches=0, asset_number='SYNTH-NEW', receipts=1, logs=1), observed
    sql(PREFIX + command(True, 'SYNTH-NEW', 2))
    assert state() == dict(invoices=2, mismatches=0, asset_number='SYNTH-NEW', receipts=2, logs=2)
    print(json.dumps(dict(scenario='explicit refreshed attachment', committed=True, mismatches=0)))
    cleanup()

    # Attachment owns KEY SHARE until commit; context mutation must see that row.
    fixture()
    gate = barrier()
    attaching = start(PREFIX + 'begin isolation level read committed;' + command(True, 'SYNTH-OLD', 3)
                      + f'select pg_advisory_xact_lock({LOCK}); commit;', 'shared-race-attaching-first')
    wait_for("select count(*) from pg_stat_activity where application_name='shared-race-attaching-first' and wait_event='advisory'", '1')
    changing = start(PREFIX + command(False, 'SYNTH-NEW', 4), 'shared-race-changing-second')
    wait_for("select count(*) from pg_stat_activity where application_name='shared-race-changing-second' and wait_event_type='Lock'", '1')
    release(gate)
    _, ae = attaching.communicate(timeout=20)
    _, ce = changing.communicate(timeout=20)
    observed = state()
    print(json.dumps(dict(scenario='attachment commits before context mutation acquires the asset',
                         attachment_committed=attaching.returncode == 0,
                         incompatible_mutation_rejected=changing.returncode != 0,
                         no_deadlock='40P01' not in ce + ae, **observed)))
    assert attaching.returncode == 0, ae
    assert changing.returncode != 0 and 'VALIDATION_ERROR: alteração do bem compartilhado' in ce, ce
    assert observed == dict(invoices=2, mismatches=0, asset_number='SYNTH-OLD', receipts=1, logs=1), observed
    sql(PREFIX + command(False, 'SYNTH-OLD', 4, notes='Observação sintética posterior'))
    assert state() == dict(invoices=2, mismatches=0, asset_number='SYNTH-OLD', receipts=2, logs=2)
    print(json.dumps(dict(scenario='legitimate notes update after rejected identity change', committed=True, mismatches=0)))
finally:
    for child in children:
        if child.poll() is None:
            child.kill()
            child.wait(timeout=5)
    cleanup()
