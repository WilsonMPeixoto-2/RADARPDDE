const { test: base, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '../..');

// Exercita o artefato público otimizado e seu próprio bootstrap. Não há fixture
// injetada no navegador, override de runtime nem configuração herdada do runner.
const test = base.extend({
  previewArtifact: [async ({ browserName }, use) => {
    const [{ buildVercelArtifact }, { startRadarServer }] = await Promise.all([
      import(pathToFileURL(path.join(projectRoot, 'scripts/build-vercel.mjs')).href),
      import(pathToFileURL(path.join(projectRoot, 'scripts/serve-radar.mjs')).href)
    ]);
    const temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-vercel-build-human-ux-'));
    let server;
    try {
      const artifact = await buildVercelArtifact({
        rootDir: projectRoot,
        outputDir: path.join(temporaryRoot, 'dist'),
        environment: { VERCEL_ENV: 'preview' }
      });
      server = await startRadarServer({ root: artifact.outputDir, port: 0, host: '127.0.0.1', log: false });
      await use({
        origin: `http://127.0.0.1:${server.address().port}`,
        manifest: artifact.manifest,
        browserName
      });
    } finally {
      if (server) await new Promise((resolve, reject) => {
        server.close(error => { if (error) reject(error); else resolve(); });
      });
      await fs.rm(temporaryRoot, { recursive: true, force: true });
    }
  }, { scope: 'worker', timeout: 60_000 }]
});

async function openMenuDestination(page, destination) {
  const nav = page.locator(`#${destination}`);
  if (!(await nav.isVisible())) await page.locator('#mobile-menu-button').click();
  await nav.click();
}

async function chooseTheme(page, dark) {
  const current = await page.locator('body').evaluate(element => element.classList.contains('dark-theme'));
  if (current !== dark) await page.locator('#theme-toggle-btn').click();
  await expect(page.locator('#theme-toggle-btn')).toHaveAttribute(
    'aria-label', dark ? 'Mudar para tema claro' : 'Mudar para tema escuro'
  );
}

async function attachScreen(page, testInfo, name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.querySelector('main.content-area')?.scrollTo(0, 0);
    window.scrollTo(0, 0);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.mouse.move(0, 0);
  const geometry = await page.evaluate(() => {
    const measure = selector => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        top: rect.top, left: rect.left, width: rect.width, height: rect.height,
        position: style.position, visibility: style.visibility, display: style.display,
        overflowY: style.overflowY, opacity: style.opacity
      };
    };
    return {
      viewport: { width: innerWidth, height: innerHeight },
      scroll: { x: scrollX, y: scrollY },
      bodyClass: document.body.className,
      sidebar: measure('aside.sidebar'),
      header: measure('header.top-header'),
      content: measure('main.content-area'),
      heading: measure('#main-container h1'),
      viewTransitionInFlight: window.__radarViewTransitionsController?.isTransitionInFlight?.() || false
    };
  });
  await testInfo.attach(`${name}-geometry`, {
    body: JSON.stringify(geometry, null, 2), contentType: 'application/json'
  });
  // toBeVisible sozinho também aprova conteúdo abaixo da primeira tela.
  await expect(page.locator('header.top-header')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#main-container h1')).toBeInViewport();
  if (geometry.viewport.width <= 900) expect(geometry.sidebar.position).toBe('fixed');
  const screenshotPath = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: false, animations: 'disabled' });
  await testInfo.attach(name, { path: screenshotPath, contentType: 'image/png' });
}

for (const layout of [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, schoolSelector: '.school-work-table tbody tr[data-school-id]' },
  { name: 'mobile', viewport: { width: 390, height: 844 }, schoolSelector: '.cycle-b-wallet-mobile-card' }
]) {
  test(`preview real ${layout.name}: primeira carga, Carteira, localizador e persistência em dois temas`, async ({ page, previewArtifact }, testInfo) => {
    test.setTimeout(90_000);
    await page.setViewportSize(layout.viewport);
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.clock.setFixedTime(new Date('2026-12-08T12:00:00Z'));
    const pageErrors = [];
    const unexpectedRemoteRequests = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    // Fontes públicas pertencem ao artefato; qualquer outro destino remoto é
    // bloqueado e faz o teste falhar, antes de poder alcançar dados externos.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === previewArtifact.origin
          || ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
      unexpectedRemoteRequests.push(`${url.origin}${url.pathname}`);
      return route.abort('blockedbyclient');
    });

    await page.goto(`${previewArtifact.origin}/`, { waitUntil: 'domcontentloaded' });
    const banner = page.getByRole('complementary', { name: 'Ambiente de demonstração', exact: true });
    await expect(banner).toContainText('Prévia com dados fictícios');
    await expect(banner).toContainText('alterações ficam neste navegador');
    await expect(page.getByRole('heading', { name: 'Painel do Controlador', exact: true })).toBeVisible();
    await expect(page.locator('#global-competence-select')).toHaveValue('2026-11');
    await page.evaluate(() => window.RadarProductExtensionsReady);
    const runtime = await page.evaluate(() => ({
      deploymentTarget: window.RADAR_PDDE_CONFIG.deploymentTarget,
      environment: window.RADAR_PDDE_CONFIG.environment,
      dataMode: window.RADAR_PDDE_CONFIG.dataMode,
      activeRepository: window.RADAR_PDDE_CONFIG.activeRepository,
      remote: window.RadarApplicationServices.data.repository.capabilities().remote,
      connectionEnabled: window.RADAR_PDDE_CONFIG.supabase.connectionEnabled,
      schoolIds: window.captureRadarMemoryState().schools.map(school => school.id)
    }));
    expect(runtime).toEqual({
      deploymentTarget: 'preview', environment: 'preview', dataMode: 'local', activeRepository: 'local',
      remote: false, connectionEnabled: false,
      schoolIds: Array.from({ length: 8 }, (_, index) => `demo-escola-${String(index + 1).padStart(2, '0')}`)
    });
    const manifestResponse = await page.request.get(`${previewArtifact.origin}/radar-build-manifest.json`);
    expect(manifestResponse.ok()).toBe(true);
    expect(await manifestResponse.json()).toEqual(previewArtifact.manifest);
    expect(previewArtifact.manifest).toMatchObject({
      vercelEnvironment: 'preview', runtimeEnvironment: 'preview', dataMode: 'local',
      supabaseRepositoryEnabled: false, productionActivationApproved: false
    });
    await testInfo.attach('preview-build-runtime', {
      body: JSON.stringify({ manifest: previewArtifact.manifest, runtime, browserName: previewArtifact.browserName, viewport: layout.viewport }, null, 2),
      contentType: 'application/json'
    });

    const allSchools = page.locator('[data-cycle-b-filter="all"] .stat-value');
    await expect(allSchools).toHaveText('8 Escolas');
    await page.getByRole('button', { name: '10ª R.A.', exact: true }).click();
    await expect(allSchools).toHaveText('2 Escolas');
    await expect(page.locator('#main-container')).toContainText('Escola Fictícia Horizonte');
    await page.getByRole('button', { name: 'Todas da CRE', exact: true }).click();
    await expect(allSchools).toHaveText('8 Escolas');

    for (const theme of [{ name: 'claro', dark: false }, { name: 'escuro', dark: true }]) {
      await chooseTheme(page, theme.dark);
      await openMenuDestination(page, 'nav-dashboard');
      await expect(page.getByRole('heading', { name: 'Painel do Controlador', exact: true })).toBeVisible();
      await expect(allSchools).toHaveText('8 Escolas');
      await attachScreen(page, testInfo, `preview-${layout.name}-${theme.name}-painel`);

      await openMenuDestination(page, 'nav-escolas');
      await expect(page).toHaveURL(/\/carteira$/);
      await expect(page.getByRole('heading', { name: 'Resultado da carteira', exact: true })).toBeVisible();
      const schools = page.locator(layout.schoolSelector);
      await expect(schools).toHaveCount(8);
      await attachScreen(page, testInfo, `preview-${layout.name}-${theme.name}-carteira`);
      await schools.filter({ hasText: 'Escola Fictícia Horizonte' }).getByRole('link', { name: 'Ver Unidade', exact: true }).click();
      await expect(page).toHaveURL(/\/escolas\/demo-escola-01$/);
      await expect(page.locator('.prontuario-school-header h1')).toHaveText('Escola Fictícia Horizonte');
      // Regressão observada no deployment: display:contents legado desmontava
      // a barra e empilhava seis abas em uma coluna alta no desktop.
      const tabGeometry = await page.locator('.prontuario-tablist').evaluate(element => {
        const tabs = Array.from(element.querySelectorAll('[role="tab"]'));
        return {
          width: element.getBoundingClientRect().width,
          rows: new Set(tabs.map(tab => Math.round(tab.getBoundingClientRect().top))).size,
          height: element.getBoundingClientRect().height
        };
      });
      expect(tabGeometry.width).toBeGreaterThan(250);
      expect(tabGeometry.rows).toBeLessThanOrEqual(layout.name === 'desktop' ? 2 : 3);
      expect(tabGeometry.height).toBeLessThan(layout.name === 'desktop' ? 120 : 200);
      await expect(page.locator('#global-competence-select')).toHaveValue('2026-11');
      const query = page.getByRole('searchbox', { name: 'Localizar documento ou despesa neste mês', exact: true });
      await expect(query).toBeVisible();
      await expect(page.locator('#prontuario-document-scope')).toHaveText('Nesta escola · Novembro/2026');
      await attachScreen(page, testInfo, `preview-${layout.name}-${theme.name}-prontuario`);
      await query.fill('DEMO-1001');
      const result = page.locator('#prontuario-document-results').getByRole('button');
      await expect(result).toHaveCount(1);
      await expect(result).toContainText('PDDE Básico');
      await expect(result).toContainText('2.450,00');
      await query.press('ArrowDown');
      await expect(result).toBeFocused();
      await page.keyboard.press('Enter');
      const invoice = page.locator('#prontuario-verif-rows [data-invoice-id="demo-nota-1001"]');
      await expect(invoice).toBeFocused();
      await expect(invoice).toHaveClass(/prontuario-record-target/);
      await page.getByRole('button', { name: 'Voltar ao localizador', exact: true }).click();
      await expect(query).toBeFocused();
      await expect(query).toHaveValue('DEMO-1001');
    }

    // Uma edição feita pela interface deve sobreviver ao bootstrap seguinte;
    // conferir somente a mesma seed após reload não detectaria uma sobrescrita.
    const director = `Direção fictícia revisada — ${layout.name}`;
    await page.getByRole('button', { name: 'Editar cadastro da escola', exact: true }).click();
    const form = page.locator('#modal-escola-edit');
    await form.getByLabel('Diretor(a) Geral', { exact: true }).fill(director);
    await form.getByLabel('Telefone da Unidade', { exact: true }).fill('0000000000');
    await form.getByRole('button', { name: 'Salvar Alterações', exact: true }).click();
    // O modal canônico fecha com opacidade zero, sem sair do layout. Verificar
    // também o bloqueio de interação e a retirada da árvore acessível.
    await expect(form).not.toHaveClass(/\bshow\b/);
    await expect(form).toHaveAttribute('aria-hidden', 'true');
    await expect(form).toHaveAttribute('inert', '');
    await expect(form).toHaveCSS('opacity', '0');
    await expect(form).toHaveCSS('pointer-events', 'none');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(banner).toContainText('Prévia com dados fictícios');
    await expect(page).toHaveURL(/\/escolas\/demo-escola-01$/);
    await expect(page.locator('.prontuario-school-header h1')).toHaveText('Escola Fictícia Horizonte');
    await expect(page.locator('#global-competence-select')).toHaveValue('2026-11');
    await expect(page.locator('body')).toHaveClass(/dark-theme/);
    await page.getByRole('button', { name: 'Editar cadastro da escola', exact: true }).click();
    await expect(form.getByLabel('Diretor(a) Geral', { exact: true })).toHaveValue(director);
    await expect(form.getByLabel('Telefone da Unidade', { exact: true })).toHaveValue('0000000000');
    await form.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await openMenuDestination(page, 'nav-escolas');
    await expect(page.locator(layout.schoolSelector)).toHaveCount(8);
    expect(unexpectedRemoteRequests).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
}
