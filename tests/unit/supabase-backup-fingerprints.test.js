'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const modulePromise = import(
  pathToFileURL(path.resolve(__dirname, '../../scripts/verify-supabase-backup-restore.mjs'))
);

function catalog() {
  return {
    observed_at: '2090-01-01',
    migrations: [],
    schemas: [{ name: 'public' }, { name: 'radar_private' }],
    relations: [
      {
        schema_name: 'radar_private',
        relation_name: 'pdde_evidence_runs',
        rls_enabled: true,
        privileges: []
      }
    ],
    columns: [],
    constraints: [],
    indexes: [],
    triggers: [],
    functions: [],
    policies: []
  };
}

test('fingerprint compara estrutura privada, RLS e privilégios, sem confundir o instante da leitura', async () => {
  const { fingerprintCatalog } = await modulePromise;
  const original = catalog();
  const sameSchema = { ...original, observed_at: '2090-01-02' };
  assert.equal(fingerprintCatalog(original), fingerprintCatalog(sameSchema));
  for (const field of [
    'relations',
    'columns',
    'constraints',
    'indexes',
    'triggers',
    'functions',
    'policies'
  ]) {
    const changed = structuredClone(original);
    changed[field].push({ schema_name: 'radar_private', synthetic_change: true });
    assert.notEqual(fingerprintCatalog(original), fingerprintCatalog(changed), field);
  }
  const rlsChanged = structuredClone(original);
  rlsChanged.relations[0].rls_enabled = false;
  assert.notEqual(fingerprintCatalog(original), fingerprintCatalog(rlsChanged));
  const grantChanged = structuredClone(original);
  grantChanged.relations[0].privileges = [{ grantee: 'authenticated', privilege: 'SELECT' }];
  assert.notEqual(fingerprintCatalog(original), fingerprintCatalog(grantChanged));
  assert.throws(() => fingerprintCatalog({}), /incompleto/);
});

test('backup preserva tabelas de mesmo nome em schemas distintos e detecta mudança só na memória privada', async () => {
  const { dataFingerprint } = await modulePromise;
  let privateValue = 'a'.repeat(32);
  const query = (_url, sql) => {
    if (sql.includes('FROM pg_tables')) {
      assert.match(sql, /schemaname IN \('public','radar_private'\)/);
      return JSON.stringify([
        { schema: 'public', table: 'same_name' },
        { schema: 'radar_private', table: 'same_name' }
      ]);
    }
    if (sql.includes('FROM "public"."same_name"')) return `1|${'b'.repeat(32)}`;
    if (sql.includes('FROM "radar_private"."same_name"')) return `1|${privateValue}`;
    throw new Error('Consulta de dados fora do alcance esperado');
  };
  const before = dataFingerprint('synthetic', query);
  assert.equal(Object.keys(before.tables).length, 2);
  privateValue = 'c'.repeat(32);
  const after = dataFingerprint('synthetic', query);
  assert.notEqual(before.sha256, after.sha256);
  assert.deepEqual(before.tables['public.same_name'], after.tables['public.same_name']);
  assert.notDeepEqual(
    before.tables['radar_private.same_name'],
    after.tables['radar_private.same_name']
  );
});

test('coleta de backup rejeita resposta incompleta em vez de certificar ausência de dados', async () => {
  const { tableDataEvidence } = await modulePromise;
  assert.throws(() => tableDataEvidence('synthetic', () => '{}'), /Inventário/);
  assert.throws(
    () => tableDataEvidence('synthetic', () => '[{"schema":"auth","table":"users"}]'),
    /fora do alcance/
  );
  assert.throws(
    () =>
      tableDataEvidence('synthetic', (_url, sql) =>
        sql.includes('FROM pg_tables')
          ? '[{"schema":"radar_private","table":"pdde_evidence_runs"}]'
          : ''
      ),
    /Resposta inválida/
  );
});

test('ensaio de escrita e restauração recusa destinos fora de loopback', async () => {
  const { assertDisposableDatabaseUrl } = await modulePromise;
  for (const host of ['127.0.0.1', 'localhost', '[::1]']) {
    assert.doesNotThrow(() =>
      assertDisposableDatabaseUrl(`postgresql://postgres@${host}:54322/postgres`)
    );
  }
  for (const url of [
    'https://127.0.0.1',
    'postgresql://postgres@example.test/postgres',
    'postgresql://postgres@127.0.0.1.example.test/postgres'
  ]) {
    assert.throws(() => assertDisposableDatabaseUrl(url), /somente PostgreSQL descartável/);
  }
});
