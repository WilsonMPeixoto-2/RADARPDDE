import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cp, mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { sanitizeSupabaseRoleDump } from './lib/sanitize-supabase-role-dump.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const METADATA_SQL = readFileSync(
  path.join(ROOT, 'supabase/verification/remote-integrity-metadata.sql'),
  'utf8'
);
const RESTORE_PREPARATION_FILE = path.join(
  ROOT,
  'supabase/verification/prepare-disposable-restore.sql'
);
const OUTPUT_DIR = path.resolve(
  ROOT,
  process.env.RADAR_BACKUP_RESTORE_OUTPUT_DIR || 'artifacts/backup-restore'
);
const NPM = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const PSQL = process.platform === 'win32' ? 'psql.exe' : 'psql';
const RESTORE_PROJECT_ID = 'radar-pdde-restore';
const RESTORE_PORTS = Object.freeze({ api: 55321, db: 55322, shadow: 55320 });
const AUTH_TABLES = Object.freeze([
  { name: 'users', qualified: 'auth.users' },
  { name: 'identities', qualified: 'auth.identities' }
]);

function redact(value) {
  return String(value || '')
    .replace(/postgresql:\/\/[^\s]+/gi, '[DB_URL_REDACTED]')
    .replace(/(password|secret|token|key)=([^\s]+)/gi, '$1=[REDACTED]');
}

function run(
  command,
  args,
  { capture = false, cwd = ROOT, env = process.env, label = command } = {}
) {
  process.stdout.write(`→ ${label}\n`);
  const result = spawnSync(command, args, {
    cwd,
    env,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit'
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    const details = capture ? `\n${redact(result.stderr || result.stdout)}` : '';
    throw new Error(`${label} falhou com status ${result.status}.${details}`);
  }
  return capture ? String(result.stdout || '').trim() : '';
}

function runSupabase(args, { workdir, capture = false, label } = {}) {
  const env = workdir ? { ...process.env, SUPABASE_WORKDIR: workdir } : process.env;
  return run(NPM, ['supabase', ...args], {
    capture,
    env,
    label: label || `supabase ${args[0] || ''}`.trim()
  });
}

function parseEnvOutput(output) {
  return Object.fromEntries(
    output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^[A-Z0-9_]+=/.test(line))
      .map((line) => {
        const index = line.indexOf('=');
        const key = line.slice(0, index);
        let value = line.slice(index + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        return [key, value];
      })
  );
}

function status(workdir) {
  return parseEnvOutput(
    runSupabase(['status', '-o', 'env'], {
      workdir,
      capture: true,
      label: workdir ? 'Ler status da pilha restaurada' : 'Ler status da pilha de origem'
    })
  );
}

function psql(dbUrl, args, { capture = false, label = 'psql' } = {}) {
  return run(PSQL, ['--dbname', dbUrl, ...args], { capture, label });
}

function psqlQuery(dbUrl, sql) {
  return psql(
    dbUrl,
    ['--variable', 'ON_ERROR_STOP=1', '--tuples-only', '--no-align', '--quiet', '--command', sql],
    {
      capture: true,
      label: 'Consultar fingerprint PostgreSQL'
    }
  );
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function quoteIdentifier(identifier) {
  return `"${String(identifier).replaceAll('"', '""')}"`;
}

async function fileEvidence(filePath) {
  const [content, metadata] = await Promise.all([readFile(filePath), stat(filePath)]);
  return {
    file: path.basename(filePath),
    bytes: metadata.size,
    sha256: sha256(content)
  };
}

function selectSchemaCatalog(metadata) {
  const catalog = {};
  for (const key of [
    'schemas',
    'relations',
    'columns',
    'constraints',
    'indexes',
    'triggers',
    'functions',
    'policies'
  ]) {
    if (!Array.isArray(metadata?.[key])) throw new Error(`Catálogo de schema incompleto: ${key}.`);
    catalog[key] = metadata[key];
  }
  return catalog;
}

export function fingerprintCatalog(metadata) {
  return sha256(JSON.stringify(selectSchemaCatalog(metadata)));
}

function readSchemaCatalog(dbUrl, query = psqlQuery) {
  const sql = `BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '30s';
SET LOCAL lock_timeout = '3s';
${METADATA_SQL}
COMMIT;`;
  return selectSchemaCatalog(JSON.parse(query(dbUrl, sql)));
}

export function schemaFingerprint(dbUrl, query = psqlQuery) {
  return fingerprintCatalog(readSchemaCatalog(dbUrl, query));
}

export function schemaCatalogDifferences(source, target) {
  const first = selectSchemaCatalog(source);
  const last = selectSchemaCatalog(target);
  const counts = {};
  const changes = [];
  const identity = (row) =>
    Object.fromEntries(
      ['schema_name', 'relation_name', 'name', 'column_name', 'identity_arguments']
        .filter((key) => Object.hasOwn(row, key))
        .map((key) => [key, row[key]])
    );
  for (const category of Object.keys(first)) {
    const before = new Map(first[category].map((row) => [JSON.stringify(identity(row)), row]));
    const after = new Map(last[category].map((row) => [JSON.stringify(identity(row)), row]));
    for (const key of new Set([...before.keys(), ...after.keys()])) {
      const left = before.get(key);
      const right = after.get(key);
      if (JSON.stringify(left) === JSON.stringify(right)) continue;
      counts[category] = (counts[category] || 0) + 1;
      changes.push({
        category,
        object: JSON.parse(key),
        change: !left ? 'unexpected' : !right ? 'missing' : 'changed',
        fields: [...new Set([...Object.keys(left || {}), ...Object.keys(right || {})])]
          .filter((field) => JSON.stringify(left?.[field]) !== JSON.stringify(right?.[field]))
          .sort(),
        sourceSha256: left ? sha256(JSON.stringify(left)) : null,
        targetSha256: right ? sha256(JSON.stringify(right)) : null
      });
    }
  }
  return { counts, changes };
}

function deterministicTableEvidence(dbUrl, qualified, query = psqlQuery) {
  const sql = `
SELECT count(*)::text || '|' || COALESCE(
  md5(string_agg(row_data, E'\\n' ORDER BY row_data)),
  md5('')
)
FROM (SELECT to_jsonb(source_row)::text AS row_data FROM ${qualified} AS source_row) rows;`;
  const [count, fingerprint] = query(dbUrl, sql).split('|');
  if (!/^\d+$/.test(count || '') || !/^[0-9a-f]{32}$/.test(fingerprint || '')) {
    throw new Error('Resposta inválida ao conferir dados do backup.');
  }
  return { count: Number(count), fingerprint };
}

export function tableDataEvidence(dbUrl, query = psqlQuery) {
  const tables = JSON.parse(
    query(
      dbUrl,
      `SELECT coalesce(json_agg(json_build_object('schema',schemaname,'table',tablename)
      ORDER BY schemaname,tablename),'[]'::json)
     FROM pg_tables WHERE schemaname IN ('public','radar_private');`
    )
  );
  if (!Array.isArray(tables)) throw new Error('Inventário de tabelas do backup inválido.');

  const evidence = {};
  for (const table of tables) {
    if (!['public', 'radar_private'].includes(table.schema) || typeof table.table !== 'string') {
      throw new Error('Tabela fora do alcance autorizado de comparação do backup.');
    }
    evidence[`${table.schema}.${table.table}`] = deterministicTableEvidence(
      dbUrl,
      `${quoteIdentifier(table.schema)}.${quoteIdentifier(table.table)}`,
      query
    );
  }
  return evidence;
}

export function dataFingerprint(dbUrl, query = psqlQuery) {
  const tables = tableDataEvidence(dbUrl, query);
  return {
    tables,
    sha256: sha256(JSON.stringify(tables))
  };
}

export function assertDisposableDatabaseUrl(dbUrl) {
  const parsed = new URL(dbUrl);
  if (
    !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname)
  ) {
    throw new Error('Backup de prova aceita somente PostgreSQL descartável em loopback.');
  }
  const endpointOverrides = new Set([
    'host',
    'hostaddr',
    'port',
    'dbname',
    'service',
    'servicefile'
  ]);
  if ([...parsed.searchParams.keys()].some((key) => endpointOverrides.has(key.toLowerCase()))) {
    throw new Error('A URL descartável não pode sobrescrever o destino por parâmetros libpq.');
  }
}

export function assertDisposableRestoreTarget(sourceDbUrl, targetDbUrl) {
  assertDisposableDatabaseUrl(sourceDbUrl);
  assertDisposableDatabaseUrl(targetDbUrl);
  const source = new URL(sourceDbUrl);
  const target = new URL(targetDbUrl);
  if (target.port !== String(RESTORE_PORTS.db) || target.pathname !== '/postgres') {
    throw new Error('Destino deve ser a segunda pilha descartável na porta 55322, banco postgres.');
  }
  if (source.port === target.port && source.pathname === target.pathname) {
    throw new Error('Origem e destino da restauração não podem identificar o mesmo banco.');
  }
}

function quoteLiteral(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

export function seedPrivateMemoryEvidence(dbUrl) {
  assertDisposableDatabaseUrl(dbUrl);
  const runId = `synthetic-backup-${randomUUID()}`;
  psqlQuery(
    dbUrl,
    `INSERT INTO radar_private.pdde_evidence_runs
    (run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
    VALUES (${quoteLiteral(runId)},'radar_pendencias','2090-01-02','2090-01-01','2090-01-01',
      'Synthetic backup fixture',repeat('0',64),'[]');`
  );
  return runId;
}

export function verifyPrivateFingerprintCoverage(dbUrl, original, runId) {
  assertDisposableDatabaseUrl(dbUrl);
  if (!/^synthetic-backup-[0-9a-f-]{36}$/.test(runId)) {
    throw new Error('Contraprova exige a identidade sintética criada nesta execução.');
  }
  const id = quoteLiteral(runId);
  const probes = [
    {
      name: 'private-data',
      kind: 'data',
      mutate: `UPDATE radar_private.pdde_evidence_runs SET title='Synthetic changed fixture' WHERE run_id=${id};`,
      restore: `UPDATE radar_private.pdde_evidence_runs SET title='Synthetic backup fixture' WHERE run_id=${id};`
    },
    {
      name: 'private-rls',
      kind: 'schema',
      mutate: 'ALTER TABLE radar_private.pdde_evidence_runs DISABLE ROW LEVEL SECURITY;',
      restore: 'ALTER TABLE radar_private.pdde_evidence_runs ENABLE ROW LEVEL SECURITY;'
    },
    {
      name: 'private-grant',
      kind: 'schema',
      mutate: 'GRANT SELECT ON radar_private.pdde_evidence_runs TO authenticated;',
      restore: 'REVOKE SELECT ON radar_private.pdde_evidence_runs FROM authenticated;'
    },
    {
      name: 'private-column',
      kind: 'schema',
      mutate:
        'ALTER TABLE radar_private.pdde_evidence_runs ADD COLUMN synthetic_backup_probe text;',
      restore: 'ALTER TABLE radar_private.pdde_evidence_runs DROP COLUMN synthetic_backup_probe;'
    },
    {
      name: 'private-function',
      kind: 'schema',
      mutate:
        "CREATE FUNCTION radar_private.synthetic_backup_probe() RETURNS integer LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS 'SELECT 1';",
      restore: 'DROP FUNCTION radar_private.synthetic_backup_probe();'
    }
  ];
  const evidence = [];
  for (const probe of probes) {
    const before =
      probe.kind === 'data' ? original.dataFingerprint.sha256 : original.schemaFingerprint;
    let changed;
    let mutated = false;
    try {
      psqlQuery(dbUrl, probe.mutate);
      mutated = true;
      changed = probe.kind === 'data' ? dataFingerprint(dbUrl).sha256 : schemaFingerprint(dbUrl);
    } finally {
      if (mutated) psqlQuery(dbUrl, probe.restore);
    }
    const restored =
      probe.kind === 'data' ? dataFingerprint(dbUrl).sha256 : schemaFingerprint(dbUrl);
    if (changed === before || restored !== before) {
      throw new Error(`Contraprova de backup falhou: ${probe.name}.`);
    }
    evidence.push({ name: probe.name, detected: true, restored: true });
  }
  return evidence;
}

function authFingerprint(dbUrl) {
  const tables = {};
  for (const table of AUTH_TABLES) {
    tables[table.name] = deterministicTableEvidence(dbUrl, table.qualified);
  }
  return {
    tables,
    sha256: sha256(JSON.stringify(tables))
  };
}

function migrationFingerprint(dbUrl) {
  const sql = String.raw`
SELECT version || '|' || COALESCE(name, '') || '|' ||
       md5(COALESCE(array_to_string(statements, E'\n'), ''))
FROM supabase_migrations.schema_migrations
ORDER BY version;`;
  return sha256(psqlQuery(dbUrl, sql));
}

function createRestoreConfig(sourceConfig) {
  return sourceConfig
    .replace(/^project_id\s*=.*$/m, `project_id = "${RESTORE_PROJECT_ID}"`)
    .replace(/^port\s*=\s*54321$/m, `port = ${RESTORE_PORTS.api}`)
    .replace(/^port\s*=\s*54322$/m, `port = ${RESTORE_PORTS.db}`)
    .replace(/^shadow_port\s*=\s*54320$/m, `shadow_port = ${RESTORE_PORTS.shadow}`)
    .replace(/(\[db\.seed\][\s\S]*?enabled\s*=\s*)true/, '$1false');
}

async function prepareRestoreWorkdir(workdir) {
  const supabaseDir = path.join(workdir, 'supabase');
  await mkdir(path.join(supabaseDir, 'migrations'), { recursive: true });
  const sourceConfig = await readFile(path.join(ROOT, 'supabase/config.toml'), 'utf8');
  await writeFile(path.join(supabaseDir, 'config.toml'), createRestoreConfig(sourceConfig));
  await writeFile(
    path.join(supabaseDir, 'seed.sql'),
    '-- restauração descartável: seed desativado\n'
  );
  await cp(path.join(ROOT, 'supabase/functions'), path.join(supabaseDir, 'functions'), {
    recursive: true
  });
}

async function dumpSource(sourceDbUrl) {
  const files = {
    roles: path.join(OUTPUT_DIR, 'roles.sql'),
    schema: path.join(OUTPUT_DIR, 'schema.sql'),
    data: path.join(OUTPUT_DIR, 'data.sql'),
    historySchema: path.join(OUTPUT_DIR, 'history-schema.sql'),
    historyData: path.join(OUTPUT_DIR, 'history-data.sql')
  };

  // supabase db dump é usado deliberadamente em vez de pg_dump cru.
  runSupabase(['db', 'dump', `--remote=${sourceDbUrl}`, '-f', files.roles, '--role-only'], {
    label: 'Gerar backup de papéis'
  });
  const roleDump = await readFile(files.roles, 'utf8');
  await writeFile(files.roles, sanitizeSupabaseRoleDump(roleDump), 'utf8');

  runSupabase(['db', 'dump', `--remote=${sourceDbUrl}`, '-f', files.schema], {
    label: 'Gerar backup de schema'
  });
  runSupabase(
    ['db', 'dump', `--remote=${sourceDbUrl}`, '-f', files.data, '--use-copy', '--data-only'],
    { label: 'Gerar backup de dados' }
  );
  runSupabase(
    [
      'db',
      'dump',
      `--remote=${sourceDbUrl}`,
      '-f',
      files.historySchema,
      '--schema',
      'supabase_migrations'
    ],
    { label: 'Gerar backup do schema de histórico' }
  );
  runSupabase(
    [
      'db',
      'dump',
      `--remote=${sourceDbUrl}`,
      '-f',
      files.historyData,
      '--use-copy',
      '--data-only',
      '--schema',
      'supabase_migrations'
    ],
    { label: 'Gerar backup dos registros de migrations' }
  );

  return files;
}

function restoreBackup(sourceDbUrl, targetDbUrl, files) {
  assertDisposableRestoreTarget(sourceDbUrl, targetDbUrl);
  psql(
    targetDbUrl,
    [
      '--single-transaction',
      '--variable',
      'ON_ERROR_STOP=1',
      '--file',
      RESTORE_PREPARATION_FILE,
      '--command',
      'DROP SCHEMA IF EXISTS supabase_migrations CASCADE;',
      '--file',
      files.roles,
      '--file',
      files.schema,
      '--command',
      'SET session_replication_role = replica',
      '--file',
      files.data,
      '--file',
      files.historySchema,
      '--file',
      files.historyData
    ],
    { label: 'Restaurar backup lógico na segunda pilha' }
  );
}

async function main() {
  if (process.env.RADAR_ALLOW_DISPOSABLE_BACKUP_RESTORE !== 'true') {
    throw new Error(
      'Execução bloqueada. Defina RADAR_ALLOW_DISPOSABLE_BACKUP_RESTORE=true somente em ambiente descartável.'
    );
  }
  await rm(OUTPUT_DIR, { recursive: true, force: true });
  await mkdir(OUTPUT_DIR, { recursive: true });
  run(PSQL, ['--version'], { label: 'Confirmar cliente PostgreSQL' });

  const restoreWorkdir = await mkdtemp(path.join(os.tmpdir(), 'radar-backup-restore-'));
  let targetStarted = false;
  const evidence = {
    schemaVersion: 2,
    generatedAt: new Date().toISOString(),
    scope: 'local-disposable-only',
    productionAccessed: false,
    sourceProject: 'radar-pdde',
    targetProject: RESTORE_PROJECT_ID,
    result: 'failure'
  };

  try {
    const sourceStatus = status();
    const sourceDbUrl =
      sourceStatus.DB_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
    assertDisposableDatabaseUrl(sourceDbUrl);
    const privateFixtureRunId = seedPrivateMemoryEvidence(sourceDbUrl);
    evidence.privateFixture = { runId: privateFixtureRunId, synthetic: true };
    const sourceSchema = readSchemaCatalog(sourceDbUrl);
    const source = {
      schemaFingerprint: fingerprintCatalog(sourceSchema),
      dataFingerprint: dataFingerprint(sourceDbUrl),
      authFingerprint: authFingerprint(sourceDbUrl),
      migrationFingerprint: migrationFingerprint(sourceDbUrl)
    };

    const files = await dumpSource(sourceDbUrl);
    evidence.dumps = await Promise.all(Object.values(files).map(fileEvidence));

    await prepareRestoreWorkdir(restoreWorkdir);
    runSupabase(['start'], {
      workdir: restoreWorkdir,
      label: 'Iniciar segunda pilha Supabase descartável'
    });
    targetStarted = true;

    const targetStatus = status(restoreWorkdir);
    const targetDbUrl =
      targetStatus.DB_URL ||
      `postgresql://postgres:postgres@127.0.0.1:${RESTORE_PORTS.db}/postgres`;
    assertDisposableDatabaseUrl(targetDbUrl);
    evidence.restorePreparation = {
      ...(await fileEvidence(RESTORE_PREPARATION_FILE)),
      scope: 'new-disposable-target-only'
    };
    restoreBackup(sourceDbUrl, targetDbUrl, files);

    const targetSchema = readSchemaCatalog(targetDbUrl);
    const target = {
      schemaFingerprint: fingerprintCatalog(targetSchema),
      dataFingerprint: dataFingerprint(targetDbUrl),
      authFingerprint: authFingerprint(targetDbUrl),
      migrationFingerprint: migrationFingerprint(targetDbUrl)
    };

    evidence.source = source;
    evidence.target = target;
    evidence.schemaDifferences = schemaCatalogDifferences(sourceSchema, targetSchema);
    evidence.comparisons = {
      schema: source.schemaFingerprint === target.schemaFingerprint,
      data: source.dataFingerprint.sha256 === target.dataFingerprint.sha256,
      auth: source.authFingerprint.sha256 === target.authFingerprint.sha256,
      migrations: source.migrationFingerprint === target.migrationFingerprint
    };

    if (!Object.values(evidence.comparisons).every(Boolean)) {
      throw new Error(`Restauração divergente: ${JSON.stringify(evidence.comparisons)}`);
    }

    evidence.privateCoverage = verifyPrivateFingerprintCoverage(
      targetDbUrl,
      target,
      privateFixtureRunId
    );

    evidence.result = 'success';
    await writeFile(
      path.join(OUTPUT_DIR, 'evidence.json'),
      `${JSON.stringify(evidence, null, 2)}\n`
    );
    process.stdout.write(
      'Backup e restauração descartáveis comprovados com integridade equivalente.\n'
    );
  } catch (error) {
    evidence.error = redact(error instanceof Error ? error.message : String(error));
    await writeFile(
      path.join(OUTPUT_DIR, 'evidence.json'),
      `${JSON.stringify(evidence, null, 2)}\n`
    );
    throw error;
  } finally {
    if (targetStarted) {
      try {
        // supabase stop usa SUPABASE_WORKDIR para destruir somente a pilha restaurada.
        runSupabase(['stop', '--no-backup'], {
          workdir: restoreWorkdir,
          label: 'Encerrar segunda pilha Supabase descartável'
        });
      } catch (cleanupError) {
        process.stderr.write(`Falha de limpeza: ${redact(cleanupError.message)}\n`);
      }
    }
    if (process.env.RADAR_KEEP_DISPOSABLE_BACKUP_RESTORE !== 'true') {
      await rm(restoreWorkdir, { recursive: true, force: true });
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
