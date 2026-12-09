'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const colors = require('../../src/domain/radar-color-system.js');
const { createController } = require('../../src/integration/radar-appearance.js');

test('luminância e contraste seguem referências conhecidas sem arredondar o limite', () => {
    assert.equal(colors.relativeLuminance('#000000'), 0);
    assert.equal(colors.relativeLuminance('#ffffff'), 1);
    assert.equal(colors.contrastRatio('#000000', '#ffffff'), 21);
    assert.equal(colors.contrastRatio('#123456', '#123456'), 1);
    assert.equal(colors.contrastRatio('#123456', '#ffffff'), colors.contrastRatio('#ffffff', '#123456'));
    assert.ok(colors.contrastRatio('#777777', '#ffffff') < 4.5);
    assert.ok(colors.contrastRatio('#767676', '#ffffff') >= 4.5);
});

test('conversão sRGB → OKLCH → sRGB preserva cores de referência', () => {
    for (const hex of ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#7047c8', '#176d9b', '#14716a', '#808080']) {
        assert.equal(colors.oklchToHex(colors.hexToOklch(hex)), hex, hex);
    }
    const red = colors.hexToOklch('#ff0000');
    assert.ok(Math.abs(red.l - 0.627955) < 0.00001);
    assert.ok(Math.abs(red.c - 0.257683) < 0.00001);
    assert.ok(Math.abs(red.h - 29.2339) < 0.001);
});

test('mapeamento de gamut reduz croma, preserva luminosidade e matiz e não retorna NaN', () => {
    for (const l of [0, 0.01, 0.25, 0.5, 0.9, 0.99, 1]) {
        for (const h of [0, 30, 90, 150, 210, 270, 330]) {
            const mapped = colors.mapToSrgb({ l, c: 0.5, h });
            assert.equal(mapped.l, l);
            assert.equal(mapped.h, h);
            assert.ok(mapped.c <= 0.5 && mapped.c >= 0);
            assert.equal(colors.isInSrgbGamut(mapped), true, JSON.stringify(mapped));
            assert.match(colors.oklchToHex(mapped), /^#[0-9a-f]{6}$/);
        }
    }
    assert.throws(() => colors.mapToSrgb({ l: NaN, c: 0.2, h: 45 }), TypeError);
    assert.throws(() => colors.mapToSrgb({ l: 0.5, c: Infinity, h: 45 }), TypeError);
});

test('composição alfa considera o fundo efetivo e valida entradas', () => {
    assert.equal(colors.compositeHex('#000000', '#ffffff', 0.5), '#808080');
    assert.equal(colors.compositeHex('#ff0000', '#ffffff', 0), '#ffffff');
    assert.equal(colors.compositeHex('#ff0000', '#ffffff', 1), '#ff0000');
    assert.throws(() => colors.compositeHex('#ff0000', '#ffffff', NaN), TypeError);
    assert.ok(colors.contrastRatio('#777777', colors.compositeHex('#000000', '#ffffff', 0.15)) < colors.contrastRatio('#777777', '#ffffff'));
});

test('motor protege os pares após quantização em todas as tonalidades e rejeita cores extremas antigas', () => {
    const accents = new Set(colors.PRESETS.map(preset => preset.color));
    for (const r of ['00', '80', 'ff']) for (const g of ['00', '80', 'ff']) for (const b of ['00', '80', 'ff']) accents.add('#' + r + g + b);
    let combinations = 0;
    for (const accent of accents) for (const tone of ['neutral', 'cool', 'warm']) for (const mode of ['light', 'dark']) {
        const generated = colors.createTheme({ accent, tone, mode });
        combinations += 1;
        for (const pair of generated.contrast) {
            assert.ok(pair.ratio >= pair.minimum, `${accent}/${tone}/${mode}: ${pair.name} ${pair.ratio} < ${pair.minimum}`);
        }
        for (const background of ['--bg-page', '--bg-card', '--surface-muted', '--surface-selected', '--bg-input']) {
            assert.ok(colors.contrastRatio(generated.tokens['--focus-color'], generated.tokens[background]) >= 3, `${accent} foco ${background}`);
        }
        for (const status of ['success', 'warning', 'danger', 'info']) {
            assert.ok(colors.contrastRatio(generated.tokens[`--${status}`], generated.tokens['--bg-card']) >= 4.5);
        }
        assert.equal(generated.tokens['--bg-gradient'], 'none');
        assert.equal(generated.tokens['--bg-body'], generated.tokens['--bg-page']);
        assert.equal(generated.tokens['--text-secondary'], generated.tokens['--text-muted']);
    }
    assert.equal(combinations, 198);
});

test('cor fora da identidade retorna ao roxo padrão; tons e níveis são distinguíveis', () => {
    const white = colors.createTheme({ accent: '#ffffff' });
    assert.notEqual(white.tokens['--primary'], '#ffffff');
    assert.ok(colors.contrastRatio(white.tokens['--primary'], white.tokens['--bg-card']) >= 4.5);
    const normal = colors.createTheme();
    assert.deepEqual(white.tokens, normal.tokens);
    const warm = colors.createTheme({ tone: 'warm' });
    const dark = colors.createTheme({ mode: 'dark' });
    assert.notEqual(normal.tokens['--bg-page'], warm.tokens['--bg-page']);
    assert.notEqual(normal.tokens['--bg-page'], normal.tokens['--bg-card']);
    assert.notEqual(dark.tokens['--bg-page'], dark.tokens['--bg-card']);
    assert.notEqual(normal.tokens['--danger'], dark.tokens['--danger']);
    assert.notEqual(normal.tokens['--on-primary'], dark.tokens['--on-primary']);
});

test('seis tonalidades institucionais são distintas em claro e escuro e não alteram estados semânticos', () => {
    assert.equal(colors.PRESETS.length, 6);
    assert.equal(colors.DEFAULTS.accent, '#7047c8');
    for (const mode of ['light', 'dark']) for (const tone of ['neutral', 'cool', 'warm']) {
        const themes = colors.PRESETS.map(({ color }) => colors.createTheme({ accent: color, tone, mode }));
        assert.equal(new Set(themes.map(theme => theme.tokens['--primary'])).size, 6, mode + '/' + tone);
        for (const theme of themes) {
            assert.ok(colors.PRESETS.some(preset => preset.color === theme.preferences.accent));
            const hue = colors.hexToOklch(theme.tokens['--primary']).h;
            assert.ok(hue >= 275 && hue <= 330, 'matiz institucional: ' + hue);
            for (const status of ['success', 'warning', 'danger', 'info']) {
                assert.equal(theme.tokens['--' + status], themes[0].tokens['--' + status]);
                assert.equal(theme.tokens['--' + status + '-bg'], themes[0].tokens['--' + status + '-bg']);
            }
        }
    }
    for (const accent of ['#176d9b', '#14716a', '#ff0000', '#000000', '#ffffff', '#ffff00', '#ff00ff', '#123456']) {
        assert.equal(colors.normalizePreferences({ accent }).accent, colors.DEFAULTS.accent);
    }
    assert.equal(colors.normalizePreferences({ accent: '#AA91DE' }).accent, '#aa91de');
});

test('entradas inválidas são restritas a preferências conhecidas e nunca viram CSS arbitrário', () => {
    assert.equal(colors.normalizeHex('#AbC'), '#aabbcc');
    assert.equal(colors.normalizeHex('red'), null);
    assert.equal(colors.normalizeHex('url(https://exemplo.invalid)'), null);
    assert.deepEqual(colors.normalizePreferences({ accent: 'var(--x)', tone: 'other', density: null, textSize: '<script>' }), colors.DEFAULTS);
    assert.deepEqual(colors.normalizePreferences(null), colors.DEFAULTS);
    assert.throws(() => colors.readableColor('#888888', ['#000000', '#ffffff'], 7, 'dark'), RangeError);
});

function rootFixture(saved = null, dark = false) {
    const values = new Map(saved == null ? [] : [['radar_pdde_appearance_v1', saved]]);
    const classes = new Set(dark ? ['dark-theme'] : []);
    const properties = new Map();
    const listeners = new Map();
    const body = {
        classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) },
        dataset: {}, style: { setProperty: (name, value) => properties.set(name, value) }
    };
    const root = {
        RadarColorSystem: colors,
        localStorage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
        document: { body, addEventListener: (name, handler) => listeners.set(name, handler), dispatchEvent() {} },
        requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
        CustomEvent: class CustomEvent { constructor(name, options) { this.type = name; this.detail = options.detail; } },
        MutationObserver: class MutationObserver { constructor(callback) { root.observe = callback; } observe() {} }
    };
    return { root, properties, values, classes, listeners };
}

test('aparência exige ativação explícita e observa o toggle existente sem trocar persistência de negócio', () => {
    const { root, properties, classes, values } = rootFixture(JSON.stringify({ accent: '#176d9b', tone: 'warm' }), true);
    const controller = createController(root);
    assert.equal(controller.install({ enabled: false }), false);
    assert.equal(properties.size, 0);
    assert.equal(controller.install({ enabled: true }), true);
    assert.equal(controller.getPreferences().mode, 'dark');
    assert.equal(controller.getPreferences().accent, colors.DEFAULTS.accent);
    assert.equal(JSON.parse(values.get('radar_pdde_appearance_v1')).accent, colors.DEFAULTS.accent);
    assert.equal(controller.getPreferences().tone, 'warm');
    const darkBackground = properties.get('--bg-page');
    classes.delete('dark-theme');
    root.observe();
    assert.equal(controller.getPreferences().mode, 'light');
    assert.notEqual(properties.get('--bg-page'), darkBackground);
    controller.setPreferences({ density: 'compact', textSize: 'large' });
    assert.equal(properties.get('--radar-control-height'), '36px');
    assert.equal(properties.get('--radar-base-font-size'), '16px');
    assert.deepEqual([...values.keys()], ['radar_pdde_appearance_v1']);
    assert.equal(JSON.parse(values.get('radar_pdde_appearance_v1')).accent, colors.DEFAULTS.accent);
    assert.equal(controller.setPreferences({ accent: '#9068d1' }).accent, '#9068d1');
    assert.equal(JSON.parse(values.get('radar_pdde_appearance_v1')).accent, '#9068d1');
    assert.equal(controller.setPreferences({ accent: '#14716a' }).accent, colors.DEFAULTS.accent);
});

test('preferências corrompidas ou bloqueio do storage não impedem uso e não expõem estado mutável', () => {
    const { root } = rootFixture('{invalid');
    const controller = createController(root);
    assert.equal(controller.install({ enabled: true }), true);
    assert.equal(controller.getPreferences().accent, colors.DEFAULTS.accent);
    root.localStorage.setItem = () => { throw new Error('blocked'); };
    assert.equal(controller.setPreferences({ accent: '#7946a5' }).accent, '#7946a5');
    const exported = controller.getPreferences();
    exported.accent = '#ff0000';
    assert.equal(controller.getPreferences().accent, '#7946a5');
    const theme = controller.getTheme();
    theme.tokens['--primary'] = '#ff0000';
    assert.notEqual(controller.getTheme().tokens['--primary'], '#ff0000');
});
