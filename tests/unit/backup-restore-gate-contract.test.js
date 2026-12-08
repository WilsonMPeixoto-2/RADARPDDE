const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '../..');

function read(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

for (const [workflowPath, jobName] of [
  ['.github/workflows/backup-restore-disposable.yml', 'comprovar'],
  ['.github/workflows/preproduction-full-validation.yml', 'backup-restore']
]) {
  for (const existing of ['', '41000-41002,62000']) {
    test(`${jobName}: reserva origem e restauração preservando portas ${existing || 'vazias'}`,
      { skip: process.platform !== 'linux' }, () => {
        const workflow = read(workflowPath);
        const job = workflow.match(new RegExp(`^  ${jobName}:[\\s\\S]*?(?=^  [\\w-]+:|$(?![\\s\\S]))`, 'm'))?.[0];
        assert.ok(job, `${workflowPath}: job de backup ausente`);
        const blocks = [...job.matchAll(/^        run: \|\n((?:(?: {10}[^\n]*|)\n)+)/gm)];
        const reserve = blocks.find(match => match[1].includes('net.ipv4.ip_local_reserved_ports'));
        assert.ok(reserve, `${workflowPath}: falta reserva anterior ao startup`);
        assert.ok(reserve.index < job.indexOf('uses: actions/setup-node@'),
          'reservar antes de downloads e inicialização das pilhas');
        const shell = reserve[1].split('\n').map(line => line.replace(/^ {10}/, '')).join('\n');
        const stub = `
sysctl() {
  if [[ "$1" == '-n' && "$2" == 'net.ipv4.ip_local_reserved_ports' ]]; then
    printf '%s\\n' "$RADAR_TEST_RESERVED_PORTS"
  elif [[ "$1" == '-w' && "$2" == net.ipv4.ip_local_reserved_ports=* ]]; then
    RADAR_TEST_RESERVED_PORTS="\${2#*=}"
  else
    return 91
  fi
}
sudo() { [[ "$1" == 'sysctl' ]] || return 92; "$@"; }
`;
        const result = spawnSync('bash', ['-c', `${stub}\n${shell}\nprintf 'RESULT=%s\\n' "$RADAR_TEST_RESERVED_PORTS"`], {
          encoding: 'utf8', env: { ...process.env, RADAR_TEST_RESERVED_PORTS: existing }
        });
        assert.equal(result.status, 0, result.stderr || String(result.error || ''));
        const setting = result.stdout.match(/^RESULT=(.*)$/m)?.[1];
        assert.ok(setting);
        const reserved = new Set();
        for (const range of setting.split(',')) {
          assert.match(range, /^\d+(?:-\d+)?$/);
          const [start, finish = start] = range.split('-').map(Number);
          for (let port = start; port <= finish; port += 1) reserved.add(port);
        }
        for (const port of [54320, 54321, 54322, 55320, 55321, 55322]) {
          assert.ok(reserved.has(port), `porta local necessária ${port} não foi reservada`);
        }
        if (existing) {
          for (const port of [41000, 41001, 41002, 62000]) {
            assert.ok(reserved.has(port), `reserva anterior ${port} foi descartada`);
          }
        }
      });
  }
}

test('backup e restauração usam duas pilhas Supabase descartáveis e comparam integridade', () => {
  const script = read('scripts/verify-supabase-backup-restore.mjs');
  const workflow = read('.github/workflows/backup-restore-disposable.yml');
  const packageJson = JSON.parse(read('package.json'));
  const uploadBlock = workflow.match(
    /- name: Publicar evidência sanitizada[\s\S]*?(?=\n\s{6}- name:|$)/
  )?.[0] || '';

  assert.equal(packageJson.scripts['test:backup-restore'], 'node scripts/verify-supabase-backup-restore.mjs');
  assert.match(script, /RADAR_ALLOW_DISPOSABLE_BACKUP_RESTORE/);
  assert.match(script, /supabase db dump/);
  assert.match(script, /--role-only/);
  assert.match(script, /--data-only/);
  assert.match(script, /--use-copy/);
  assert.match(script, /SUPABASE_WORKDIR/);
  assert.match(script, /schemaFingerprint/);
  assert.match(script, /dataFingerprint/);
  assert.match(script, /authFingerprint/);
  assert.match(script, /auth\.users/);
  assert.match(script, /auth\.identities/);
  assert.match(script, /finally/);
  assert.match(script, /supabase stop/);

  assert.match(workflow, /npm run supabase:start/);
  assert.match(workflow, /npm run supabase:reset/);
  assert.match(workflow, /npm run bootstrap:auth-fixtures/);
  assert.match(workflow, /RADAR_ALLOW_LOCAL_AUTH_BOOTSTRAP=true/);
  assert.match(workflow, /RADAR_ALLOW_DISPOSABLE_BACKUP_RESTORE:\s*'true'/);
  assert.match(workflow, /npm run test:backup-restore/);
  assert.match(workflow, /actions\/upload-artifact@/);
  assert.match(uploadBlock, /artifacts\/backup-restore\/evidence\.json/);
  assert.match(uploadBlock, /artifacts\/backup-restore\/diagnostic\.txt/);
  assert.doesNotMatch(uploadBlock, /\.sql\b/);
  assert.doesNotMatch(workflow, /secrets\./);
  assert.doesNotMatch(workflow, /--linked/);
});

test('bloqueadores não exigem recurso pago de proteção contra senhas vazadas', () => {
  for (const documentPath of ['README.md', 'AGENTS.md', 'docs/CURRENT_STAGE.md']) {
    const source = read(documentPath);
    const blockerSection = source.slice(source.search(/bloqueadores|gates de liberação/i));
    assert.doesNotMatch(blockerSection, /proteção contra senhas vazadas/i, documentPath);
  }
});
