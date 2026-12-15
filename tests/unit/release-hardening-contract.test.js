const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '../..');

function read(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

function readJson(relativePath) {
  return JSON.parse(read(relativePath));
}

test('Node 26.15.0 é o padrão de desenvolvimento e CI do RADAR', () => {
  const packageJson = readJson('package.json');
  const lockfile = readJson('package-lock.json');

  assert.equal(packageJson.engines?.node, '26.x');
  assert.equal(lockfile.packages?.['']?.engines?.node, '26.x');
  assert.equal(packageJson.devDependencies['@types/node'], '26.6.12');
  assert.equal(lockfile.packages['node_modules/@types/node'].version, packageJson.devDependencies['@types/node']);
  assert.equal(read('.nvmrc').trim(), '26.15.0');
  assert.equal(read('.node-version').trim(), '26.15.0');

  const workflowDir = path.join(ROOT, '.github/workflows');
  const workflowPaths = fs.readdirSync(workflowDir)
    .filter(name => /\.ya?ml$/i.test(name))
    .map(name => path.join(workflowDir, name));
  const setupNodeWorkflows = workflowPaths.filter(file => read(path.relative(ROOT, file)).includes('actions/setup-node@'));

  assert.ok(setupNodeWorkflows.length >= 10, 'esperava ao menos dez workflows com setup-node');
  for (const workflowPath of setupNodeWorkflows) {
    const source = fs.readFileSync(workflowPath, 'utf8');
    const versionInputs = source.split('\n').filter(line => /^\s*node-version:/.test(line));
    const name = path.basename(workflowPath);
    const setups = source.match(/^\s*(?:-\s+)?uses: actions\/setup-node@/gm) || [];
    assert.ok(setups.length > 0, name);
    assert.equal(versionInputs.length, setups.length, name + ': cada setup precisa fixar uma versão');
    if (name === 'operational-real-usage-gate.yml') {
      assert.match(source, /if: matrix\.variant == 'baseline'\s+uses: actions\/setup-node@[a-f\d]{40}[^\n]*\n\s+with:\s+node-version: '24\.24\.0'/);
      assert.equal(versionInputs.shift().trim(), "node-version: '24.24.0'");
    }
    if (name === 'node-runtime-comparison.yml') {
      // Diagnóstico isolado, não constitui uma segunda versão operacional.
      assert.equal(versionInputs.length, 2);
      assert.equal(versionInputs.shift().trim(), "node-version: '24.24.0'");
      assert.match(source, /contents: read/);
      assert.match(source, /scripts\/audit\/compare-node-runtimes\.mjs/);
      assert.doesNotMatch(source, /secrets\.|vercel (?:deploy|promote)|supabase db push/);
    }
    assert.ok(versionInputs.length > 0, name + ': versão atual ausente');
    for (const versionInput of versionInputs) {
      assert.match(versionInput, /^\s*node-version:\s*['"]?26\.15\.0['"]?\s*(?:#.*)?$/, name);
    }
  }
});

test('só o produto histórico usa o Node de sua época e o medidor usa a versão atual', () => {
  const source = read('.github/workflows/operational-real-usage-gate.yml');
  assert.match(source, /git worktree add --detach "\$runtime_root" d9bf67f7d8a1ce2e468ec3c793ff992d8e10dfd6/);
  assert.match(source, /if: matrix\.variant == 'baseline'\s+run: echo "RADAR_BASELINE_BIN=/);
  assert.match(source, /cd "\$runtime_root" && PATH="\$\{RADAR_BASELINE_BIN:\?\}:\$PATH" npm ci/);
  assert.equal((source.match(/RADAR_BASELINE_BIN:\+/g) || []).length, 3);
  assert.match(source, /run: npx playwright test tests\/e2e\/operational-sustained-sessions/);
});

test('gate remoto cobre papéis institucionais e três viewports no código do PR', () => {
  const workflow = read('.github/workflows/gate-remoto-perfis-viewports.yml');
  const config = read('playwright.supabase-preview.config.js');
  const matrixSpec = read('tests/e2e/supabase-preview-profile-viewport.spec.js');

  for (const requiredPath of ["'app.js'", "'src/**'", "'supabase/**'", "'package.json'"]) {
    assert.match(workflow, new RegExp(requiredPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(workflow, /bash scripts\/start-disposable-supabase-ci\.sh/);
  assert.match(read('scripts/start-disposable-supabase-ci.sh'), /npx --no-install supabase start/);
  assert.match(workflow, /npm run supabase:reset/);
  assert.match(workflow, /npm run bootstrap:auth-fixtures/);
  assert.match(workflow, /npm run generate:runtime-config/);
  assert.match(workflow, /supabase-auth-local\.spec\.js/);
  assert.match(workflow, /supabase-full-contract\.spec\.js/);
  assert.match(workflow, /playwright install --with-deps chromium webkit/);
  assert.match(workflow, /RADAR_E2E_PROFILE_VIEWPORT_GATE/);
  assert.match(workflow, /http:\/\/127\.0\.0\.1:4175/);
  assert.doesNotMatch(workflow, /secrets\.RADAR_SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(workflow, /RADAR_REFERENCE_PREVIEW_URL/);

  for (const project of [
    'supabase-preview-desktop-chromium',
    'supabase-preview-mobile-chromium',
    'supabase-preview-mobile-webkit'
  ]) {
    assert.match(config, new RegExp(project));
  }
  assert.match(config, /Desktop Chrome/);
  assert.match(config, /Pixel 7/);
  assert.match(config, /iPhone 15/);
  assert.match(config, /webServer/);
  assert.match(config, /supabase-preview-profile-viewport/);

  for (const profile of ['technicalAdmin', 'assistant', 'controller', 'inventory', 'sme']) {
    assert.match(matrixSpec, new RegExp(profile));
  }
  assert.match(matrixSpec, /isDesktopProject/);
  assert.match(matrixSpec, /ensureNavigationOpen/);
  assert.match(matrixSpec, /documentWidth/);
  assert.match(matrixSpec, /hasSessionInPublicContext/);
  assert.match(matrixSpec, /RADAR_AUTH_FIXTURE_PASSWORD/);
});

test('cabeçalho móvel reserva posições distintas para perfil técnico e logout', () => {
  const mobileCss = read('src/styles/mobile-rendering-hotfix.css');

  assert.match(mobileCss, /grid-template-columns:\s*minmax\(0,\s*1fr\)\s+repeat\(4,\s*44px\)/);
  assert.match(mobileCss, /"exercise theme alerts session profile"/);
  assert.match(mobileCss, /\.auth-logout-button\s*\{[^}]*grid-area:\s*session/s);
  assert.match(mobileCss, /\.profile-switcher\s*\{[^}]*grid-area:\s*profile/s);
  assert.doesNotMatch(mobileCss, /\.auth-logout-button,\s*\n\s*\.profile-switcher\s*\{[^}]*grid-area:\s*session/s);
});
