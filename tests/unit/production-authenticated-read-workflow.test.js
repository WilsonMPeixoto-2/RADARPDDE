'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const workflow = fs.readFileSync(
  path.join(root, '.github/workflows/production-authenticated-read.yml'),
  'utf8'
);
const spec = fs.readFileSync(
  path.join(root, 'tests/e2e/production-authenticated-read.spec.js'),
  'utf8'
);
const config = fs.readFileSync(
  path.join(root, 'playwright.production-authenticated-read.config.js'),
  'utf8'
);

test('workflow valida contratos em PR e só acessa Production quando explicitamente habilitado', () => {
  assert.match(workflow, /pull_request:/);
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /RADAR_PRODUCTION_AUTH_SMOKE_ENABLED/);
  assert.match(workflow, /RADAR_PRODUCTION_AUTH_READ_ENABLED/);
  assert.match(workflow, /RADAR_PRODUCTION_AUTH_ACCOUNTS_JSON/);
  assert.match(workflow, /RADAR_PRODUCTION_READ_ACCOUNTS_JSON/);
  assert.match(workflow, /github\.event_name != 'pull_request'/);
});

test('workflow usa contas reais sem service role e não publica artefatos sensíveis', () => {
  assert.doesNotMatch(workflow, /SERVICE_ROLE/i);
  assert.doesNotMatch(workflow, /upload-artifact/i);
  assert.doesNotMatch(workflow, /actions\/cache/i);
  assert.match(workflow, /rm -f -- "\$\{ACCOUNTS_FILE\}"/);
  assert.match(workflow, /persist-credentials: false/);
  assert.match(workflow, /RADAR_PRODUCTION_WRITE_SMOKE_ENABLED:/);
  assert.match(workflow, /RADAR_PRODUCTION_WRITE_SMOKE_REQUIRED:/);
  assert.match(workflow, /github\.event_name == 'workflow_dispatch'/);
});

test('dispatch manual permanece somente leitura sem escolha expressa do ciclo de escrita', () => {
  assert.match(workflow, /write_cycle:\s*\n\s+description:.*\n\s+type: boolean\s*\n\s+default: false/u);
  for (const name of ['RADAR_PRODUCTION_WRITE_SMOKE_ENABLED', 'RADAR_PRODUCTION_WRITE_SMOKE_REQUIRED']) {
    const expression = workflow.match(new RegExp(`${name}: \\$\\{\\{ (.+) \\}\\}`))?.[1];
    assert.ok(expression, `expressão ausente: ${name}`);
    for (const [event, selected, expected] of [
      ['workflow_dispatch', undefined, '0'],
      ['workflow_dispatch', false, '0'],
      ['workflow_dispatch', true, '1'],
      ['schedule', true, '0'],
      ['push', true, '0'],
      ['pull_request', true, '0']
    ]) {
      assert.equal(vm.runInNewContext(expression, {
        github: { event_name: event }, inputs: { write_cycle: selected }
      }), expected, `${name}: evento=${event}, escolha=${selected}`);
    }
  }
});

test('configuração remota desabilita trace, screenshot e vídeo', () => {
  assert.match(config, /trace: 'off'/);
  assert.match(config, /screenshot: 'off'/);
  assert.match(config, /video: 'off'/);
  assert.match(config, /production-read-reporter\.js/);
  assert.doesNotMatch(config, /reporter:.*\[.*'line'/);
  assert.doesNotMatch(config, /webServer/);
});

test('suíte mantém as leituras e adiciona CRUD fiscal reversível pelo produto', () => {
  assert.match(spec, /signIn\(/);
  assert.match(spec, /proveGlobalSearch\(/);
  assert.match(spec, /proveDashboard\(/);
  assert.match(spec, /provePortfolio\(/);
  assert.match(spec, /proveSchoolRecord\(/);
  assert.match(spec, /provePendencies\(/);
  assert.match(spec, /allowWrite/);
  assert.match(spec, /RADAR_PRODUCTION_WRITE_SMOKE_ENABLED/);
  assert.match(spec, /Adicionar Nota/);
  assert.match(spec, /TESTE_AUTOMACAO/);
  assert.match(spec, /Excluir NF:/);
  assert.match(spec, /cleanupResidualInvoice/);
  assert.match(spec, /businessSnapshot/);
  assert.match(spec, /await installReadOnlyGuard\(page, mutations\)/);
  assert.match(spec, /serviceWorkers: 'block'/);
  assert.doesNotMatch(spec, /\.insert\(/);
  assert.doesNotMatch(spec, /\.update\(/);
  assert.doesNotMatch(spec, /\.upsert\(/);
  assert.doesNotMatch(spec, /\.delete\(/);
});
