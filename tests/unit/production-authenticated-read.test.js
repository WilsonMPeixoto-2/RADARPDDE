'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  SUPPORTED_PROFILES,
  WRITE_PROFILES,
  ALLOWED_READ_RPC_PATHS,
  validateAccountsDocument,
  isSuspiciousMutationRequest,
  installReadOnlyGuard,
  sanitizeObservedError
} = require('../support/production-authenticated-read.js');

function account(profileId, index = 0, overrides = {}) {
  return {
    profileId,
    email: `usuario-${index}@rioeduca.net`,
    password: `senha-real-${index}`,
    ...overrides
  };
}

function allProfiles() {
  return {
    accounts: SUPPORTED_PROFILES.map((profileId, index) => account(profileId, index))
  };
}

test('aceita de uma a cinco contas reais com perfis distintos', () => {
  const one = validateAccountsDocument({ accounts: [account('controller')] });
  assert.equal(one.ok, true);
  assert.deepEqual(one.accounts.map(item => item.profileId), ['controller']);

  const all = validateAccountsDocument(allProfiles());
  assert.equal(all.ok, true);
  assert.deepEqual(all.accounts.map(item => item.profileId), SUPPORTED_PROFILES);
});

test('não impõe política de tamanho à senha real e exige apenas credencial presente', () => {
  const valid = validateAccountsDocument({
    accounts: [account('controller', 0, { password: 'abc' })]
  });
  assert.equal(valid.ok, true);

  const invalid = validateAccountsDocument({
    accounts: [account('controller', 0, { password: '' })]
  });
  assert.equal(invalid.ok, false);
  assert.match(invalid.errors.join(' '), /senha ausente/i);
});

test('rejeita perfil/e-mail duplicado sem expor a senha', () => {
  const document = {
    accounts: [
      account('controller', 0, { password: 'segredo-um' }),
      account('controller', 0, { password: 'segredo-dois' })
    ]
  };
  const result = validateAccountsDocument(document);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /perfil duplicado|e-mail duplicado/i);
  assert.doesNotMatch(result.errors.join(' '), /segredo-/);
});

test('ciclo de escrita exige exatamente um Controlador ou Assistente marcado', () => {
  assert.deepEqual(WRITE_PROFILES, ['controller', 'federal_assistant']);

  const controller = validateAccountsDocument({
    accounts: [account('controller', 0, { allowWrite: true })]
  }, { requireWrite: true });
  assert.equal(controller.ok, true);

  const inventory = validateAccountsDocument({
    accounts: [account('inventory', 0, { allowWrite: true })]
  }, { requireWrite: true });
  assert.equal(inventory.ok, false);
  assert.match(inventory.errors.join(' '), /não pode ser escolhido/i);

  const missing = validateAccountsDocument({
    accounts: [account('controller')]
  }, { requireWrite: true });
  assert.equal(missing.ok, false);
  assert.match(missing.errors.join(' '), /allowWrite=true/i);
});

test('classifica somente autenticação e RPC expressamente somente leitura como POST permitido', () => {
  assert.deepEqual([...ALLOWED_READ_RPC_PATHS], [
    '/rest/v1/rpc/current_app_role',
    '/rest/v1/rpc/read_operational_context',
    '/rest/v1/rpc/read_operational_context_json',
    '/rest/v1/rpc/read_school_operational_context'
  ]);
  assert.equal(isSuspiciousMutationRequest('GET', 'https://example.test/rest/v1/schools'), false);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/auth/v1/token?grant_type=password'), false);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/auth/v1/logout'), false);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/rest/v1/rpc/current_app_role'), false);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/rest/v1/rpc/save_school_with_programs'), true);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/rest/v1/pendencies'), true);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/functions/v1/team-account-management'), true);
  assert.equal(isSuspiciousMutationRequest('PATCH', 'https://example.test/rest/v1/schools?id=eq.1'), true);
  assert.equal(isSuspiciousMutationRequest('DELETE', 'https://example.test/rest/v1/assets?id=eq.1'), true);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/storage/v1/object/private/fixture'), true);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/auth/v1/admin/users'), true);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/unknown/auth/v1/token'), true);
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/api/unknown'), true);
});

test('erros publicados preservam apenas categoria conhecida, sem conteúdo institucional', () => {
  const result = sanitizeObservedError('NETWORK_UNAVAILABLE para tecnico@example.com com Bearer abc.def.ghi e NF-FIXTURE-PRIVATE');
  assert.equal(result.includes('tecnico@example.com'), false);
  assert.equal(result.includes('abc.def.ghi'), false);
  assert.equal(result.includes('NF-FIXTURE-PRIVATE'), false);
  assert.match(result, /^NETWORK_UNAVAILABLE:/);
  assert.equal(sanitizeObservedError('erro: NF-FIXTURE-PRIVATE'), 'BROWSER_ERROR: detalhes restritos omitidos do monitor público.');
});

test('aceita as RPCs contextuais somente leitura usadas pelo repositório atual', () => {
  for (const name of ['read_operational_context', 'read_operational_context_json', 'read_school_operational_context']) {
    assert.equal(isSuspiciousMutationRequest('POST', `https://example.test/rest/v1/rpc/${name}`), false);
  }
  assert.equal(isSuspiciousMutationRequest('POST', 'https://example.test/rest/v1/rpc/read_unknown'), true);
});

test('bloqueia a requisição mutante antes de enviá-la e conserva diagnóstico sem query/body', async () => {
  let handler;
  const mutations = [];
  await installReadOnlyGuard({ route: async (_pattern, callback) => { handler = callback; } }, mutations);
  const calls = [];
  for (const [method, url] of [
    ['POST', 'https://example.test/rest/v1/rpc/read_operational_context'],
    ['POST', 'https://example.test/rest/v1/rpc/save_school_with_programs?private=fixture'],
    ['PATCH', 'https://example.test/rest/v1/schools?id=eq.private-fixture']
  ]) {
    await handler({
      request: () => ({ method: () => method, url: () => url }),
      continue: async () => calls.push('continue'),
      abort: async () => calls.push('abort')
    });
  }
  assert.deepEqual(calls, ['continue', 'abort', 'abort']);
  assert.deepEqual(mutations, [
    'POST /rest/v1/rpc',
    'PATCH /rest/v1'
  ]);
  assert.doesNotMatch(JSON.stringify(mutations), /private-fixture|private=fixture/u);
});

test('reporter de Production publica apenas perfil/estado/categoria mesmo quando Playwright inclui dados em erros', () => {
  const ProductionReadReporter = require('../support/production-read-reporter.js');
  const lines = [];
  const reporter = new ProductionReadReporter({ write: line => lines.push(line) });
  const privateMarker = 'PRIVATE_RECORD_PASSWORD_EMAIL_FIXTURE';
  reporter.onBegin({}, { allTests: () => [1] });
  reporter.onStdOut(privateMarker);
  reporter.onStdErr(privateMarker);
  reporter.onTestEnd({ title: `controller ${privateMarker}` }, {
    status: 'failed', retry: 0,
    errors: [{ message: `NETWORK_UNAVAILABLE ${privateMarker}`, stack: privateMarker }]
  });
  reporter.onError({ message: privateMarker, stack: privateMarker });
  reporter.onEnd({ status: 'failed' });
  assert.doesNotMatch(lines.join('\n'), new RegExp(privateMarker));
  assert.ok(lines.some(line => line.includes('controller') && line.includes('failed')));
  assert.ok(lines.some(line => line.includes('NETWORK_UNAVAILABLE')));
  assert.ok(lines.some(line => line.includes('BROWSER_ERROR')));
});
