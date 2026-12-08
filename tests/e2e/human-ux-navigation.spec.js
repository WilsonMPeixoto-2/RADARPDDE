const { test, expect } = require('@playwright/test');

async function seedNavigationJourney(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.RadarNavigationContext
    && window.RadarCycleBCarteira && window.__radarGlobalSearchController
    && window.RadarCompetenceContext?.isInitialized?.());
  return page.evaluate(() => {
    if (window.RADAR_PDDE_RUNTIME_INPUT?.dataMode !== 'local') throw new Error('Fixture exige modo local isolado.');
    switchProfile('controlador');
    RadarCompetenceContext.select('2026-05', { source: 'human-ux-navigation-test' });
    const selected = escolas.filter(school => school.programasIds?.includes('BASIC')
      && isCompetenceInScope(school.competenciaInicial, '2026-05')).slice(0, 3);
    if (selected.length !== 3) throw new Error('Fixture precisa de três escolas.');
    escolas = [
      { ...selected[1], denominação: 'Escola Sintética Lote Aurora Um' },
      { ...selected[0], denominação: 'Escola Sintética Lote Aurora Dois' },
      { ...selected[2], denominação: 'Escola Sintética Fora do Lote' }
    ];
    activeEscolaFilters = { ...DEFAULT_ESCOLA_FILTERS };
    escolaSearchQuery = '';
    rebuildOperationalIndexes();
    persist();
    switchView('escolas');
    return escolas.map(school => ({ id: school.id, name: school.denominação }));
  });
}

test('busca no RADAR preserva a busca da lista ao fechar, abrir outro destino e voltar', async ({ page }) => {
  const schools = await seedNavigationJourney(page);
  const localSearch = page.getByLabel('Filtrar escolas desta lista', { exact: true });
  await localSearch.fill('Lote Aurora');
  const globalSearch = page.locator('#global-search');
  await expect(globalSearch).toHaveValue('');
  await globalSearch.fill('Inventário');
  await expect(page.locator('#global-search-results')).toBeVisible();
  await globalSearch.press('Escape');
  await expect(localSearch).toHaveValue('Lote Aurora');
  await expect(page.locator('.school-work-table tbody tr[data-school-id]')).toHaveCount(2);

  await globalSearch.fill('Escola Sintética Fora do Lote');
  await page.locator('#global-search-results').getByRole('option').filter({ hasText: schools[2].name }).click();
  await expect(page.locator('.prontuario-school-header')).toContainText(schools[2].name);
  await page.getByRole('button', { name: 'Voltar para Carteira', exact: true }).click();
  await expect(localSearch).toHaveValue('Lote Aurora');
  await expect(page.locator('.school-work-table tbody tr[data-school-id]')).toHaveCount(2);
});

test('Próxima desta lista conserva a ordem do resultado, termina no recorte e restaura a Carteira', async ({ page }) => {
  const schools = await seedNavigationJourney(page);
  await page.getByLabel('Filtrar escolas desta lista', { exact: true }).fill('Lote Aurora');
  const first = page.locator(`.school-work-table tr[data-school-id="${schools[0].id}"]`);
  await first.getByRole('link', { name: 'Ver Unidade', exact: true }).click();
  await expect(page.locator('.prontuario-school-header')).toContainText(schools[0].name);
  await expect(page.locator('.prontuario-school-header')).toContainText('1 de 2');
  await page.getByRole('button', { name: /Ir para a próxima escola desta lista/ }).click();
  await expect(page.locator('.prontuario-school-header')).toContainText(schools[1].name);
  await expect(page.locator('.prontuario-school-header')).toContainText('2 de 2');
  await expect(page.locator('.prontuario-next-school')).toBeDisabled();
  await expect(page.locator('.prontuario-next-school')).toContainText('Última desta lista');
  await page.getByRole('button', { name: 'Voltar para Carteira', exact: true }).click();
  await expect(page.getByLabel('Filtrar escolas desta lista', { exact: true })).toHaveValue('Lote Aurora');
  await expect(page.locator('.school-work-table tbody tr[data-school-id]')).toHaveCount(2);

  await page.getByLabel('Filtrar escolas desta lista', { exact: true }).fill('Aurora Um');
  await first.getByRole('link', { name: 'Ver Unidade', exact: true }).click();
  await expect(page.locator('.prontuario-school-header')).toContainText('1 de 1');
  await expect(page.locator('.prontuario-next-school')).toBeDisabled();
});

test('Painel apresenta recorte como informação e oferece limpeza explícita', async ({ page }) => {
  await seedNavigationJourney(page);
  await page.locator('#nav-dashboard').click();
  await page.locator('[data-cycle-b-filter="aguardando"]').click();
  await expect(page.locator('[data-dashboard-filter-label]')).toHaveText('Aguardando reanálise');
  await expect(page.locator('.cycle-b-result-filter-status select')).toHaveCount(0);
  await page.getByRole('button', { name: 'Limpar recorte', exact: true }).click();
  await expect(page.locator('[data-dashboard-filter-label]')).toHaveText('Todas as escolas do recorte');
  await expect(page.getByRole('button', { name: 'Limpar recorte', exact: true })).toBeHidden();
});
