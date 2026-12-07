import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { chromium, expect } from '@playwright/test';
import puppeteer from 'puppeteer-core';
import { startFlow } from 'lighthouse';

// Exercises the browser interfaces shared by the opt-in A9 collector, using
// only a synthetic loopback page. No institutional database or session exists.
test('Puppeteer, Playwright CDP and Lighthouse share the same page and collect a flow', {
    timeout: 120_000
}, async (t) => {
    const executablePath = process.env.CHROME_PATH || chromium.executablePath();
    await fs.access(executablePath);
    const server = createServer((_request, response) => {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        response.end(`<!doctype html><html lang="pt-BR"><head>
          <meta charset="utf-8"><meta name="viewport" content="width=device-width">
          <title>Compatibilidade da auditoria</title></head><body><main>
          <h1>Consulta sintética</h1><button type="button" id="add">Adicionar linha</button>
          <p role="status" id="count">0 linhas</p></main><script>
          window.__radarAuditCompatibility = true;
          document.querySelector('#add').addEventListener('click', () => {
            document.querySelector('#count').textContent = '1 linha';
          });</script></body></html>`);
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/`;
    let puppet;
    let browser;
    let flow;
    try {
        puppet = await puppeteer.launch({
            executablePath,
            headless: true,
            defaultViewport: null,
            args: ['--no-sandbox', '--disable-dev-shm-usage']
        });
        browser = await chromium.connectOverCDP(puppet.wsEndpoint());
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const page = await context.newPage();
        await page.goto(url);

        let auditPage;
        for (const candidate of await puppet.pages()) {
            if (await candidate.evaluate(() => window.__radarAuditCompatibility === true)) {
                auditPage = candidate;
            }
        }
        assert.ok(auditPage, 'Puppeteer must find the page opened by Playwright');
        flow = await startFlow(auditPage, {
            name: 'Synthetic shared browser compatibility',
            flags: {
                formFactor: 'desktop',
                screenEmulation: { disabled: true },
                throttlingMethod: 'provided',
                disableStorageReset: true,
                logLevel: 'error'
            }
        });
        await flow.startTimespan({ name: 'Playwright action', onlyCategories: ['performance'] });
        await page.getByRole('button', { name: 'Adicionar linha' }).click();
        await expect(page.getByRole('status')).toHaveText('1 linha');
        assert.equal(await auditPage.$eval('#count', element => element.textContent), '1 linha');
        await flow.endTimespan();
        await flow.snapshot({ name: 'Shared page snapshot', onlyCategories: ['accessibility'] });
        const result = await flow.createFlowResult();
        assert.deepEqual(result.steps.map(step => step.lhr.gatherMode), ['timespan', 'snapshot']);
        for (const step of result.steps) assert.equal(step.lhr.runtimeError, undefined);
        assert.equal(typeof result.steps[1].lhr.categories.accessibility.score, 'number');
        assert.match(await flow.generateReport(), /<!doctype html>/i);

        const packages = ['@playwright/test', 'puppeteer-core', 'lighthouse'];
        const versions = Object.fromEntries(await Promise.all(packages.map(async name => [
            name,
            JSON.parse(await fs.readFile(new URL(`../../node_modules/${name}/package.json`, import.meta.url), 'utf8')).version
        ])));
        const evidence = {
            environment: 'synthetic-loopback-no-database',
            node: process.version,
            browser: browser.version(),
            versions,
            sharedPage: true,
            actionObservedByBothDrivers: true,
            modes: result.steps.map(step => step.lhr.gatherMode)
        };
        await fs.mkdir(new URL('../../artifacts/lighthouse/', import.meta.url), { recursive: true });
        await fs.writeFile(new URL('../../artifacts/lighthouse/browser-audit-compatibility.json', import.meta.url),
            `${JSON.stringify(evidence, null, 2)}\n`);
        t.diagnostic(JSON.stringify(evidence));
    } finally {
        flow?.dispose();
        await browser?.close().catch(() => {});
        await puppet?.close().catch(() => {});
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
    }
});
