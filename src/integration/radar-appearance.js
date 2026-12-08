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
        const color = panel.querySelector('#radar-appearance-color');
        const hex = panel.querySelector('#radar-appearance-hex');
        color.value = preferences.accent;
        if (root.document.activeElement !== hex) hex.value = preferences.accent.toUpperCase();
        const defaultMatch = root.RadarColorSystem.PRESETS.some(preset => preset.color === preferences.accent);
        panel.querySelector('[data-appearance-custom-label]').textContent = defaultMatch ? 'Ou escolha sua cor' : 'Cor personalizada';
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
        const description = element('p', 'radar-appearance-description', 'Ajuste a leitura, os espaços e as cores para trabalhar com conforto.');
        description.id = 'radar-appearance-description';
        panel.append(description);
        panel.append(choices('Modo de leitura', 'mode', [{ value: 'light', label: 'Claro' }, { value: 'dark', label: 'Escuro' }]));
        panel.append(choices('Cor de destaque', 'accent', root.RadarColorSystem.PRESETS.map(preset => ({ value: preset.color, label: preset.label, color: preset.color }))));
        const custom = element('div', 'radar-appearance-custom');
        const label = element('label', '', 'Ou escolha sua cor');
        label.htmlFor = 'radar-appearance-color';
        label.dataset.appearanceCustomLabel = 'true';
        const colorRow = element('div', 'radar-appearance-color-row');
        const color = element('input');
        color.type = 'color';
        color.id = 'radar-appearance-color';
        color.addEventListener('input', () => setPreferences({ accent: color.value }));
        const hex = element('input', 'radar-appearance-hex');
        hex.type = 'text';
        hex.id = 'radar-appearance-hex';
        hex.maxLength = 7;
        hex.spellcheck = false;
        hex.setAttribute('aria-label', 'Cor de destaque em hexadecimal');
        hex.setAttribute('placeholder', '#7047C8');
        const error = element('p', 'radar-appearance-input-error');
        error.id = 'radar-appearance-color-error';
        error.setAttribute('role', 'status');
        hex.setAttribute('aria-describedby', error.id);
        const commitColor = () => {
            const value = root.RadarColorSystem.normalizeHex(hex.value);
            if (!value) {
                error.textContent = 'Use uma cor como #7047C8.';
                hex.setAttribute('aria-invalid', 'true');
                return;
            }
            error.textContent = '';
            hex.removeAttribute('aria-invalid');
            setPreferences({ accent: value });
        };
        hex.addEventListener('change', commitColor);
        hex.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); commitColor(); } });
        colorRow.append(color, hex);
        custom.append(label, colorRow, error);
        panel.append(custom);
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
        details.append(element('p', '', 'A cor escolhida origina uma paleta em OKLCH. O RADAR ajusta luminosidade e intensidade para manter textos, botões e estados legíveis. A cor final pode ser adaptada ao modo de leitura.'));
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

    return Object.freeze({ install, open, close, reset, setPreferences,
        getPreferences: () => preferences ? { ...preferences, mode: currentMode() } : null,
        getTheme: () => theme ? { mode: theme.mode, tokens: { ...theme.tokens }, contrast: theme.contrast.map(pair => ({ ...pair })) } : null });
}));
