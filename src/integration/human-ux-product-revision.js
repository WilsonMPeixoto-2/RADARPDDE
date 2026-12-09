(function installHumanUxProductRevision(root) {
    'use strict';

    // A autorização da aparência não é autorização de inicialização de dados.
    // O ensaio remoto é restrito ao Supabase descartável já usado pelo CI.
    function remoteAppearanceAllowed(runtimeConfig = {}, capabilities = {}) {
        if (capabilities.remote !== true || runtimeConfig.productionBlocked === true
            || runtimeConfig.activeRepository !== 'supabase'
            || runtimeConfig.features?.supabaseRepositoryEnabled !== true
            || runtimeConfig.supabase?.connectionEnabled !== true) return false;
        if (runtimeConfig.deploymentTarget === 'production') {
            return runtimeConfig.environment === 'production'
                && runtimeConfig.dataMode === 'supabase-production'
                && runtimeConfig.productionActivationApproved === true;
        }
        if (runtimeConfig.environment !== 'test' || runtimeConfig.dataMode !== 'supabase-preview') return false;
        try {
            const endpoint = new URL(runtimeConfig.supabase.url);
            return ['http:', 'https:'].includes(endpoint.protocol)
                && ['localhost', '127.0.0.1'].includes(endpoint.hostname);
        } catch (_invalidEndpoint) {
            return false;
        }
    }

    if (typeof module === 'object' && module.exports) module.exports = { remoteAppearanceAllowed };
    if (!root?.document) return;
    const doc = root.document;
    let installed = false;
    let frame = null;
    let retryTimer = null;
    let attempts = 0;

    function repositoryCapabilities() {
        return root.RadarApplicationServices?.data?.repository?.capabilities?.() || {};
    }

    function isDemo() {
        return root.RadarHumanUxPreviewDemo?.isAllowed?.(
            root.RADAR_PDDE_CONFIG, repositoryCapabilities()
        ) === true;
    }

    function isAllowed() {
        return isDemo() || remoteAppearanceAllowed(root.RADAR_PDDE_CONFIG, repositoryCapabilities());
    }

    function workspaceReady() {
        return isDemo() || (root.RadarDataContext?.ready === true
            && Boolean(root.RadarAuthContext?.user?.id && root.RadarAuthContext?.authorization?.role));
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
        // O menu lateral da Gestão SME pode exceder a altura útil. Não mover
        // os controles de sessão autenticada para uma região sujeita a recorte
        // nem exigir que o usuário abra o menu móvel para conseguir sair.
        if (isDemo()) {
            const footer = doc.querySelector('.sidebar-footer');
            const profile = doc.querySelector('.profile-switcher');
            const logout = doc.getElementById('auth-logout-button');
            if (footer && profile && profile.parentElement !== footer) footer.appendChild(profile);
            if (footer && logout && logout.parentElement !== footer) footer.appendChild(logout);
        }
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

    function installAuthenticatedHeaderGeometry() {
        const header = doc.querySelector('header.top-header');
        if (!header?.parentElement) return;
        const scrollArea = header.parentElement;
        const update = () => {
            const height = Math.ceil(header.getBoundingClientRect().height);
            if (height > 0) scrollArea.style.setProperty('--radar-product-header-height', `${height}px`);
        };
        update();
        if (typeof root.ResizeObserver === 'function') {
            new root.ResizeObserver(update).observe(header);
        }
    }

    function decoratePage() {
        if (!installed || !isAllowed() || !workspaceReady()) return;
        const main = doc.getElementById('main-container');
        if (!main) return;
        const school = Boolean(main.querySelector('.prontuario-school-header'));
        const wallet = Boolean(main.querySelector('.school-filter-panel'));
        const dashboard = Boolean(main.querySelector('.cycle-b-dashboard-stats'));
        const view = school ? 'school' : wallet ? 'wallet' : dashboard ? 'dashboard' : 'other';
        if (main.dataset.productView !== view) main.dataset.productView = view;
        const title = main.querySelector('.page-title');
        // A identificação da unidade e a navegação já dão contexto ao
        // Prontuário institucional. Não acrescentar uma terceira faixa acima
        // da análise fiscal; manter a composição demonstrativa e demais telas.
        if (title && (!school || isDemo()) && !title.querySelector('.product-page-eyebrow')) {
            const text = school ? 'Prontuário da unidade' : wallet ? 'Gestão da carteira' : dashboard ? 'Visão de trabalho' : 'RADAR PDDE';
            title.prepend(make('span', 'product-page-eyebrow', text));
        }
        const schoolPanel = main.querySelector('.school-filter-panel');
        if (schoolPanel && !schoolPanel.dataset.productRevision) {
            schoolPanel.dataset.productRevision = 'true';
            const heading = schoolPanel.querySelector('h2');
            if (heading) heading.textContent = 'Localizar e selecionar escolas';
            const helper = schoolPanel.querySelector('.school-filter-header p');
            if (helper) helper.textContent = isDemo()
                ? 'Monte um recorte para analisar, comparar ou preparar comunicações.'
                : 'Use os filtros para acompanhar a situação das escolas e continuar sua análise.';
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
        if (installed || !isAllowed() || !workspaceReady()) return installed;
        if (!root.RadarCycleBCarteira || !root.RadarAppearance) return false;
        const demo = isDemo();
        if (demo && (!root.RadarSchoolWorkbench || !root.RadarSchoolCommunication)) return false;
        if (!root.RadarAppearance.install({ enabled: true })) return false;
        doc.body.classList.add('radar-product-preview');
        if (!demo) doc.body.classList.add('radar-product-authenticated');
        // O código demonstrativo de comparação usa um snapshot integral local.
        // No remoto, não interpretar arrays parciais como cobertura de despesas
        // ou pendências. As ferramentas mantêm a própria guarda de demonstração.
        if (demo) {
            root.RadarSchoolWorkbench.install({ enabled: true });
            root.RadarSchoolCommunication.install({ enabled: true });
        }
        installed = true;
        decorateShell();
        if (!demo) installAuthenticatedHeaderGeometry();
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
        else root.console?.error?.('Não foi possível iniciar a aparência do RADAR.');
    }

    root.RadarHumanUxProductRevision = Object.freeze({ install, isAllowed, refresh: schedule });
    // A composição entra depois do bootstrap real e preserva a fonte dos dados.
    root.addEventListener('radar:application-services-ready', attemptInstall, { once: true });
    root.addEventListener('radar:auth-resolved', attemptInstall);
    root.setTimeout(() => {
        Promise.resolve(root.RadarProductExtensionsReady).then(attemptInstall);
    }, 0);
}(typeof window !== 'undefined' ? window : globalThis));
