const { test: base, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '../..');
const test = base.extend({
    preview: [async ({ browserName }, use) => {
        const [{ buildVercelArtifact }, { startRadarServer }] = await Promise.all([
            import(pathToFileURL(path.join(projectRoot, 'scripts/build-vercel.mjs')).href),
            import(pathToFileURL(path.join(projectRoot, 'scripts/serve-radar.mjs')).href)
        ]);
        const temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-vercel-build-workbench-'));
        let server;
        try {
            const artifact = await buildVercelArtifact({ rootDir: projectRoot, outputDir: path.join(temporaryRoot, 'dist'),
                environment: { VERCEL_ENV: 'preview' } });
            server = await startRadarServer({ root: artifact.outputDir, port: 0, host: '127.0.0.1', log: false });
            await use({ origin: `http://127.0.0.1:${server.address().port}`, browserName });
        } finally {
            if (server) await new Promise(resolve => server.close(resolve));
            await fs.rm(temporaryRoot, { recursive: true, force: true });
        }
    }, { scope: 'worker', timeout: 60_000 }]
});

async function openWallet(page) {
    const destination = page.locator('#nav-escolas');
    if (!(await destination.isVisible())) await page.locator('#mobile-menu-button').click();
    await destination.click();
    await expect(page.getByRole('region', { name: 'Trabalho com escolas selecionadas' })).toBeVisible();
}

async function expectCentered(dialog, viewport) {
    await expect.poll(async () => {
        const box = await dialog.boundingBox();
        return box ? Math.max(Math.abs(box.x + box.width / 2 - viewport.width / 2),
            Math.abs(box.y + box.height / 2 - viewport.height / 2)) : Number.POSITIVE_INFINITY;
    }).toBeLessThanOrEqual(2);
}

for (const layout of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    test(`mesa de escolas ${layout.name}: compara programas, abre prontuário e retoma recorte salvo`, async ({ page, preview }, testInfo) => {
        test.setTimeout(90_000);
        await page.setViewportSize({ width: layout.width, height: layout.height });
        await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
        await page.clock.setFixedTime(new Date('2026-12-08T12:00:00Z'));
        const pageErrors = [];
        const remote = [];
        page.on('pageerror', error => pageErrors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin === preview.origin || ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue();
            remote.push(url.origin); return route.abort('blockedbyclient');
        });
        await page.goto(preview.origin);
        await expect(page.locator('#human-ux-preview-banner')).toContainText('dados fictícios');
        await page.evaluate(() => window.RadarProductExtensionsReady);
        await openWallet(page);
        const compareButton = page.getByRole('button', { name: 'Comparar escolas', exact: true });
        await expect(compareButton).toBeDisabled();
        await page.locator('[data-school-workbench-select="demo-escola-01"]').check();
        await page.locator('[data-school-workbench-select="demo-escola-02"]').check();
        await compareButton.click();
        const comparison = page.getByRole('dialog', { name: 'Comparar escolas', exact: true });
        await expect(comparison).toBeVisible();
        await expectCentered(comparison, layout);
        await expect(comparison).toContainText('3.016,75');
        await expect(comparison).toContainText('780,50');
        await expect(comparison).toContainText('Valores de despesas cadastradas não comprovam pagamento');
        await comparison.getByRole('combobox', { name: 'Comparar programa', exact: true }).selectOption('BASIC');
        await expectCentered(comparison, layout);
        await expect(comparison).toContainText('2.450,00');
        await expect(comparison.getByRole('row', { name: /Documentos fiscais/ })).toContainText('Incorreto');
        await expect(comparison.getByRole('row', { name: /Documentos fiscais/ })).toContainText('1 aguardando reanálise');
        await page.screenshot({ path: testInfo.outputPath(`comparison-${layout.name}-light.png`), animations: 'disabled' });
        await testInfo.attach(`comparison-${layout.name}-light`, { path: testInfo.outputPath(`comparison-${layout.name}-light.png`), contentType: 'image/png' });
        await comparison.getByRole('button', { name: 'Abrir escola', exact: true }).first().click();
        await expect(page.locator('.prontuario-school-header h1')).toHaveText('Escola Fictícia Horizonte');
        await expect(page.locator('#global-competence-select')).toHaveValue('2026-11');
        await openWallet(page);
        await expect(page.locator('[data-school-workbench-select="demo-escola-01"]')).toBeChecked();
        await page.getByRole('button', { name: 'Limpar seleção', exact: true }).click();
        await page.getByRole('textbox', { name: 'Filtrar escolas desta lista', exact: true }).fill('Horizonte');
        await page.getByLabel('Providência atual', { exact: true }).selectOption('aberta');
        await page.locator('#school-workbench summary').click();
        await page.getByRole('button', { name: 'Salvar recorte atual', exact: true }).click();
        const saveDialog = page.getByRole('dialog', { name: 'Salvar este recorte', exact: true });
        await expectCentered(saveDialog, layout);
        await saveDialog.getByLabel('Nome do recorte').fill('Conferência Horizonte');
        await saveDialog.getByRole('button', { name: 'Salvar recorte', exact: true }).click();
        await page.getByRole('button', { name: 'Renomear recorte Conferência Horizonte', exact: true }).click();
        const renameDialog = page.getByRole('dialog', { name: 'Renomear recorte', exact: true });
        await renameDialog.getByLabel('Nome do recorte').fill('Conferência de novembro');
        await renameDialog.getByRole('button', { name: 'Salvar nome', exact: true }).click();
        await page.getByRole('button', { name: 'Limpar filtros', exact: true }).click();
        await page.reload();
        await expect(page.locator('#school-workbench')).toBeVisible();
        await page.locator('#school-workbench summary').click();
        await page.getByRole('button', { name: /^Conferência de novembro/ }).click();
        await expect(page.getByRole('textbox', { name: 'Filtrar escolas desta lista', exact: true })).toHaveValue('Horizonte');
        await expect(page.getByLabel('Providência atual', { exact: true })).toHaveValue('aberta');
        await expect(page.locator('[data-school-workbench-select]')).toHaveCount(1);
        const stored = await page.evaluate(() => JSON.parse(localStorage.getItem(window.RadarSchoolWorkbench.STORAGE_KEY)));
        expect(stored.items).toHaveLength(1);
        expect(Object.keys(stored.items[0]).sort()).toEqual(['competence', 'id', 'name', 'selection']);
        await page.locator('#theme-toggle-btn').click();
        await expect(page.locator('body')).toHaveClass(/dark-theme/);
        await page.getByRole('button', { name: 'Limpar filtros', exact: true }).click();
        await page.locator('[data-school-workbench-select="demo-escola-01"]').check();
        await page.locator('[data-school-workbench-select="demo-escola-03"]').check();
        await compareButton.click();
        await comparison.getByRole('combobox', { name: 'Comparar programa', exact: true }).selectOption('CONECTADA');
        await expect(comparison).toContainText('Programa não vinculado');
        await page.screenshot({ path: testInfo.outputPath(`comparison-${layout.name}-dark.png`), animations: 'disabled' });
        await testInfo.attach(`comparison-${layout.name}-dark`, { path: testInfo.outputPath(`comparison-${layout.name}-dark.png`), contentType: 'image/png' });
        await comparison.getByRole('button', { name: 'Fechar', exact: true }).click();
        const presets = page.locator('#school-workbench .school-workbench-presets');
        if (!(await presets.evaluate(node => node.open))) await presets.locator('summary').click();
        await page.getByRole('button', { name: 'Excluir recorte Conferência de novembro', exact: true }).click();
        await expect(page.getByRole('button', { name: /^Conferência de novembro/ })).toHaveCount(0);
        expect(pageErrors).toEqual([]);
        expect(remote).toEqual([]);
    });
}
