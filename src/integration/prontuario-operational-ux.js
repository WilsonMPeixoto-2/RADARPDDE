/* global activeSchoolId, bens, notasRegistradas */
(function installRadarProntuarioOperationalUx(root) {
    'use strict';

    if (!root?.document || root.RadarProntuarioOperationalUx) return;

    const SENT_LABEL_PREFIX = 'Consulta enviada à Assessoria para a NF ';
    const CONSOLIDATED_BONUS_LABELS = new Set(['apta', 'inapta']);
    // Prioridades somente da grade de avaliação. Não mudar escola.programasIds.
    // IDs atuais da classificação Básico / Qualidade / Equidade; desconhecidos
    // permanecem sem categoria presumida, após os grupos conhecidos.
    const PROGRAM_PRESENTATION_PRIORITY = Object.freeze({
        BASIC: 0,
        CONECTADA: 1,
        PROEC: 1,
        ED_FAMILIA: 1,
        ADOLESCENCIAS: 1,
        LEITURA: 1,
        TEMPO_APRENDER: 1,
        RECURSOS: 2
    });
    let installed = false;
    let originalRenderProntuario = null;
    let renderedSchoolId = '';
    let locatorState = { context: '', query: '', programId: '' };
    let highlightTimer = 0;

    function text(value) {
        return value == null ? '' : String(value).trim();
    }

    function formatCurrency(value) {
        return Number(value || 0).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function searchText(value) {
        return text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
    }

    function focusRecord(node) {
        if (!node?.isConnected) return false;
        for (let parent = node.parentElement; parent; parent = parent.parentElement) {
            if (parent.tagName === 'DETAILS') parent.open = true;
        }
        if (!node.getClientRects().length) return false;
        root.clearTimeout(highlightTimer);
        root.document.querySelectorAll('.prontuario-record-target').forEach(item => item.classList.remove('prontuario-record-target'));
        node.classList.add('prontuario-record-target');
        if (!node.matches('button, input, select, textarea, a[href], [tabindex]')) node.tabIndex = -1;
        node.scrollIntoView({ block: 'center', behavior: 'auto' });
        node.focus({ preventScroll: true });
        highlightTimer = root.setTimeout(() => node.classList.remove('prontuario-record-target'), 3500);
        return true;
    }

    function addRecordReturn(panel, origin, label) {
        panel.querySelector('[data-prontuario-record-return]')?.remove();
        if (!origin?.isConnected) return;
        const originTab = origin.closest('.tab-content-panel')?.id;
        const button = root.document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-secondary btn-sm prontuario-record-return';
        button.dataset.prontuarioRecordReturn = 'true';
        button.textContent = label || 'Voltar ao ponto de origem';
        button.addEventListener('click', () => {
            if (!origin.isConnected) {
                button.remove();
                return;
            }
            if (originTab) root.activateProntuarioTab?.(originTab);
            focusRecord(origin);
            button.remove();
        });
        panel.prepend(button);
    }

    function openRecord(entity, id, options = {}) {
        if (!['asset', 'invoice', 'program'].includes(entity)) return false;
        const panelId = entity === 'asset' ? 'tab-capital' : 'tab-verificacoes';
        const panel = root.document.getElementById(panelId);
        const attribute = entity === 'asset' ? 'assetId' : entity === 'invoice' ? 'invoiceId' : 'programHeader';
        const selector = entity === 'asset' ? '[data-asset-id]' : entity === 'invoice'
            ? '[data-invoice-id]' : '[data-program-header]';
        const matches = Array.from(panel?.querySelectorAll(selector) || [])
            .filter(node => node.dataset[attribute] === text(id));
        if (matches.length !== 1 || root.activateProntuarioTab?.(panelId) !== true) return false;
        addRecordReturn(panel, options.origin, options.returnLabel);
        return focusRecord(matches[0]);
    }

    function documentLocatorEntries() {
        const rows = getVerificationRows();
        const headers = Array.from(root.document.querySelectorAll('#prontuario-verif-rows [data-program-header]'));
        const names = new Map(headers.map(node => [text(node.dataset.programHeader),
            text(node.querySelector('.program-context-name')?.textContent)]));
        const entries = headers.map(node => ({
            node, label: names.get(text(node.dataset.programHeader)), meta: 'Programa', kind: 'program'
        }));
        rows.forEach(node => {
            const label = text(node.querySelector('.verification-document-name-cell .verification-document-cell strong')?.textContent
                || node.querySelector('.invoice-document-panel-title strong')?.textContent);
            if (label) entries.push({ node, label, meta: names.get(text(node.dataset.programId)), kind: 'document' });
        });
        const schoolId = resolveSchoolId();
        const competence = getActiveCompetenceKey();
        const invoices = getRegisteredInvoices();
        root.document.querySelectorAll('#prontuario-verif-rows [data-invoice-id]').forEach(node => {
            const programId = text(node.closest('[data-program-id]')?.dataset.programId);
            const invoice = invoices.find(item => text(item.id) === text(node.dataset.invoiceId)
                && text(item.escolaId) === schoolId && text(item.compKey) === `${competence}_${programId}`);
            const label = text(node.querySelector('.invoice-document-title-line > strong')?.textContent);
            if (!label) return;
            const description = text(invoice?.desc || invoice?.descricao);
            entries.push({ node, label, kind: 'invoice',
                meta: [names.get(programId), description, text(node.querySelector('.invoice-document-meta > strong')?.textContent)]
                    .filter(Boolean).join(' · '), reference: text(invoice?.numero) });
        });
        return entries;
    }

    function installDocumentLocator() {
        const panel = root.document.getElementById('tab-verificacoes');
        const rows = root.document.getElementById('prontuario-verif-rows');
        if (!panel || !rows) return;
        const context = `${resolveSchoolId()}:${getActiveCompetenceKey()}`;
        if (locatorState.context !== context) locatorState = { context, query: '', programId: '' };
        let form = panel.querySelector('[data-document-locator]');
        if (!form) {
            form = root.document.createElement('form');
            form.id = 'prontuario-document-locator';
            form.className = 'prontuario-document-locator';
            form.dataset.documentLocator = 'true';
            form.setAttribute('role', 'search');
            form.setAttribute('aria-label', 'Localizar neste prontuário');
            form.innerHTML = '<div class="prontuario-locator-fields"><label><span class="prontuario-locator-label">Localizar documento ou despesa neste mês<small id="prontuario-document-scope"></small></span><input id="prontuario-document-query" type="search" aria-label="Localizar documento ou despesa neste mês" placeholder="Número, referência, descrição ou documento" aria-controls="prontuario-document-results" aria-describedby="prontuario-document-scope prontuario-document-count"></label><label class="prontuario-program-jump">Ir para programa<span><select aria-label="Programa de destino"><option value="">Escolha um programa</option></select><button type="button" class="btn btn-secondary btn-sm" data-program-jump>Ir</button></span></label></div><p id="prontuario-document-count" role="status" aria-live="polite"></p><ul id="prontuario-document-results" hidden></ul>';
            const query = form.querySelector('input');
            const select = form.querySelector('select');
            query.addEventListener('input', () => { locatorState.query = query.value; updateDocumentLocator(form); });
            query.addEventListener('keydown', event => {
                if (event.key === 'Escape') {
                    locatorState.query = ''; query.value = ''; updateDocumentLocator(form);
                } else if (event.key === 'ArrowDown') {
                    const first = form.querySelector('li button');
                    if (first) { event.preventDefault(); first.focus(); }
                }
            });
            form.onsubmit = event => {
                event.preventDefault();
                if (root.document.activeElement === query) form.querySelector('li button')?.click();
            };
            select.addEventListener('change', () => {
                locatorState.programId = select.value;
                form.querySelector('[data-program-jump]').disabled = !select.value;
            });
            form.querySelector('[data-program-jump]').addEventListener('click', () => {
                if (select.value) openRecord('program', select.value, { origin: select, returnLabel: 'Voltar ao localizador' });
            });
            form.querySelector('ul').addEventListener('keydown', event => {
                const buttons = Array.from(form.querySelectorAll('li button'));
                const index = buttons.indexOf(root.document.activeElement);
                if (event.key === 'Escape') { event.preventDefault(); query.focus(); }
                if (index < 0 || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
                    : Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
                buttons[next].focus();
            });
            const table = rows.closest('.prontuario-evaluation-table-wrap') || rows.closest('table');
            table?.insertAdjacentElement('beforebegin', form);
        }
        updateDocumentLocator(form);
    }

    function updateDocumentLocator(form) {
        const query = form.querySelector('input');
        if (query.value !== locatorState.query) query.value = locatorState.query;
        const entries = documentLocatorEntries();
        const select = form.querySelector('select');
        const selected = locatorState.programId;
        const programs = entries.filter(entry => entry.kind === 'program');
        const signature = programs.map(entry => `${entry.node.dataset.programHeader}:${entry.label}`).join('|');
        if (select.dataset.options !== signature) {
            select.replaceChildren(new Option('Escolha um programa', ''));
            programs.forEach(entry => select.add(new Option(entry.label, entry.node.dataset.programHeader)));
            select.dataset.options = signature;
        }
        select.value = programs.some(entry => entry.node.dataset.programHeader === selected) ? selected : '';
        form.querySelector('[data-program-jump]').disabled = !select.value;
        const label = text(root.document.querySelector('.comp-sub-tab.active')?.textContent)
            || root.RadarCompetencia?.formatCompetencia?.(getActiveCompetenceKey()) || getActiveCompetenceKey();
        form.querySelector('#prontuario-document-scope').textContent = `Nesta escola · ${label}`;
        const terms = searchText(locatorState.query).split(/\s+/).filter(Boolean);
        const matches = terms.length ? entries.filter(entry => terms.every(term =>
            searchText(`${entry.label} ${entry.meta} ${entry.reference || ''}`).includes(term))) : [];
        matches.sort((left, right) => Number(right.kind === 'invoice') - Number(left.kind === 'invoice'));
        const result = form.querySelector('ul');
        const focused = result.contains(root.document.activeElement) ? root.document.activeElement.dataset.locatorTarget : '';
        result.replaceChildren();
        result.hidden = terms.length === 0;
        form.querySelector('#prontuario-document-count').textContent = !terms.length ? '' : matches.length
            ? `${matches.length} ${matches.length === 1 ? 'resultado' : 'resultados'}. ${matches.length > 12 ? 'Mostrando os 12 primeiros; refine a busca.' : ''}`.trim()
            : 'Nenhum resultado neste mês. Confira a referência ou escolha outra competência.';
        matches.slice(0, 12).forEach(entry => {
            const item = root.document.createElement('li');
            const button = root.document.createElement('button');
            button.type = 'button';
            const targetKey = [entry.kind, entry.node.dataset.invoiceId || '',
                entry.node.dataset.programHeader || entry.node.dataset.programId || '',
                entry.node.dataset.documentKey || ''].join(':');
            button.dataset.locatorTarget = targetKey;
            const title = root.document.createElement('strong'); title.textContent = entry.label;
            const meta = root.document.createElement('span'); meta.textContent = entry.meta || '';
            button.append(title, meta);
            button.addEventListener('click', () => {
                addRecordReturn(form.closest('.tab-content-panel'), query, 'Voltar ao localizador');
                focusRecord(entry.node);
            });
            item.appendChild(button); result.appendChild(item);
            if (focused === targetKey) button.focus({ preventScroll: true });
        });
    }

    function getVerificationRows() {
        return Array.from(root.document.querySelectorAll(
            '#prontuario-verif-rows tr[data-program-id][data-document-key]'
        ));
    }

    function getProgramGroups(rows) {
        const headers = new Map(Array.from(root.document.querySelectorAll(
            '#prontuario-verif-rows tr[data-program-header]'
        )).map(header => [text(header.dataset.programHeader), header]));
        const groups = new Map();
        rows.forEach(row => {
            const programId = text(row.dataset.programId);
            if (!groups.has(programId)) {
                const header = headers.get(programId) || null;
                groups.set(programId, {
                    header,
                    contextCell: header?.querySelector('.program-context-cell')
                        || row.querySelector('td[rowspan]'),
                    rows: [],
                    domRows: header ? [header] : []
                });
            }
            const group = groups.get(programId);
            group.rows.push(row);
            group.domRows.push(row);
        });
        return Array.from(groups.values());
    }

    function getRegisteredInvoices() {
        try {
            return Array.isArray(notasRegistradas) ? notasRegistradas : [];
        } catch (_error) {
            return [];
        }
    }

    function getAssets() {
        try {
            return Array.isArray(bens) ? bens : [];
        } catch (_error) {
            return [];
        }
    }

    function resolveSchoolId(explicitSchoolId = '') {
        const explicit = text(explicitSchoolId);
        if (explicit) return explicit;
        try {
            return text(activeSchoolId) || renderedSchoolId;
        } catch (_error) {
            return renderedSchoolId;
        }
    }

    function invoiceBelongsToContext(invoice, schoolId, competenceKey, programId) {
        if (text(invoice?.escolaId) !== text(schoolId) || text(invoice?.tipo) !== 'permanente') {
            return false;
        }
        const compKey = text(invoice?.compKey);
        if (!compKey) return false;
        if (root.RadarCompetencia?.splitCompetenciaContext) {
            try {
                const context = root.RadarCompetencia.splitCompetenciaContext(compKey);
                return text(context?.competenciaKey) === text(competenceKey)
                    && text(context?.contextId) === text(programId);
            } catch (_error) {
                return false;
            }
        }
        return compKey === `${text(competenceKey)}_${text(programId)}`;
    }

    function inventoryStatusClass(status) {
        if (status === 'Inventariada') return 'is-inventoried';
        if (status === 'Encaminhada') return 'is-forwarded';
        if (status === 'Não encaminhada') return 'is-pending';
        return 'is-missing';
    }

    function createInventoryLinkedEntry(invoice, asset) {
        const entry = root.document.createElement('div');
        const invoiceId = text(invoice?.id);
        const invoiceNumber = text(invoice?.numero) || invoiceId || 'sem número';
        const description = text(invoice?.desc || invoice?.descricao || asset?.item || asset?.descricao)
            || 'Bem permanente';
        const status = text(asset?.status);
        const assetId = text(invoice?.bemId || invoice?.linkedAssetId || invoice?.linked_asset_id);
        const statusLabel = ({
            'Inventariada': 'Bem inventariado',
            'Encaminhada': 'Encaminhada para inventariação',
            'Não encaminhada': 'Aguardando encaminhamento para inventariação'
        })[status] || (asset
            ? 'Situação da inventariação não informada'
            : assetId
                ? 'Bem vinculado indisponível nesta consulta'
                : 'Nota fiscal sem vínculo com bem patrimonial');
        entry.className = 'inventory-document-link';
        entry.dataset.inventoryLinkedInvoiceId = invoiceId;
        entry.setAttribute('role', 'group');
        entry.setAttribute(
            'aria-label',
            `NF ${invoiceNumber}; ${description}; ${formatCurrency(invoice?.valor)}; ${statusLabel}`
        );

        const connector = root.document.createElement('span');
        connector.className = 'inventory-document-link-connector';
        connector.setAttribute('aria-hidden', 'true');
        connector.textContent = '↳';

        const copy = root.document.createElement('span');
        copy.className = 'inventory-document-link-copy';
        const title = root.document.createElement('strong');
        title.textContent = `NF: ${invoiceNumber}`;
        const meta = root.document.createElement('span');
        meta.textContent = `${description} · ${formatCurrency(invoice?.valor)}`;
        copy.append(title, meta);

        const badge = root.document.createElement('span');
        badge.className = `inventory-document-link-status ${inventoryStatusClass(status)}`;
        badge.textContent = statusLabel;
        if (text(asset?.processoInventario)) {
            badge.title = `Processo de inventário: ${text(asset.processoInventario)}`;
        }

        entry.append(connector, copy, badge);
        if (status !== 'Inventariada') {
            const guidance = root.document.createElement('div');
            guidance.className = 'inventory-document-next';
            const message = root.document.createElement('span');
            message.textContent = status === 'Encaminhada'
                ? 'Próxima providência: acompanhar o processamento da inventariação.'
                : status === 'Não encaminhada'
                    ? 'Próxima providência: conferir e registrar o encaminhamento para inventariação.'
                    : 'Próxima providência: conferir o cadastro e o vínculo patrimonial desta nota. Não indica perda física do bem.';
            guidance.appendChild(message);
            entry.appendChild(guidance);
        }
        if (root.document.getElementById('prontuario-tab-capital') && typeof root.activateProntuarioTab === 'function') {
            const button = root.document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-secondary btn-sm inventory-document-open-capital';
            button.dataset.prontuarioNavigation = 'true';
            button.textContent = asset ? 'Ver bem vinculado' : 'Abrir Registro de Capital';
            button.addEventListener('click', () => {
                if (asset) {
                    if (!openRecord('asset', assetId, { origin: button, returnLabel: 'Voltar à nota fiscal' })) {
                        button.textContent = 'Bem indisponível nesta consulta';
                    }
                } else if (root.activateProntuarioTab('tab-capital')) {
                    addRecordReturn(root.document.getElementById('tab-capital'), button, 'Voltar à nota fiscal');
                }
            });
            entry.appendChild(button);
        }
        return entry;
    }

    function decorateInventoryLinks(group, schoolId) {
        const inventoryRow = group.rows.find(row => row.dataset.documentKey === 'encampInventario');
        if (!inventoryRow) return;
        const nameCell = inventoryRow.querySelector('.verification-document-name-cell');
        if (!nameCell) return;

        const existing = nameCell.querySelector('[data-inventory-document-links]');
        const competenceKey = getActiveCompetenceKey();
        const programId = text(inventoryRow.dataset.programId);
        const resolvedSchoolId = resolveSchoolId(schoolId);
        if (!competenceKey || !programId || !resolvedSchoolId) {
            existing?.remove();
            return;
        }

        const permanentInvoices = getRegisteredInvoices().filter(invoice => (
            invoiceBelongsToContext(invoice, resolvedSchoolId, competenceKey, programId)
        ));
        if (!permanentInvoices.length) {
            existing?.remove();
            return;
        }

        const assetsById = new Map(getAssets().filter(asset => text(asset?.escolaId) === resolvedSchoolId)
            .map(asset => [text(asset?.id), asset]));
        const panel = existing || root.document.createElement('div');
        panel.className = 'inventory-document-links';
        panel.dataset.inventoryDocumentLinks = 'true';
        panel.setAttribute(
            'aria-label',
            'Notas fiscais de bens permanentes e situação da inventariação'
        );
        panel.replaceChildren();

        const caption = root.document.createElement('span');
        caption.className = 'inventory-document-links-caption';
        caption.textContent = permanentInvoices.length === 1
            ? '1 nota fiscal de bem permanente'
            : `${permanentInvoices.length} notas fiscais de bens permanentes`;
        panel.appendChild(caption);

        permanentInvoices.forEach(invoice => {
            const assetId = text(invoice?.bemId || invoice?.linkedAssetId || invoice?.linked_asset_id);
            panel.appendChild(createInventoryLinkedEntry(invoice, assetsById.get(assetId) || null));
        });

        if (!existing) {
            nameCell.querySelector('.verification-document-cell')?.insertAdjacentElement('afterend', panel);
        }
    }

    function orderProgramGroupsForPresentation(groups) {
        const rowsContainer = root.document.getElementById('prontuario-verif-rows');
        if (!rowsContainer || groups.length < 2) return groups;

        // Categoria primeiro, preservando a ordem de origem dentro de cada grupo.
        const ordered = groups
            .map((group, sourceIndex) => ({
                group,
                sourceIndex,
                programId: text(group.rows[0]?.dataset?.programId)
            }))
            .sort((left, right) => {
                const leftPriority = PROGRAM_PRESENTATION_PRIORITY[left.programId] ?? 3;
                const rightPriority = PROGRAM_PRESENTATION_PRIORITY[right.programId] ?? 3;
                return leftPriority - rightPriority || left.sourceIndex - right.sourceIndex;
            });

        // A única exceção à ordem original de Qualidade é a posição relativa
        // de Educação Conectada antes de Escola das Adolescências.
        const connectedIndex = ordered.findIndex(item => item.programId === 'CONECTADA');
        const adolescentsIndex = ordered.findIndex(item => item.programId === 'ADOLESCENCIAS');
        if (adolescentsIndex >= 0 && connectedIndex > adolescentsIndex) {
            const [connected] = ordered.splice(connectedIndex, 1);
            ordered.splice(adolescentsIndex, 0, connected);
        }

        // enhance() também roda após alterações incrementais: se a grade já
        // estiver ordenada, não tocar nos nós, nem nos controles em edição.
        if (ordered.every((item, index) => item.sourceIndex === index)) {
            return ordered.map(item => item.group);
        }

        // Preservar a maior subsequência crescente na posição em que já está.
        // Mover somente os blocos restantes, sempre com todas as suas linhas,
        // reduz reflow e mantém o foco/estado dos controles existentes.
        const sourcePositions = ordered.map(item => item.sourceIndex);
        const longestFrom = sourcePositions.map(() => 1);
        for (let i = ordered.length - 1; i >= 0; i -= 1) {
            for (let j = i + 1; j < ordered.length; j += 1) {
                if (sourcePositions[j] > sourcePositions[i]) {
                    longestFrom[i] = Math.max(longestFrom[i], longestFrom[j] + 1);
                }
            }
        }
        const keepPositions = new Set();
        let remaining = Math.max(...longestFrom);
        let lastPosition = -1;
        let lastSource = -1;
        while (remaining > 0) {
            let best = -1;
            for (let i = lastPosition + 1; i < ordered.length; i += 1) {
                if (sourcePositions[i] > lastSource
                    && longestFrom[i] >= remaining
                    && (best === -1 || sourcePositions[i] < sourcePositions[best])) {
                    best = i;
                }
            }
            keepPositions.add(best);
            lastPosition = best;
            lastSource = sourcePositions[best];
            remaining -= 1;
        }

        for (let i = ordered.length - 1; i >= 0; i -= 1) {
            if (keepPositions.has(i)) continue;
            const reference = ordered[i + 1]?.group.domRows[0] || null;
            ordered[i].group.domRows.forEach(row => rowsContainer.insertBefore(row, reference));
        }

        return ordered.map(item => item.group);
    }

    function decorateProgramGroup(group) {
        const firstRow = group.header || group.rows[0];
        if (!firstRow || !group.contextCell) return;

        firstRow.classList.add('program-block-start');
        group.contextCell.classList.add('program-context-cell');

        const competenceLabel = group.contextCell.querySelector(':scope > strong');
        const programName = group.contextCell.querySelector(':scope > span');
        if (competenceLabel) competenceLabel.classList.add('program-context-competence');
        if (programName) programName.classList.add('program-context-name');
    }

    function findInvoiceCard(cards, invoiceNumber, fallbackIndex, usedCards) {
        const expectedLabel = `NF ${invoiceNumber}`;
        const exactMatch = cards.find(card => (
            !usedCards.has(card)
            && text(card.querySelector(':scope > strong')?.textContent) === expectedLabel
        ));
        const positionalFallback = cards[fallbackIndex];
        const card = exactMatch
            || (positionalFallback && !usedCards.has(positionalFallback) ? positionalFallback : null)
            || cards.find(candidate => !usedCards.has(candidate))
            || null;
        if (card) usedCards.add(card);
        return card;
    }

    function decorateInvoiceCard(card) {
        card.classList.add('service-invoice-card');
        const number = card.querySelector(':scope > strong');
        const description = card.querySelector(':scope > div');
        if (number) number.classList.add('service-invoice-number');
        if (description) description.classList.add('service-invoice-description');
    }

    function moveServiceAdvisoryControls(group) {
        const rowsByDocument = new Map(group.rows.map(row => [row.dataset.documentKey || '', row]));
        const advisoryRow = rowsByDocument.get('consAssessoria');
        if (!advisoryRow) return;

        const invoiceCards = Array.from(
            advisoryRow.querySelectorAll('[data-service-advisory-invoice]')
        );

        // A grade canônica atual já possui colunas próprias para Documento,
        // Envio à Assessoria, Situação técnica e Ação. O decorador abaixo
        // existe apenas para o markup legado em formato de card. Aplicá-lo
        // sobre uma .invoice-document-row transforma a linha em uma grade
        // de duas colunas e desloca os controles para cabeçalhos errados.
        const legacyInvoiceCards = invoiceCards.filter(card => (
            !card.classList.contains('invoice-document-row')
        ));
        legacyInvoiceCards.forEach(decorateInvoiceCard);
        if (!legacyInvoiceCards.length) return;

        const checkboxes = Array.from(advisoryRow.querySelectorAll(
            `input[type="checkbox"][aria-label^="${SENT_LABEL_PREFIX}"]`
        ));
        const usedCards = new Set();

        checkboxes.forEach((checkbox, index) => {
            const accessibleLabel = text(checkbox.getAttribute('aria-label'));
            const invoiceNumber = accessibleLabel.slice(SENT_LABEL_PREFIX.length).trim();
            const card = findInvoiceCard(legacyInvoiceCards, invoiceNumber, index, usedCards);
            const label = checkbox.closest('label');
            if (!card || !label) return;

            label.classList.add('service-invoice-advisory-toggle');
            const copy = label.querySelector('span');
            if (copy) copy.textContent = 'Enviada à Assessoria';
            card.appendChild(label);
        });
    }

    function isProgramBonificationConsolidated(group) {
        const badge = group.contextCell?.querySelector('[data-status-dimension="bonificacao"]');
        return CONSOLIDATED_BONUS_LABELS.has(text(badge?.textContent).toLocaleLowerCase('pt-BR'));
    }

    function rowWasNotDelivered(row) {
        if (row.querySelector('.btn-toggle.active-nao')) return true;
        const readOnlyValue = row.querySelector('[data-bonification-value]');
        return text(readOnlyValue?.getAttribute('data-bonification-value')) === 'Não'
            || text(readOnlyValue?.textContent) === 'Não';
    }

    function applyLateCorrectRestriction(group) {
        const consolidated = isProgramBonificationConsolidated(group);
        group.rows.forEach(row => {
            const requiresLate = consolidated
                && rowWasNotDelivered(row)
                && root.RadarFluxoOperacional?.requiresLateCorrect?.({
                    bonusResult: 'inapta',
                    deliveryStatus: 'Não'
                }) === true;

            row.querySelectorAll('select.select-analise').forEach(select => {
                const correctOption = select.querySelector('option[value="Correto"]');
                if (!correctOption) return;

                if (requiresLate) {
                    correctOption.disabled = true;
                    correctOption.dataset.lateCorrectDisabled = 'true';
                    select.setAttribute('data-late-correct-required', 'true');
                    select.title = 'Documento não entregue no período consolidado: se estiver correto após envio posterior, use Correto (Atrasado).';
                    return;
                }

                if (correctOption.dataset.lateCorrectDisabled === 'true') {
                    correctOption.disabled = false;
                    delete correctOption.dataset.lateCorrectDisabled;
                }
                select.removeAttribute('data-late-correct-required');
                if (select.title.startsWith('Documento não entregue no período consolidado:')) {
                    select.removeAttribute('title');
                }
            });
        });
    }

    function restoreFutureCompetenceControls() {
        root.document.querySelectorAll('[data-future-competence-disabled="true"]').forEach(control => {
            control.disabled = false;
            delete control.dataset.futureCompetenceDisabled;
            if (control.getAttribute('aria-disabled') === 'true') {
                control.removeAttribute('aria-disabled');
            }
        });
    }

    function removeFutureCompetenceNotice() {
        root.document.querySelector('[data-future-competence-notice]')?.remove();
    }

    function decorateCompetenceTabs(referenceDate) {
        const competenceApi = root.RadarCompetencia;
        if (!competenceApi?.isFutureCompetence) return;

        root.document.querySelectorAll('.comp-sub-tab[data-competence]').forEach(tab => {
            let future = false;
            try {
                future = competenceApi.isFutureCompetence(tab.dataset.competence, referenceDate);
            } catch (_error) {
                future = false;
            }
            tab.classList.toggle('future-competence-tab', future);
            if (future) tab.dataset.futureCompetence = 'true';
            else delete tab.dataset.futureCompetence;
        });
    }

    function getActiveCompetenceKey() {
        const activeTab = root.document.querySelector(
            '.comp-sub-tab.active[data-competence], .comp-sub-tab[aria-pressed="true"][data-competence]'
        );
        return text(activeTab?.dataset?.competence);
    }

    function createFutureCompetenceNotice(competenceKey) {
        const notice = root.document.createElement('div');
        notice.className = 'future-competence-notice';
        notice.setAttribute('data-future-competence-notice', 'true');
        notice.setAttribute('role', 'note');

        const strong = root.document.createElement('strong');
        strong.textContent = 'Competência futura · somente leitura';
        const detail = root.document.createElement('span');
        const label = root.RadarCompetencia?.formatCompetencia?.(competenceKey) || competenceKey;
        detail.textContent = ` ${label} permanecerá disponível para consulta, mas os lançamentos serão liberados somente no início do respectivo mês.`;
        notice.append(strong, detail);
        return notice;
    }

    function applyFutureCompetenceReadOnly(referenceDate) {
        restoreFutureCompetenceControls();
        removeFutureCompetenceNotice();
        decorateCompetenceTabs(referenceDate);

        const competenceApi = root.RadarCompetencia;
        const activeCompetence = getActiveCompetenceKey();
        if (!competenceApi?.isFutureCompetence || !activeCompetence) return false;

        let isFuture = false;
        try {
            isFuture = competenceApi.isFutureCompetence(activeCompetence, referenceDate);
        } catch (_error) {
            return false;
        }
        if (!isFuture) return false;

        const tabPanel = root.document.getElementById('tab-verificacoes');
        const competenceTabs = tabPanel?.querySelector('.comp-tabs-container');
        const rowsContainer = root.document.getElementById('prontuario-verif-rows');
        if (!tabPanel || !rowsContainer) return false;

        const notice = createFutureCompetenceNotice(activeCompetence);
        if (competenceTabs) competenceTabs.insertAdjacentElement('afterend', notice);
        else tabPanel.prepend(notice);

        rowsContainer.querySelectorAll('button, input, select, textarea').forEach(control => {
            if (control.disabled || control.dataset.prontuarioNavigation === 'true') return;
            control.disabled = true;
            control.dataset.futureCompetenceDisabled = 'true';
            control.setAttribute('aria-disabled', 'true');
        });
        return true;
    }

    let contextFrame = 0;
    function updateVisibleContext() {
        contextFrame = 0;
        const label = root.document.querySelector('[data-prontuario-active-context]');
        const tab = root.document.getElementById('tab-verificacoes');
        if (!label) return;
        const active = tab?.classList.contains('active') && tab.getClientRects().length > 0;
        const month = getActiveCompetenceKey();
        label.hidden = !active || !month;
        if (label.hidden) return;
        const headers = [...tab.querySelectorAll('[data-program-header]')];
        const headerBottom = label.closest('.prontuario-school-header')?.getBoundingClientRect().bottom || 0;
        const table = tab.querySelector('.prontuario-evaluation-table-wrap');
        const inTable = table && table.getBoundingClientRect().top <= headerBottom
            && table.getBoundingClientRect().bottom > headerBottom;
        const current = inTable ? headers.filter(row => row.getBoundingClientRect().top <= headerBottom + 2).at(-1) : null;
        const program = text(current?.querySelector('.program-context-name')?.textContent);
        const monthLabel = headers[0]?.querySelector('.program-context-competence')?.textContent
            || root.RadarCompetencia?.formatCompetencia?.(month) || month;
        const next = 'Mês em análise: ' + text(monthLabel) + (program ? ' · Programa: ' + program : '');
        if (label.textContent !== next) label.textContent = next;
    }
    function scheduleVisibleContext() {
        if (contextFrame) return;
        if (typeof root.requestAnimationFrame === 'function') contextFrame = root.requestAnimationFrame(updateVisibleContext);
        else updateVisibleContext();
    }
    function enhanceProntuario(referenceDate = new Date(), schoolId = '') {
        scheduleVisibleContext();
        const rows = getVerificationRows();
        decorateCompetenceTabs(referenceDate);
        if (!rows.length) {
            installDocumentLocator();
            applyFutureCompetenceReadOnly(referenceDate);
            return false;
        }

        const resolvedSchoolId = resolveSchoolId(schoolId);
        orderProgramGroupsForPresentation(getProgramGroups(rows)).forEach(group => {
            decorateProgramGroup(group);
            moveServiceAdvisoryControls(group);
            decorateInventoryLinks(group, resolvedSchoolId);
            applyLateCorrectRestriction(group);
        });
        installDocumentLocator();
        applyFutureCompetenceReadOnly(referenceDate);
        return true;
    }

    function install() {
        if (installed || typeof root.renderProntuario !== 'function') return installed;

        installed = true;
        root.addEventListener('scroll', scheduleVisibleContext, { passive: true, capture: true });
        root.addEventListener('resize', scheduleVisibleContext, { passive: true });
        root.document.addEventListener('click', scheduleVisibleContext);
        originalRenderProntuario = root.renderProntuario;
        root.renderProntuario = function renderProntuarioWithOperationalUx(...args) {
            const restoreSearchFocus = root.document.activeElement?.id === 'prontuario-document-query';
            renderedSchoolId = text(args[0]) || renderedSchoolId;
            const result = originalRenderProntuario.apply(this, args);
            enhanceProntuario(new Date(), renderedSchoolId);
            if (restoreSearchFocus) root.document.getElementById('prontuario-document-query')?.focus({ preventScroll: true });
            return result;
        };
        enhanceProntuario(new Date(), resolveSchoolId());
        return true;
    }

    root.RadarProntuarioOperationalUx = Object.freeze({
        install,
        enhance: enhanceProntuario,
        openRecord
    });

    install();
}(typeof window !== 'undefined' ? window : globalThis));
