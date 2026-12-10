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

test('real preview keeps the old composition, distinct accents, semantic icons and reversible preferences', async ({page,previewArtifact},testInfo) => {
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
  await panel.locator('[data-appearance-value="warm"]').click();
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
  await panel.locator('[data-appearance-value="cool"]').click();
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
