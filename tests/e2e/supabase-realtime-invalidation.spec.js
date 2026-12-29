'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');

const enabled = process.env.RADAR_E2E_SUPABASE_LOCAL === '1';
test.skip(!enabled, 'Exige Supabase local descartável, Auth e Realtime reais.');
// As duas jornadas usam a mesma avaliação persistida da fixture.
test.describe.configure({ mode: 'serial' });

const fixtures = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '../../supabase/fixtures/auth-users.json'),
  'utf8'
));
const password = process.env.RADAR_AUTH_FIXTURE_PASSWORD || '';

function institutionalFixture(profileId) {
  const fixture = fixtures.find(item => item.profileId === profileId && item.active);
  if (!fixture) throw new Error(`Fixture institucional ativa ausente: ${profileId}.`);
  return fixture;
}

async function signInInstitutional(page, profileId = 'controller') {
  const fixture = institutionalFixture(profileId);
  await page.goto('/');
  await page.locator('#radar-auth-email').fill(fixture.email);
  await page.locator('#radar-auth-password').fill(password);
  await page.locator('#radar-auth-form button[type="submit"]').click();
  await page.waitForFunction(role => (
    window.RadarDataContext?.ready === true
    && window.RadarAuthContext?.authorization?.role === role
    && Boolean(window.RadarApplicationServices?.verifications)
  ), profileId);
}

async function openSchool(page) {
  await page.goto('/escolas/ESC-LOCAL');
  await page.waitForFunction(() => (
    window.RadarDataContext?.ready === true
    && window.RadarAuthContext?.authorization?.role === 'controller'
    && window.RadarCompetenceContext?.isInitialized?.() === true
    && window.RadarCompetenceContext?.getState?.()?.activeKey === '2026-05'
  ));
  await expect(page.locator('#global-competence-select')).toHaveValue('2026-05');
}

async function waitRealtimeSubscribed(page) {
  await page.waitForFunction(() => (
    window.RadarOperationalRealtimeInvalidationController?.getStatus?.() === 'SUBSCRIBED'
  ), null, { timeout: 15000 });
}

async function currentExtCC(page) {
  return page.evaluate(() => (
    verificacoes?.['ESC-LOCAL']?.['2026-05_BASIC']?.bonificacao?.extCC || ''
  ));
}

function extCCRow(page) {
  return page.locator(
    '#prontuario-verif-rows tr[data-program-id="BASIC"][data-document-key="extCC"]'
  );
}

async function expectVisibleExtCC(page, value) {
  const row = extCCRow(page);
  await expect(row).toBeVisible();
  const sim = row.getByRole('button', { name: 'Sim', exact: true });
  const nao = row.getByRole('button', { name: 'Não', exact: true });
  if (value === 'Sim') {
    await expect(sim).toHaveClass(/active-sim/);
    return;
  }
  if (value === 'Não') {
    await expect(nao).toHaveClass(/active-nao/);
    return;
  }
  await expect(sim).not.toHaveClass(/active-sim/);
  await expect(nao).not.toHaveClass(/active-nao/);
}

async function setExtCC(page, value) {
  await page.evaluate(async nextValue => {
    await window.RadarApplicationServices.verifications.setBonification({
      schoolId: 'ESC-LOCAL',
      compKey: '2026-05_BASIC',
      documentKey: 'extCC',
      value: nextValue,
      profile: 'controlador'
    });
    await window.RadarApplicationServices.data.remoteExecutionTail;
  }, value);
}

async function prepareInstitutionalExportFixture(page) {
  return page.evaluate(async () => {
    const client = window.RadarSessionContext?.service?.client;
    if (!client) throw new Error('Cliente Supabase autenticado ausente para preparar exportação E2E.');

    const schoolId = 'ESC-OTHER';
    const competence = '2026-05';
    const programId = 'BASIC';
    const compKey = `${competence}_${programId}`;
    const verificationId = `${schoolId}::${competence}::${programId}`;
    const template = window.buildVerificationSnapshot({});

    const write = await client.from('verifications').upsert({
      id: verificationId,
      school_id: schoolId,
      competence_id: competence,
      program_id: programId,
      bonification: template.bonificacao,
      analysis: template.analise,
      bonus_result: 'apta',
      payload: { e2e_institutional_export_fixture: true }
    }).select('*').single();
    if (write.error) throw write.error;

    return {
      schoolId,
      compKey,
      verificationId,
      bonusResult: write.data?.bonus_result || ''
    };
  });
}

test('falha escolar após Broadcast resiste a 30 gestos e converge pelo retry real', async ({ browser }, testInfo) => {
  test.setTimeout(60000);
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  const reads = [];
  try {
    await Promise.all([signInInstitutional(pageA), signInInstitutional(pageB)]);
    await Promise.all([openSchool(pageA), openSchool(pageB)]);
    await Promise.all([waitRealtimeSubscribed(pageA), waitRealtimeSubscribed(pageB)]);
    const original = await currentExtCC(pageB);
    const changed = original === 'Sim' ? 'Não' : 'Sim';
    await pageB.route('**/rest/v1/rpc/read_school_operational_context', async route => {
      reads.push({ at: Date.now(), injectedFailure: reads.length === 0 });
      if (reads.length === 1) {
        await route.fulfill({ status: 500, contentType: 'application/json',
          body: JSON.stringify({ code: '57014', message: 'Induced statement timeout for disposable E2E' }) });
      } else {
        await route.continue();
      }
    });
    await setExtCC(pageA, changed);
    await expect.poll(() => reads.length).toBeGreaterThanOrEqual(1);
    await pageB.waitForFunction(() => window.RadarOperationalContextRefreshController?.getLastFailureAt?.() > 0);
    await pageB.evaluate(() => {
      // Exercita o listener DOM real sem acionar 30 comandos de negócio.
      for (let index = 0; index < 30; index += 1) document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await expect.poll(() => currentExtCC(pageB), { timeout: 10000 }).toBe(changed);
    await expectVisibleExtCC(pageB, changed);
    expect(reads).toHaveLength(2);
    expect(await pageB.evaluate(() => window.RadarOperationalContextRefreshController.hasPendingRefresh())).toBe(false);
    await testInfo.attach('school-timeout-recovery.json', { body: JSON.stringify({ reads, gestures: 30 }), contentType: 'application/json' });
    await setExtCC(pageA, original);
  } finally {
    await contextA.close();
    await contextB.close();
  }
});

test('Broadcast atualiza outra sessão sem F5 e respeita edição em andamento', async ({ browser }) => {
  test.setTimeout(60000);

  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();

  try {
    await Promise.all([signInInstitutional(pageA), signInInstitutional(pageB)]);
    await Promise.all([openSchool(pageA), openSchool(pageB)]);
    await Promise.all([waitRealtimeSubscribed(pageA), waitRealtimeSubscribed(pageB)]);

    const original = await currentExtCC(pageB);
    const changed = original === 'Sim' ? 'Não' : 'Sim';
    await expectVisibleExtCC(pageB, original);

    await setExtCC(pageA, changed);

    await expect.poll(
      () => currentExtCC(pageB),
      {
        timeout: 10000,
        message: 'Sessão B não recebeu a alteração operacional sem recarregar a página.'
      }
    ).toBe(changed);
    await expectVisibleExtCC(pageB, changed);

    const selector = pageB.locator('#global-competence-select');
    await selector.focus();
    await expect(selector).toBeFocused();

    await setExtCC(pageA, original);

    await expect.poll(
      () => pageB.evaluate(() => (
        window.RadarOperationalContextRefreshController?.hasPendingRefresh?.() === true
      )),
      {
        timeout: 5000,
        message: 'Invalidação recebida durante edição não foi marcada como pendente.'
      }
    ).toBe(true);

    expect(await currentExtCC(pageB)).toBe(changed);
    await expectVisibleExtCC(pageB, changed);

    await pageB.evaluate(() => document.activeElement?.blur?.());

    await expect.poll(
      () => currentExtCC(pageB),
      {
        timeout: 10000,
        message: 'Sessão B não aplicou a atualização pendente após encerrar a edição.'
      }
    ).toBe(original);
    await expectVisibleExtCC(pageB, original);

    expect(await pageB.evaluate(() => (
      window.RadarOperationalContextRefreshController?.hasPendingRefresh?.()
    ))).toBe(false);

    const realtimeMetrics = await pageB.evaluate(() => (
      window.RadarOperationalRealtimeInvalidationController?.getMetrics?.()
    ));
    expect(realtimeMetrics.broadcastsReceived).toBeGreaterThanOrEqual(2);
    expect(realtimeMetrics.refreshAttempts).toBeGreaterThanOrEqual(2);
    expect(realtimeMetrics.refreshSucceeded).toBeGreaterThanOrEqual(2);
    expect(realtimeMetrics.byEntity?.verifications || 0).toBeGreaterThanOrEqual(2);
  } finally {
    await contextA.close();
    await contextB.close();
  }
});

test('gravação auditável pela UI aborta leitura do Broadcast sem perder a atualização remota', async ({ browser }, testInfo) => {
  test.setTimeout(60000);

  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  let releaseRead = () => {};

  try {
    await signInInstitutional(pageA);
    const exportFixture = await prepareInstitutionalExportFixture(pageA);
    expect(exportFixture).toMatchObject({
      schoolId: 'ESC-OTHER',
      compKey: '2026-05_BASIC',
      bonusResult: 'apta'
    });

    // A Assistente entra somente depois da fixture consolidada existir, para que
    // o bootstrap remoto carregue a linha sem Broadcast/setup concorrendo com o
    // interleaving que queremos provar.
    await signInInstitutional(pageB, 'federal_assistant');
    await pageB.waitForFunction(() => (
      verificacoes?.['ESC-OTHER']?.['2026-05_BASIC']?.resultadoBonif === 'apta'
    ));

    await openSchool(pageA);
    await pageB.locator('#nav-dashboard').click();
    await expect(pageB.locator('#global-competence-select')).toHaveValue('2026-05');
    await Promise.all([waitRealtimeSubscribed(pageA), waitRealtimeSubscribed(pageB)]);
    const exportButton = pageB.getByRole('button', {
      name: 'Gerar relatório RADAR PDDE em formato Excel', exact: true
    });
    await expect(exportButton).toBeVisible();
    await pageB.evaluate(() => (
      window.RadarOperationalContextRefreshController.refresh('e2e-ready', { force: true })
    ));

    // Observe o evento já decodificado pelo SDK; Broadcast também pode usar
    // frames binários, portanto JSON.parse no WebSocket não é um observador válido.
    await pageB.evaluate(() => {
      window.__e2eOperationalInvalidations = 0;
      window.__e2eSchoolRecoveryReads = [];
      const data = window.RadarApplicationServices.data;
      const loadSchool = data.loadSchoolOperationalContext.bind(data);
      data.loadSchoolOperationalContext = async (...args) => {
        const result = await loadSchool(...args);
        window.__e2eSchoolRecoveryReads.push({
          stale: result.stale === true, aborted: result.aborted === true,
          fallback: result.fallback?.reason || null
        });
        return result;
      };
      window.RadarOperationalRealtimeInvalidationController.getChannel()
        .on('broadcast', { event: 'operational-change' }, () => {
          window.__e2eOperationalInvalidations += 1;
        });
    });
    const original = await currentExtCC(pageB);
    const changed = original === 'Sim' ? 'Não' : 'Sim';
    await expectVisibleExtCC(pageA, original);

    let captureRead;
    const capturedRead = new Promise(resolve => { captureRead = resolve; });
    const readReleased = new Promise(resolve => { releaseRead = resolve; });
    let heldRequest = null;
    let contextualReads = 0;
    let globalReads = 0;
    let reloads = 0;
    pageB.on('load', () => { reloads += 1; });
    pageB.on('request', request => {
      const pathname = new URL(request.url()).pathname;
      if (pathname === '/rest/v1/rpc/read_operational_context'
        || pathname === '/rest/v1/rpc/read_operational_context_json') globalReads += 1;
    });

    await pageB.route('**/rest/v1/rpc/read_school_operational_context', async route => {
      const request = route.request();
      if (request.method() !== 'POST') {
        await route.continue();
        return;
      }

      let body = {};
      try {
        body = request.postDataJSON() || {};
      } catch (_error) {
        body = {};
      }
      if (body.p_competence_id !== '2026-05' || body.p_school_id !== 'ESC-LOCAL') {
        await route.continue();
        return;
      }

      contextualReads += 1;
      if (heldRequest) {
        await route.continue();
        return;
      }
      heldRequest = request;
      // O Dashboard usa a mesma fatia escolar canônica do Prontuário. Retemos só a
      // entrega HTTP, depois de o Supabase já ter produzido o snapshot com a alteração.
      const response = await route.fetch();
      captureRead({ status: response.status(), body: await response.json() });
      await readReleased;
      // Após AbortSignal, a resposta retida não deve mais chegar ao navegador.
      if (!request.failure()) await route.fulfill({ response });
    });

    await extCCRow(pageA).getByRole('button', { name: changed, exact: true }).click();
    await pageA.evaluate(() => window.RadarApplicationServices.data.remoteExecutionTail);
    await expectVisibleExtCC(pageA, changed);
    const snapshot = await capturedRead;
    expect(snapshot.status).toBe(200);
    expect(snapshot.body?.competenceId).toBe('2026-05');
    expect(snapshot.body?.schoolId).toBe('ESC-LOCAL');
    expect(snapshot.body?.coverage?.complete).toBe(true);
    expect(Array.isArray(snapshot.body?.entities?.verifications)).toBe(true);
    expect(snapshot.body.entities.verifications.find(row => (
      row.school_id === 'ESC-LOCAL' && row.program_id === 'BASIC'
    ))?.bonification?.extCC).toBe(changed);
    await expect.poll(() => pageB.evaluate(() => window.__e2eOperationalInvalidations)).toBeGreaterThan(0);
    expect(await currentExtCC(pageB)).toBe(original);

    // Exportar grava administrativeLogs pelo AuditService real, sem abrir modal,
    // emitir outro Broadcast ou reconciliar verifications. Uma segunda bonificação
    // ou edição em modal poderia mascarar a perda da invalidação neste cenário.
    const auditCommitted = pageB.waitForResponse(response => (
      new URL(response.url()).pathname === '/rest/v1/administrative_logs'
      && response.request().method() === 'POST'
      && response.ok()
    ));
    const downloadPromise = pageB.waitForEvent('download');
    await exportButton.click();
    await auditCommitted;
    await expect.poll(() => heldRequest?.failure()?.errorText || '', {
      timeout: 5000,
      message: 'A gravação auditável não cancelou o request operacional em voo.'
    }).toMatch(/abort|cancel/i);
    releaseRead();

    const download = await downloadPromise;
    expect(await download.failure()).toBeNull();
    await pageB.evaluate(() => window.RadarApplicationServices.data.remoteExecutionTail);
    // A convergência deve ocorrer ANTES de qualquer navegação/foco que possa
    // oferecer um caminho alternativo de recuperação e esconder a regressão.
    await expect.poll(() => currentExtCC(pageB), {
      timeout: 10000,
      message: 'B perdeu a invalidação cujo refresh foi abortado pela própria gravação.'
    }).toBe(changed);
    // O execute auditável também invalida a cobertura escolar no DataService do
    // #410. Sem essa baseline segura, a recuperação deve usar o fallback global.
    expect(contextualReads).toBe(1);
    expect(globalReads).toBeGreaterThanOrEqual(1);
    const schoolRecoveryReads = await pageB.evaluate(() => window.__e2eSchoolRecoveryReads);
    expect(schoolRecoveryReads.some(read => read.aborted && read.stale)).toBe(true);
    expect(schoolRecoveryReads.some(read => read.fallback === 'MISSING_BASELINE_COVERAGE')).toBe(true);
    const evidencePath = testInfo.outputPath('aggregate-audit-abort-recovery.json');
    fs.writeFileSync(evidencePath, JSON.stringify({ contextualReads, globalReads, schoolRecoveryReads }, null, 2));
    await testInfo.attach('aggregate-audit-abort-recovery.json', { path: evidencePath, contentType: 'application/json' });
    expect(await pageB.evaluate(() => (
      window.RadarOperationalContextRefreshController.hasPendingRefresh()
    ))).toBe(false);

    await pageB.locator('#nav-escolas').click();
    await pageB.getByRole('row').filter({ hasText: 'Escola Local Autorizada' })
      .getByRole('link', { name: 'Ver Unidade', exact: true }).click();
    await expect(pageB).toHaveURL(/\/escolas\/ESC-LOCAL(?:[/?#]|$)/);
    await expect(pageB.getByRole('heading', {
      name: /Unidade Escolar: Escola Local Autorizada/
    })).toBeVisible();
    await expectVisibleExtCC(pageB, changed);
    expect(reloads).toBe(0);

    // A screenshot do próprio row é uma prova visual mais forte do que um
    // frame de página inteira capturado durante uma reconstrução assíncrona:
    // locator.screenshot() só conclui com o alvo visível e estável.
    await testInfo.attach('realtime-write-abort-extcc-row', {
      body: await extCCRow(pageB).screenshot(),
      contentType: 'image/png'
    });
    await testInfo.attach('realtime-write-abort-prontuario', {
      body: await pageB.screenshot(),
      contentType: 'image/png'
    });

    await extCCRow(pageA).getByRole('button', {
      name: original || changed, exact: true
    }).click();
    await pageA.evaluate(() => window.RadarApplicationServices.data.remoteExecutionTail);
    await expectVisibleExtCC(pageA, original);
  } finally {
    releaseRead();
    await contextA.close();
    await contextB.close();
  }
});


test('degradação Realtime fica visível, não bloqueia interação e desaparece após reconexão', async ({ page }) => {
  test.setTimeout(45000);

  await signInInstitutional(page);
  await openSchool(page);
  await waitRealtimeSubscribed(page);

  await page.evaluate(() => {
    window.dispatchEvent(new window.CustomEvent('radar:realtime-sync-status', {
      detail: { status: 'CHANNEL_ERROR', error: 'e2e-degraded' }
    }));
  });

  const status = page.locator('#radar-realtime-sync-status');
  await expect(status).toBeVisible();
  await expect(status).toContainText('Sincronização em tempo real temporariamente indisponível');
  await expect(status).toHaveAttribute('data-radar-realtime-status', 'channel_error');
  expect(await status.evaluate(element => getComputedStyle(element).pointerEvents)).toBe('none');

  const navDashboard = page.locator('#nav-dashboard');
  await expect(navDashboard).toBeVisible();
  await navDashboard.click();
  await expect(page.locator('#main-container')).toBeVisible();

  await page.evaluate(() => {
    window.dispatchEvent(new window.CustomEvent('radar:realtime-sync-status', {
      detail: { status: 'SUBSCRIBED', error: null }
    }));
  });

  await expect(status).toBeHidden();
  await expect(status).toHaveAttribute('data-radar-realtime-status', 'subscribed');
});

async function checkTimeoutRecovery(page, testInfo, changeTheme) {
  test.setTimeout(90000);
  await signInInstitutional(page);
  await openSchool(page);
  await waitRealtimeSubscribed(page);
  const original = await currentExtCC(page);
  await expectVisibleExtCC(page, original);
  let schoolAttempts = 0;
  const reads = [];
  let writes = 0;
  page.on('response', response => {
    if (response.request().method() !== 'POST') return;
    const rpc = new URL(response.url()).pathname.split('/').pop();
    if (rpc === 'read_school_operational_context'
      || rpc === 'read_operational_context'
      || rpc === 'read_operational_context_json') {
      reads.push([rpc, response.status()]);
    }
  });
  page.on('request', request => {
    if (request.url().includes('/rpc/save_verification_with_log')) writes += 1;
  });
  await page.route('**/rest/v1/rpc/read_school_operational_context', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    schoolAttempts += 1;
    if (schoolAttempts > 2) return route.continue();
    await route.fulfill({ status: 500, contentType: 'application/json',
      body: JSON.stringify({ code: '57014', message: 'Induced statement timeout for disposable E2E' }) });
  });
  await page.evaluate(() => window.RadarOperationalRealtimeInvalidationController
    .scheduleRefresh('realtime-school', { schoolId: 'ESC-LOCAL' }));

  const region = page.locator('#radar-refresh-status');
  const notice = region.locator('.radar-feedback--warning').filter({ hasText: 'desatualizados' });
  await expect(notice).toBeVisible({ timeout: 14000 });
  await expect(region).toHaveAttribute('role', 'status');
  await expect(notice).toContainText('antes de repetir');
  const failures = [['read_school_operational_context', 500], ['read_school_operational_context', 500]];
  expect(reads).toEqual(failures);
  const viewport = page.viewportSize();
  const layouts = [];
  // Trocar de tema gera uma gravação auditável. O DataService invalida
  // a cobertura escolar e deve restabelecê-la por uma leitura geral.
  if (changeTheme) await page.locator('#theme-toggle-btn').click();
  const theme = changeTheme ? 'escuro' : 'claro';
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('dark-theme'))).toBe(changeTheme);
  for (const size of [viewport, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    await expect(notice).toBeInViewport({ ratio: 0.99 });
    await expect(notice.getByRole('button', { name: 'Fechar mensagem' })).toBeVisible();
    const competence = await page.locator('#global-competence-select').boundingBox();
    const message = await notice.boundingBox();
    const content = await page.locator('#main-container').boundingBox();
    expect(competence.y + competence.height).toBeLessThanOrEqual(message.y);
    expect(message.y + message.height).toBeLessThanOrEqual(content.y + 1);
    layouts.push({ theme, viewport: size, competence, notice: message, content });
    await testInfo.attach('prontuario-timeout-' + size.width + '-' + theme + '.png', {
      body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png'
    });
  }
  await page.setViewportSize(viewport);
  await page.evaluate(() => document.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await expect.poll(() => page.evaluate(() => {
    const refresh = window.RadarOperationalContextRefreshController;
    return !refresh.hasPendingRefresh() && refresh.getLastFailureAt() === 0;
  }), { timeout: 42000 }).toBe(true);
  await expect(notice).toHaveCount(0);
  await expect(region).toBeHidden();
  await expectVisibleExtCC(page, original);
  expect(reads).toHaveLength(failures.length + 1);
  expect(reads.slice(0, failures.length)).toEqual(failures);
  const [recoveryRpc, recoveryStatus] = reads.at(-1);
  expect(recoveryStatus).toBe(200);
  if (changeTheme) {
    expect(['read_operational_context', 'read_operational_context_json']).toContain(recoveryRpc);
  } else {
    expect(recoveryRpc).toBe('read_school_operational_context');
  }
  expect(writes).toBe(0);
  fs.writeFileSync(testInfo.outputPath('aggregate-timeout-' + theme + '.json'), JSON.stringify({ layouts, reads, writes }));
}

test('dois timeouts no Prontuário exibem aviso até a leitura escolar se recuperar', async ({ page }, testInfo) => {
  await checkTimeoutRecovery(page, testInfo, false);
});

test('após dois timeouts e mudança de tema auditada, uma só leitura geral recupera a tela', async ({ page }, testInfo) => {
  await checkTimeoutRecovery(page, testInfo, true);
});
