'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createController } = require('../../src/integration/radar-color-v2-panel.js');
const engine = require('../../src/domain/radar-color-v2.js');

test('Production carrega V4 após a autorização, sem inicializar ou publicar a demonstração', async t => {
    const { buildVercelArtifact } = await import('../../scripts/build-vercel.mjs');
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-vercel-build-v4-'));
    t.after(() => fs.rm(temp, { recursive: true, force: true }));
    const outputDir = path.join(temp, 'dist');
    const { manifest } = await buildVercelArtifact({
        outputDir, environment: { VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'main' }
    });
    assert.equal(manifest.dataMode, 'supabase-production');
    assert.equal(manifest.supabaseRepositoryEnabled, true);
    const read = file => fs.readFile(path.join(outputDir, file), 'utf8');
    const [html, app, colors] = await Promise.all([
        read('index.html'), read('app.js'), read('src/domain/radar-color-v2.js')
    ]);
    const files = ['radar-color-v2.js', 'radar-color-v4-composition.js', 'radar-color-v3-stable.js',
        'radar-color-v2-layer.js', 'radar-color-v2-panel.js', 'src="app.js"'];
    let last = -1;
    for (const file of files) {
        assert.ok(html.indexOf(file) > last, file);
        last = html.indexOf(file);
    }
    assert.match(html, /radar-color-v2-panel\.css/);
    assert.match(colors, /compiledAccents\s*=\s*\{/);
    assert.doesNotMatch(html + app, /human-ux-preview-demo|RadarHumanUxPreviewDemo|demo-controlador/);
    await assert.rejects(read('src/integration/human-ux-preview-demo.js'), { code: 'ENOENT' });
    assert.match(app, /RadarAuthGate\.applyAuthorization[\s\S]{0,220}RadarAppearance\?\.install/);
    assert.match(app, /initialAppearance:\{accent:"orchid",composition:"integrated"\}/);
});

function workspace() {
    const saved = new Map();
    const auth = { user: { id: 'synthetic' }, authorization: { role: 'controller' } };
    const el = () => ({ dataset: {}, setAttribute() {}, append() {}, addEventListener() {}, after() {} });
    return {
        RADAR_PDDE_CONFIG: {
            deploymentTarget: 'production', environment: 'production', dataMode: 'supabase-production',
            activeRepository: 'supabase', productionActivationApproved: true,
            supabase: { connectionEnabled: true }
        },
        RadarAuthContext: auth,
        RadarAuthGate: { phase: 'authenticated' },
        RadarDataContext: { ready: true, capabilities: { remote: true }, authentication: auth },
        RadarColorV2: engine,
        RadarColorV2Layer: { install() {}, setPreferences() {}, getCoverage: () => ({ composition: true }) },
        localStorage: { getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) },
        saved, addEventListener() {}, CustomEvent: class {}, MutationObserver: class { observe() {} },
        document: {
            body: { dataset: {}, classList: { add() {}, contains: () => false } },
            getElementById: el, createElement: el, createElementNS: el, dispatchEvent() {}, addEventListener() {}
        }
    };
}

test('A V4 só toca em preferências locais de um painel autenticado com repositório remoto', () => {
    const options = { enabled: true, initialAppearance: { accent: 'orchid', composition: 'integrated' } };
    for (const change of [
        root => { root.RadarAuthGate.phase = 'required'; },
        root => { root.RadarAuthContext = null; },
        root => { root.RadarAuthContext = { user: { id: 'other' }, authorization: { role: 'controller' } }; },
        root => { root.RadarAuthContext = { user: { id: 'synthetic' }, authorization: { role: 'inventory' } }; },
        root => { root.RadarDataContext.capabilities.remote = false; },
        root => { root.RadarDataContext.ready = false; },
        root => { root.RADAR_PDDE_CONFIG.productionActivationApproved = false; },
        root => { root.RADAR_PDDE_CONFIG.supabase.connectionEnabled = false; },
        root => { root.RADAR_PDDE_CONFIG.dataMode = 'local'; }
    ]) {
        const root = workspace();
        change(root);
        assert.equal(createController(root).install(options), false);
        assert.equal(root.saved.size, 0);
    }
    const root = workspace();
    const controller = createController(root);
    assert.equal(controller.install(options), true);
    assert.equal(controller.getPreferences().accent, 'orchid');
    assert.equal(controller.getPreferences().composition, 'integrated');
    controller.setPreferences({ accent: 'indigo', temperature: 17 });
    const next = createController(root);
    assert.equal(next.install(options), true);
    assert.equal(next.getPreferences().accent, 'indigo');
    assert.equal(next.getPreferences().temperature, 17);
    next.reset();
    assert.equal(next.getPreferences().accent, 'orchid');
    assert.deepEqual([...root.saved.keys()], ['radar_pdde_appearance_v4']);
});
