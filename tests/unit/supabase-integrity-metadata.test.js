'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/supabase-remote-validation.yml'), 'utf8');

function executeCliMetadataProof(payload) {
  const disposableWorkflow = fs.readFileSync(path.join(root, '.github/workflows/supabase-cli-v3-disposable-remote.yml'), 'utf8');
  const block = disposableWorkflow.match(/node <<'NODE'\n([\s\S]*?)\n {10}NODE/)?.[1];
  assert.ok(block, 'a prova CLI precisa executar o consumidor JSON real');
  const fakeFs = {
    readFileSync: () => JSON.stringify(payload),
    readdirSync: () => fs.readdirSync(path.join(root, 'supabase/migrations'))
  };
  vm.runInNewContext(block.replace(/^ {10}/gm, ''), {
    JSON,
    require: name => {
      if (name === 'node:assert') return require('node:assert');
      if (name === 'node:fs') return fakeFs;
      throw new Error(`Dependência inesperada no consumidor: ${name}`);
    },
    console: { log() {} }
  }, { timeout: 1000 });
}

function cliMetadataRows() {
  return [{ integrity_metadata: {
    transaction_read_only: 'on',
    migrations: fs.readdirSync(path.join(root, 'supabase/migrations')).filter(name => name.endsWith('.sql')).sort()
      .map(name => ({ version: name.split('_')[0] })),
    relations: [{ schema_name: 'radar_private' }]
  } }];
}

test('prova CI consome o array de linhas retornado pelo Supabase CLI 3.5', () => {
  assert.doesNotThrow(() => executeCliMetadataProof(cliMetadataRows()));
});

test('prova CI rejeita envelope errado, cardinalidade inválida e perda de garantias', () => {
  const invalid = [{ rows: cliMetadataRows() }, [], [...cliMetadataRows(), ...cliMetadataRows()]];
  for (const mutation of [
    metadata => { metadata.transaction_read_only = 'off'; },
    metadata => { metadata.migrations.pop(); },
    metadata => { metadata.migrations[0].statements = ['synthetic SQL body']; },
    metadata => { metadata.relations = []; }
  ]) {
    const rows = cliMetadataRows();
    mutation(rows[0].integrity_metadata);
    invalid.push(rows);
  }
  for (const payload of invalid) assert.throws(() => executeCliMetadataProof(payload));
});

function executeAuthorizationGuard(projectRef, metadataOnly) {
  const block = workflow.match(/- name: Validar autorização e segredos do ambiente[\s\S]*?run: \|\n([\s\S]*?)(?=\n      - name:)/)?.[1];
  assert.ok(block, 'guard canônico de autorização precisa permanecer no workflow');
  return spawnSync('bash', ['-eu', '-o', 'pipefail', '-c', block.replace(/^ {10}/gm, '')], {
    encoding: 'utf8',
    env: {
      ...process.env,
      SUPABASE_ACCESS_TOKEN: 'synthetic-non-secret',
      PGPASS_REMOTE: 'synthetic-non-secret',
      PROJECT_REF: projectRef,
      INTEGRITY_METADATA_ONLY: metadataOnly
    }
  });
}

test('diagnóstico institucional aceita somente o projeto explicitamente autorizado', () => {
  for (const projectRef of ['', 'outro-projeto', 'scnryinorqeucbfkioxo-extra']) {
    const result = executeAuthorizationGuard(projectRef, 'true');
    assert.notEqual(result.status, 0, projectRef || 'projeto vazio');
  }
  assert.equal(executeAuthorizationGuard('scnryinorqeucbfkioxo', 'true').status, 0);
});

test('modo normal mantém o preflight experimental e o dry-run; diagnóstico não autoriza aplicação', () => {
  assert.equal(executeAuthorizationGuard('projeto-experimental-autorizado', 'false').status, 0);
  assert.match(workflow, /integrity_metadata_only:[\s\S]*?type: boolean\s+default: false/);
  const dryRun = workflow.match(/- name: Simular aplicação[\s\S]*?(?=\n      - name:)/)?.[0] || '';
  assert.match(dryRun, /if: \$\{\{ !inputs\.integrity_metadata_only \}\}/);
  assert.match(dryRun, /db push --remote --dry-run/);
  const diagnostic = workflow.match(/- name: Consultar metadados institucionais[\s\S]*?(?=\n      - name:)/)?.[0] || '';
  assert.match(diagnostic, /if: \$\{\{ inputs\.integrity_metadata_only \}\}/);
  assert.match(diagnostic, /default_transaction_read_only=on/);
  assert.match(diagnostic, /db query --remote --read-only --output-format json --file supabase\/verification\/remote-integrity-metadata\.sql/);
  assert.doesNotMatch(diagnostic, /--yes/);
  assert.doesNotMatch(diagnostic, /db push|migration repair|\breset\b|functions deploy/);
  assert.doesNotMatch(diagnostic, /\btee\b/);
});

test('coleta de metadados usa uma instrução preparada e não serializa SQL original', () => {
  const sql = fs.readFileSync(path.join(root, 'supabase/verification/remote-integrity-metadata.sql'), 'utf8');
  const executable = sql.replace(/^--[^\n]*$/gm, '').trim();
  assert.match(executable, /^with\s/i);
  assert.equal((executable.match(/;/g) || []).length, 1);
  assert.match(workflow, /default_transaction_read_only=on -c statement_timeout=30000 -c lock_timeout=3000/);
  assert.match(sql, /current_setting\('transaction_read_only'\)/);
  assert.match(sql, /md5\(coalesce\(array_to_string\(statements/);
  assert.match(sql, /md5\(pg_get_functiondef\(p\.oid\)\)/);
  assert.doesNotMatch(sql, /(?:to_jsonb|row_to_json)\s*\(\s*(?:item|schema_migrations)\b/i);
  assert.doesNotMatch(sql, /jsonb_build_object\([^;]*'statements'\s*,\s*statements/i);
  assert.match(executable, /as integrity_metadata;$/i);
});
