const { test, expect, openBuiltPreview, openDestination } = require('../support/built-preview');

const walletPairs = [
  { name: 'Título principal', selector: '#main-container h1' },
  { name: 'Título dos filtros', selector: '.school-filter-header h2' },
  { name: 'Explicação dos filtros', selector: '.school-filter-header p' },
  { name: 'Rótulo da busca', selector: 'label[for="escola-search-input"]' },
  { name: 'Texto da busca', selector: '#escola-search-input' },
  { name: 'Placeholder da busca', selector: '#escola-search-input', pseudo: '::placeholder' },
  { name: 'Competência ativa', selector: '#global-competence-select' },
  { name: 'Navegação ativa', selector: '#nav-escolas' },
  { name: 'Navegação inativa', selector: '#nav-dashboard' },
  { name: 'Seções do menu', selector: 'aside.sidebar .nav-label' },
  { name: 'Cabeçalhos da tabela', selector: '.school-work-table th', all: true, textOnly: true },
  { name: 'Nomes e contexto escolar', selector: '.school-work-table tbody tr:first-child strong', all: true },
  { name: 'Abrir unidade', selector: '.school-work-table .school-action-view' },
  { name: 'Providência atual', selector: '.school-work-table .badge', all: true }
];

const appearancePairs = [
  { name: 'Título de Aparência', selector: '#radar-appearance-title' },
  { name: 'Explicação de Aparência', selector: '#radar-appearance-description' },
  { name: 'Escolhas selecionadas e disponíveis', selector: '#radar-appearance-panel .radar-appearance-option', all: true },
  { name: 'Exemplo de título', selector: '.radar-appearance-sample h3' },
  { name: 'Exemplo de apoio', selector: '.radar-appearance-sample > p:not(.radar-appearance-eyebrow)' },
  { name: 'Estados semânticos', selector: '.radar-appearance-sample-badges > span', all: true },
  { name: 'Preferência salva', selector: '[data-appearance-save-state]' },
  { name: 'Rótulos das tonalidades', selector: '.radar-appearance-palette .radar-appearance-option', all: true }
];

// Measures the computed CSS used by real DOM controls, not the generator's
// tokens. Composites alpha and ancestor opacity against the actual stack.
// A gradient on a sampled element is reported, never silently treated as solid.
async function measuredPairs(page, samples) {
  return page.evaluate(requests => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const parse = value => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const bytes = context.getImageData(0, 0, 1, 1).data;
      return [bytes[0] / 255, bytes[1] / 255, bytes[2] / 255, bytes[3] / 255];
    };
    const over = (front, back, alpha = front[3]) => [0, 1, 2].map(index => front[index] * alpha + back[index] * (1 - alpha)).concat(1);
    const luminance = color => color.slice(0, 3).map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
      .reduce((value, channel, index) => value + channel * [0.2126, 0.7152, 0.0722][index], 0);
    const ratio = (first, second) => (Math.max(luminance(first), luminance(second)) + 0.05) / (Math.min(luminance(first), luminance(second)) + 0.05);
    const display = color => '#' + color.slice(0, 3).map(channel => Math.round(channel * 255).toString(16).padStart(2, '0')).join('');
    const results = [];
    for (const request of requests) {
      const matches = [...document.querySelectorAll(request.selector)].filter(node => node.getClientRects().length
        && getComputedStyle(node).visibility !== 'hidden' && (!request.textOnly || node.textContent.trim()));
      const chosen = request.all ? matches : matches.slice(0, 1);
      if (!chosen.length) {
        results.push({ name: request.name, selector: request.selector, error: 'Controle ausente ou invisível.' });
        continue;
      }
      for (const node of chosen) {
        const chain = [];
        for (let current = node; current; current = current.parentElement) chain.unshift(current);
        let background = [1, 1, 1, 1];
        const layers = [];
        const gradients = [];
        for (const ancestor of chain) {
          const style = getComputedStyle(ancestor);
          if (style.backgroundImage !== 'none') gradients.push({ element: ancestor.id || ancestor.className || ancestor.tagName, image: style.backgroundImage });
          layers.push({ back: background, opacity: Number(style.opacity) });
          background = over(parse(style.backgroundColor), background);
        }
        const style = getComputedStyle(node, request.pseudo || null);
        let foreground = over(parse(style.webkitTextFillColor || style.color), background);
        if (request.kind === 'outline') foreground = over(parse(style.outlineColor), layers.at(-1).back);
        if (request.kind === 'border') foreground = over(parse(style.borderTopColor), background);
        if (request.kind === 'outline') background = layers.at(-1).back;
        for (let index = layers.length - 1; index >= 0; index -= 1) {
          if (layers[index].opacity < 1) {
            foreground = over(foreground, layers[index].back, layers[index].opacity);
            background = over(background, layers[index].back, layers[index].opacity);
          }
        }
        results.push({
          name: request.name, selector: request.selector, text: (node.textContent || node.value || '').trim().slice(0, 75),
          foreground: display(foreground), background: display(background), ratio: ratio(foreground, background),
          minimum: request.minimum || 4.5, gradients,
          ...(request.kind === 'outline' ? { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth } : {})
        });
      }
    }
    return results;
  }, samples);
}

function assertPairs(pairs, label) {
  for (const pair of pairs) {
    expect(pair.error, `${label} / ${pair.name}`).toBeUndefined();
    expect(pair.gradients, `${label} / ${pair.name}: fundo precisa ser medido explicitamente`).toEqual([]);
    expect(pair.ratio, `${label} / ${pair.name}: ${pair.foreground} sobre ${pair.background}, ${pair.text}`).toBeGreaterThanOrEqual(pair.minimum);
  }
}

async function settleTheme(page) {
  await expect(page.locator('body')).not.toHaveClass(/radar-theme-changing/);
}

const purplePresets = ['Roxo RADAR', 'Lavanda', 'Lilás', 'Violeta intenso', 'Ametista', 'Roxo profundo'];

async function configureAppearance(page, { mode, tone, preset }) {
  await page.getByRole('button', { name: 'Personalizar aparência', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Aparência', exact: true });
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: mode === 'dark' ? 'Escuro' : 'Claro', exact: true }).click();
  await panel.getByRole('button', { name: { neutral: 'Neutro', cool: 'Frio', warm: 'Acolhedor' }[tone], exact: true }).click();
  await panel.getByRole('button', { name: preset, exact: true }).click();
  await settleTheme(page);
  return panel;
}

test('aparência preview: 36 combinações de tonalidades institucionais mantêm contraste no DOM da Carteira e do painel', async ({ page, previewArtifact }, testInfo) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  const diagnostics = await openBuiltPreview(page, previewArtifact);
  await openDestination(page, 'nav-escolas');
  await expect(page.locator('.school-work-table tbody tr[data-school-id]')).toHaveCount(8);
  await page.locator('[data-school-workbench-select="demo-escola-01"]').check();
  await expect(page.locator('.school-work-table tr[data-school-id="demo-escola-01"]')).toHaveClass(/school-workbench-selected/);
  const combinations = [];
  for (const mode of ['light', 'dark']) for (const tone of ['neutral', 'cool', 'warm']) for (const preset of purplePresets) combinations.push({ mode, tone, preset });
  const report = [];
  for (const combination of combinations) {
    const label = Object.values(combination).join(' / ');
    const panel = await configureAppearance(page, combination);
    const panelPairs = await measuredPairs(page, appearancePairs);
    assertPairs(panelPairs, label);
    await panel.getByRole('button', { name: 'Fechar aparência', exact: true }).click();
    await expect(panel).toBeHidden();
    await expect(page.getByRole('button', { name: 'Personalizar aparência', exact: true })).toBeFocused();
    const pairs = await measuredPairs(page, walletPairs);
    assertPairs(pairs, label);
    const primaryAction = page.locator('.school-work-table .school-action-view').first();
    await primaryAction.hover();
    const hoverPairs = await measuredPairs(page, [{ name: 'Abrir unidade ao apontar', selector: '.school-work-table .school-action-view' }]);
    assertPairs(hoverPairs, label);
    // Keyboard focus rather than a scripted outline: move out and back by Tab.
    const search = page.locator('#escola-search-input');
    await search.click();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(search).toBeFocused();
    expect(await search.evaluate(node => node.matches(':focus-visible'))).toBe(true);
    const focusPairs = await measuredPairs(page, [
      { name: 'Foco do campo de busca', selector: '#escola-search-input', kind: 'outline', minimum: 3 },
      { name: 'Contorno do campo de busca', selector: '#escola-search-input', kind: 'border', minimum: 3 }
    ]);
    assertPairs(focusPairs, label);
    expect(focusPairs[0].outlineStyle).not.toBe('none');
    expect(parseFloat(focusPairs[0].outlineWidth)).toBeGreaterThanOrEqual(2);
    report.push({ combination, panelPairs, walletPairs: pairs, hoverPairs, focusPairs });
  }
  await testInfo.attach('contraste-renderizado-36-combinacoes', { body: JSON.stringify(report, null, 2), contentType: 'application/json' });
  expect(diagnostics.errors).toEqual([]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
});

test('aparência preview: preferências persistem, controles modificam a leitura e Escape restaura foco e scroll', async ({ page, previewArtifact }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const diagnostics = await openBuiltPreview(page, previewArtifact);
  await openDestination(page, 'nav-escolas');
  const cell = page.locator('.school-work-table tbody tr:first-child td').first();
  const heading = page.locator('#main-container h1');
  const before = { padding: parseFloat(await cell.evaluate(node => getComputedStyle(node).paddingTop)), font: parseFloat(await heading.evaluate(node => getComputedStyle(node).fontSize)) };
  const overflow = await page.locator('body').evaluate(node => node.style.overflow);
  const panel = await configureAppearance(page, { mode: 'dark', tone: 'warm', preset: 'Ametista' });
  await panel.getByRole('button', { name: 'Compacto', exact: true }).click();
  await panel.getByRole('button', { name: 'Ampliado', exact: true }).click();
  await settleTheme(page);
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(page.getByRole('button', { name: 'Personalizar aparência', exact: true })).toBeFocused();
  // Native dialog.close() restores focus before its queued `close` event runs.
  // Wait for the handler that restores scroll, preserving the exact prior value.
  await expect.poll(() => page.locator('body').evaluate(node => node.style.overflow)).toBe(overflow);
  expect(parseFloat(await cell.evaluate(node => getComputedStyle(node).paddingTop))).toBeLessThan(before.padding);
  expect(parseFloat(await heading.evaluate(node => getComputedStyle(node).fontSize))).toBeGreaterThan(before.font);
  const background = await page.locator('body').evaluate(node => getComputedStyle(node).backgroundColor);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('body')).toHaveAttribute('data-radar-tone', 'warm');
  await expect(page.locator('body')).toHaveAttribute('data-radar-density', 'compact');
  await expect(page.locator('body')).toHaveAttribute('data-radar-text-size', 'large');
  await expect(page.locator('body')).toHaveClass(/dark-theme/);
  await expect(page.locator('body')).toHaveCSS('background-color', background);
  await page.locator('#theme-toggle-btn').click();
  await expect(page.locator('body')).not.toHaveClass(/dark-theme/);
  await settleTheme(page);
  expect(await page.locator('body').evaluate(node => getComputedStyle(node).backgroundColor)).not.toBe(background);
  await page.getByRole('button', { name: 'Personalizar aparência', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Ametista', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('button', { name: 'Claro', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('button', { name: 'Compacto', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await testInfo.attach('aparencia-personalizada', { body: await page.screenshot({ fullPage: false, animations: 'disabled' }), contentType: 'image/png' });
  await panel.getByRole('button', { name: 'Restaurar aparência padrão', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Roxo RADAR', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('button', { name: 'Confortável', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('button', { name: 'Padrão', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(diagnostics.errors).toEqual([]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
});

test('aparência preview mobile: painel cabe na tela, permite rolagem própria e fecha sem perder o controle de origem', async ({ page, previewArtifact }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const diagnostics = await openBuiltPreview(page, previewArtifact);
  const trigger = page.getByRole('button', { name: 'Personalizar aparência', exact: true });
  await expect(trigger).toBeInViewport();
  await trigger.click();
  const panel = page.getByRole('dialog', { name: 'Aparência', exact: true });
  await expect(panel).toBeVisible();
  const geometry = await panel.evaluate(node => {
    const rect = node.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: innerWidth, height: innerHeight, scrollWidth: node.scrollWidth, clientWidth: node.clientWidth };
  });
  expect(geometry.left).toBeGreaterThanOrEqual(0);
  expect(geometry.right).toBeLessThanOrEqual(geometry.width);
  expect(geometry.top).toBeGreaterThanOrEqual(0);
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.height);
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth);
  await panel.getByRole('button', { name: 'Restaurar aparência padrão', exact: true }).scrollIntoViewIfNeeded();
  await expect(panel.getByRole('button', { name: 'Restaurar aparência padrão', exact: true })).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toBeInViewport();
  await testInfo.attach('aparencia-mobile-retorno', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
  expect(diagnostics.errors).toEqual([]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
});

test('aparência preview: foco no menu e no Painel e competência ativa do Prontuário mantêm contraste', async ({ page, previewArtifact }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const diagnostics = await openBuiltPreview(page, previewArtifact);
  const report = [];
  for (const combination of [
    { mode: 'light', tone: 'neutral', preset: 'Roxo RADAR' },
    { mode: 'dark', tone: 'neutral', preset: 'Roxo RADAR' },
    { mode: 'light', tone: 'neutral', preset: 'Roxo profundo' },
    { mode: 'dark', tone: 'warm', preset: 'Lavanda' }
  ]) {
    const panel = await configureAppearance(page, combination);
    await panel.getByRole('button', { name: 'Fechar aparência', exact: true }).click();
    const navigation = page.locator('#nav-dashboard');
    await navigation.click();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(navigation).toBeFocused();
    expect(await navigation.evaluate(node => node.matches(':focus-visible'))).toBe(true);
    const navigationPairs = await measuredPairs(page, [{ name: 'Foco da navegação sobre barra escura', selector: '#nav-dashboard', kind: 'outline', minimum: 3 }]);
    assertPairs(navigationPairs, JSON.stringify(combination));
    expect(navigationPairs[0].outlineStyle).not.toBe('none');
    expect(parseFloat(navigationPairs[0].outlineWidth)).toBeGreaterThanOrEqual(2);
    const indicator = page.locator('[data-cycle-b-filter="all"]');
    await indicator.click();
    await expect(indicator).toHaveAttribute('aria-pressed', 'true');
    // The indicator rerenders its result after selection. Focus the resulting
    // real control, then leave and return by the native keyboard tab order.
    await indicator.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(indicator).toBeFocused();
    expect(await indicator.evaluate(node => node.matches(':focus-visible'))).toBe(true);
    const indicatorPairs = await measuredPairs(page, [
      { name: 'Foco do indicador selecionado', selector: '[data-cycle-b-filter="all"]', kind: 'outline', minimum: 3 },
      { name: 'Rótulo do indicador selecionado', selector: '[data-cycle-b-filter="all"] .stat-label' },
      { name: 'Valor do indicador selecionado', selector: '[data-cycle-b-filter="all"] .stat-value' },
      { name: 'Apoio do indicador selecionado', selector: '[data-cycle-b-filter="all"] .cycle-b-card-detail' }
    ]);
    assertPairs(indicatorPairs, JSON.stringify(combination));
    expect(indicatorPairs[0].outlineStyle).not.toBe('none');
    expect(parseFloat(indicatorPairs[0].outlineWidth)).toBeGreaterThanOrEqual(2);
    await openDestination(page, 'nav-escolas');
    const school = page.locator('.school-work-table tr[data-school-id="demo-escola-01"]');
    await school.getByRole('link', { name: 'Ver Unidade', exact: true }).click();
    await expect(page.locator('.prontuario-school-header h1')).toHaveText('Escola Fictícia Horizonte');
    const activeMonth = page.locator('#tab-verificacoes .comp-sub-tab.active');
    await expect(activeMonth).toBeVisible();
    await expect(activeMonth.locator('.comp-pendency-count')).toBeVisible();
    const monthPairs = await measuredPairs(page, [
      { name: 'Aba ativa do Prontuário', selector: '.prontuario-flowbar .prontuario-tablist .tab-button.active' },
      { name: 'Borda da aba ativa', selector: '.prontuario-flowbar .prontuario-tablist .tab-button.active', kind: 'border', minimum: 3 },
      { name: 'Competência ativa do Prontuário', selector: '#tab-verificacoes .comp-sub-tab.active' },
      { name: 'Nome do mês ativo', selector: '#tab-verificacoes .comp-sub-tab.active > span:nth-child(2)' },
      { name: 'Pendências do mês ativo', selector: '#tab-verificacoes .comp-sub-tab.active .comp-pendency-count' }
    ]);
    assertPairs(monthPairs, JSON.stringify(combination));
    report.push({ combination, navigationPairs, indicatorPairs, monthPairs });
    await openDestination(page, 'nav-dashboard');
  }
  await testInfo.attach('contraste-foco-menu-painel-e-mes-ativo', { body: JSON.stringify(report, null, 2), contentType: 'application/json' });
  expect(diagnostics.errors).toEqual([]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
});


test('aparência preview: versão antiga de cor livre é normalizada e o painel oferece somente a paleta institucional', async ({ page, previewArtifact }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const diagnostics = await openBuiltPreview(page, previewArtifact);
  await page.evaluate(() => localStorage.setItem('radar_pdde_appearance_v1', JSON.stringify({
    accent: '#176d9b', tone: 'warm', density: 'compact', textSize: 'large'
  })));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('body')).toHaveAttribute('data-radar-tone', 'warm');
  await expect(page.locator('body')).toHaveAttribute('data-radar-density', 'compact');
  await expect(page.locator('body')).toHaveAttribute('data-radar-text-size', 'large');
  await page.getByRole('button', { name: 'Personalizar aparência', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Aparência', exact: true });
  await expect(panel.getByRole('button', { name: 'Roxo RADAR', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.locator('.radar-appearance-palette button')).toHaveCount(6);
  await expect(panel.locator('input[type="color"], #radar-appearance-hex')).toHaveCount(0);
  for (const preset of purplePresets) await expect(panel.getByRole('button', { name: preset, exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('radar_pdde_appearance_v1')).accent)).toBe('#7047c8');
  await panel.getByRole('button', { name: 'Lilás', exact: true }).click();
  await settleTheme(page);
  await expect(panel.getByRole('button', { name: 'Lilás', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('radar_pdde_appearance_v1')).accent)).toBe('#9068d1');
  expect(diagnostics.errors).toEqual([]);
  expect(diagnostics.unexpectedRequests).toEqual([]);
});
