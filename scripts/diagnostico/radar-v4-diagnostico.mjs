// Executar na raiz do checkout do RADAR com Node 24.
// node /caminho/radar-v4-diagnostico.mjs --help
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const ref = '551fdef903e5e0617cc1b81987d6b9fe92771227';
const branch = 'feat/color-engine-v4-preview-20261210';
const repo = process.cwd();
const fromRepo = createRequire(path.join(repo, 'package.json'));
const flags = ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND,EXCLUDE 127.0.0.1', '--disable-gpu', '--disable-dev-shm-usage'];
const engineScripts = [
  'src/domain/radar-color-v2.js', 'src/domain/radar-color-v4-composition.js',
  'src/integration/radar-color-v3-stable.js', 'src/integration/radar-color-v2-layer.js',
  'src/integration/radar-color-v2-panel.js'
];
const stylesheet = 'src/styles/radar-color-v2-panel.css';
const seed = '/src/integration/human-ux-preview-demo.js';
const save = (file, value) => fs.writeFile(file, JSON.stringify(value, null, 2));
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function once(source, target, replacement) {
  const pieces = source.split(target);
  assert.equal(pieces.length, 2, 'Esperava uma ocorrência de ' + target);
  return pieces.join(replacement);
}

export function makeControl(html, app) {
  assert.ok(html.includes(seed) && app.includes('RadarHumanUxPreviewDemo'), 'Demonstração ausente');
  for (const asset of engineScripts) html = once(html, '<script defer src="/' + asset + '"></script>', '');
  html = once(html, '<link rel="stylesheet" href="/' + stylesheet + '">', '');
  const call = /window\.RadarAppearance\?\.install\(\{\s*enabled\s*:\s*(?:true|!0)\s*\}\)/g;
  assert.equal([...app.matchAll(call)].length, 1, 'Instalação ausente ou ambígua');
  return { html, app: app.replace(call, 'true') };
}

function median(values) {
  assert.ok(values.length && values.every(Number.isFinite), 'Série de medições incompleta');
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export async function inspect(page, url, active) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.title.includes('Preview de cores')
    && window.RadarProductExtensionsReady?.then && document.querySelector('.cycle-b-dashboard-card'));
  assert.equal(await page.evaluate(() => window.RadarProductExtensionsReady), true);
  await page.waitForFunction(() => [...document.querySelectorAll('link[data-radar-nonblocking-style]')].every(x => x.rel === 'stylesheet' && x.sheet));
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const state = await page.evaluate(() => {
    const cfg = window.RADAR_PDDE_CONFIG;
    const state = window.captureRadarMemoryState();
    return {
      mode: [cfg.deploymentTarget, cfg.dataMode, cfg.supabase.connectionEnabled, window.RadarApplicationServices.data.repository.capabilities().remote],
      active: [document.body.classList.contains('radar-appearance-enabled'), Boolean(document.querySelector('#radar-appearance-trigger')),
        Boolean(window.RadarColorV2Layer?.getCoverage()?.stable), Boolean(window.RadarAppearance?.getTheme()?.coverage?.composition)],
      fixture: state
    };
  });
  assert.deepEqual(state.mode, ['preview', 'local', false, false]);
  assert.deepEqual(state.active, Array(4).fill(active));
  assert.ok(Object.values(state.fixture).every(value => value !== undefined && value !== null));
  assert.equal(state.fixture.schools.length, 8);
  assert.ok(state.fixture.schools.every(school => school.id.startsWith('demo-escola-')));
  return digest(state.fixture);
}

export async function collectLoad({ cli, chrome, url, active, prefix, config }) {
  const file = prefix + '.json';
  const chromeFlags = '--headless --no-sandbox --disable-gpu --disable-dev-shm-usage --no-proxy-server';
  await exec(process.execPath, [cli, url, '--quiet', '--locale=pt-BR', '--no-enable-error-reporting',
    '--chrome-flags=' + chromeFlags, '--blocked-url-patterns=https://*', ...config.profiles.desktop.args,
    '--only-categories=' + config.categories.join(','), '--output=json', '--output-path=' + file, '--save-assets'],
    { env: { ...process.env, CHROME_PATH: chrome }, timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
  const report = JSON.parse(await fs.readFile(file));
  assert.ok(!report.runtimeError, JSON.stringify(report.runtimeError));
  assert.equal(new URL(report.finalDisplayedUrl || report.finalUrl).origin, new URL(url).origin);
  const requests = report.audits['network-requests'].details.items.map(item => new URL(item.url, url).pathname);
  assert.ok(requests.includes(seed), 'A medição deve carregar a demonstração');
  for (const asset of [...engineScripts, stylesheet]) assert.equal(requests.includes('/' + asset), active, asset);
  const metrics = Object.fromEntries(['first-contentful-paint', 'largest-contentful-paint', 'speed-index', 'total-blocking-time', 'cumulative-layout-shift']
    .map(id => [id, report.audits[id].numericValue]));
  metrics.performance = report.categories.performance.score * 100;
  assert.ok(Object.values(metrics).every(Number.isFinite));
  const top = {};
  for (const [id, column] of [['unused-javascript', 'wastedBytes'], ['unused-css-rules', 'wastedBytes'], ['bootup-time', 'total'], ['long-tasks', 'duration']]) {
    const items = report.audits[id]?.details?.items || [];
    top[id] = items.filter(x => Number.isFinite(x[column])).sort((a, b) => b[column] - a[column]).slice(0, 4)
      .map(x => ({ resource: x.url || x.source || '(não atribuída)', [column]: Math.round(x[column]) }));
  }
  return { metrics, top, browser: report.environment.hostUserAgent, lighthouse: report.lighthouseVersion, benchmarkIndex: report.environment.benchmarkIndex };
}

export async function collectGestures(browser, page, out, mode = 'filmstrip') {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const counters = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const durations = (before, after) => Object.fromEntries(['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','LayoutCount','RecalcStyleCount'].map(name => {
    assert.ok(Number.isFinite(after[name]) && Number.isFinite(before[name]), name);
    return [name, Math.round((after[name] - before[name]) * (name.endsWith('Duration') ? 1000 : 1))];
  }));
  console.log('Modo dos gestos', mode);
  await page.locator('#radar-appearance-trigger').click();
  const panel = page.locator('#radar-appearance-panel');
  const slider = panel.getByRole('slider');
  const categories = ['devtools.timeline', 'blink.user_timing', 'latencyInfo', 'input', 'cc', 'benchmark', 'disabled-by-default-devtools.timeline.frame'];
  if (mode === 'filmstrip') categories.push('disabled-by-default-devtools.screenshot');
  if (mode !== 'sem-trace') await browser.startTracing(page, { path: path.join(out, 'gestos.trace.json'), screenshots: mode === 'filmstrip', categories });
  try {
    await page.evaluate(() => {
      const stats = { clicks: [], updates: [], drags: [], frames: [], inputs: [], selections: [] };
      window.__radarPerf = stats;
      let composition = 'faithful';
      document.addEventListener('click', event => {
        const node = event.target.closest?.('[data-appearance-setting]');
        if (node?.dataset.appearanceSetting === 'composition') composition = node.dataset.appearanceValue;
        if (node?.dataset.appearanceSetting === 'accent') stats.selections.push({ start: event.timeStamp, accent: node.dataset.appearanceValue, composition });
      }, true);
      const events = new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (e.name === 'click' && e.target?.closest('[data-appearance-setting="accent"]')) {
            stats.clicks.push({ start: e.startTime, duration: e.duration, interactionId: e.interactionId,
              accent: e.target.closest('[data-appearance-setting="accent"]').dataset.appearanceValue });
          }
        }
      });
      events.observe({ type: 'event', buffered: true, durationThreshold: 16 });
      const stamp = (label, detail) => { performance.mark(label); return { time: performance.now(), ...detail }; };
      document.addEventListener('radar:appearance-changed', () => stats.updates.push(stamp('radar-aplicou', {
        composition, accent: document.body.dataset.radarAccent, temperature: document.body.dataset.radarTemperature
      })));
      const control = document.querySelector('#radar-appearance-temperature');
      control.addEventListener('input', e => stats.inputs.push({ time: e.timeStamp, value: control.value }));
      control.addEventListener('pointerdown', e => stats.drags.push({ start: e.timeStamp, composition }));
      document.addEventListener('pointerup', e => { const drag = stats.drags.at(-1); if (drag && drag.end == null) drag.end = e.timeStamp; });
      function frame(t) { stats.frames.push(t); requestAnimationFrame(frame); }
      requestAnimationFrame(frame);
    });
    const idle = await page.evaluate(() => new Promise(resolve => {
      const frames = [];
      function sample(t) { frames.push(t); if (frames.length < 45) requestAnimationFrame(sample); else resolve(frames.slice(1).map((value, i) => value - frames[i])); }
      requestAnimationFrame(sample);
    }));
    console.log('Cadência em repouso', JSON.stringify({ mode, medianMs: median(idle), maxMs: Math.max(...idle) }));
    for (const composition of ['faithful', 'integrated', 'expressive']) {
      const choice = panel.locator('[data-appearance-setting="composition"][data-appearance-value="' + composition + '"]');
      await choice.click();
      assert.equal(await choice.getAttribute('aria-pressed'), 'true');
      const beforeClicks = await counters();
      for (const accent of ['orchid', 'deep', 'original', 'orchid', 'deep', 'original']) {
        await panel.locator('[data-appearance-setting="accent"][data-appearance-value="' + accent + '"]').click();
        await page.waitForFunction(expected => document.body.dataset.radarAccent === expected, accent);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
      }
      const afterClicks = await counters();
      await slider.scrollIntoViewIfNeeded();
      const box = await slider.boundingBox();
      assert.ok(box && box.width > 40);
      const y = box.y + box.height / 2;
      const beforeDrags = await counters();
      for (const [start, end] of [[.5, .9], [.9, .1], [.1, .75]]) {
        await page.mouse.move(box.x + box.width * start, y);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * end, y, { steps: 30 });
        await page.waitForFunction(positive => {
          const value = Number(document.body.dataset.radarTemperature);
          return positive ? value > 30 : value < -30;
        }, end > .5);
        await page.mouse.up();
      }
      console.log('Custos do navegador', JSON.stringify({ mode, composition, clicks: durations(beforeClicks, afterClicks), drags: durations(beforeDrags, await counters()) }));
    }
    // Dar oportunidade de entrega às entradas de Event Timing já finalizadas.
    await page.waitForTimeout(300);
    const stats = await page.evaluate(() => window.__radarPerf);
    assert.equal(stats.drags.length, 9);
    assert.equal(stats.selections.length, 18);
    assert.ok(stats.inputs.length && stats.updates.length);
    for (const drag of stats.drags) {
      assert.ok(Number.isFinite(drag.end) && drag.end > drag.start);
      const gaps = stats.frames.slice(1).map((t, i) => t > drag.start && stats.frames[i] < drag.end ? t - stats.frames[i] : null).filter(Number.isFinite);
      assert.ok(gaps.length, 'Arrasto sem amostra de quadros');
      drag.frameGapMaxMs = Math.max(...gaps);
      drag.frameGapMedianMs = median(gaps);
    }
    for (const selection of stats.selections) {
      const timing = stats.clicks.find(e => e.start === selection.start && e.accent === selection.accent);
      const index = stats.selections.indexOf(selection);
      const next = stats.selections[index + 1]?.start ?? Infinity;
      const update = stats.updates.find(e => e.time >= selection.start && e.time < next && e.accent === selection.accent && e.composition === selection.composition);
      assert.ok(update, 'Seleção de paleta sem confirmação de aplicação');
      selection.appliedMs = update.time - selection.start;
      selection.eventTimingMs = timing?.duration ?? null;
    }
    console.log('Seleções medidas', JSON.stringify(stats.selections));
    console.log('Arrastos medidos', JSON.stringify(stats.drags));
    await save(path.join(out, 'gestos.json'), stats);
  } finally { if (mode !== 'sem-trace') await browser.stopTracing(); await cdp.detach(); }
}

async function main() {
  assert.equal((await exec('git', ['rev-parse', 'HEAD'], { cwd: repo })).stdout.trim(), ref, 'Usar o SHA da auditoria');
  assert.equal((await exec('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: repo })).stdout.trim(), '', 'Arquivos rastreados devem corresponder ao commit');
  const { chromium } = fromRepo('playwright');
  const config = fromRepo('./lighthouserc.cjs');
  const { buildVercelArtifact } = await import(pathToFileURL(path.join(repo, 'scripts/build-vercel.mjs')));
  const { startRadarServer } = await import(pathToFileURL(path.join(repo, 'scripts/serve-radar.mjs')));
  const lighthouseRoot = path.join(repo, 'node_modules', 'lighthouse');
  const { bin } = JSON.parse(await fs.readFile(path.join(lighthouseRoot, 'package.json')));
  const cli = path.resolve(lighthouseRoot, typeof bin === 'string' ? bin : bin.lighthouse);
  const chrome = chromium.executablePath();
  await fs.access(chrome);
  const out = await fs.mkdtemp(path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'radar-v4-relatorio-'));
  if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT, 'evidence=' + out + '\n');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-vercel-build-comparacao-'));
  const servers = [], urls = {}, rows = [], hashes = {};
  let browser;
  console.log('Evidências:', out);
  try {
    const on = path.join(tmp, 'dist'), off = path.join(tmp, 'controle');
    await buildVercelArtifact({ rootDir: repo, outputDir: on, environment: { VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: branch } });
    await fs.cp(on, off, { recursive: true });
    const control = makeControl(await fs.readFile(path.join(on, 'index.html'), 'utf8'), await fs.readFile(path.join(on, 'app.js'), 'utf8'));
    await fs.writeFile(path.join(off, 'index.html'), control.html);
    await fs.writeFile(path.join(off, 'app.js'), control.app);
    browser = await chromium.launch({ executablePath: chrome, args: flags });
    for (const [arm, root] of [['off', off], ['on', on]]) {
      const server = await startRadarServer({ root, host: '127.0.0.1', port: 0, log: false });
      servers.push(server);
      urls[arm] = 'http://127.0.0.1:' + server.address().port + '/';
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
      hashes[arm] = await inspect(page, urls[arm], arm === 'on');
      await page.close();
    }
    assert.equal(hashes.off, hashes.on, 'Dados operacionais diferentes nos dois braços');
    const browserVersion = browser.version();
    console.log('Ambiente', JSON.stringify({ ref, browserVersion, node: process.version, escolas: 8, hashes }));
    if (process.argv.includes('--verificar-gestos')) {
      for (const mode of ['sem-trace', 'trace-sem-imagens']) {
        const subdir = path.join(out, mode);
        await fs.mkdir(subdir);
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
        page.setDefaultTimeout(30000);
        assert.equal(await inspect(page, urls.on, true), hashes.on);
        await collectGestures(browser, page, subdir, mode);
        await page.close();
      }
      return;
    }
    await browser.close(); browser = null;
    for (let pair = 1; pair <= 4; pair++) {
      for (const arm of pair % 2 ? ['off', 'on'] : ['on', 'off']) {
        const result = await collectLoad({ cli, chrome, url: urls[arm], active: arm === 'on', prefix: path.join(out, pair + '-' + arm), config });
        rows.push({ pair, arm, ...result });
        await save(path.join(out, 'amostras.json'), rows);
        console.log('Amostra', JSON.stringify({ pair, arm, ...result }));
      }
    }
    assert.equal(new Set(rows.map(x => x.browser)).size, 1);
    const summary = {};
    for (const name of Object.keys(rows[0].metrics)) {
      const series = arm => rows.filter(r => r.arm === arm).map(r => r.metrics[name]);
      const onSeries = series('on'), offSeries = series('off');
      const deltas = onSeries.map((x, i) => x - offSeries[i]);
      summary[name] = { off: median(offSeries), on: median(onSeries), medianPairedDelta: median(deltas), minPairedDelta: Math.min(...deltas), maxPairedDelta: Math.max(...deltas), deltas };
    }
    console.log('Comparação por par', JSON.stringify(summary));
    await save(path.join(out, 'resumo.json'), { ref, browserVersion, lighthouseVersion: rows[0].lighthouse, hashes, summary, officialBudgets: config.profiles.desktop });
    browser = await chromium.launch({ executablePath: chrome, args: flags });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    assert.equal(await inspect(page, urls.on, true), hashes.on);
    await collectGestures(browser, page, out);
    const { traceEvents } = JSON.parse(await fs.readFile(path.join(out, 'gestos.trace.json')));
    const frames = traceEvents.filter(e => e.name === 'Screenshot').length;
    const calls = traceEvents.filter(e => e.name === 'FunctionCall' && e.dur && e.args?.data?.url?.startsWith(urls.on))
      .sort((a, b) => b.dur - a.dur).slice(0, 6).map(e => ({ ms: e.dur / 1000, script: new URL(e.args.data.url).pathname,
        fn: e.args.data.functionName, line: e.args.data.lineNumber }));
    console.log('Trace dos gestos', JSON.stringify({ imagens: frames, chamadasMaisLongas: calls }));
    console.log('Concluído.', out);
  } finally {
    if (browser) await browser.close();
    for (const server of servers) await new Promise(resolve => server.close(resolve));
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv.includes('--help')) {
    console.log('Diagnóstico local do RADAR V4 no commit ' + ref + '. Na raiz do checkout, com Node 24, dependências do lockfile (npm ci) e Chromium do Playwright instalados, rode node /caminho/radar-v4-diagnostico.mjs. Gera relatórios e traces em diretório temporário indicado na saída. Quatro pares alternados de navegação fria, perfil desktop e fontes externas bloqueadas. Os deltas medem o custo de toda a funcionalidade V4, incluindo seus recursos. No teste dos gestos, Event Timing agrupa até a próxima apresentação e omite interações abaixo do limiar do navegador. Intervalos de requestAnimationFrame são indicadores de cadência. A sequência de imagens no trace serve à revisão de piscadas.');
  } else { await main(); }
}
