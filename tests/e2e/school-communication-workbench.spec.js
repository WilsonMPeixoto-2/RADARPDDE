const { test: base, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '../..');
const test = base.extend({
  communicationPreview: [async ({ browserName }, use) => {
    const [{ buildVercelArtifact }, { startRadarServer }] = await Promise.all([
      import(pathToFileURL(path.join(projectRoot, 'scripts/build-vercel.mjs')).href),
      import(pathToFileURL(path.join(projectRoot, 'scripts/serve-radar.mjs')).href)
    ]);
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-vercel-build-communication-preview-'));
    let server;
    try {
      const artifact = await buildVercelArtifact({
        rootDir: projectRoot, outputDir: path.join(directory, 'dist'), environment: { VERCEL_ENV: 'preview' }
      });
      server = await startRadarServer({ root: artifact.outputDir, port: 0, host: '127.0.0.1', log: false });
      await use({ origin: `http://127.0.0.1:${server.address().port}`, browserName });
    } finally {
      if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      await fs.rm(directory, { recursive: true, force: true });
    }
  }, { scope: 'worker', timeout: 60_000 }]
});

async function openWallet(page) {
  const wallet = page.locator('#nav-escolas');
  if (!(await wallet.isVisible())) await page.locator('#mobile-menu-button').click();
  await wallet.click();
}

for (const layout of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 }
]) {
  test(`comunicação ${layout.name}: seleciona escolas, revisa solicitações e copia sem registrar envio`, async ({ page, context, communicationPreview }, testInfo) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: layout.width, height: layout.height });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: communicationPreview.origin });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === communicationPreview.origin
          || ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
      return route.abort('blockedbyclient');
    });
    await page.goto(communicationPreview.origin, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('complementary', { name: 'Ambiente de demonstração', exact: true })).toBeVisible();
    await openWallet(page);
    for (const suffix of ['01', '02', '03']) {
      await page.locator(`[data-school-workbench-select="demo-escola-${suffix}"]:visible`).check();
    }
    const before = await page.evaluate(() => {
      const state = window.captureRadarMemoryState();
      return JSON.stringify({ contacts: state.contacts, pendencies: state.pendencies, logs: state.logs });
    });
    await page.getByRole('button', { name: 'Preparar comunicações', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Preparar comunicações', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Pendências de todas as competências');
    const message = dialog.getByRole('textbox', { name: 'Mensagem para revisão', exact: true });
    await expect(message).toHaveValue(/Prezado\(a\) Diretor\(a\) de Escola Fictícia Horizonte/);
    await expect(message).toHaveValue(/Extrato/);
    const item = dialog.locator('[data-communication-item]').first();
    await item.uncheck();
    await expect(dialog.getByRole('button', { name: 'Copiar esta mensagem', exact: true })).toBeDisabled();
    await item.check();
    const original = await message.inputValue();
    await message.fill(`${original}\n\nComplemento fictício revisado pelo operador.`);
    await dialog.getByRole('button', { name: 'Copiar esta mensagem', exact: true }).click();
    await expect(dialog.getByRole('status')).toHaveText('Texto copiado. Nenhuma mensagem foi enviada e nenhum contato foi registrado.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Complemento fictício revisado pelo operador.');

    await dialog.locator('[data-communication-action="school"][data-school-id="demo-escola-02"]').click();
    await expect(dialog.getByRole('heading', { name: 'Escola Fictícia das Descobertas e da Aprendizagem Compartilhada', exact: true })).toBeVisible();
    await expect(dialog).toContainText('pendência aguarda reanálise');
    await expect(dialog.getByRole('button', { name: 'Copiar esta mensagem', exact: true })).toBeDisabled();
    await dialog.locator('[data-communication-action="school"][data-school-id="demo-escola-03"]').click();
    await expect(dialog).toContainText('Nenhuma solicitação devida nos registros disponíveis');

    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Baixar rodada em TXT', exact: true }).click();
    const download = await downloadPromise;
    const downloaded = await fs.readFile(await download.path(), 'utf8');
    expect(downloaded).toContain('Escola Fictícia Horizonte');
    expect(downloaded).toContain('Complemento fictício revisado pelo operador.');
    expect(downloaded).not.toContain('Escola Fictícia das Descobertas');
    expect(downloaded).not.toContain('Escola Fictícia Jardim das Letras');
    expect(downloaded).not.toContain('RADAR PDDE');

    await dialog.locator('[data-communication-action="school"][data-school-id="demo-escola-01"]').click();
    await expect(message).toHaveValue(/Complemento fictício revisado pelo operador/);
    await expect(dialog.getByRole('button', { name: 'Fechar', exact: true })).toBeInViewport();
    await expect(dialog.getByRole('button', { name: 'Copiar esta mensagem', exact: true })).toBeInViewport();
    const screenshot = testInfo.outputPath(`communication-${layout.name}.png`);
    await page.screenshot({ path: screenshot, animations: 'disabled' });
    await testInfo.attach(`communication-${layout.name}`, { path: screenshot, contentType: 'image/png' });
    await dialog.getByRole('button', { name: 'Fechar', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Preparar comunicações', exact: true })).toBeFocused();
    const after = await page.evaluate(() => {
      const state = window.captureRadarMemoryState();
      return JSON.stringify({ contacts: state.contacts, pendencies: state.pendencies, logs: state.logs });
    });
    expect(after).toBe(before);
  });
}
