const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../../src/domain/radar-color-v2.js');
const { createLayer } = require('../../src/integration/radar-color-v2-layer.js');

function fixture() {
    let writes = 0;
    const variables = new Map();
    const target = {
        setProperty(name, value) { variables.set(name, value); },
        removeProperty(name) { variables.delete(name); }
    };
    const palette = () => [...variables].map(([name, value]) => name + ':' + value + ';').join('');
    const makeRule = (selectorText, initial) => {
        const values = { ...initial };
        const style = {
            [Symbol.iterator]: function* () { yield* Object.keys(values); },
            getPropertyValue: key => values[key],
            getPropertyPriority: () => '',
            setProperty(key, value) { values[key] = value; writes++; }
        };
        return { selectorText, style, values };
    };
    const main = makeRule(':root', { '--primary': '#7c3aed', '--bg-page': '#f8f7fc', '--bg-card': '#ffffff', '--bg-input': '#f1ecf9' });
    const card = makeRule('.cycle-b-dashboard-card', { 'background-image': 'linear-gradient(160deg, rgba(255, 255, 255, 0.98), #faf8fd)', padding: '12px' });
    const table = makeRule('table.data-table th', { 'background-color': '#f5f0f9' });
    const status = makeRule('.badge-success', { color: '#047857', 'background-color': '#ecf9f5' });
    const external = makeRule('body', { color: '#7c3aed' });
    const sheet = { href: 'https://preview.invalid/styles.css', cssRules: [main, card, table, status] };
    const document = {
        documentElement: { style: target },
        styleSheets: [sheet, { href: 'https://other.invalid/styles.css', cssRules: [external] }],
        head: { append() {} },
        createElement() { return { textContent: '', sheet: { cssRules: [{ style: target }] }, remove() {} }; },
        addEventListener() {}
    };
    const root = { document, location: new URL('https://preview.invalid/'), CSS: { supports: () => true },
        MutationObserver: class { observe() {} }, requestAnimationFrame: () => 1 };
    const resolve = value => value.replace(/var\((--radar-color-[\w-]+),\s*([^()]+|rgba?\([^()]+\))\)/g, (_, name, fallback) => {
        const match = palette().match(new RegExp(name + ':([^;]+);'));
        return match ? match[1].trim() : fallback.trim();
    });
    return { root, main, card, table, status, external, sheet, makeRule, resolve, writes: () => writes, palette };
}

test('switching all palettes and crossing temperature zero does not rewrite source declarations', () => {
    const f = fixture();
    const layer = createLayer(f.root, engine);
    layer.setPreferences({});
    assert.equal(f.writes(), 0);
    layer.refresh();
    const bound = f.writes();
    const original = f.resolve(f.main.values['--primary']);
    assert.equal(original, '#7c3aed');
    for (const preset of engine.PRESETS) {
        const before = layer.getCoverage().publications;
        layer.setPreferences({ accent: preset.id, temperature: 0 });
        assert.equal(f.writes(), bound, preset.id);
        assert.equal(f.resolve(f.main.values['--primary']), preset.color);
        assert.ok(layer.getCoverage().publications - before <= 1);
        layer.setPreferences({ accent: preset.id, temperature: 35 });
        layer.setPreferences({ accent: preset.id, temperature: -35 });
        layer.setPreferences({ accent: preset.id, temperature: 0 });
        assert.equal(f.writes(), bound);
    }
    layer.setPreferences({});
    assert.equal(f.resolve(f.main.values['--bg-card']), '#ffffff');
    assert.equal(f.palette(), '');
    assert.equal(f.card.values.padding, '12px');
    assert.equal(f.external.values.color, '#7c3aed');
});

test('late allowed sheets are bound once without repainting existing declarations', () => {
    const f = fixture();
    const layer = createLayer(f.root, engine);
    layer.setPreferences({ accent: 'orchid', temperature: 0 });
    const writes = f.writes();
    const late = f.makeRule('.panel-card', { 'background-color': '#f8f7fc' });
    f.root.document.styleSheets.push({ href: 'https://preview.invalid/src/styles/global-visual-polish.css', cssRules: [late] });
    layer.refresh();
    assert.equal(f.writes(), writes + 1);
    assert.equal(f.resolve(late.values['background-color']), engine.transform('#f8f7fc', { accent: 'orchid' }, 'surface'));
    layer.refresh();
    layer.setPreferences({ accent: 'deep' });
    assert.equal(f.writes(), writes + 1);
    assert.equal(f.resolve(late.values['background-color']), engine.transform('#f8f7fc', { accent: 'deep' }, 'surface'));
});

test('experimental composition coordinates structural surfaces without recoloring status indicators', () => {
    const f = fixture();
    const layer = createLayer(f.root, engine);
    const colors = () => ({
        primary: f.resolve(f.main.values['--primary']),
        page: f.resolve(f.main.values['--bg-page']),
        card: f.resolve(f.main.values['--bg-card']),
        field: f.resolve(f.main.values['--bg-input']),
        header: f.resolve(f.table.values['background-color']),
        gradient: f.resolve(f.card.values['background-image']),
        success: f.resolve(f.status.values.color),
        successBackground: f.resolve(f.status.values['background-color'])
    });
    layer.setPreferences({ accent: 'orchid' });
    const faithful = colors();
    const bound = f.writes();
    layer.setPreferences({ accent: 'orchid', composition: 'integrated' });
    const integrated = colors();
    layer.setPreferences({ accent: 'orchid', composition: 'expressive' });
    const expressive = colors();
    for (const key of ['page', 'card', 'field', 'header', 'gradient']) {
        assert.notEqual(integrated[key], faithful[key], key);
        assert.notEqual(expressive[key], integrated[key], key);
    }
    for (const key of ['primary', 'success', 'successBackground']) {
        assert.equal(expressive[key], faithful[key], key);
        assert.equal(integrated[key], faithful[key], key);
    }
    assert.ok(engine.distance(faithful.page, expressive.page) > 0.035);
    assert.equal(f.writes(), bound);
    assert.equal(f.card.values.padding, '12px');
    layer.setPreferences({ accent: 'orchid', composition: 'faithful' });
    assert.deepEqual(colors(), faithful);
    layer.setPreferences({});
    assert.equal(f.palette(), '');
});

test('structural compositions maintain readable foregrounds across the nine presets and both modes', () => {
    const composer = require('../../src/domain/radar-color-v4-composition.js').createComposer(engine);
    const examples = [
        { surfaces: [['canvas', '#f6f3fb'], ['card', '#ffffff'], ['field', '#f3eef9'], ['table', '#f5f0f9'], ['section', '#f6f0fb']], ink: '#21162f', muted: '#6e637d' },
        { surfaces: [['canvas', '#0a0712'], ['card', '#161126'], ['field', '#151026'], ['table', '#171226'], ['section', '#211936']], ink: '#f5f3f7', muted: '#9f9aa8' }
    ];
    for (const preset of engine.PRESETS) for (const composition of ['integrated', 'expressive']) for (const temperature of [-100, 0, 100]) {
        const preferences = { accent: preset.id, composition, temperature };
        const paint = (color, role) => composer.compose(color, engine.transform(color, { accent: preset.id }, 'surface'), preferences, role);
        for (const { surfaces, ink, muted } of examples) for (const [role, color] of surfaces) {
            const background = paint(color, role);
            assert.ok(engine.contrast(paint(ink, 'ink'), background) >= 4.5, JSON.stringify({ preferences, role, color, ink }));
            assert.ok(engine.contrast(paint(muted, 'muted'), background) >= 4.5, JSON.stringify({ preferences, role, color, muted }));
        }
    }
    assert.equal(composer.roleFor('.badge-success', 'background-color', 'surface'), 'surface');
    assert.equal(composer.roleFor('.cycle-b-dashboard-card[aria-pressed="true"]', 'background-image', 'surface'), 'surface');
    assert.equal(composer.canCompose('#eaf2ff', 'card'), false);
    assert.equal(composer.canCompose('#217346', 'card'), false);
});
