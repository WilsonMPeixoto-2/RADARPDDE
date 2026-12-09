(function exposeRadarColorSystem(root, factory) {
    'use strict';
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root?.document) root.RadarColorSystem = api;
}(typeof window !== 'undefined' ? window : globalThis, function createRadarColorSystem() {
    'use strict';

    // Original RADAR implementation. Color-space definitions: CSS Color 4;
    // luminance/contrast: WCAG 2.2. No code imported from a theme package.
    // https://www.w3.org/TR/css-color-4/#ok-lab
    // https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
    const DEFAULTS = Object.freeze({ accent: '#7047c8', tone: 'neutral', density: 'comfortable', textSize: 'standard' });
    const PRESETS = Object.freeze([
        Object.freeze({ id: 'radar', label: 'Roxo RADAR', color: '#7047c8' }),
        Object.freeze({ id: 'lavender', label: 'Lavanda', color: '#aa91de' }),
        Object.freeze({ id: 'lilac', label: 'Lilás', color: '#9068d1' }),
        Object.freeze({ id: 'violet', label: 'Violeta intenso', color: '#6336b5' }),
        Object.freeze({ id: 'amethyst', label: 'Ametista', color: '#7946a5' }),
        Object.freeze({ id: 'deep-purple', label: 'Roxo profundo', color: '#4c287e' })
    ]);
    const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
    const degrees = value => ((value % 360) + 360) % 360;

    function normalizeHex(value) {
        if (typeof value !== 'string') return null;
        const text = value.trim();
        if (/^#[\da-f]{6}$/i.test(text)) return text.toLowerCase();
        if (/^#[\da-f]{3}$/i.test(text)) return '#' + [...text.slice(1)].map(character => character + character).join('').toLowerCase();
        return null;
    }

    function normalizePreferences(value = {}) {
        const input = value && typeof value === 'object' ? value : {};
        const accent = normalizeHex(input.accent);
        return {
            // A identidade institucional é um contrato do motor, não só do painel.
            // Preferências antigas (inclusive cores livres) retornam ao roxo padrão.
            accent: PRESETS.some(preset => preset.color === accent) ? accent : DEFAULTS.accent,
            tone: ['neutral', 'cool', 'warm'].includes(input.tone) ? input.tone : DEFAULTS.tone,
            density: input.density === 'compact' ? 'compact' : DEFAULTS.density,
            textSize: input.textSize === 'large' ? 'large' : DEFAULTS.textSize
        };
    }

    function hexToRgb(value) {
        const hex = normalizeHex(value);
        if (!hex) throw new TypeError('Use uma cor hexadecimal válida.');
        return [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16) / 255);
    }

    function rgbToHex(rgb) {
        return '#' + rgb.map(channel => Math.round(clamp(channel) * 255).toString(16).padStart(2, '0')).join('');
    }

    function toLinear(channel) {
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    }

    function fromLinear(channel) {
        return channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055;
    }

    function relativeLuminance(hex) {
        const [red, green, blue] = hexToRgb(hex).map(toLinear);
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    }

    function contrastRatio(first, second) {
        const a = relativeLuminance(first);
        const b = relativeLuminance(second);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }

    function hexToOklch(hex) {
        const [red, green, blue] = hexToRgb(hex).map(toLinear);
        const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
        const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
        const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
        const lightness = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
        const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
        const b = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
        const chroma = Math.hypot(a, b);
        return { l: lightness, c: chroma, h: chroma < 0.00001 ? 285 : degrees(Math.atan2(b, a) * 180 / Math.PI) };
    }

    function oklchToLinearRgb(color) {
        const h = degrees(color.h) * Math.PI / 180;
        const a = Math.cos(h) * color.c;
        const b = Math.sin(h) * color.c;
        const l = (color.l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
        const m = (color.l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
        const s = (color.l - 0.0894841775 * a - 1.2914855480 * b) ** 3;
        return [
            4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
        ];
    }

    function isInSrgbGamut(color) {
        return oklchToLinearRgb(color).every(channel => Number.isFinite(channel) && channel >= -0.000001 && channel <= 1.000001);
    }

    function mapToSrgb(color) {
        if (!color || ![color.l, color.c, color.h].every(Number.isFinite)) throw new TypeError('Coordenadas OKLCH inválidas.');
        const result = { l: clamp(color.l), c: Math.max(0, color.c), h: degrees(color.h) };
        if (isInSrgbGamut(result)) return result;
        let low = 0;
        let high = result.c;
        // Preserve hue and perceptual lightness, reducing only out-of-gamut chroma.
        for (let step = 0; step < 28; step += 1) {
            const middle = (low + high) / 2;
            if (isInSrgbGamut({ ...result, c: middle })) low = middle;
            else high = middle;
        }
        result.c = low;
        return result;
    }

    function oklchToHex(color) {
        return rgbToHex(oklchToLinearRgb(mapToSrgb(color)).map(fromLinear));
    }

    function compositeHex(foreground, background, opacity) {
        if (!Number.isFinite(opacity)) throw new TypeError('Opacidade inválida.');
        const alpha = clamp(opacity);
        const back = hexToRgb(background);
        return rgbToHex(hexToRgb(foreground).map((channel, index) => channel * alpha + back[index] * (1 - alpha)));
    }

    function readableColor(seed, backgrounds, minimum, direction) {
        const source = typeof seed === 'string' ? hexToOklch(seed) : seed;
        const passes = hex => backgrounds.every(background => contrastRatio(hex, background) >= minimum);
        const original = oklchToHex(source);
        if (passes(original)) return original;
        const edge = direction === 'light' ? 1 : 0;
        let failing = source.l;
        let passing = edge;
        const fallback = oklchToHex({ ...source, l: edge });
        if (!passes(fallback)) throw new RangeError('Os fundos não admitem uma cor comum com o contraste solicitado.');
        for (let step = 0; step < 26; step += 1) {
            const middle = (failing + passing) / 2;
            const hex = oklchToHex({ ...source, l: middle });
            if (passes(hex)) passing = middle;
            else failing = middle;
        }
        return oklchToHex({ ...source, l: passing });
    }

    function createTheme(input = {}) {
        const options = input && typeof input === 'object' ? input : {};
        const preferences = normalizePreferences(options);
        const mode = options.mode === 'dark' ? 'dark' : 'light';
        const dark = mode === 'dark';
        const direction = dark ? 'light' : 'dark';
        const seed = hexToOklch(preferences.accent);
        const tone = { neutral: { h: 285, c: 0.004 }, cool: { h: 252, c: 0.012 }, warm: { h: 76, c: 0.012 } }[preferences.tone];
        const surface = (l, c = tone.c) => oklchToHex({ l, c, h: tone.h });
        const brand = (l, c = Math.min(seed.c, 0.19)) => oklchToHex({ l, c, h: seed.h });
        const page = surface(dark ? 0.19 : 0.974);
        const card = surface(dark ? 0.235 : 0.998, dark ? tone.c : tone.c * 0.2);
        const raised = surface(dark ? 0.28 : 1, dark ? tone.c : 0);
        const muted = surface(dark ? 0.265 : 0.958);
        const selected = brand(dark ? 0.325 : 0.934, Math.min(seed.c, dark ? 0.045 : 0.024));
        const inputBackground = surface(dark ? 0.215 : 0.987, tone.c * 0.8);
        const surfaces = [page, card, raised, muted, selected, inputBackground];
        const text = readableColor({ l: dark ? 0.95 : 0.25, c: 0.012, h: tone.h }, surfaces, 10.5, direction);
        const secondary = readableColor({ l: dark ? 0.77 : 0.46, c: 0.015, h: tone.h }, surfaces, 5.5, direction);
        const auxiliary = readableColor({ l: dark ? 0.70 : 0.51, c: 0.012, h: tone.h }, surfaces, 4.7, direction);
        // Preservar a diferença perceptual entre as tonalidades, inclusive no escuro.
        // O padrão mantém a mesma luminosidade; o ajuste final respeita o contraste.
        const defaultLightness = hexToOklch(DEFAULTS.accent).l;
        const accentLightness = dark
            ? clamp(0.78 + (seed.l - defaultLightness) * 0.22, 0.72, 0.84)
            : clamp(seed.l, 0.40, 0.56);
        const primary = readableColor({ l: accentLightness, c: Math.min(seed.c, dark ? 0.14 : 0.21), h: seed.h }, surfaces, 4.7, direction);
        const primaryHover = readableColor({ ...hexToOklch(primary), l: hexToOklch(primary).l + (dark ? 0.035 : -0.035) }, surfaces, 4.7, direction);
        const primaryForeground = contrastRatio('#ffffff', primary) >= contrastRatio('#15131b', primary) ? '#ffffff' : '#15131b';
        const focus = readableColor(primary, surfaces, 3.2, direction);
        const border = readableColor({ l: dark ? 0.59 : 0.64, c: 0.012, h: tone.h }, [card, inputBackground, page, muted], 3.15, direction);
        const navBackground = brand(0.22, Math.min(seed.c, 0.035));
        const navActive = brand(0.35, Math.min(seed.c, 0.075));
        const navHover = brand(0.29, Math.min(seed.c, 0.045));
        const navText = readableColor({ l: 0.97, c: 0.006, h: seed.h }, [navBackground, navActive, navHover], 9, 'light');
        const navMuted = readableColor({ l: 0.75, c: 0.025, h: seed.h }, [navBackground, navActive, navHover], 4.8, 'light');
        const tokens = {
            '--bg-page': page, '--bg-body': page, '--bg-card': card, '--bg-sidebar': card,
            '--bg-card-hover': muted, '--bg-hover': muted, '--bg-input': inputBackground, '--bg-header': card,
            '--surface-muted': muted, '--surface-raised': raised, '--surface-selected': selected,
            '--text-main': text, '--text-muted': secondary, '--text-secondary': secondary, '--text-auxiliary': auxiliary, '--text-dark': text,
            '--primary': primary, '--primary-color': primary, '--primary-hover': primaryHover, '--on-primary': primaryForeground,
            '--primary-dark': brand(dark ? 0.48 : 0.37), '--primary-glow': primary + (dark ? '22' : '14'),
            '--accent-plum': brand(0.39), '--accent-plum-light': primary, '--accent-lavender': brand(dark ? 0.84 : 0.66, 0.1),
            '--border-color': surface(dark ? 0.35 : 0.88), '--border-hover': border,
            '--control-border': border, '--border-focus': focus, '--focus-color': focus,
            '--table-header-bg': muted, '--table-stripe-bg': surface(dark ? 0.25 : 0.978),
            '--table-selected-bg': selected, '--table-selected-text': text,
            '--sidebar-active-bg': selected, '--toggle-na-bg': muted, '--bg-gradient': 'none',
            '--nav-bg': navBackground, '--nav-text': navText, '--nav-muted': navMuted,
            '--nav-active-bg': navActive, '--nav-active-text': navText, '--nav-hover-bg': navHover,
            '--nav-border': brand(0.40, 0.025), '--nav-accent': brand(0.80, Math.min(seed.c, 0.13)),
            '--selection-bg': primary, '--selection-text': primaryForeground,
            '--shadow-sm': dark ? '0 2px 6px #00000024' : '0 2px 6px #19152608',
            '--shadow-md': dark ? '0 12px 32px #00000040' : '0 12px 32px #1915260c',
            '--shadow-glow': 'none',
            '--radar-control-height': preferences.density === 'compact' ? '36px' : '42px',
            '--radar-row-padding': preferences.density === 'compact' ? '9px' : '13px',
            '--radar-base-font-size': preferences.textSize === 'large' ? '16px' : '14px',
            '--radar-number-tracking': '-0.035em'
        };
        const pairs = [
            ...surfaces.map((background, index) => ({ name: `Texto principal / superfície ${index + 1}`, foreground: text, background, minimum: 10.5 })),
            ...surfaces.map((background, index) => ({ name: `Texto secundário / superfície ${index + 1}`, foreground: secondary, background, minimum: 5.5 })),
            ...surfaces.map((background, index) => ({ name: `Texto auxiliar / superfície ${index + 1}`, foreground: auxiliary, background, minimum: 4.7 })),
            ...surfaces.map((background, index) => ({ name: `Destaque / superfície ${index + 1}`, foreground: primary, background, minimum: 4.7 })),
            { name: 'Botão principal', foreground: primaryForeground, background: primary, minimum: 4.5 },
            { name: 'Botão principal ao apontar', foreground: primaryForeground, background: primaryHover, minimum: 4.5 },
            { name: 'Menu lateral', foreground: navText, background: navBackground, minimum: 9 },
            { name: 'Menu lateral selecionado', foreground: navText, background: navActive, minimum: 9 },
            { name: 'Texto secundário do menu', foreground: navMuted, background: navActive, minimum: 4.8 },
            ...[card, inputBackground, page, muted].map((background, index) => ({ name: `Contorno de controle ${index + 1}`, foreground: border, background, minimum: 3.15 }))
        ];
        for (const [name, h] of [['success', 158], ['warning', 76], ['danger', 27], ['info', 250]]) {
            const background = oklchToHex({ l: dark ? 0.29 : 0.95, c: dark ? 0.038 : 0.024, h });
            const foreground = readableColor({ l: dark ? 0.80 : 0.43, c: 0.14, h }, [...surfaces, background], 4.7, direction);
            tokens[`--${name}`] = foreground;
            tokens[`--${name}-bg`] = background;
            tokens[`--${name}-foreground`] = foreground;
            pairs.push({ name: `Estado ${name}`, foreground, background, minimum: 4.7 });
        }
        tokens['--danger-action'] = tokens['--danger'];
        tokens['--on-danger'] = contrastRatio('#ffffff', tokens['--danger']) >= contrastRatio('#15131b', tokens['--danger']) ? '#ffffff' : '#15131b';
        pairs.push({ name: 'Ação destrutiva', foreground: tokens['--on-danger'], background: tokens['--danger-action'], minimum: 4.5 });
        const contrast = pairs.map(pair => ({ ...pair, ratio: contrastRatio(pair.foreground, pair.background) }));
        return { mode, preferences, tokens, contrast };
    }

    return Object.freeze({ DEFAULTS, PRESETS, normalizeHex, normalizePreferences, hexToOklch, mapToSrgb, oklchToHex,
        isInSrgbGamut, relativeLuminance, contrastRatio, compositeHex, readableColor, createTheme });
}));
