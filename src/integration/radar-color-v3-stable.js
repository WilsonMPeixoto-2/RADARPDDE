(function expose(root, factory) {
    'use strict';
    if (typeof module !== 'undefined' && module.exports) module.exports = { createStableLayer: factory };
    if (root?.document) root.RadarColorStableLayer = factory;
}(typeof window !== 'undefined' ? window : globalThis, function createStableLayer(root, engine, policy) {
    'use strict';
    const document = root.document;
    if (!document?.head || !document.createElement || !engine.compileColors
        || !root.CSS?.supports?.('color', 'var(--radar-color-probe, #ffffff)')) return null;
    // One private rule is updated as a unit. No new DOM nodes on interaction.
    const sheetNode = document.createElement('style');
    sheetNode.textContent = ':root {}';
    sheetNode.id = 'radar-stable-color-palette';
    document.head.append(sheetNode);
    let paletteStyle;
    try { paletteStyle = sheetNode.sheet?.cssRules?.[0]?.style; } catch (_error) { /* CSP or unavailable CSSOM. */ }
    if (!paletteStyle) { sheetNode.remove(); return null; }

    const composerFactory = typeof module !== 'undefined' && module.exports
        ? require('../domain/radar-color-v4-composition.js').createComposer : root.RadarColorComposition;
    const composer = composerFactory?.(engine);
    const sheets = new Set();
    const declarations = new Set();
    const sourceColors = new Map();
    const tokens = new Map();
    const cache = new Map();
    const cacheLimit = 24;
    let preferences = engine.normalize();
    let lastCSS = '';
    let sourceWrites = 0;
    let publications = 0;
    let queued = false;
    let started = false;

    function sourceEntry(color, role, baseRole) {
        const key = baseRole + ':' + role + ':' + color;
        if (sourceColors.has(key)) return sourceColors.get(key);
        const neutral = new Map(engine.PRESETS.map(preset => [preset.id, engine.transform(color, { accent: preset.id }, baseRole)]));
        const variable = [...neutral.values()].some(value => value !== color);
        const thermal = baseRole === 'surface' && [-100, 100].some(temperature => engine.transform(color, { temperature }, baseRole) !== color);
        const composable = composer?.canCompose(color, role) === true;
        const entry = { color, role, baseRole, neutral, variable, thermal, composable };
        sourceColors.set(key, entry);
        return entry;
    }

    function reference(source, role, baseRole) {
        const entry = sourceEntry(source.original, role, baseRole);
        if (!entry.variable && !entry.thermal && !entry.composable) return source.token;
        const key = baseRole + ':' + role + ':' + source.token;
        if (!tokens.has(key)) {
            tokens.set(key, { name: '--radar-color-' + tokens.size, source, entry });
            cache.clear();
        }
        // Preserve exact source color/alpha/format at reset through the fallback.
        return 'var(' + tokens.get(key).name + ', ' + source.token + ')';
    }

    function bindRule(rule) {
        const style = rule.style;
        if (!style || declarations.has(style)) return;
        declarations.add(style);
        // Take the original values and priorities before editing any longhand.
        const entries = Array.from(style).filter(key => policy.colorsOnly.test(key)).map(key => ({
            key, value: style.getPropertyValue(key), priority: style.getPropertyPriority(key)
        }));
        for (const { key, value, priority } of entries) {
            if (!value || !/#[\da-f]{3,8}\b|rgba?\(/i.test(value) || /\burl\s*\(/i.test(value)) continue;
            // Branded Excel export control must keep its original vendor green.
            if (rule.selectorText?.includes('.pendency-export-button')) continue;
            const baseRole = policy.surface.test(key) ? 'surface' : 'color';
            const role = composer?.roleFor(rule.selectorText, key, baseRole) || baseRole;
            const next = engine.compileColors(value, source => reference(source, role, baseRole));
            if (next === value || (!key.startsWith('--') && !root.CSS.supports(key, next))) continue;
            style.setProperty(key, next, priority);
            sourceWrites++;
        }
    }

    function walk(rules) {
        for (const rule of rules) {
            bindRule(rule);
            if (rule.cssRules) walk(rule.cssRules);
        }
    }

    function scan() {
        for (const sheet of Array.from(document.styleSheets)) {
            if (sheets.has(sheet) || !policy.owns(sheet)) continue;
            let rules;
            try { rules = sheet.cssRules; } catch (_error) { continue; }
            walk(rules);
            sheets.add(sheet);
        }
    }

    function renderPalette() {
        const { accent, temperature, composition = 'faithful' } = preferences;
        const key = accent + ':' + temperature + ':' + composition;
        if (cache.has(key)) return cache.get(key);
        const calculated = new Map();
        const css = [];
        for (const { name, source, entry } of tokens.values()) {
            if (!calculated.has(entry)) {
                const neutral = entry.neutral.get(accent);
                const color = entry.composable && composition !== 'faithful'
                    ? composer.compose(entry.color, neutral, preferences, entry.role)
                    : temperature && entry.thermal
                        ? engine.transform(entry.color, preferences, entry.baseRole) : neutral;
                calculated.set(entry, color);
            }
            const next = engine.formatColor(source, calculated.get(entry));
            if (next !== source.token) css.push(name + ':' + next + ';');
        }
        const output = css.join('');
        cache.set(key, output);
        if (cache.size > cacheLimit) cache.delete(cache.keys().next().value);
        return output;
    }

    function apply() {
        scan();
        const css = renderPalette();
        if (css === lastCSS) return 0;
        paletteStyle.cssText = css;
        lastCSS = css;
        publications++;
        return 1;
    }

    function schedule() {
        if (queued) return;
        queued = true;
        root.requestAnimationFrame(() => { queued = false; apply(); });
    }

    function install() {
        if (started) return true;
        started = true;
        new root.MutationObserver(schedule).observe(document.head, { childList: true });
        document.addEventListener('load', event => { if (event.target?.tagName === 'LINK') schedule(); }, true);
        return true;
    }

    function setPreferences(input) {
        preferences = engine.normalize(input);
        return apply();
    }

    return Object.freeze({ install, setPreferences, refresh: apply,
        getCoverage: () => ({ sheets: sheets.size, declarations: declarations.size, properties: sourceWrites,
            tokens: tokens.size, sourceWrites, publications, stable: true, composition: Boolean(composer) }) });
}));
