(function exposeRadarAppearance(root, factory) {
    'use strict';
    if (typeof module !== 'undefined' && module.exports) module.exports = { createController: factory };
    if (root?.document && !root.RadarAppearance) root.RadarAppearance = factory(root);
}(typeof window !== 'undefined' ? window : globalThis, function createRadarAppearance(root) {
    'use strict';
    const STORAGE_KEY = 'radar_pdde_appearance_v1';
    let installed = false;
    let preferences;
    let theme;
    let panel;
    let restoreFocus;
    let oldOverflow = '';
    let persistenceAvailable = true;
    let lastDark;
    let transitionFrame = 0;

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

    function readPreferences() {
        try {
            return root.RadarColorSystem.normalizePreferences(JSON.parse(root.localStorage.getItem(STORAGE_KEY) || '{}'));
        } catch (_error) {
            return root.RadarColorSystem.normalizePreferences();
        }
    }

    function persistPreferences() {
        try {
            root.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
            persistenceAvailable = true;
        } catch (_error) {
            persistenceAvailable = false;
        }
    }

    function updateControls() {
        if (!panel) return;
        panel.querySelectorAll('[data-appearance-setting]').forEach(node => {
            const selected = node.dataset.appearanceSetting === 'mode'
                ? currentMode() === node.dataset.appearanceValue
                : preferences[node.dataset.appearanceSetting] === node.dataset.appearanceValue;
            node.setAttribute('aria-pressed', String(selected));
        });
        panel.querySelector('[data-appearance-save-state]').textContent = persistenceAvailable
            ? 'Suas preferências ficam salvas neste navegador.'
            : 'Preferências aplicadas nesta sessão. O navegador não permitiu salvá-las.';
        panel.querySelector('[data-appearance-contrast-main]').textContent =
            root.RadarColorSystem.contrastRatio(theme.tokens['--text-main'], theme.tokens['--bg-card']).toFixed(1).replace('.', ',') + ':1';
        panel.querySelector('[data-appearance-contrast-button]').textContent =
            root.RadarColorSystem.contrastRatio(theme.tokens['--on-primary'], theme.tokens['--primary']).toFixed(1).replace('.', ',') + ':1';
    }

    function apply() {
        if (!installed) return false;
        const body = root.document.body;
        theme = root.RadarColorSystem.createTheme({ ...preferences, mode: currentMode() });
        body.classList.add('radar-theme-changing');
        for (const [name, value] of Object.entries(theme.tokens)) body.style.setProperty(name, value);
        body.dataset.radarDensity = preferences.density;
        body.dataset.radarTextSize = preferences.textSize;
        body.dataset.radarTone = preferences.tone;
        body.style.colorScheme = theme.mode;
        lastDark = theme.mode === 'dark';
        root.cancelAnimationFrame?.(transitionFrame);
        // Background and foreground switch together, including inherited colors.
        transitionFrame = root.requestAnimationFrame(() => {
            transitionFrame = root.requestAnimationFrame(() => body.classList.remove('radar-theme-changing'));
        });
        updateControls();
        root.document.dispatchEvent(new root.CustomEvent('radar:appearance-changed', {
            detail: { ...preferences, mode: theme.mode }
        }));
        return true;
    }

    function setPreferences(patch) {
        if (!installed) return false;
        preferences = root.RadarColorSystem.normalizePreferences({ ...preferences, ...patch });
        persistPreferences();
        apply();
        return { ...preferences };
    }

    function setMode(mode) {
        if (!['light', 'dark'].includes(mode) || mode === currentMode()) return;
        if (typeof root.toggleTheme === 'function') root.toggleTheme();
        else return;
        apply();
    }

    function choices(title, setting, values) {
        const section = element('fieldset', 'radar-appearance-section');
        if (setting === 'accent') section.classList.add('radar-appearance-palette');
        section.append(element('legend', '', title));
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
        section.append(row);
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
        heading.append(element('p', 'radar-appearance-eyebrow', 'SEU AMBIENTE DE TRABALHO'));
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
        panel.append(choices('Tonalidade do RADAR', 'accent', root.RadarColorSystem.PRESETS.map(preset => ({ value: preset.color, label: preset.label, color: preset.color }))));
        panel.append(choices('Tom das superfícies', 'tone', [
            { value: 'neutral', label: 'Neutro' }, { value: 'cool', label: 'Frio' }, { value: 'warm', label: 'Acolhedor' }
        ]));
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
        details.append(element('p', '', 'A tonalidade escolhida mantém a identidade roxa e lilás do RADAR. O motor ajusta luminosidade e intensidade em cada modo de leitura para preservar a legibilidade. As cores dos estados de análise e das pendências continuam independentes.'));
        const measures = element('dl', 'radar-appearance-measures');
        const textRatio = element('dd');
        textRatio.dataset.appearanceContrastMain = 'true';
        const buttonRatio = element('dd');
        buttonRatio.dataset.appearanceContrastButton = 'true';
        measures.append(element('dt', '', 'Texto / cartão'), textRatio, element('dt', '', 'Texto / botão'), buttonRatio);
        details.append(measures, element('p', 'radar-appearance-disclaimer', 'Medições destes pares de cores; não representam certificação de acessibilidade de toda a interface.'));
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
            root.document.getElementById('radar-appearance-open')?.setAttribute('aria-expanded', 'false');
            root.document.body.style.overflow = oldOverflow;
            if (restoreFocus?.isConnected) restoreFocus.focus({ preventScroll: true });
        });
        root.document.body.append(panel);
    }

    function open() {
        if (!installed) return false;
        if (!panel) buildPanel();
        if (panel.open) return true;
        restoreFocus = root.document.activeElement;
        oldOverflow = root.document.body.style.overflow;
        updateControls();
        panel.showModal();
        root.document.getElementById('radar-appearance-open')?.setAttribute('aria-expanded', 'true');
        root.document.body.style.overflow = 'hidden';
        panel.querySelector('.radar-appearance-close').focus();
        return true;
    }

    function reset() {
        if (!installed) return false;
        setPreferences(root.RadarColorSystem.DEFAULTS);
        setMode('light');
        return true;
    }

    function install(options = {}) {
        if (installed) return true;
        if (options.enabled !== true || !root?.document?.body || !root.RadarColorSystem) return false;
        preferences = readPreferences();
        // Normaliza também a persistência legada, sem tocar em dados operacionais.
        persistPreferences();
        installed = true;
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

    function mountHeader() {
        const anchor = root.document.getElementById('theme-toggle-btn');
        if (!anchor || !install({ enabled: true })) return false;
        if (root.document.getElementById('radar-appearance-open')) return true;
        const trigger = element('button', 'bell-button radar-appearance-open');
        trigger.type = 'button';
        trigger.id = 'radar-appearance-open';
        trigger.title = 'Personalizar aparência';
        trigger.setAttribute('aria-label', trigger.title);
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('data-radar-appearance-open', '');
        trigger.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.5 1.5 0 0 1 1.1-2.6h1a4 4 0 0 0 4-4 9 9 0 0 0-9-8Z"/><circle cx="7" cy="11" r=".8"/><circle cx="10" cy="7" r=".8"/><circle cx="15" cy="7" r=".8"/><circle cx="17" cy="11" r=".8"/></svg>';
        anchor.before(trigger);
        return true;
    }

    return Object.freeze({ install, mountHeader, open, close, reset, setPreferences,
        getPreferences: () => preferences ? { ...preferences, mode: currentMode() } : null,
        getTheme: () => theme ? { mode: theme.mode, tokens: { ...theme.tokens }, contrast: theme.contrast.map(pair => ({ ...pair })) } : null });
}));
