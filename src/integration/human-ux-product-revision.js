(function installHumanUxProductRevision(root) {
    'use strict';

    if (!root?.document) return;
    const doc = root.document;
    let installed = false;
    let frame = null;
    let retryTimer = null;
    let attempts = 0;

    function isAllowed() {
        return root.RadarHumanUxPreviewDemo?.isAllowed?.(
            root.RADAR_PDDE_CONFIG,
            root.RadarApplicationServices?.data?.repository?.capabilities?.() || {}
        ) === true;
    }

    function make(tag, className, text) {
        const node = doc.createElement(tag);
        node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function installCompactExerciseLabel() {
        const select = doc.getElementById('exercise-select');
        if (!select || select.dataset.productLabel) return;
        select.dataset.productLabel = 'true';
        const narrow = root.matchMedia('(max-width: 900px)');
        const update = () => {
            for (const option of select.options) {
                const year = option.value.match(/^\d{4}$/)?.[0];
                if (!year) continue;
                if (!option.dataset.fullLabel) option.dataset.fullLabel = option.textContent;
                const label = narrow.matches ? year : option.dataset.fullLabel;
                if (option.textContent !== label) option.textContent = label;
            }
        };
        // Só abrevia o rótulo visual. Valor, exercício e autoridade não mudam.
        narrow.addEventListener('change', update);
        new MutationObserver(update).observe(select, { childList: true, subtree: true });
        update();
    }

    function decorateShell() {
        installCompactExerciseLabel();
        const logo = doc.querySelector('.sidebar-logo');
        if (logo && !logo.dataset.productRevision) {
            logo.dataset.productRevision = 'true';
            const mark = logo.querySelector('svg');
            if (mark) {
                mark.setAttribute('aria-hidden', 'true');
                mark.innerHTML = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>';
            }
            const subtitle = logo.querySelector('.logo-sub');
            if (subtitle) subtitle.textContent = 'Gestão de recursos escolares';
        }
        const footer = doc.querySelector('.sidebar-footer');
        const profile = doc.querySelector('.profile-switcher');
        const logout = doc.getElementById('auth-logout-button');
        if (footer && profile && profile.parentElement !== footer) footer.appendChild(profile);
        if (footer && logout && logout.parentElement !== footer) footer.appendChild(logout);
        const actions = doc.querySelector('.header-actions');
        if (actions && !doc.getElementById('radar-appearance-open')) {
            const appearance = make('button', 'btn radar-appearance-open');
            appearance.id = 'radar-appearance-open';
            appearance.type = 'button';
            appearance.setAttribute('data-radar-appearance-open', '');
            appearance.setAttribute('aria-label', 'Personalizar aparência');
            appearance.title = 'Cores, superfícies e conforto de leitura';
            appearance.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.5 1.5 0 0 1 1.1-2.6h1a4 4 0 0 0 4-4 9 9 0 0 0-9-8Z"/><circle cx="7" cy="11" r=".8"/><circle cx="10" cy="7" r=".8"/><circle cx="15" cy="7" r=".8"/><circle cx="17" cy="11" r=".8"/></svg><span>Aparência</span>';
            actions.appendChild(appearance);
        }
    }

    function decoratePage() {
        if (!installed || !isAllowed()) return;
        const main = doc.getElementById('main-container');
        if (!main) return;
        const school = Boolean(main.querySelector('.prontuario-school-header'));
        const wallet = Boolean(main.querySelector('.school-filter-panel'));
        const dashboard = Boolean(main.querySelector('.cycle-b-dashboard-stats'));
        const view = school ? 'school' : wallet ? 'wallet' : dashboard ? 'dashboard' : 'other';
        if (main.dataset.productView !== view) main.dataset.productView = view;
        const title = main.querySelector('.page-title');
        if (title && !title.querySelector('.product-page-eyebrow')) {
            const text = school ? 'Prontuário da unidade' : wallet ? 'Gestão da carteira' : dashboard ? 'Visão de trabalho' : 'RADAR PDDE';
            title.prepend(make('span', 'product-page-eyebrow', text));
        }
        const schoolPanel = main.querySelector('.school-filter-panel');
        if (schoolPanel && !schoolPanel.dataset.productRevision) {
            schoolPanel.dataset.productRevision = 'true';
            const heading = schoolPanel.querySelector('h2');
            if (heading) heading.textContent = 'Localizar e selecionar escolas';
            const helper = schoolPanel.querySelector('.school-filter-header p');
            if (helper) helper.textContent = 'Monte um recorte para analisar, comparar ou preparar comunicações.';
        }
        // A fila existente conserva motivos, relógios, capacidades e destinos.
        // Só a composição muda: trabalho primeiro, cadastro em seguida.
        const queue = main.querySelector('#cycle-b-action-queue');
        if (queue?.parentElement && !queue.parentElement.classList.contains('product-work-queue-column')) {
            queue.parentElement.classList.add('product-work-queue-column');
        }
    }

    function schedule() {
        if (frame !== null) return;
        frame = root.requestAnimationFrame(() => {
            frame = null;
            decoratePage();
        });
    }

    function install() {
        if (installed || !isAllowed()) return installed;
        if (!root.RadarCycleBCarteira || !root.RadarAppearance || !root.RadarSchoolWorkbench
            || !root.RadarSchoolCommunication) return false;
        doc.body.classList.add('radar-product-preview');
        if (!root.RadarAppearance.install({ enabled: true })) return false;
        root.RadarSchoolWorkbench.install({ enabled: true });
        // As ferramentas de trabalho podem não se aplicar ao perfil simulado.
        // A aparência não depende de uma capacidade de comunicação institucional.
        root.RadarSchoolCommunication.install({ enabled: true });
        installed = true;
        decorateShell();
        decoratePage();
        const main = doc.getElementById('main-container');
        if (main) new MutationObserver(schedule).observe(main, { childList: true, subtree: true });
        root.addEventListener('radar:application-services-ready', schedule);
        return true;
    }

    function attemptInstall() {
        if (retryTimer !== null) root.clearTimeout(retryTimer);
        retryTimer = null;
        if (installed || !isAllowed() || install()) return;
        // A extensão legada da Carteira instala-se após o bootstrap do app.
        // Retry limitado evita perder uma capacidade por ordem de carregamento.
        if (++attempts < 50) retryTimer = root.setTimeout(attemptInstall, 100);
        else root.console?.error?.('Não foi possível iniciar todos os recursos da Preview.');
    }

    root.RadarHumanUxProductRevision = Object.freeze({ install, isAllowed, refresh: schedule });
    // A composição entra depois do bootstrap real e preserva a fonte dos dados.
    root.addEventListener('radar:application-services-ready', attemptInstall, { once: true });
    root.setTimeout(() => {
        Promise.resolve(root.RadarProductExtensionsReady).then(attemptInstall);
    }, 0);
}(typeof window !== 'undefined' ? window : globalThis));
