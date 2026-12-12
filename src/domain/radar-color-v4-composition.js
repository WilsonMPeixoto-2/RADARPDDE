(function expose(root, factory) {
    'use strict';
    if (typeof module !== 'undefined' && module.exports) module.exports = { createComposer: factory };
    if (root?.document) root.RadarColorComposition = factory;
}(typeof window !== 'undefined' ? window : globalThis, function createComposer(engine) {
    'use strict';
    // Explicit structural roles; never infer a status or a vendor brand from hue.
    const properties = Object.freeze({
        '--bg-page': 'canvas', '--bg-body': 'canvas', '--bg-card': 'card',
        '--bg-card-hover': 'field', '--bg-input': 'field', '--bg-header': 'header',
        '--bg-sidebar': 'panel', '--table-header-bg': 'table',
        '--expressiva-lilac': 'section', '--expressiva-mist': 'card',
        '--text-main': 'ink', '--text-primary': 'ink', '--text-muted': 'muted', '--expressiva-ink': 'ink'
    });
    // [lightness shift, chroma floor, hue offset, dark lightness shift, dark chroma floor]
    const roles = Object.freeze({
        canvas: [0.028, 0.028, -22, 0.014, 0.043],
        card: [0.012, 0.014, 12, 0.025, 0.036],
        header: [0.025, 0.025, -8, 0.030, 0.046],
        panel: [0.014, 0.020, 9, 0.020, 0.040],
        field: [0.028, 0.036, 16, 0.032, 0.049],
        table: [0.030, 0.037, 27, 0.034, 0.052],
        section: [0.026, 0.040, 32, 0.032, 0.052]
    });
    const protectedColors = new Set(('047857 10b981 ecf9f5 087a49 066a41 15803d 6ee7b7 edf9f2 217346 185c37 34d399 a7f3d0 e6f6ee 8bb8a0 b91c1c ef4444 f87171 fca5a5 b4232c fecaca fef0f0 fff1f2 fff0f1 9f1239 92400e d97706 f59e0b fcf4eb fff1df bd6506 b45309 fff7e6 fbbf24 fde68a 2563eb 1d4ed8 60a5fa 3b82f6 eaf2ff 4257a6 eef1ff edf4ff 2054b3').split(' ').map(value => '#' + value));
    const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
    const hueDelta = (a, b) => ((a - b + 540) % 360) - 180;
    const foregrounds = new Map();
    const anchorHues = new Map(engine.PRESETS.map(preset => [preset.id, engine.toLch(preset.color).h]));

    function selectorRole(selector) {
        const value = selector.trim();
        if (/\[aria-pressed|\.active\b|:hover|:focus|:disabled|\.badge|\.stat-icon|\.nav-item|\.pendency-export-button/i.test(value)) return null;
        if (/(?:^|\s)body(?:\.[\w-]+)*$/.test(value)) return 'canvas';
        if (/(?:^|[\s>])header\.top-header$/.test(value)) return 'header';
        if (/(?:^|[\s>])(?:\.search-bar-container|\.cycle-b-result-filter-status select)$/.test(value)) return 'field';
        if (/(?:^|[\s>])(?:\.cycle-b-dashboard-card|\.card-stat|\.panel-card|\.school-programs-card|\.cycle-b-wallet-mobile-card|\.pendency-mobile-card|\.modal-content|\.pendency-preview-drawer|\.pendency-detail-drawer)$/.test(value)) return 'card';
        if (/(?:^|[\s>])(?:table\.data-table th|\.prontuario-evaluation-table\s*>\s*thead th|\.invoice-document-list-head)$/.test(value)) return 'table';
        if (/(?:^|[\s>])(?:\.panel-header|\.cycle-b-overlap-note|\.pendency-active-summary|\.corrective-effect-panel|\.prontuario-school-header|\.reanalysis-guidance)$/.test(value)) return 'section';
        return null;
    }

    function textRole(selector) {
        const value = selector.trim();
        if (/\[aria-pressed|\.active\b|:hover|:focus|:disabled|\.badge|\.stat-icon|\.nav-item/i.test(value)) return null;
        if (/(?:^|[\s>])(?:\.page-title h1|\.dashboard-list-heading|\.cycle-b-dashboard-card \.stat-value|table\.data-table td)$/.test(value)) return 'ink';
        if (/(?:^|[\s>])(?:\.page-title p|\.stat-label|\.cycle-b-card-detail|\.cycle-b-result-filter-status label|table\.data-table th|table\.data-table small|\.radar-context-explanation|\.radar-context-caption)$/.test(value)) return 'muted';
        return null;
    }

    function roleFor(selector, key, baseRole) {
        if (Object.hasOwn(properties, key)) return properties[key];
        if (!selector || (key !== 'color' && !/^background(?:-color|-image)?$/.test(key))) return baseRole;
        const candidates = selector.split(',').map(key === 'color' ? textRole : selectorRole);
        return candidates[0] && candidates.every(role => role === candidates[0]) ? candidates[0] : baseRole;
    }

    function canCompose(color, role) {
        if (protectedColors.has(color)) return false;
        const { l, c, h } = engine.toLch(color);
        if (role === 'ink' || role === 'muted') return l >= 0.12 && c <= 0.10 && (c < 0.012 || (h >= 230 && h <= 350));
        if (!Object.hasOwn(roles, role)) return false;
        return (l >= 0.86 || (l >= 0.09 && l <= 0.38))
            && c <= 0.065 && (c < 0.012 || (h >= 230 && h <= 350));
    }

    function composeInk(color, neutral, preferences, role) {
        const p = engine.toLch(neutral);
        const lightForeground = engine.toLch(color).l >= 0.68;
        const l = lightForeground ? Math.max(p.l, role === 'muted' ? 0.77 : 0.91)
            : Math.min(p.l, role === 'muted' ? 0.43 : 0.26);
        const h = clamp(anchorHues.get(preferences.accent) + (role === 'muted' ? 8 : -6), 238, 350);
        return engine.fromLch({ l, c: clamp(p.c * 0.9 + 0.008, 0.012, 0.065), h });
    }

    function referenceForegrounds(preferences, dark) {
        const { accent } = preferences;
        const key = accent + ':' + dark;
        if (!foregrounds.has(key)) {
            const list = dark ? ['#f5f3f7', '#9f9aa8'] : ['#201a30', '#21162f', '#6b607e', '#6e637d'];
            foregrounds.set(key, list.map((color, index) => composeInk(color, engine.transform(color, { accent }), preferences, index < (dark ? 1 : 2) ? 'ink' : 'muted')));
        }
        return foregrounds.get(key);
    }

    function compose(color, neutral, preferences, role) {
        if (!canCompose(color, role) || !['integrated', 'expressive'].includes(preferences.composition)) return neutral;
        if (role === 'ink' || role === 'muted') return composeInk(color, neutral, preferences, role);
        const [lightShift, lightChroma, offset, darkShift, darkChroma] = roles[role];
        const p = engine.toLch(neutral);
        const dark = engine.toLch(color).l < 0.4;
        const strength = preferences.composition === 'expressive' ? 1.7 : 1;
        const weight = Math.abs(preferences.temperature) / 100;
        const baseHue = clamp(anchorHues.get(preferences.accent) + offset, 238, 350);
        const hue = baseHue + hueDelta(preferences.temperature < 0 ? 255 : 338, baseHue) * weight * 0.50;
        const targetL = dark ? Math.min(0.38, p.l + darkShift * strength) : Math.max(0.89, p.l - lightShift * strength - weight * 0.007);
        const targetC = Math.max(p.c, (dark ? darkChroma : lightChroma) * strength);
        const references = referenceForegrounds(preferences, dark);
        // Fit only the structural surface. Keep the approved primary and status roles.
        for (let i = 0; i <= 16; i++) {
            const l = clamp(targetL + (dark ? -1 : 1) * i * 0.008, 0.09, 0.995);
            const next = engine.fromLch({ l, c: Math.min(0.09, targetC), h: hue });
            if (references.every(fg => engine.contrast(fg, next) >= 4.5)) return next;
        }
        return neutral;
    }

    return Object.freeze({ roleFor, canCompose, compose });
}));
