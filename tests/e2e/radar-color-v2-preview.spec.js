const { test, expect, openBuiltPreview, openDestination, settleAppearance } = require('../support/color-v2-built-preview');

async function appearance(page) {
  await settleAppearance(page);
  return page.evaluate(() => {
    const sidebar = document.querySelector('aside.sidebar');
    const icons = [...document.querySelectorAll('.cycle-b-dashboard-card .stat-icon')];
    const geometry = [...document.querySelectorAll('aside.sidebar, .nav-item, .cycle-b-dashboard-card')]
      .filter(n => n.getClientRects().length)
      .map(n => { const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]; });
    return {
      sidebar: getComputedStyle(sidebar).backgroundImage,
      icons: icons.map(n => [getComputedStyle(n).color,getComputedStyle(n).backgroundColor]),
      page: getComputedStyle(document.body).backgroundColor,
      geometry,
      buttons: [...document.querySelectorAll('.header-actions button')].map(n=>n.id || n.className),
      accent: getComputedStyle(document.body).getPropertyValue('--primary').trim()
    };
  });
}

test('real preview keeps the old composition, distinct accents, semantic icons and reversible preferences', async ({page,previewArtifact,isMobile},testInfo) => {
  test.skip(isMobile, 'A comparação exata das caixas do menu e dos cartões usa o layout desktop.');
  // Same total journey budget as the dedicated visual suite; each interaction
  // still has a bounded timeout and all geometry assertions remain exact.
  test.setTimeout(90000);
  page.setDefaultTimeout(10000);
  await page.setViewportSize({width:1440,height:900});
  const audit = await openBuiltPreview(page, previewArtifact);
  await expect(page.locator('.cycle-b-dashboard-card')).toHaveCount(5);
  await expect(page.locator('#radar-appearance-trigger')).toBeVisible();
  const original = await appearance(page);
  const originalOverflow = await page.locator('body').evaluate(body => body.style.overflow);
  expect(original.sidebar).toContain('radial-gradient');
  expect(original.sidebar).toContain('linear-gradient');
  expect(new Set(original.icons.map(x=>x[0])).size).toBeGreaterThan(2);
  const panel = page.locator('#radar-appearance-panel');
  await page.locator('#radar-appearance-trigger').click();
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-appearance-setting="accent"]:visible')).toHaveCount(6);
  await panel.locator('[data-appearance-value="orchid"]').click();
  await panel.getByRole('slider', { name: 'Temperatura das superfícies' }).fill('100');
  await panel.getByRole('button',{name:'Fechar aparência'}).click();
  await expect(panel).toBeHidden();
  await expect.poll(() => page.locator('body').evaluate(body => body.style.overflow)).toBe(originalOverflow);
  await expect.poll(async()=> (await appearance(page)).sidebar).not.toBe(original.sidebar);
  const orchid = await appearance(page);
  expect(orchid.sidebar).toContain('radial-gradient');
  expect(orchid.sidebar).toContain('linear-gradient');
  expect(orchid.buttons).toEqual(original.buttons);
  expect(orchid.geometry).toEqual(original.geometry);
  expect(new Set(orchid.icons.map(x=>x[0])).size).toBeGreaterThan(2);
  await testInfo.attach('orquidea-acolhedora',{body:await page.screenshot(),contentType:'image/png'});
  await page.locator('#radar-appearance-trigger').click();
  await panel.locator('[data-appearance-value="deep"]').click();
  await panel.getByRole('slider', { name: 'Temperatura das superfícies' }).fill('-100');
  await panel.getByRole('button',{name:'Fechar aparência'}).click();
  await expect(panel).toBeHidden();
  await expect.poll(() => page.locator('body').evaluate(body => body.style.overflow)).toBe(originalOverflow);
  const deep=await appearance(page);
  expect(deep.accent).not.toBe(orchid.accent);
  expect(deep.sidebar).not.toBe(orchid.sidebar);
  expect(deep.geometry).toEqual(original.geometry);
  expect(deep.buttons).toEqual(original.buttons);
  await testInfo.attach('roxo-profundo-frio',{body:await page.screenshot(),contentType:'image/png'});
  await page.locator('#radar-appearance-trigger').click();
  await panel.getByRole('button',{name:'Restaurar aparência padrão'}).click();
  await panel.getByRole('button',{name:'Fechar aparência'}).click();
  await expect(panel).toBeHidden();
  await expect.poll(() => page.locator('body').evaluate(body => body.style.overflow)).toBe(originalOverflow);
  await expect.poll(()=>appearance(page)).toEqual(original);
  await testInfo.attach('original-restaurado',{body:await page.screenshot(),contentType:'image/png'});
  await openDestination(page,'nav-escolas');
  await expect(page.locator('table.data-table').first()).toBeVisible();
  expect(audit.errors).toEqual([]);
  expect(audit.unexpectedRequests).toEqual([]);
});

test('Aparência offers continuous temperature with local migration, reload and independent reset', async ({ page, previewArtifact, isMobile }) => {
  test.setTimeout(90000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  const audit = await openBuiltPreview(page, previewArtifact);
  const storageKey = 'radar_pdde_appearance_v2_preview';
  // Exercise the real startup with preferences saved by a previous version.
  await page.evaluate(key => localStorage.setItem(key, JSON.stringify({
    accent: 'orchid', tone: 'warm', density: 'comfortable', textSize: 'standard'
  })), storageKey);
  await page.reload();
  const trigger = page.getByRole('button', { name: 'Aparência', exact: true });
  const panel = page.getByRole('dialog', { name: 'Aparência', exact: true });
  const slider = panel.getByRole('slider', { name: 'Temperatura das superfícies' });
  await expect(trigger).toBeVisible();
  await expect(page.locator('#theme-toggle-btn + #radar-appearance-trigger')).toHaveCount(1);
  const viewport = page.viewportSize();
  await page.setViewportSize({ ...viewport, width: isMobile ? 640 : 1280 });
  await page.waitForFunction(() => window.RadarProductExtensionsReady?.then);
  await page.evaluate(() => window.RadarProductExtensionsReady);
  await settleAppearance(page);
  expect(await trigger.evaluate(node => {
    const header = node.parentElement;
    const actions = header.getBoundingClientRect();
    const controls = Array.from(header.children).filter(control => control.getClientRects().length);
    return controls.every(control => {
      const box = control.getBoundingClientRect();
      return box.left >= actions.left - 1 && box.right <= actions.right + 1;
    });
  })).toBe(true);
  await page.setViewportSize(viewport);
  await settleAppearance(page);
  expect(await trigger.evaluate(node => {
    const box = node.getBoundingClientRect();
    return box.left >= 0 && box.right <= document.documentElement.clientWidth
      && node.scrollWidth <= node.clientWidth
      && document.documentElement.scrollWidth === document.documentElement.clientWidth;
  })).toBe(true);
  await trigger.click();
  await expect(slider).toHaveValue('100');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Acolhedora (+100)');
  await expect(panel.getByRole('button', { name: 'Orquídea' })).toHaveAttribute('aria-pressed', 'true');
  await slider.press('Home');
  await expect(slider).toHaveValue('-100');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('-99');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Fria (-99)');
  if (isMobile) {
    await slider.scrollIntoViewIfNeeded();
    const box = await slider.boundingBox();
    await page.touchscreen.tap(box.x + box.width * 0.7, box.y + box.height / 2);
    const value = Number(await slider.inputValue());
    expect(value).toBeGreaterThan(0);
    expect(value).toBeLessThan(100);
  }
  await slider.fill('37');
  await expect(page.locator('body')).toHaveAttribute('data-radar-temperature', '37');
  await panel.getByRole('button', { name: 'Lavanda luminosa' }).click();
  await expect(slider).toHaveValue('37');
  const previousAuditLog = await page.evaluate(() => window.captureRadarMemoryState().logs);
  await panel.getByRole('button', { name: 'Escuro', exact: true }).click();
  await expect(page.locator('body')).toHaveClass(/dark-theme/);
  await expect(page.locator('#theme-toggle-btn')).toHaveAttribute('aria-label', 'Mudar para tema claro');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.reload();
  await trigger.click();
  await expect(slider).toHaveValue('37');
  await expect(panel.getByRole('button', { name: 'Lavanda luminosa' })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('button', { name: 'Escuro', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.captureRadarMemoryState().logs)).toEqual(previousAuditLog);
  const warm = await panel.evaluate(node => getComputedStyle(node).backgroundColor);
  await panel.getByRole('button', { name: 'Restaurar temperatura', exact: true }).click();
  await expect(slider).toHaveValue('0');
  await expect.poll(() => panel.evaluate(node => getComputedStyle(node).backgroundColor)).not.toBe(warm);
  await expect(panel.getByRole('button', { name: 'Lavanda luminosa' })).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Restaurar aparência padrão', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Original RADAR' })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('button', { name: 'Escuro', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Fechar aparência' }).click();
  await openDestination(page, 'nav-escolas');
  await expect(page).toHaveURL(/\/carteira$/);
  await expect(page.locator('body')).not.toHaveClass(/radar-expressiva-institucional/);
  await trigger.click();
  const dark = await panel.evaluate(node => getComputedStyle(node).backgroundColor);
  await slider.fill('-65');
  await expect.poll(() => panel.evaluate(node => getComputedStyle(node).backgroundColor)).not.toBe(dark);
  expect(audit.errors).toEqual([]);
  expect(audit.unexpectedRequests).toEqual([]);
});

test('temperature batches a burst before the first paint and commits the final value', async ({ page, previewArtifact }) => {
  await openBuiltPreview(page, previewArtifact);
  await page.getByRole('button', { name: 'Aparência', exact: true }).click();
  const slider = page.getByRole('slider', { name: 'Temperatura das superfícies' });
  const result = await slider.evaluate(async control => {
    const storageKey = 'radar_pdde_appearance_v2_preview';
    const applied = [];
    const onAppearance = event => applied.push(event.detail.temperature);
    document.addEventListener('radar:appearance-changed', onAppearance);
    try {
      const firstPaint = new Promise(resolve => requestAnimationFrame(() => resolve({
        temperature: document.body.dataset.radarTemperature,
        applied: [...applied],
        stored: JSON.parse(localStorage.getItem(storageKey)).temperature
      })));
      for (const value of [12, 35, 68]) {
        control.value = String(value);
        control.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const preview = await firstPaint;
      control.value = '81';
      control.dispatchEvent(new Event('input', { bubbles: true }));
      control.dispatchEvent(new Event('change', { bubbles: true }));
      return {
        preview,
        applied,
        final: document.body.dataset.radarTemperature,
        stored: JSON.parse(localStorage.getItem(storageKey)).temperature
      };
    } finally {
      document.removeEventListener('radar:appearance-changed', onAppearance);
    }
  });
  expect(result).toEqual({
    preview: { temperature: '68', applied: [68], stored: 0 },
    applied: [68, 81],
    final: '81',
    stored: 81
  });
});

test('the preview proposals can be compared and are selected again after reload', async ({ page, previewArtifact, isMobile }) => {
  test.setTimeout(90000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  const audit = await openBuiltPreview(page, previewArtifact);
  const trigger = page.getByRole('button', { name: 'Aparência', exact: true });
  const panel = page.getByRole('dialog', { name: 'Aparência', exact: true });
  const proposals = panel.locator('.radar-appearance-proposals');
  const summary = proposals.locator('summary');
  const active = panel.locator('[data-appearance-setting="accent"][aria-pressed="true"]');
  await trigger.click();
  await expect(summary).toHaveText('Tons em avaliação');
  await expect(proposals).not.toHaveAttribute('open');
  await expect(panel.locator('[data-appearance-setting="accent"]:visible')).toHaveCount(6);
  if (isMobile) await summary.tap();
  else await summary.press('Enter');
  await expect(proposals).toHaveAttribute('open');
  await expect(panel.locator('[data-appearance-setting="accent"]:visible')).toHaveCount(9);
  const options = proposals.getByRole('button');
  await expect(options).toHaveText(['Lilás azulado', 'Violeta imperial', 'Roxo malva']);
  expect(await panel.evaluate(node => node.scrollWidth === node.clientWidth)).toBe(true);
  const rendered = new Set();
  for (const option of await options.all()) {
    await option.click();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await expect(active).toHaveCount(1);
    rendered.add(await page.locator('body').evaluate(body => getComputedStyle(body).getPropertyValue('--primary').trim()));
  }
  expect(rendered.size).toBe(3);
  await page.reload();
  await trigger.click();
  await expect(proposals).toHaveAttribute('open');
  await expect(active).toHaveText('Roxo malva');
  await panel.getByRole('button', { name: 'Restaurar aparência padrão' }).click();
  await expect(active).toHaveText('Original RADAR');
  await panel.getByRole('button', { name: 'Fechar aparência' }).click();
  await trigger.click();
  await expect(proposals).not.toHaveAttribute('open');
  expect(audit.errors).toEqual([]);
  expect(audit.unexpectedRequests).toEqual([]);
});

test('temperature follows a pointer drag before the preference is saved', async ({ page, previewArtifact, isMobile }) => {
  test.skip(isMobile, 'O projeto mobile exercita o toque no teste de preferências.');
  await openBuiltPreview(page, previewArtifact);
  await page.getByRole('button', { name: 'Aparência', exact: true }).click();
  const slider = page.getByRole('slider', { name: 'Temperatura das superfícies' });
  const track = await slider.boundingBox();
  const y = track.y + track.height / 2;
  await page.mouse.move(track.x + track.width / 2, y);
  await page.mouse.down();
  try {
    await page.mouse.move(track.x + track.width * 0.8, y, { steps: 4 });
    const value = await slider.inputValue();
    expect(Number(value)).toBeGreaterThan(30);
    await expect(page.locator('body')).toHaveAttribute('data-radar-temperature', value);
    expect(await slider.evaluate(() => JSON.parse(localStorage.getItem('radar_pdde_appearance_v2_preview')).temperature)).toBe(0);
  } finally {
    await page.mouse.up();
  }
  const saved = Number(await slider.inputValue());
  await expect.poll(() => slider.evaluate(() => JSON.parse(localStorage.getItem('radar_pdde_appearance_v2_preview')).temperature)).toBe(saved);
});

test('appearance keeps labels and sample states legible in deep purple', async ({ page, previewArtifact }) => {
  test.setTimeout(60000);
  await openBuiltPreview(page, previewArtifact);
  const trigger = page.getByRole('button', { name: 'Aparência', exact: true });
  const panel = page.getByRole('dialog', { name: 'Aparência', exact: true });
  const slider = panel.getByRole('slider', { name: 'Temperatura das superfícies' });
  for (const [mode, destination] of [['Claro', 'nav-dashboard'], ['Escuro', 'nav-escolas']]) {
    await openDestination(page, destination);
    await expect(page.locator('#' + destination)).toHaveClass(/\bactive\b/);
    await trigger.click();
    await panel.getByRole('button', { name: mode, exact: true }).click();
    await panel.getByRole('button', { name: 'Roxo profundo', exact: true }).click();
    for (const temperature of ['-100', '0', '100']) {
      await slider.fill(temperature);
      await expect(page.locator('body')).toHaveAttribute('data-radar-temperature', temperature);
      const alpha = await panel.evaluate(dialog => {
        const context = document.createElement('canvas').getContext('2d');
        context.fillStyle = getComputedStyle(dialog).backgroundColor;
        context.fillRect(0, 0, 1, 1);
        return context.getImageData(0, 0, 1, 1).data[3];
      });
      expect(alpha, `Painel opaco, ${mode}, temperatura ${temperature}`).toBe(255);
      const entries = await panel.evaluate(dialog => {
        const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const readHex = () => '#' + Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3), byte => byte.toString(16).padStart(2, '0')).join('');
        function paint(cssColor) {
          context.fillStyle = cssColor;
          context.fillRect(0, 0, 1, 1);
        }
        const selected = dialog.querySelector('[data-appearance-setting="accent"][aria-pressed="true"]');
        const badges = Array.from(dialog.querySelectorAll('.radar-appearance-sample-badges > span'));
        return [selected, ...badges].map(node => {
          const layers = [];
          for (let layer = node; layer; layer = layer.parentElement) layers.unshift(layer);
          paint('#ffffff');
          layers.forEach(layer => {
            if (layer === dialog) paint(getComputedStyle(dialog, '::backdrop').backgroundColor);
            paint(getComputedStyle(layer).backgroundColor);
          });
          const background = readHex();
          paint(getComputedStyle(node).color);
          const foreground = readHex();
          return [node.textContent, window.RadarColorV2.contrast(foreground, background)];
        });
      });
      for (const [label, contrast] of entries) {
        expect(contrast, `${label}, ${mode}, temperatura ${temperature}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    await panel.getByRole('button', { name: 'Fechar aparência' }).click();
    await expect(panel).toBeHidden();
  }
});


test('composições estruturais mudam a interface e preservam a geometria e a camada de origem', async ({ page, previewArtifact, isMobile }, testInfo) => {
  test.setTimeout(90000);
  if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
  const audit = await openBuiltPreview(page, previewArtifact);
  const trigger = page.locator('#radar-appearance-trigger');
  const panel = page.locator('#radar-appearance-panel');
  const choose = async value => {
    await trigger.click();
    await expect(panel).toBeVisible();
    await panel.locator('[data-appearance-setting="composition"][data-appearance-value="' + value + '"]').click();
    await panel.getByRole('button', { name: 'Fechar aparência' }).click();
    await expect(panel).toBeHidden();
    await settleAppearance(page);
  };
  const sample = async () => {
    await settleAppearance(page);
    return page.evaluate(() => {
      const body = getComputedStyle(document.body);
      // The expressiva body background is a shorthand with two gradients,
      // so its solid color is transparent. The mobile paint hotfix suppresses
      // those gradients and paints the content with --bg-page instead.
      const mobileCanvas = matchMedia('(max-width: 900px)').matches;
      const canvas = mobileCanvas ? getComputedStyle(document.querySelector('main.content-area')) : body;
      const card = document.querySelector('.cycle-b-dashboard-card:not([aria-pressed="true"])');
      const header = document.querySelector('header.top-header');
      const field = document.querySelector('.search-bar-container');
      const color = node => {
        const style = getComputedStyle(node);
        return [style.backgroundColor, style.backgroundImage, style.color];
      };
      return {
        pageLayer: mobileCanvas ? 'content' : 'body',
        page: { color: canvas.backgroundColor, image: canvas.backgroundImage },
        card: color(card),
        header: color(header),
        field: color(field),
        primary: body.getPropertyValue('--primary').trim(),
        boxes: [card, header, field].map(node => {
          const r = node.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        }),
        coverage: window.RadarColorV2Layer.getCoverage()
      };
    });
  };
  await trigger.click();
  await panel.locator('[data-appearance-setting="accent"][data-appearance-value="orchid"]').click();
  await panel.getByRole('button', { name: 'Fechar aparência' }).click();
  await expect(panel).toBeHidden();
  const faithful = await sample();
  expect(faithful.coverage.stable).toBe(true);
  await choose('integrated');
  const integrated = await sample();
  await choose('expressive');
  const expressive = await sample();
  const compositions = [faithful, integrated, expressive];
  // Require a real painted property to differ, not only the declared token.
  // Keep the existing mobile stability policy and both desktop gradients.
  expect(compositions.map(item => item.pageLayer)).toEqual(Array(3).fill(faithful.pageLayer));
  if (faithful.pageLayer === 'body') {
    for (const item of compositions) {
      expect(item.page.image).toContain('radial-gradient(');
      expect(item.page.image).toContain('linear-gradient(');
    }
    expect(new Set(compositions.map(item => item.page.image)).size).toBe(3);
  } else {
    for (const item of compositions) {
      expect(item.page.color).toMatch(/^rgb\(/);
      expect(item.page.image).toBe('none');
    }
    expect(new Set(compositions.map(item => item.page.color)).size).toBe(3);
  }
  for (const key of ['page', 'card', 'header', 'field']) {
    expect(integrated[key], key).not.toEqual(faithful[key]);
    expect(expressive[key], key).not.toEqual(integrated[key]);
  }
  expect(expressive.primary).toBe(faithful.primary);
  expect(expressive.boxes).toEqual(faithful.boxes);
  expect(integrated.boxes).toEqual(faithful.boxes);
  expect(expressive.coverage.sourceWrites).toBe(faithful.coverage.sourceWrites);
  await testInfo.attach('composicao-expressiva', { body: await page.screenshot(), contentType: 'image/png' });
  await choose('faithful');
  const restored = await sample();
  for (const key of ['pageLayer', 'page', 'card', 'header', 'field', 'primary', 'boxes']) {
    expect(restored[key], key).toEqual(faithful[key]);
  }
  expect(audit.errors).toEqual([]);
  expect(audit.unexpectedRequests).toEqual([]);
});
