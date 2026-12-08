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
  for (const query of [
    'host=remote.test',
    'hostaddr=192.0.2.1',
    'port=5432',
    'dbname=other',
    'service=external',
    'servicefile=/tmp/other'
  ]) {
    assert.throws(
      () => assertDisposableDatabaseUrl(`postgresql://postgres@127.0.0.1:54322/postgres?${query}`),
      /sobrescrever o destino/
    );
  }
});

test('destino de restauração exige pilha dedicada e distinta mesmo com aliases de loopback', async () => {
  const { assertDisposableRestoreTarget } = await modulePromise;
  const source = 'postgresql://postgres@127.0.0.1:54322/postgres';
  const target = 'postgresql://postgres@127.0.0.1:55322/postgres';
  assert.doesNotThrow(() => assertDisposableRestoreTarget(source, target));
  assert.throws(() => assertDisposableRestoreTarget(source, source), /segunda pilha/);
  assert.throws(
    () => assertDisposableRestoreTarget('postgresql://other@localhost:55322/postgres', target),
    /mesmo banco/
  );
  assert.throws(
    () =>
      assertDisposableRestoreTarget(source, 'postgresql://postgres@127.0.0.1:55322/institutional'),
    /segunda pilha/
  );
  assert.throws(
    () => assertDisposableRestoreTarget(source, `${target}?port=54322`),
    /sobrescrever o destino/
  );
});

test('diagnóstico identifica concessão extra sem publicar valores ou corpos SQL', async () => {
  const { schemaCatalogDifferences } = await modulePromise;
  const source = catalog();
  const target = structuredClone(source);
  target.relations[0].privileges.push({ grantee: 'anon', privilege: 'SELECT' });
  target.functions.push({
    schema_name: 'radar_private',
    name: 'synthetic_function',
    identity_arguments: '',
    definition_md5: 'a'.repeat(32),
    unexpected_sql_body: 'SENTINEL_DO_NOT_EXPORT_SQL_BODY'
  });
  const delta = schemaCatalogDifferences(source, target);
  assert.deepEqual(delta.counts, { relations: 1, functions: 1 });
  assert.equal(delta.changes.length, 2);
  assert.deepEqual(delta.changes[0].fields, ['privileges']);
  assert.equal(delta.changes[0].change, 'changed');
  assert.equal(delta.changes[1].change, 'unexpected');
  assert.equal(JSON.stringify(delta).includes('SENTINEL_DO_NOT_EXPORT_SQL_BODY'), false);
  assert.deepEqual(schemaCatalogDifferences(source, source), { counts: {}, changes: [] });
});
