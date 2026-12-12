(function exposeRadarAppearance(root, factory) {
    'use strict';
    if (typeof module !== 'undefined' && module.exports) module.exports = { createController: factory };
    if (root?.document && !root.RadarAppearance) root.RadarAppearance = factory(root);
}(typeof window !== 'undefined' ? window : globalThis, function createRadarAppearance(root) {
    'use strict';
    const runtimeConfig = root.RADAR_PDDE_CONFIG;
    const production = runtimeConfig?.deploymentTarget === 'production';
    const STORAGE_KEY = production ? 'radar_pdde_appearance_v4' : 'radar_pdde_appearance_v2_preview';
    const THEME_STORAGE_KEY = 'radar_pdde_theme';
    let installed = false;
    let initialAppearance;
    let preferences;
    let theme;
    let panel;
    let restoreFocus;
    let oldOverflow = '';
    let persistenceAvailable = true;
    let themePersistenceAvailable = true;
    let lastDark;
    let temperatureInput;
    let temperatureValue;
    let temperatureFrame = null;
    let temperaturePending = false;
    let temperatureDirty = false;

    function element(tag, className, text) {
        const node = root.document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    function button(text, action, className = '') {
        const node = element('button', 'radar-appearance-option ' + className, text);
        node.type = 'button';
        node.addEventListener('click', action);
        return node;
    }

    function currentMode() {
        return root.document.body.classList.contains('dark-theme') ? 'dark' : 'light';
    }

    function normalizeAppearance(value) {
        const normalized = root.RadarColorV2.normalize(value);
        if (!root.RadarColorV2Layer.getCoverage().composition) delete normalized.composition;
        return normalized;
    }

    function readPreferences() {
        try {
            const saved = root.localStorage.getItem(STORAGE_KEY);
            return normalizeAppearance(saved === null ? initialAppearance : JSON.parse(saved));
        } catch (_error) {
            return normalizeAppearance(initialAppearance);
        }
    }

    function persistPreferences() {
        temperatureDirty = false;
        try {
            root.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
            persistenceAvailable = true;
        } catch (_error) {
            persistenceAvailable = false;
        }
    }

    function updateTemperatureControl() {
        if (!temperatureInput) return;
        const { temperature } = preferences;
        const displayed = temperature > 0 ? '+' + temperature : String(temperature);
        const description = temperature === 0
            ? 'Original (0)'
            : `${temperature < 0 ? 'Fria' : 'Acolhedora'} (${displayed})`;
        if (temperatureInput.valueAsNumber !== temperature) temperatureInput.value = String(temperature);
        if (temperatureInput.getAttribute('aria-valuetext') !== description) {
            temperatureInput.setAttribute('aria-valuetext', description);
        }
        // Reuse the text node so dragging doesn't trigger document-wide
        // observers that react to inserted or removed children.
        if (temperatureValue.data !== displayed) temperatureValue.data = displayed;
    }

    function updateSaveState() {
        if (!panel) return;
        const state = panel.querySelector('[data-appearance-save-state]');
        const message = persistenceAvailable && themePersistenceAvailable
            ? 'Suas preferências ficam salvas neste navegador.'
            : 'Preferências aplicadas nesta sessão. O navegador não permitiu salvá-las.';
        if (state.textContent !== message) state.textContent = message;
    }

    function updateControls() {
        if (!panel?.open) return;
        panel.querySelectorAll('[data-appearance-setting]').forEach(node => {
            const selected = node.dataset.appearanceSetting === 'mode'
                ? currentMode() === node.dataset.appearanceValue
                : (preferences[node.dataset.appearanceSetting] ?? (node.dataset.appearanceSetting === 'composition' ? 'faithful' : undefined)) === node.dataset.appearanceValue;
            if (node.getAttribute('aria-pressed') !== String(selected)) {
                node.setAttribute('aria-pressed', String(selected));
            }
        });
        updateTemperatureControl();
        updateSaveState();
        if (panel.querySelector('.radar-appearance-details').open) updateContrast();
    }

    function updateContrast() {
        const sample = panel.querySelector('.radar-appearance-sample');
        const heading = sample.querySelector('h3');
        const canvas = root.document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        const rgba = value => {
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = value;
            ctx.fillRect(0, 0, 1, 1);
            return Array.from(ctx.getImageData(0, 0, 1, 1).data);
        };
        const over = (fg, bg) => bg.map((v, i) => i === 3 ? 255 : Math.round(v * (1 - fg[3]/255) + fg[i] * fg[3]/255));
        const asHex = v => '#' + v.slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join('');
        let bg = [255,255,255,255];
        for (const node of [root.document.body, panel, sample]) bg = over(rgba(root.getComputedStyle(node).backgroundColor), bg);
        const fg = over(rgba(root.getComputedStyle(heading).color), bg);
        const preset = root.RadarColorV2.PRESETS.find(p => p.id === preferences.accent);
        const format = n => n.toFixed(1).replace('.', ',') + ':1';
        panel.querySelector('[data-appearance-contrast-main]').textContent =
            format(root.RadarColorV2.contrast(asHex(fg), asHex(bg)));
        panel.querySelector('[data-appearance-contrast-button]').textContent =
            format(root.RadarColorV2.contrast('#ffffff', preset.color));
    }

    function apply() {
        if (!installed) return false;
        temperaturePending = false;
        const body = root.document.body;
        root.RadarColorV2Layer.setPreferences(preferences);
        theme = { mode: currentMode(), coverage: root.RadarColorV2Layer.getCoverage() };
        if (body.dataset.radarDensity !== preferences.density) body.dataset.radarDensity = preferences.density;
        if (body.dataset.radarTextSize !== preferences.textSize) body.dataset.radarTextSize = preferences.textSize;
        if (body.dataset.radarTemperature !== String(preferences.temperature)) body.dataset.radarTemperature = preferences.temperature;
        if (body.dataset.radarAccent !== preferences.accent) body.dataset.radarAccent = preferences.accent;
        lastDark = theme.mode === 'dark';
        updateControls();
        root.document.dispatchEvent(new root.CustomEvent('radar:appearance-changed', {
            detail: { ...preferences, mode: theme.mode }
        }));
        return true;
    }

    function setPreferences(patch) {
        if (!installed) return false;
        preferences = normalizeAppearance({ ...preferences, ...patch });
        persistPreferences();
        apply();
        return { ...preferences };
    }

    function saveTemperature() {
        if (temperatureDirty) {
            persistPreferences();
            updateSaveState();
        }
    }

    function flushTemperature() {
        if (!temperaturePending) return;
        apply();
        if (temperatureFrame !== null) return;
        temperatureFrame = root.requestAnimationFrame(() => {
            temperatureFrame = null;
            flushTemperature();
        });
    }

    function commitTemperature() {
        flushTemperature();
        saveTemperature();
    }

    function previewTemperature() {
        const temperature = temperatureInput.valueAsNumber;
        if (preferences.temperature === temperature) return;
        preferences = { ...preferences, temperature };
        temperatureDirty = true;
        updateTemperatureControl();
        // Coalesce the initial inputs before the browser renders. Subsequent
        // inputs share the outstanding frame and keep only the latest value.
        if (!temperaturePending && temperatureFrame === null) root.queueMicrotask(flushTemperature);
        temperaturePending = true;
    }

    function setMode(mode) {
        if (!['light', 'dark'].includes(mode) || mode === currentMode()) return;
        const isDark = mode === 'dark';
        root.document.body.classList.toggle('dark-theme', isDark);
        root.updateThemeIcon(isDark);
        // O painel grava apenas a preferência visual local. O comando do cabeçalho é independente.
        try {
            root.localStorage.setItem(THEME_STORAGE_KEY, mode);
            themePersistenceAvailable = true;
        } catch (_error) {
            themePersistenceAvailable = false;
        }
        apply();
    }

    function choiceRow(setting, values) {
        const row = element('div', 'radar-appearance-choices');
        for (const option of values) {
            const node = button(option.label, () => setting === 'mode'
                ? setMode(option.value) : setPreferences({ [setting]: option.value }));
            node.dataset.appearanceSetting = setting;
            node.dataset.appearanceValue = option.value;
            node.setAttribute('aria-pressed', 'false');
            if (option.color) {
                const swatch = element('span', 'radar-appearance-swatch');
                swatch.setAttribute('aria-hidden', 'true');
                swatch.style.backgroundColor = option.color;
                node.prepend(swatch);
            }
            row.append(node);
        }
        return row;
    }

    function choices(title, setting, values) {
        const section = element('fieldset', 'radar-appearance-section');
        section.append(element('legend', '', title), choiceRow(setting, values));
        return section;
    }

    function paletteControl() {
        const labels = { indigo: 'Índigo violáceo', orchid: 'Orquídea' };
        const accents = root.RadarColorV2.PRESETS.map(preset => ({
            value: preset.id,
            label: labels[preset.id] || preset.label,
            color: preset.color,
            experimental: preset.experimental
        }));
        const palette = choices('Tonalidade do RADAR', 'accent', accents.filter(accent => !accent.experimental));
        palette.classList.add('radar-appearance-palette');
        const proposals = element('details', 'radar-appearance-proposals');
        proposals.append(
            element('summary', '', 'Tons em avaliação'),
            choiceRow('accent', accents.filter(accent => accent.experimental))
        );
        palette.append(proposals);
        return palette;
    }

    function temperatureControl() {
        const section = element('div', 'radar-appearance-section radar-appearance-temperature');
        const heading = element('div', 'radar-appearance-temperature-heading');
        const label = element('label', '', 'Temperatura das superfícies');
        label.htmlFor = 'radar-appearance-temperature';
        const value = element('span', 'radar-appearance-temperature-value');
        value.setAttribute('aria-hidden', 'true');
        temperatureValue = root.document.createTextNode('');
        value.append(temperatureValue);
        heading.append(label, value);

        temperatureInput = element('input', 'radar-appearance-range');
        temperatureInput.id = label.htmlFor;
        temperatureInput.type = 'range';
        const limit = root.RadarColorV2.TEMPERATURE_LIMIT;
        temperatureInput.min = String(-limit);
        temperatureInput.max = String(limit);
        temperatureInput.step = '1';
        temperatureInput.addEventListener('input', previewTemperature);
        temperatureInput.addEventListener('change', commitTemperature);

        const scale = element('div', 'radar-appearance-temperature-scale');
        scale.setAttribute('aria-hidden', 'true');
        for (const name of ['Fria', 'Original', 'Acolhedora']) scale.append(element('span', '', name));
        const restore = button('Restaurar temperatura', () => setPreferences({ temperature: 0 }));
        section.append(heading, temperatureInput, scale, restore);
        return section;
    }

    function close() {
        if (!panel?.open) return;
        panel.close();
    }

    function buildPanel() {
        panel = element('dialog', 'radar-appearance-dialog');
        panel.id = 'radar-appearance-panel';
        panel.setAttribute('aria-labelledby', 'radar-appearance-title');
        panel.setAttribute('aria-describedby', 'radar-appearance-description');
        const header = element('header', 'radar-appearance-header');
        const heading = element('div');
        heading.append(element('p', 'radar-appearance-eyebrow', production ? 'RADAR PDDE' : 'PREVIEW · DADOS FICTÍCIOS'));
        const title = element('h2', '', 'Aparência');
        title.id = 'radar-appearance-title';
        heading.append(title);
        const closeButton = button('Fechar', close, 'radar-appearance-close');
        closeButton.setAttribute('aria-label', 'Fechar aparência');
        header.append(heading, closeButton);
        panel.append(header);
        const description = element('p', 'radar-appearance-description', 'Ajuste a leitura, os espaços e as tonalidades de roxo e lilás do RADAR para trabalhar com conforto.');
        description.id = 'radar-appearance-description';
        panel.append(description);
        panel.append(choices('Modo de leitura', 'mode', [{ value: 'light', label: 'Claro' }, { value: 'dark', label: 'Escuro' }]));
        panel.append(paletteControl());
        panel.append(temperatureControl());
        if (root.RadarColorV2Layer.getCoverage().composition) {
            const composition = choices('Composição cromática', 'composition', [
                { value: 'faithful', label: 'Fiel à V3' },
                { value: 'integrated', label: 'Integrada' },
                { value: 'expressive', label: 'Expressiva' }
            ]);
            composition.append(element('p', 'radar-appearance-composition-note', 'Integrada e Expressiva coordenam as cores de fundos, cartões, campos, tabelas e textos sem mudar a organização das telas.'));
            panel.append(composition);
        }
        panel.append(choices('Espaçamento', 'density', [
            { value: 'comfortable', label: 'Confortável' }, { value: 'compact', label: 'Compacto' }
        ]));
        panel.append(choices('Tamanho do texto', 'textSize', [
            { value: 'standard', label: 'Padrão' }, { value: 'large', label: 'Ampliado' }
        ]));
        const sample = element('section', 'radar-appearance-sample');
        sample.setAttribute('aria-label', 'Exemplo das cores selecionadas');
        sample.append(element('p', 'radar-appearance-eyebrow', 'PRÉVIA DA LEITURA'));
        sample.append(element('h3', '', 'Informação em primeiro plano'));
        sample.append(element('p', '', 'Texto de apoio com contraste e superfícies que ajudam a separar o conteúdo.'));
        const badges = element('div', 'radar-appearance-sample-badges');
        badges.append(element('span', 'is-success', 'Conferido'), element('span', 'is-warning', 'Atenção'), element('span', 'is-danger', 'Pendente'));
        sample.append(badges);
        panel.append(sample);
        const details = element('details', 'radar-appearance-details');
        details.append(element('summary', '', 'Como as cores são ajustadas'));
        details.append(element('p', '', 'A tonalidade escolhida ajusta as cores por família e preserva gradientes, transparências e destaques. Na composição Fiel à V3, o centro mantém as cores de referência. Integrada e Expressiva também ajustam os fundos e os textos de cada componente.'));
        const measures = element('dl', 'radar-appearance-measures');
        const textRatio = element('dd');
        textRatio.dataset.appearanceContrastMain = 'true';
        const buttonRatio = element('dd');
        buttonRatio.dataset.appearanceContrastButton = 'true';
        measures.append(element('dt', '', 'Texto / amostra'), textRatio, element('dt', '', 'Branco / acento de referência'), buttonRatio);
        details.append(measures, element('p', 'radar-appearance-disclaimer', 'Medição ilustrativa da amostra sobre fundos sólidos e do acento de referência; não mede gradientes nem certifica toda a interface.'));
        details.addEventListener('toggle', () => {
            if (details.open && panel.open) updateContrast();
        });
        panel.append(details);
        const footer = element('footer', 'radar-appearance-footer');
        footer.append(button('Restaurar aparência padrão', reset, 'radar-appearance-reset'));
        const saveState = element('p');
        saveState.dataset.appearanceSaveState = 'true';
        saveState.setAttribute('role', 'status');
        footer.append(saveState);
        panel.append(footer);
        panel.addEventListener('click', event => {
            if (event.target !== panel) return;
            const rect = panel.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
        });
        panel.addEventListener('close', () => {
            commitTemperature();
            root.document.body.style.overflow = oldOverflow;
            if (restoreFocus?.isConnected) restoreFocus.focus({ preventScroll: true });
        });
        root.document.body.append(panel);
    }

    function open() {
        if (!installed) return false;
        if (!panel) buildPanel();
        if (panel.open) return true;
        if (root.RadarColorV2Layer.getCoverage().stable) root.RadarColorV2Layer.refresh();
        restoreFocus = root.document.activeElement;
        oldOverflow = root.document.body.style.overflow;
        panel.querySelector('.radar-appearance-proposals').open = root.RadarColorV2.PRESETS.some(
            preset => preset.id === preferences.accent && preset.experimental
        );
        updateTemperatureControl();
        panel.showModal();
        root.document.body.style.overflow = 'hidden';
        updateControls();
        panel.querySelector('.radar-appearance-close').focus();
        return true;
    }

    function reset() {
        if (!installed) return false;
        setPreferences(initialAppearance);
        return true;
    }

    function canInstall() {
        const context = root.RadarDataContext;
        if (!production) {
            return root.RadarHumanUxPreviewDemo?.isAllowed(runtimeConfig, context?.capabilities || {}) === true;
        }
        const auth = root.RadarAuthContext;
        return runtimeConfig.environment === 'production'
            && runtimeConfig.dataMode === 'supabase-production'
            && runtimeConfig.activeRepository === 'supabase'
            && runtimeConfig.productionActivationApproved === true
            && runtimeConfig.supabase?.connectionEnabled === true
            && context?.ready === true && context.capabilities?.remote === true
            && root.RadarAuthGate?.phase === 'authenticated'
            && Boolean(auth?.user?.id && auth.authorization?.role)
            && auth.user.id === context.authentication?.user?.id
            && auth.authorization.role === context.authentication?.authorization?.role;
    }

    function install(options = {}) {
        if (installed) return true;
        if (options.enabled !== true || !root?.document?.body || !root.RadarColorV2 || !root.RadarColorV2Layer) return false;
        if (!canInstall()) return false;
        const toggle = root.document.getElementById('theme-toggle-btn');
        if (!toggle) return false;
        const trigger = element('button', 'bell-button radar-appearance-open');
        trigger.type = 'button';
        trigger.id = 'radar-appearance-trigger';
        trigger.dataset.radarAppearanceOpen = 'true';
        trigger.title = production ? 'Aparência' : 'Aparência (Preview com dados fictícios)';
        trigger.setAttribute('aria-haspopup', 'dialog');
        const symbol = root.document.createElementNS('http://www.w3.org/2000/svg','svg');
        symbol.setAttribute('viewBox','0 0 24 24');
        symbol.setAttribute('width','20');
        symbol.setAttribute('height','20');
        symbol.setAttribute('fill','none');
        symbol.setAttribute('stroke','currentColor');
        symbol.setAttribute('stroke-width','1.8');
        symbol.setAttribute('aria-hidden','true');
        const outline = root.document.createElementNS('http://www.w3.org/2000/svg','path');
        outline.setAttribute('d','M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 0-4h-.5a1.5 1.5 0 0 1 0-3H17a4 4 0 0 0 4-4c0-4-4-7-9-7Z');
        symbol.append(outline);
        for (const [cx,cy] of [[7.5,10],[10,6.5],[14,6.5],[17.5,9.5]]) {
            const dot = root.document.createElementNS('http://www.w3.org/2000/svg','circle');
            dot.setAttribute('cx', String(cx));
            dot.setAttribute('cy', String(cy));
            dot.setAttribute('r','0.9');
            dot.setAttribute('fill','currentColor');
            symbol.append(dot);
        }
        trigger.append(symbol, element('span', '', 'Aparência'));
        toggle.after(trigger);
        root.RadarColorV2Layer.install();
        initialAppearance = { ...root.RadarColorV2.DEFAULTS, composition: 'faithful', ...options.initialAppearance };
        preferences = readPreferences();
        // Normaliza também a persistência legada, sem tocar em dados operacionais.
        persistPreferences();
        installed = true;
        root.addEventListener('pagehide', saveTemperature);
        root.document.body.classList.add('radar-appearance-enabled');
        apply();
        root.document.addEventListener('click', event => {
            const trigger = event.target?.closest?.('[data-radar-appearance-open]');
            if (!trigger) return;
            event.preventDefault();
            open();
        });
        new root.MutationObserver(() => {
            if (lastDark !== root.document.body.classList.contains('dark-theme')) apply();
        }).observe(root.document.body, { attributes: true, attributeFilter: ['class'] });
        return true;
    }

    return Object.freeze({ install, open, close, reset, setPreferences,
        getPreferences: () => preferences ? { ...preferences, mode: currentMode() } : null,
        getTheme: () => theme ? { mode: theme.mode, coverage: { ...theme.coverage } } : null });
}));
