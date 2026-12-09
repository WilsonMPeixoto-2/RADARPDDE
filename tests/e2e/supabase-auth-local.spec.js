const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');

const supabaseLocalEnabled = process.env.RADAR_E2E_SUPABASE_LOCAL === '1';
test.skip(
    !supabaseLocalEnabled,
    'Esta suíte exige a pilha Supabase local e configuração runtime temporária do CI.'
);

const fixtures = JSON.parse(fs.readFileSync(
    path.resolve(__dirname, '../../supabase/fixtures/auth-users.json'),
    'utf8'
));
const fixturePassword = process.env.RADAR_AUTH_FIXTURE_PASSWORD || '';
if (supabaseLocalEnabled && !fixturePassword) {
    throw new Error('A senha efêmera da fixture Auth local não foi fornecida.');
}

const identities = fixtures
    .filter(fixture => fixture.profileId && fixture.active)
    .map(fixture => [fixture.email, fixture.profileId]);

async function signIn(page, email) {
    await page.goto('/');
    await expect(page.locator('#radar-auth-gate')).toBeVisible();
    await page.locator('#radar-auth-email').fill(email);
    await page.locator('#radar-auth-password').fill(fixturePassword);
    await page.locator('#radar-auth-form button[type="submit"]').click();
}

async function waitForApplication(page, role) {
    await page.waitForFunction(expectedRole => (
        window.RadarDataContext?.ready === true
        && window.RadarAuthContext?.authorization?.role === expectedRole
    ), role);
    await expect(page.locator('#app-layout')).toBeVisible();
    await expect(page.locator('#radar-auth-gate')).toBeHidden();
    await expect(page.locator('#auth-logout-button')).toBeVisible();
}

for (const [email, role] of identities) {
    test(`${role} autentica, recebe contexto seguro e encerra a sessão`, async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        await signIn(page, email);
        await waitForApplication(page, role);

        const state = await page.evaluate(() => ({
            dataMode: window.RADAR_PDDE_CONFIG.dataMode,
            repository: window.RadarDataContext.capabilities.mode,
            role: document.body.dataset.authRole,
            hasSessionInPublicContext: Object.hasOwn(window.RadarDataContext.authentication, 'session'),
            profileSwitcherHidden: document.querySelector('.profile-switcher').hidden
        }));
        expect(state).toEqual({
            dataMode: 'supabase-preview',
            repository: 'supabase',
            role,
            hasSessionInPublicContext: false,
            profileSwitcherHidden: role !== 'technical_admin'
        });

        // A revisão visual precisa preservar uma saída operável em todos os
        // perfis, não apenas um botão existente fora do viewport.
        await expect(page.locator('body')).toHaveClass(/radar-product-authenticated/);
        const logout = page.locator('header.top-header #auth-logout-button');
        await expect(logout).toBeVisible();
        await expect(logout).toBeInViewport({ ratio: 1 });
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(logout).toBeVisible();
        await expect(logout).toBeInViewport({ ratio: 1 });
        await logout.click();
        await expect(page.locator('#radar-auth-gate')).toBeVisible();
        await expect(page.locator('#radar-auth-status')).toHaveText('Entre para acessar o RADAR PDDE.');
        await context.close();
    });
}

test('logout em outra aba invalida autorização em trânsito e permite novo login pelo gate', async ({ browser }) => {
    test.setTimeout(60000);
    const controller = fixtures.find(fixture => fixture.profileId === 'controller' && fixture.active);
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const first = await context.newPage();
    const restoring = await context.newPage();
    let releaseResponses;
    const released = new Promise(resolve => { releaseResponses = resolve; });
    let markResponsesReady;
    const responsesReady = new Promise(resolve => { markResponsesReady = resolve; });
    const receivedPaths = new Set();
    const authorizationPath = /\/rest\/v1\/(?:user_profiles|user_school_scopes|rpc\/current_app_role)(?:\?|$)/;
    try {
        await signIn(first, controller.email);
        await waitForApplication(first, 'controller');
        await restoring.route(authorizationPath, async route => {
            const response = await route.fetch();
            receivedPaths.add(new URL(route.request().url()).pathname);
            if (receivedPaths.size === 3) markResponsesReady();
            // Retém respostas reais anteriores ao logout, sem fabricar Auth/RLS.
            await released;
            await route.fulfill({ response });
        });
        await restoring.goto('/');
        await responsesReady;
        const pendingAuthorization = restoring.evaluate(async () => {
            const service = window.RadarSessionContext.service;
            await service.establishing.promise;
            return service.getState().status;
        });
        pendingAuthorization.catch(() => null);
        await Promise.all([
            restoring.evaluate(() => new Promise(resolve => {
                const unsubscribe = window.RadarSessionContext.service.onChange(state => {
                    if (state.status === 'signed_out') {
                        unsubscribe();
                        resolve();
                    }
                });
            })),
            first.locator('#auth-logout-button').click()
        ]);
        releaseResponses();
        expect(await pendingAuthorization).toBe('signed_out');
        await expect(restoring.locator('#radar-auth-gate')).toBeVisible();
        expect(await restoring.evaluate(() => Boolean(window.RadarDataContext?.ready))).toBe(false);
        await restoring.unroute(authorizationPath);
        await restoring.locator('#radar-auth-email').fill(controller.email);
        await restoring.locator('#radar-auth-password').fill(fixturePassword);
        await restoring.locator('#radar-auth-form button[type="submit"]').click();
        await waitForApplication(restoring, 'controller');
    } finally {
        releaseResponses();
        await context.close();
    }
});

test('Administrador técnico recebe navegação completa e alterna entre os quatro perfis funcionais', async ({ page }) => {
    await signIn(page, fixtures.find(fixture => fixture.profileId === 'technical_admin').email);
    await waitForApplication(page, 'technical_admin');

    await expect(page.locator('.sidebar')).toBeVisible();
    await expect(page.locator('.profile-switcher')).toBeVisible();
    await expect(page.locator('.sidebar .nav-item:visible').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Acesso técnico' })).toHaveCount(0);

    const simulatedProfiles = [
        ['assistente', /Assistente/i],
        ['sme', /SME/i],
        ['inventario', /Inventário/i],
        ['controlador', /Controlador/i]
    ];

    for (const [profile, expectedLabel] of simulatedProfiles) {
        const state = await page.evaluate(simulatedProfile => {
            window.switchProfile(simulatedProfile);
            return {
                label: document.getElementById('profile-btn-label')?.textContent || '',
                authRole: window.RadarAuthContext?.authorization?.role,
                bodyRole: document.body.dataset.authRole
            };
        }, profile);
        expect(state.label).toMatch(expectedLabel);
        expect(state.authRole).toBe('technical_admin');
        expect(state.bodyRole).toBe('technical_admin');
        await expect(page.locator('.sidebar')).toBeVisible();
    }

    await expect(page.locator('#auth-logout-button')).toBeVisible();
});

const deniedIdentities = fixtures
    .filter(fixture => !fixture.profileId || !fixture.active)
    .map(fixture => [
        fixture.email,
        fixture.profileId ? /inativo/i : /não possui perfil/i
    ]);

for (const [email, expectedMessage] of deniedIdentities) {
    test(`${email} permanece fora dos dados institucionais`, async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        await signIn(page, email);
        await expect(page.locator('#radar-auth-status')).toContainText(expectedMessage);
        await expect(page.locator('#radar-auth-gate')).toBeVisible();
        expect(await page.evaluate(() => Boolean(window.RadarDataContext?.ready))).toBe(false);
        await context.close();
    });
}

test('RLS permite escrita na carteira própria e colaboração em outra carteira da mesma CRE', async ({ page }) => {
    await signIn(page, fixtures.find(fixture => fixture.profileId === 'controller').email);
    await waitForApplication(page, 'controller');

    const result = await page.evaluate(async () => {
        const client = window.RadarSessionContext.service.client;
        const before = await client.from('schools').select('id, denomination').order('id');
        if (before.error) throw before.error;
        const own = before.data.find(row => row.id === 'ESC-LOCAL');
        const colleague = before.data.find(row => row.id === 'ESC-OTHER');

        const collaborativeName = `${colleague.denomination} - cobertura colaborativa`;
        const collaborative = await client.from('schools')
            .update({ denomination: collaborativeName })
            .eq('id', colleague.id)
            .select('id, denomination')
            .single();
        const collaborativeRestored = await client.from('schools')
            .update({ denomination: colleague.denomination })
            .eq('id', colleague.id)
            .select('id, denomination')
            .single();

        const changedName = `${own.denomination} - teste RLS`;
        const allowed = await client.from('schools')
            .update({ denomination: changedName })
            .eq('id', own.id)
            .select('id, denomination')
            .single();
        const restored = await client.from('schools')
            .update({ denomination: own.denomination })
            .eq('id', own.id)
            .select('id, denomination')
            .single();

        return {
            visibleIds: before.data.map(row => row.id),
            collaborativeError: collaborative.error?.code || null,
            collaborativeName: collaborative.data?.denomination,
            collaborativeRestoreError: collaborativeRestored.error?.code || null,
            collaborativeRestoredName: collaborativeRestored.data?.denomination,
            allowedError: allowed.error?.code || null,
            allowedName: allowed.data?.denomination,
            restoredError: restored.error?.code || null,
            restoredName: restored.data?.denomination
        };
    });

    expect(result.visibleIds).toEqual(['ESC-LOCAL', 'ESC-OTHER']);
    expect(result.collaborativeError).toBeNull();
    expect(result.collaborativeName).toContain('cobertura colaborativa');
    expect(result.collaborativeRestoreError).toBeNull();
    expect(result.collaborativeRestoredName).not.toContain('cobertura colaborativa');
    expect(result.allowedError).toBeNull();
    expect(result.allowedName).toContain('teste RLS');
    expect(result.restoredError).toBeNull();
    expect(result.restoredName).not.toContain('teste RLS');
});

test('Assistente mantém controladores e Equipe de Inventário pela RLS', async ({ page }) => {
    await signIn(page, fixtures.find(fixture => fixture.profileId === 'federal_assistant').email);
    await waitForApplication(page, 'federal_assistant');

    const result = await page.evaluate(async () => {
        const client = window.RadarSessionContext.service.client;
        const suffix = crypto.randomUUID().slice(0, 8);
        const controllerId = `CTRL-E2E-${suffix}`;
        const inventoryId = `INV-E2E-${suffix}`;
        const controllerInsert = await client.from('controllers').insert({
            id: controllerId,
            name: 'Controlador E2E',
            email: `controller-${suffix}@example.test`,
            active: true
        }).select('id, active').single();
        const controllerUpdate = await client.from('controllers')
            .update({ active: false })
            .eq('id', controllerId)
            .select('id, active')
            .single();
        const inventoryInsert = await client.from('inventory_team_members').insert({
            id: inventoryId,
            name: 'Inventário E2E',
            email: `inventory-${suffix}@example.test`,
            active: true
        }).select('id, active').single();
        const inventoryUpdate = await client.from('inventory_team_members')
            .update({ active: false })
            .eq('id', inventoryId)
            .select('id, active')
            .single();
        return {
            controllerInsertError: controllerInsert.error?.code || null,
            controllerUpdateError: controllerUpdate.error?.code || null,
            controllerActive: controllerUpdate.data?.active,
            inventoryInsertError: inventoryInsert.error?.code || null,
            inventoryUpdateError: inventoryUpdate.error?.code || null,
            inventoryActive: inventoryUpdate.data?.active
        };
    });

    expect(result).toEqual({
        controllerInsertError: null,
        controllerUpdateError: null,
        controllerActive: false,
        inventoryInsertError: null,
        inventoryUpdateError: null,
        inventoryActive: false
    });
});

test('Gestão SME consulta a carteira e a equipe, mas não executa escrita operacional', async ({ page }) => {
    await signIn(page, fixtures.find(fixture => fixture.profileId === 'sme_management').email);
    await waitForApplication(page, 'sme_management');

    const result = await page.evaluate(async () => {
        const client = window.RadarSessionContext.service.client;
        const before = await client.from('schools').select('id, denomination').eq('id', 'ESC-LOCAL').single();
        const attempted = `${before.data.denomination} - SME não deve salvar`;
        const write = await client.from('schools')
            .update({ denomination: attempted })
            .eq('id', 'ESC-LOCAL')
            .select('id, denomination');
        const after = await client.from('schools').select('id, denomination').eq('id', 'ESC-LOCAL').single();
        const controllers = await client.from('controllers').select('id').limit(1);
        const existingControllerId = controllers.data?.[0]?.id;
        const controllerWrite = existingControllerId
            ? await client.from('controllers')
                .update({ name: 'SME não deve alterar' })
                .eq('id', existingControllerId)
                .select('id')
            : { data: [], error: null };
        const inventory = await client.from('inventory_team_members').select('id').limit(1);
        const existingInventoryId = inventory.data?.[0]?.id;
        const inventoryWrite = existingInventoryId
            ? await client.from('inventory_team_members')
                .update({ name: 'SME não deve alterar' })
                .eq('id', existingInventoryId)
                .select('id')
            : { data: [], error: null };
        return {
            before: before.data.denomination,
            after: after.data.denomination,
            writeRows: write.data || [],
            writeError: write.error?.code || null,
            controllersReadable: Array.isArray(controllers.data),
            controllerWriteRows: controllerWrite.data || [],
            controllerWriteError: controllerWrite.error?.code || null,
            inventoryReadable: Array.isArray(inventory.data),
            inventoryWriteRows: inventoryWrite.data || [],
            inventoryWriteError: inventoryWrite.error?.code || null
        };
    });

    expect(result.after).toBe(result.before);
    expect(result.writeRows).toEqual([]);
    expect(result.writeError === null || typeof result.writeError === 'string').toBe(true);
    expect(result.controllersReadable).toBe(true);
    expect(result.controllerWriteRows).toEqual([]);
    expect(result.controllerWriteError === null || typeof result.controllerWriteError === 'string').toBe(true);
    expect(result.inventoryReadable).toBe(true);
    expect(result.inventoryWriteRows).toEqual([]);
    expect(result.inventoryWriteError === null || typeof result.inventoryWriteError === 'string').toBe(true);
});


test('aparência liberada no workspace Supabase real descartável, sem dados fictícios nem ferramentas de cobertura parcial', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page, fixtures.find(fixture => fixture.profileId === 'controller' && fixture.active).email);
    await waitForApplication(page, 'controller');
    await expect(page.locator('body')).toHaveClass(/radar-appearance-enabled/);
    await expect(page.locator('#human-ux-preview-banner')).toHaveCount(0);
    const trigger = page.getByRole('button', { name: 'Personalizar aparência', exact: true });
    await expect(trigger).toBeVisible();
    const before = await page.evaluate(() => window.captureRadarMemoryState().schools.map(school => String(school.id)).sort());
    expect(before.length).toBeGreaterThan(0);
    expect(before.some(id => id.startsWith('demo-escola-'))).toBe(false);
    await trigger.click();
    const panel = page.getByRole('dialog', { name: 'Aparência', exact: true });
    await expect(panel.locator('.radar-appearance-palette button')).toHaveCount(6);
    await panel.getByRole('button', { name: 'Lilás', exact: true }).click();
    await panel.getByRole('button', { name: 'Escuro', exact: true }).click();
    await expect(panel.getByRole('button', { name: 'Lilás', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await panel.getByRole('button', { name: 'Fechar aparência', exact: true }).click();
    await page.locator('#nav-escolas').click();
    await expect(page.locator('.school-filter-panel')).toBeVisible();
    await expect(page.locator('#school-workbench')).toHaveCount(0);
    await expect(page.locator('[data-school-communication-open]')).toHaveCount(0);
    await expect(page.locator('#human-ux-preview-banner')).toHaveCount(0);
    expect(await page.evaluate(() => window.captureRadarMemoryState().schools.map(school => String(school.id)).sort())).toEqual(before);
    await testInfo.attach('aparencia-remota-carteira-escura', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForApplication(page, 'controller');
    await expect(page.locator('body')).toHaveClass(/radar-appearance-enabled/);
    await trigger.click();
    await expect(panel.getByRole('button', { name: 'Lilás', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(panel.getByRole('button', { name: 'Escuro', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(panel).toBeVisible();
    const geometry = await panel.evaluate(node => {
        const bounds = node.getBoundingClientRect();
        return { left: bounds.left, right: bounds.right, width: innerWidth, scroll: node.scrollWidth, client: node.clientWidth };
    });
    expect(geometry.left).toBeGreaterThanOrEqual(0);
    expect(geometry.right).toBeLessThanOrEqual(geometry.width);
    expect(geometry.scroll).toBeLessThanOrEqual(geometry.client);
    await testInfo.attach('aparencia-remota-mobile', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
    await panel.getByRole('button', { name: 'Fechar aparência', exact: true }).click();
    await expect(page.locator('#human-ux-preview-banner')).toHaveCount(0);
    expect(await page.evaluate(() => window.RadarApplicationServices.data.repository.capabilities().remote)).toBe(true);
});
