const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../../src/domain/radar-color-v2.js');
const { createLayer } = require('../../src/integration/radar-color-v2-layer.js');

function fixture() {
    let writes = 0;
    let publications = 0;
    let palette = '';
    const target = { set cssText(value) { palette = value; publications++; }, get cssText() { return palette; } };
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
        documentElement: { style: { setProperty() {}, removeProperty() {} } },
        styleSheets: [sheet, { href: 'https://other.invalid/styles.css', cssRules: [external] }],
        head: { append() {} },
        createElement() { return { textContent: '', sheet: { cssRules: [{ style: target }] }, remove() {} }; },
        addEventListener() {}
    };
    const root = { document, location: new URL('https://preview.invalid/'), CSS: { supports: () => true },
        MutationObserver: class { observe() {} }, requestAnimationFrame: () => 1 };
    const resolve = value => value.replace(/var\((--radar-color-[\w-]+),\s*([^()]+|rgba?\([^()]+\))\)/g, (_, name, fallback) => {
        const match = palette.match(new RegExp(name + ':([^;]+);'));
        return match ? match[1].trim() : fallback.trim();
    });
    return { root, main, card, table, status, external, sheet, makeRule, resolve, writes: () => writes, publications: () => publications, palette: () => palette };
}

test('switching all palettes and crossing temperature zero does not rewrite source declarations', () => {
    const f = fixture();
    const layer = createLayer(f.root, engine);
    layer.setPreferences({});
    const bound = f.writes();
    const original = f.resolve(f.main.values['--primary']);
    assert.equal(original, '#7c3aed');
    for (const preset of engine.PRESETS) {
        const before = f.publications();
        layer.setPreferences({ accent: preset.id, temperature: 0 });
        assert.equal(f.writes(), bound, preset.id);
        assert.equal(f.resolve(f.main.values['--primary']), preset.color);
        assert.ok(f.publications() - before <= 1);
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
