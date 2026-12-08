#!/usr/bin/env node
// Executa o SQL real do monitor contra respostas sintéticas, somente em PostgreSQL
// descartável local. A substituição temporária da função é revertida por ROLLBACK.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { INTEGRITY_CHECK_CODES } from './check-production-data-integrity.mjs';

const { PGHOST, PGPORT, PGDATABASE, PGUSER } = process.env;
if (process.env.RADAR_ALLOW_DISPOSABLE_INTEGRITY_TEST !== 'true'
    || !['127.0.0.1', 'localhost', '::1'].includes(PGHOST)
    || !/^[1-9]\d{0,4}$/.test(PGPORT || '') || Number(PGPORT) > 65535
    || !/^[a-zA-Z0-9_]+$/.test(PGDATABASE || '') || PGUSER !== 'postgres') {
  throw new Error('Teste de contrato exige autorização descartável explícita, host local e banco simples.');
}

const healthSql = fs.readFileSync(new URL('../supabase/verification/production-integrity-health.sql', import.meta.url), 'utf8');
const quote = value => `'${String(value).replaceAll("'", "''")}'`;
const healthy = () => ({
  schemaVersion: 1, status: 'healthy', totalIssues: 0,
  checks: Object.fromEntries(INTEGRITY_CHECK_CODES.map(code => [code, 0]))
});
const changed = patch => ({ ...healthy(), ...patch });
const cases = [
  ['healthy_complete', healthy(), null],
  ['checks_absent', { schemaVersion: 1, status: 'healthy', totalIssues: 0 }, 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['checks_null', changed({ checks: null }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['checks_empty', changed({ checks: {} }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['missing_one_check', changed({ checks: Object.fromEntries(INTEGRITY_CHECK_CODES.slice(1).map(code => [code, 0])) }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['unexpected_check', changed({ checks: { ...healthy().checks, private_fixture_unknown: 0 } }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['count_negative', changed({ checks: { ...healthy().checks, active_controllers_without_user_id: -1 } }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['count_fractional', changed({ checks: { ...healthy().checks, active_controllers_without_user_id: 0.5 } }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['count_string', changed({ checks: { ...healthy().checks, active_controllers_without_user_id: '0' } }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['count_null', changed({ checks: { ...healthy().checks, active_controllers_without_user_id: null } }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['total_string', changed({ totalIssues: '0' }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['schema_string', changed({ schemaVersion: '1' }), 'PRODUCTION_INTEGRITY_SCHEMA_INVALID'],
  ['total_contradicts_checks', changed({ checks: { ...healthy().checks, permanent_invoices_without_linked_asset: 2 } }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['status_contradicts_total', changed({ status: 'issues_detected' }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['unsafe_integer', changed({ totalIssues: 9007199254740992 }), 'PRODUCTION_INTEGRITY_CONTRACT_INVALID'],
  ['real_issues_safe_diagnostic', changed({
    status: 'issues_detected', totalIssues: 2,
    checks: { ...healthy().checks, permanent_invoices_without_linked_asset: 2 },
    restricted_fixture: 'PRIVATE_RECORD_MUST_NOT_BE_PRINTED'
  }), 'PRODUCTION_INTEGRITY_FAILED']
];
const fingerprint = phase => `select jsonb_build_object('phase', ${quote(phase)}, 'fingerprint',
  md5(pg_get_functiondef(oid) || coalesce(proacl::text, '') || proowner::text))
  from pg_proc where oid = 'public.production_integrity_check()'::regprocedure;`;
const sql = `
${fingerprint('before')}
begin;
set local client_min_messages = warning;
create or replace function public.production_integrity_check()
returns jsonb language sql stable as $fixture$
  select current_setting('radar.integrity_contract_fixture')::jsonb;
$fixture$;
create function pg_temp.capture_integrity_result(payload jsonb)
returns jsonb language plpgsql as $capture$
declare message text;
begin
  perform set_config('radar.integrity_contract_fixture', payload::text, true);
  begin
    execute ${quote(healthSql)};
    return jsonb_build_object('success', true);
  exception when others then
    get stacked diagnostics message = message_text;
    return jsonb_build_object('success', false, 'message', message);
  end;
end;
$capture$;
${cases.map(([name, payload]) => `select jsonb_build_object('case', ${quote(name)},
  'result', pg_temp.capture_integrity_result(${quote(JSON.stringify(payload))}::jsonb));`).join('\n')}
rollback;
${fingerprint('after')}
`;
const executed = spawnSync('psql', [
  '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-h', PGHOST, '-p', PGPORT,
  '-U', PGUSER, '-d', PGDATABASE
], { input: sql, encoding: 'utf8', maxBuffer: 1024 * 1024 });
if (executed.error || executed.status !== 0) {
  console.error('Falha ao executar o ensaio SQL descartável.');
  console.error(executed.stderr || executed.error?.message || 'psql sem saída');
  process.exitCode = 1;
} else {
  const rows = executed.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.equal(rows[0].phase, 'before');
  assert.equal(rows.at(-1).phase, 'after');
  assert.equal(rows[0].fingerprint, rows.at(-1).fingerprint, 'ROLLBACK deve preservar definição e ACL originais');
  const results = cases.map(([name, _payload, expected]) => {
    const observed = rows.find(row => row.case === name)?.result;
    const code = observed?.success ? null : String(observed?.message || '').split(':')[0];
    const safeDiagnostic = !/PRIVATE_RECORD|private_fixture_unknown/.test(observed?.message || '');
    const issueDiagnostic = name !== 'real_issues_safe_diagnostic'
      || /permanent_invoices_without_linked_asset=2/.test(observed?.message || '');
    return { name, expected, observed: code, passed: code === expected && safeDiagnostic && issueDiagnostic };
  });
  const failed = results.filter(result => !result.passed).length;
  console.log(JSON.stringify({
    check: 'production-integrity-health-contract',
    sqlSha256: createHash('sha256').update(healthSql).digest('hex'),
    tests: results.length, passed: results.length - failed, failed,
    wrapperDefinitionAndAclPreserved: true, results
  }, null, 2));
  if (failed) process.exitCode = 1;
}
