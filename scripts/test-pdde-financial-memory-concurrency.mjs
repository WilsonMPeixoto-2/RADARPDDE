// Disposable PostgreSQL only. Both contenders must reach the same real advisory
// lock before release; the proof does not depend on a lucky sleep interval.
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { assertDisposableDatabaseUrl } from './verify-supabase-backup-restore.mjs';

if (process.env.RADAR_ALLOW_DISPOSABLE_FINANCIAL_MEMORY_TEST !== 'true') {
  throw new Error('Financial-memory concurrency requires an explicitly disposable database.');
}
const url =
  process.env.RADAR_DISPOSABLE_DATABASE_URL ||
  'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
assertDisposableDatabaseUrl(url);
const args = [url, '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose'];
const run = promisify(execFile);
const user = randomUUID();
const suffix = user.slice(0, 8);
const school = `SYNTHETIC-FINANCIAL-${suffix}`;
const appPrefix = `financial-memory-${suffix}`;
const children = [];
const evidence = { scope: 'local-disposable-only', productionAccessed: false, scenarios: [] };
const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;

async function sql(query) {
  const { stdout } = await run('psql', [...args, '-c', query], {
    env: { ...process.env, PGAPPNAME: `${appPrefix}-control` }
  });
  return stdout.trim();
}

function startSession(app, query, keepOpen = false) {
  const child = spawn('psql', args, { env: { ...process.env, PGAPPNAME: app } });
  let stdout = '',
    stderr = '';
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  const completed = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
  children.push(child);
  if (keepOpen) child.stdin.write(query);
  else child.stdin.end(query);
  return { child, completed };
}

async function awaitCount(query, expected) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if ((await sql(query)) === String(expected)) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('Controlled PostgreSQL barrier was not reached.');
}

function request(key, title) {
  const snapshot = JSON.stringify({ contexto: { unidade: { id: school } }, evidence: title });
  return `begin;
    set local statement_timeout='20s';
    set local lock_timeout='15s';
    set local role authenticated;
    select set_config('request.jwt.claim.sub',${quote(user)},true);
    select public.save_pdde_financial_memory(${quote(school)},${quote(key)},0,
      '2090-01-01','2090-01-31','2090-02-01',${quote(title)},${quote(snapshot)}::jsonb,'Synthetic race evidence');
    commit;`;
}

async function proveRace(key, samePayload) {
  const blockerName = `${appPrefix}-barrier`;
  const firstName = `${appPrefix}-a`;
  const secondName = `${appPrefix}-b`;
  const lock = `hashtextextended(${quote(`${school}:${key}`)},0)`;
  const blocker = startSession(blockerName, `select pg_advisory_lock(${lock});\n`, true);
  await awaitCount(
    `select count(*) from pg_locks l join pg_stat_activity a on a.pid=l.pid
    where a.application_name=${quote(blockerName)} and l.locktype='advisory' and l.granted`,
    1
  );
  const first = startSession(firstName, request(key, 'Synthetic winner A'));
  const second = startSession(
    secondName,
    request(key, samePayload ? 'Synthetic winner A' : 'Synthetic winner B')
  );
  await awaitCount(
    `select count(*) from pg_stat_activity where application_name in
    (${quote(firstName)},${quote(secondName)}) and wait_event='advisory'`,
    2
  );
  blocker.child.stdin.end(`select pg_advisory_unlock(${lock});\n\\q\n`);
  const results = await Promise.all([first.completed, second.completed]);
  await blocker.completed;
  const succeeded = results.filter((result) => result.code === 0);
  assert.equal(succeeded.length, samePayload ? 2 : 1);
  if (samePayload) {
    const values = succeeded.map((result) =>
      JSON.parse(result.stdout.split('\n').find((line) => line.startsWith('{')))
    );
    assert.deepEqual(values[0], values[1]);
    assert.equal(values[0].revision, 1);
  } else {
    assert.match(results.find((result) => result.code !== 0).stderr, /40001.*OPTIMISTIC_CONFLICT/);
  }
  assert.equal(
    await sql(`select count(*) from radar_private.pdde_financial_memory
    where school_id=${quote(school)} and memory_key=${quote(key)}`),
    '1'
  );
  evidence.scenarios.push({
    scenario: samePayload ? 'same-request-replay' : 'different-request-conflict',
    bothSessionsObservedWaiting: true,
    successfulResponses: succeeded.length,
    rejectedResponses: results.length - succeeded.length,
    persistedRevisions: 1
  });
}

try {
  await sql(`begin;
    insert into auth.users(id,email) values(${quote(user)},${quote(`financial-race-${suffix}@example.test`)});
    insert into public.user_profiles(user_id,profile_id) values(${quote(user)},'federal_assistant');
    insert into public.schools(id,designation,denomination,cre,inep,cnpj,sici) values
      (${quote(school)},${quote(school)},'Exclusively synthetic financial-memory race','4ª CRE',
       ${quote(`SYNTH-INEP-${suffix}`)},${quote(`SYNTH-CNPJ-${suffix}`)},${quote(`SYNTH-SICI-${suffix}`)});
    commit;`);
  await proveRace('synthetic-same', true);
  await proveRace('synthetic-conflict', false);
} finally {
  children.forEach((child) => {
    if (child.exitCode === null) child.kill();
  });
  await sql(`begin;
    delete from radar_private.pdde_financial_memory where school_id=${quote(school)};
    delete from public.schools where id=${quote(school)};
    delete from auth.users where id=${quote(user)};
    commit;`);
  assert.equal(
    await sql(
      `select count(*) from radar_private.pdde_financial_memory where school_id=${quote(school)}`
    ),
    '0'
  );
  assert.equal(await sql(`select count(*) from public.schools where id=${quote(school)}`), '0');
  assert.equal(await sql(`select count(*) from auth.users where id=${quote(user)}`), '0');
}
evidence.observedAt = new Date().toISOString();
evidence.cleanupVerified = true;
if (process.env.RADAR_FINANCIAL_MEMORY_EVIDENCE) {
  await writeFile(
    process.env.RADAR_FINANCIAL_MEMORY_EVIDENCE,
    `${JSON.stringify(evidence, null, 2)}\n`
  );
}
console.log(JSON.stringify(evidence));
