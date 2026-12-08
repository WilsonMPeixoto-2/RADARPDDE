(function installCycleBDashboardResultContext(root) {
    'use strict';

    let observer = null;

    function activeFilter() {
        return root.RadarCycleBDashboard
            && typeof root.RadarCycleBDashboard.getActiveFilter === 'function'
            ? root.RadarCycleBDashboard.getActiveFilter()
            : 'all';
    }

    function activeFilterLabel() {
        const labels = {
            all: 'Todas as escolas do recorte',
            aberta: 'Providência da escola',
            aguardando: 'Aguardando reanálise',
            bonus: 'Bonificação não lançada',
            assets: 'Bens não encaminhados'
        };
        return labels[activeFilter()] || labels.all;
    }

    function enhanceResultPanel() {
        const profile = typeof root.getRadarAccessProfile === 'function'
            ? root.getRadarAccessProfile()
            : (typeof currentProfile !== 'undefined' ? currentProfile : '');
        if (profile !== 'controlador') return false;
        if (typeof currentView !== 'undefined' && currentView !== 'dashboard') return false;

        const panel = document.querySelector('#main-container .dash-layout > div:first-child .panel-card');
        const header = panel && panel.querySelector('.panel-header');
        const listHeading = header && header.querySelector('.dashboard-list-heading');
        if (!panel || !header || !listHeading) return false;

        let title = header.querySelector('.cycle-b-result-title');
        if (!title) {
            title = document.createElement('h2');
            title.className = 'cycle-b-result-title';
            title.textContent = 'Resultado da carteira';
            header.insertBefore(title, listHeading);
        }

        const firstText = listHeading.querySelector('span:first-child');
        if (firstText && !firstText.textContent.startsWith('Escolas e Carteiras')) {
            firstText.textContent = `Escolas e Carteiras · ${firstText.textContent}`;
        }

        let status = header.querySelector('.cycle-b-result-filter-status');
        if (!status) {
            status = document.createElement('div');
            status.className = 'cycle-b-result-filter-status';
            status.innerHTML = `
                <p class="cycle-b-filter-caption" role="status"><strong>Filtro ativo:</strong> <span data-dashboard-filter-label></span></p>
                <button type="button" class="btn btn-secondary btn-sm" data-clear-dashboard-filter>Limpar recorte</button>
            `;
            header.appendChild(status);
            status.querySelector('[data-clear-dashboard-filter]').addEventListener('click', () => {
                root.changeCycleBDashboardFilter?.('all');
            });
        }
        const label = status.querySelector('[data-dashboard-filter-label]');
        const nextLabel = activeFilterLabel();
        if (label.textContent !== nextLabel) label.textContent = nextLabel;
        status.querySelector('[data-clear-dashboard-filter]').hidden = activeFilter() === 'all';
        return true;
    }

    function install() {
        if (observer) return true;
        observer = new MutationObserver(() => enhanceResultPanel());
        observer.observe(document.getElementById('main-container') || document.body, {
            childList: true,
            subtree: true
        });
        root.addEventListener('resize', enhanceResultPanel);
        root.RadarCycleBDashboardResult = Object.freeze({
            VERSION: '1.1.0',
            enhance: enhanceResultPanel
        });
        enhanceResultPanel();
        return true;
    }

    install();
}(window));
