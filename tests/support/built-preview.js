'use strict';

const { test: base, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const projectRoot = path.resolve(__dirname, '../..');

// Real public artifact and its normal bootstrap. No institutional connection,
// injected school fixture, storage rewrite or browser runtime override.
const test = base.extend({
  previewArtifact: [async ({ browserName }, use) => {
    const [{ buildVercelArtifact }, { startRadarServer }] = await Promise.all([
      import(pathToFileURL(path.join(projectRoot, 'scripts/build-vercel.mjs')).href),
      import(pathToFileURL(path.join(projectRoot, 'scripts/serve-radar.mjs')).href)
    ]);
    const temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-vercel-build-appearance-'));
    let server;
    try {
      const artifact = await buildVercelArtifact({
        rootDir: projectRoot, outputDir: path.join(temporaryRoot, 'dist'), environment: { VERCEL_ENV: 'preview' }
      });
      server = await startRadarServer({ root: artifact.outputDir, port: 0, host: '127.0.0.1', log: false });
      await use({ origin: `http://127.0.0.1:${server.address().port}`, manifest: artifact.manifest, browserName });
    } finally {
      if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      await fs.rm(temporaryRoot, { recursive: true, force: true });
    }
  }, { scope: 'worker', timeout: 60_000 }]
});

async function openBuiltPreview(page, previewArtifact) {
  const errors = [];
  const unexpectedRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === previewArtifact.origin || ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
    unexpectedRequests.push(`${url.origin}${url.pathname}`);
    return route.abort('blockedbyclient');
  });
  await page.clock.setFixedTime(new Date('2026-12-08T12:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(previewArtifact.origin + '/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('complementary', { name: 'Ambiente de demonstração', exact: true })).toContainText('Prévia com dados fictícios');
  await page.evaluate(() => window.RadarProductExtensionsReady);
  await expect(page.locator('body')).toHaveClass(/radar-product-preview/);
  await expect(page.locator('body')).toHaveClass(/radar-appearance-enabled/);
  expect(await page.evaluate(() => ({
    target: window.RADAR_PDDE_CONFIG.deploymentTarget,
    mode: window.RADAR_PDDE_CONFIG.dataMode,
    remote: window.RadarApplicationServices.data.repository.capabilities().remote,
    connected: window.RADAR_PDDE_CONFIG.supabase.connectionEnabled
  }))).toEqual({ target: 'preview', mode: 'local', remote: false, connected: false });
  return { errors, unexpectedRequests };
}

async function openDestination(page, id) {
  const target = page.locator('#' + id);
  if (!(await target.isVisible())) await page.locator('#mobile-menu-button').click();
  await target.click();
}

module.exports = { test, expect, openBuiltPreview, openDestination };
