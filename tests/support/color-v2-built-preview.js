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
        rootDir: projectRoot, outputDir: path.join(temporaryRoot, 'dist'), environment: { VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'feat/color-engine-v3-preview-20261210' }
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
  await expect(page).toHaveTitle(/Preview de cores/);
  await expect(page.locator('body')).toHaveClass(/radar-appearance-enabled/);
  // A promise read before the dynamic loader exists returns undefined. The
  // baseline must include every final stylesheet and font, not the first paint.
  await page.waitForFunction(() => typeof window.RadarProductExtensionsReady?.then === 'function');
  expect(await page.evaluate(() => window.RadarProductExtensionsReady)).toBe(true);
  await page.waitForFunction(() => {
    const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
    const own = links.filter(link => new URL(link.href).origin === location.origin);
    return own.some(link => link.href.endsWith('/global-visual-polish.css'))
      && own.some(link => link.href.endsWith('/painel-controlador-expressiva.css'))
      && own.every(link => link.sheet)
      && [...document.querySelectorAll('link[data-radar-nonblocking-style]')].every(link => link.rel === 'stylesheet' && link.sheet)
      && document.body.classList.contains('radar-expressiva-institucional');
  });
  await settleAppearance(page);
  expect(await page.evaluate(() => ({
    target: window.RADAR_PDDE_CONFIG.deploymentTarget,
    mode: window.RADAR_PDDE_CONFIG.dataMode,
    remote: window.RadarApplicationServices.data.repository.capabilities().remote,
    connected: window.RADAR_PDDE_CONFIG.supabase.connectionEnabled
  }))).toEqual({ target: 'preview', mode: 'local', remote: false, connected: false });
  expect(await page.evaluate(() => {
    const schools = window.captureRadarMemoryState().schools;
    return schools.length > 0 && schools.every(school => String(school.id).startsWith('demo-escola-'));
  })).toBe(true);
  return { errors, unexpectedRequests };
}

async function settleAppearance(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Dynamically installed CSS can start geometric transitions even after its
    // link has loaded, including the dashboard sidebar icon growing to 30px.
    const nextPaint = () => new Promise(resolve => requestAnimationFrame(resolve));
    await nextPaint();
    await nextPaint();
    const animations = document.getAnimations().filter(animation => {
      const effect = animation.effect;
      return animation.playState === 'running'
        && Number.isFinite(effect?.getComputedTiming().endTime)
        && effect.target?.closest?.('aside.sidebar, header.top-header, .cycle-b-dashboard-card');
    });
    await Promise.allSettled(animations.map(animation => animation.finished));
    await nextPaint();
  });
}

async function openDestination(page, id) {
  const target = page.locator('#' + id);
  if (!(await target.isVisible())) await page.locator('#mobile-menu-button').click();
  await target.click();
}

module.exports = { test, expect, openBuiltPreview, openDestination, settleAppearance };
