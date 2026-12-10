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
  await expect(panel.locator('[data-appearance-setting="accent"]')).toHaveCount(6);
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
  await panel.getByRole('button', { name: 'Escuro', exact: true }).click();
  await expect(page.locator('body')).toHaveClass(/dark-theme/);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.reload();
  await trigger.click();
  await expect(slider).toHaveValue('37');
  await expect(panel.getByRole('button', { name: 'Lavanda luminosa' })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByRole('button', { name: 'Escuro', exact: true })).toHaveAttribute('aria-pressed', 'true');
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
