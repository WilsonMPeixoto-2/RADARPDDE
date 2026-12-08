const { test, expect } = require('@playwright/test');
const { selectFixtureCompetence } = require('../support/e2e-competence');

async function openLocatorFixture(page) {
  await page.goto('/');
  await page.evaluate(() => window.RadarProductExtensionsReady);
  await selectFixtureCompetence(page, '2026-08');
  return page.evaluate(() => {
    switchProfile('controlador');
    const school = escolas.find(item => item.programasIds.includes('BASIC')
      && isCompetenceInScope(item.competenciaInicial, '2026-08'));
    school.programasIds = ['BASIC', 'CONECTADA'];
    verificacoes[school.id] = verificacoes[school.id] || {};
    verificacoes[school.id]['2026-08_BASIC'] = { bonificacao: {}, analise: {}, resultadoBonif: '' };
    verificacoes[school.id]['2026-08_CONECTADA'] = { bonificacao: {}, analise: {}, resultadoBonif: '' };
    notasRegistradas = notasRegistradas.filter(item => item.escolaId !== school.id);
    notasRegistradas.push(
      { id: 'LOCATOR-NF-A', escolaId: school.id, compKey: '2026-08_BASIC', tipo: 'consumo',
        numero: '155', desc: 'Materiais para oficina de leitura', valor: 150,
        analiseDocumentoFiscal: 'Não analisado', dataRegistro: '2026-08-05T12:00:00Z' },
      { id: 'LOCATOR-NF-B', escolaId: school.id, compKey: '2026-08_CONECTADA', tipo: 'servico',
        numero: '155', desc: 'Manutenção da rede escolar', valor: 250,
        analiseDocumentoFiscal: 'Não analisado', dataRegistro: '2026-08-06T12:00:00Z' },
      { id: 'LOCATOR-OTHER-MONTH', escolaId: school.id, compKey: '2026-07_BASIC', tipo: 'consumo',
        numero: '999', desc: 'Material de outro mês', valor: 350,
        analiseDocumentoFiscal: 'Não analisado', dataRegistro: '2026-07-06T12:00:00Z' }
    );
    activeProntuarioCompetencia = '2026-08';
    rebuildOperationalIndexes();
    switchView('prontuario', school.id);
    return { schoolId: school.id };
  });
}

test('localiza a despesa pelo contexto correto sem filtrar documentos nem alterar totais', async ({ page }) => {
  const { schoolId } = await openLocatorFixture(page);
  const query = page.getByRole('searchbox', { name: 'Localizar documento ou despesa neste mês', exact: true });
  await expect(page.locator('#prontuario-document-scope')).toHaveText('Nesta escola · Agosto/2026');
  const rows = page.locator('#prontuario-verif-rows > tr');
  const count = await rows.count();
  const results = page.locator('#prontuario-document-results');
  await query.fill('155');
  await expect(results.getByRole('button')).toHaveCount(2);
  await expect(results).toContainText('PDDE Básico');
  await expect(results).toContainText('Educação Conectada');
  await expect(results).toContainText('R$ 150,00');
  await expect(results).toContainText('R$ 250,00');
  await query.fill('manutencao rede');
  await expect(results.getByRole('button')).toHaveCount(1);
  await query.press('ArrowDown');
  await expect(results.getByRole('button')).toBeFocused();
  await page.keyboard.press('Enter');
  const invoice = page.locator('#prontuario-verif-rows [data-invoice-id="LOCATOR-NF-B"]');
  await expect(invoice).toBeFocused();
  await expect(invoice).toHaveClass(/prontuario-record-target/);
  await expect(rows).toHaveCount(count);
  await page.getByRole('button', { name: 'Voltar ao localizador', exact: true }).click();
  await expect(query).toBeFocused();
  await expect(query).toHaveValue('manutencao rede');
  await page.evaluate(id => renderProntuario(id), schoolId);
  await expect(query).toHaveValue('manutencao rede');
  await expect(query).toBeFocused();
  await expect(results.getByRole('button')).toHaveCount(1);
  await query.press('Enter');
  await expect(invoice).toBeFocused();
  await expect(invoice).toHaveClass(/prontuario-record-target/);
  await page.getByRole('button', { name: 'Voltar ao localizador', exact: true }).click();
  await expect(query).toBeFocused();
  await query.fill('999');
  await expect(results.getByRole('button')).toHaveCount(0);
  await expect(page.locator('#prontuario-document-count')).toContainText('Nenhum resultado neste mês');
  await query.press('Escape');
  await expect(query).toHaveValue('');
  await expect(results).toBeHidden();
  await expect(rows).toHaveCount(count);
});

test('salta ao programa e a documento regular mantendo a competência da escola', async ({ page }) => {
  await openLocatorFixture(page);
  const locator = page.locator('[data-document-locator]');
  await locator.getByRole('combobox', { name: 'Programa de destino' }).selectOption('CONECTADA');
  await locator.getByRole('button', { name: 'Ir', exact: true }).click();
  await expect(page.locator('#prontuario-verif-rows [data-program-header="CONECTADA"]')).toBeFocused();
  await page.getByRole('button', { name: 'Voltar ao localizador', exact: true }).click();
  const query = locator.getByRole('searchbox');
  await query.fill('Extrato Conta Corrente');
  await expect(page.locator('#prontuario-document-results button')).toHaveCount(2);
  await page.locator('#prontuario-document-results button').first().click();
  await expect(page.locator('#prontuario-verif-rows [data-program-id="BASIC"][data-document-key="extCC"]')).toBeFocused();
  expect(await page.evaluate(() => activeProntuarioCompetencia)).toBe('2026-08');
});
