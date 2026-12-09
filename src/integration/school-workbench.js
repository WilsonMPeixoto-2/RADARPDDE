(function exposeSchoolWorkbench(root, factory) {
    'use strict';
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root?.document) root.RadarSchoolWorkbench = Object.freeze(api);
}(typeof window !== 'undefined' ? window : globalThis, function createSchoolWorkbench(root) {
    'use strict';

    const STORAGE_KEY = 'radar_school_workbench_presets_v1';
    const PANEL_ID = 'school-workbench';
    const BONUS = { apta: 'Apta', inapta: 'Inapta', 'em-apuracao': 'Em apuração', 'nao-lancada': 'Não lançada' };
    const ANALYSIS = { correto: 'Correto', 'correto-atrasado': 'Correto após o prazo', incorreto: 'Incorreto',
        'em-analise': 'Em análise', 'nao-analisado': 'Não analisado' };
    const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
    let installed = false;
    let selected = [];
    let presetsExpanded = false;
    let comparisonProgram = '';
    let dialog = null;
    let lastMessage = '';

    const model = () => root.RadarSchoolWorkbenchModel;
    function element(tag, className, content) {
        const node = root.document.createElement(tag);
        if (className) node.className = className;
        if (content !== undefined) node.textContent = content;
        return node;
    }
    function button(label, className, action) {
        const node = element('button', className, label);
        node.type = 'button';
        if (action) node.addEventListener('click', action);
        return node;
    }
    function allowed() {
        const capabilities = root.RadarApplicationServices?.data?.repository?.capabilities?.() || {};
        return root.RadarHumanUxPreviewDemo?.isAllowed?.(root.RADAR_PDDE_CONFIG, capabilities) === true;
    }
    function capabilities() {
        const policy = root.RadarAccessPolicy?.CAPABILITIES || {};
        return {
            viewTechnicalAnalysis: root.hasRadarCapability?.(policy.VIEW_TECHNICAL_ANALYSIS) === true,
            operatePendencies: root.hasRadarCapability?.(policy.OPEN_PENDENCY) === true
        };
    }
    function canCompare() {
        return model()?.comparisonEnabled(capabilities()) === true;
    }
    function enforceComparisonAccess() {
        if (allowed() && canCompare()) return true;
        closeDialog(dialog);
        dialog?.remove();
        dialog = null;
        if (selected.length) { selected = []; emitSelection(); }
        root.document.querySelectorAll('.school-workbench-select').forEach(node => node.remove());
        root.document.querySelectorAll('.school-workbench-selected').forEach(node => node.classList.remove('school-workbench-selected'));
        return false;
    }
    function competenceLabel(value) {
        const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(value || ''));
        return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1)
            .toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : 'Mês não selecionado';
    }
    function readInput() {
        const state = root.captureRadarMemoryState?.() || {};
        const competence = root.RadarCompetenceContext?.getState?.().activeKey || '';
        const ready = allowed() && root.RadarDataContext?.ready === true
            && root.RadarCompetenceContext?.isInitialized?.() === true;
        const valid = model().selectedIds(selected, state.schools);
        const schools = (state.schools || []).filter(school => valid.includes(String(school.id)));
        const access = capabilities();
        const comparisonAllowed = model().comparisonEnabled(access);
        const projection = ready && comparisonAllowed && root.RadarOperationalProjection?.buildOperationalProjection({
            escolas: schools, pendencias: state.pendencies, contatos: state.contacts,
            programas: state.programs, controladores: state.controllers, competencia: competence,
            now: new Date().toISOString(),
            getProgramBonificationStatus: root.getProgramBonificationStatus,
            getProgramTechnicalStatus: root.getProgramTechnicalStatus
        });
        return { ready, competence, capabilities: access, schools: state.schools || [], programs: state.programs,
            invoices: comparisonAllowed ? state.registeredInvoices : undefined,
            pendencies: comparisonAllowed ? state.pendencies : undefined,
            verifications: comparisonAllowed ? state.verifications : undefined,
            selectedSchoolIds: valid, projection,
            deriveInvoiceAnalysis: root.RadarInvoiceDocumentAnalysis?.deriveInvoiceDocumentAnalysis,
            getDocumentState: root.RadarFluxoOperacional?.getEffectiveDocumentState };
    }
    function emitSelection() {
        root.dispatchEvent(new root.CustomEvent('radar:workbench-selection-change', {
            detail: { schoolIds: [...selected] }
        }));
    }
    function notify(message) {
        lastMessage = message;
        const status = root.document.getElementById('school-workbench-status');
        if (status) status.textContent = message;
    }
    function getSelectedSchoolIds() {
        if (!installed || !allowed() || !canCompare()) return [];
        return model().selectedIds(selected, root.captureRadarMemoryState?.().schools || []);
    }
    function selectSchool(id, checked) {
        if (!enforceComparisonAccess()) return false;
        if (checked && !selected.includes(id)) {
            if (selected.length >= model().MAX_SCHOOLS) {
                notify('A comparação aceita até quatro escolas. Retire uma seleção para incluir outra.');
                syncCheckboxes();
                return false;
            }
            selected.push(id);
        } else if (!checked) selected = selected.filter(value => value !== id);
        lastMessage = '';
        renderPanel();
        syncCheckboxes();
        emitSelection();
        return true;
    }
    function syncCheckboxes() {
        root.document.querySelectorAll('[data-school-workbench-select]').forEach(input => {
            const checked = selected.includes(input.dataset.schoolWorkbenchSelect);
            input.checked = checked;
            input.closest('[data-school-id]')?.classList.toggle('school-workbench-selected', checked);
        });
    }
    function addSelectors(input) {
        if (!canCompare()) return;
        const byId = new Map(input.schools.map(school => [String(school.id), school]));
        root.document.querySelectorAll('.school-work-table tbody tr[data-school-id], .cycle-b-wallet-mobile-card[data-school-id]')
            .forEach(row => {
                const id = row.dataset.schoolId;
                const school = byId.get(id);
                if (!school || row.querySelector('[data-school-workbench-select]')) return;
                const slot = element('label', 'school-workbench-select');
                const checkbox = element('input');
                checkbox.type = 'checkbox';
                checkbox.dataset.schoolWorkbenchSelect = id;
                checkbox.setAttribute('aria-label', `Selecionar ${school.denominação || school.denominacao || id}`);
                checkbox.addEventListener('change', () => selectSchool(id, checkbox.checked));
                slot.append(checkbox, element('span', '', 'Selecionar'));
                const target = row.matches('tr') ? row.querySelector('td') : row.querySelector('header');
                target?.prepend(slot);
            });
        syncCheckboxes();
    }
    function readPresets() {
        try { return model().readPresets(root.localStorage.getItem(STORAGE_KEY)); }
        catch (_unavailableStorage) { return []; }
    }
    function writePresets(items) {
        try {
            root.localStorage.setItem(STORAGE_KEY, model().serializePresets(items));
            return true;
        } catch (_unavailableStorage) {
            notify('O navegador não permitiu salvar a preferência. Os filtros atuais continuam disponíveis.');
            return false;
        }
    }
    function closeDialog(target) {
        if (target?.open) target.close();
    }
    function createDialog(id, heading) {
        root.document.getElementById(id)?.remove();
        const modal = element('dialog', 'school-workbench-dialog');
        modal.id = id;
        modal.setAttribute('aria-labelledby', `${id}-title`);
        const header = element('header', 'school-workbench-dialog-header');
        const title = element('h2', '', heading);
        title.id = `${id}-title`;
        header.append(title, button('Fechar', 'btn btn-secondary btn-sm', () => closeDialog(modal)));
        modal.append(header);
        modal.addEventListener('click', event => {
            if (event.target !== modal) return;
            const rect = modal.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDialog(modal);
        });
        root.document.body.appendChild(modal);
        return modal;
    }
    function namePreset(existing = null) {
        const items = readPresets();
        if (!existing && items.length >= model().MAX_PRESETS) {
            notify('Você já salvou seis recortes. Exclua um recorte para guardar outro.');
            return;
        }
        const input = readInput();
        const selection = root.RadarCycleBCarteira?.getSelectionState?.();
        if (!input.ready || !selection) { notify('Aguarde a carteira carregar antes de salvar um recorte.'); return; }
        const modal = createDialog('school-workbench-preset-dialog', existing ? 'Renomear recorte' : 'Salvar este recorte');
        modal.classList.add('school-workbench-name-dialog');
        const form = element('form', 'school-workbench-name-form');
        const label = element('label', '', 'Nome do recorte');
        label.htmlFor = 'school-workbench-preset-name';
        const name = element('input', 'form-control');
        name.id = label.htmlFor;
        name.name = 'presetName';
        name.required = true;
        name.maxLength = 60;
        name.value = existing?.name || '';
        name.placeholder = 'Ex.: Reanálises da minha carteira';
        const hint = element('p', 'school-workbench-hint', 'Salva os filtros e a competência neste navegador. Os resultados serão recalculados ao abrir.');
        const error = element('p', 'school-workbench-status');
        error.setAttribute('role', 'status');
        const actions = element('div', 'school-workbench-dialog-actions');
        const save = button(existing ? 'Salvar nome' : 'Salvar recorte', 'btn btn-primary');
        save.type = 'submit';
        actions.append(button('Cancelar', 'btn btn-secondary', () => closeDialog(modal)), save);
        form.append(label, name, hint, error, actions);
        form.addEventListener('submit', event => {
            event.preventDefault();
            const trimmed = name.value.trim().replace(/\s+/g, ' ');
            if (!trimmed) { error.textContent = 'Dê um nome a este recorte.'; name.focus(); return; }
            const current = readPresets();
            if (current.some(item => item.id !== existing?.id && item.name.toLocaleLowerCase('pt-BR') === trimmed.toLocaleLowerCase('pt-BR'))) {
                error.textContent = 'Já existe um recorte com este nome. Escolha outro nome.';
                return;
            }
            const preset = model().normalizePreset(existing ? { ...existing, name: trimmed } : {
                id: `recorte-${root.crypto?.randomUUID?.() || Date.now()}`,
                name: trimmed, competence: input.competence, selection
            });
            const next = existing ? current.map(item => item.id === existing.id ? preset : item) : [...current, preset];
            if (!writePresets(next)) { error.textContent = lastMessage; return; }
            closeDialog(modal);
            presetsExpanded = true;
            renderPanel();
            notify(existing ? 'Nome do recorte atualizado.' : 'Recorte salvo neste navegador.');
        });
        modal.appendChild(form);
        modal.showModal();
        name.focus();
    }
    function selectPresetCompetence(context, competence) {
        const exercise = String(competence).slice(0, 4);
        if (!context.getAvailableForExercise(exercise).some(item => item.key === competence)) {
            throw new Error('A competência salva não está disponível.');
        }
        const current = context.getState();
        const meta = { source: 'school-workbench-preset' };
        return current.exercise !== exercise
            ? context.selectExercise(exercise, { ...meta, initialCompetence: competence })
            : context.select(competence, meta);
    }
    async function applyPreset(preset, trigger) {
        const available = root.RadarCompetenceContext?.getAvailableForExercise?.(preset.competence.slice(0, 4)) || [];
        if (!available.some(competence => competence.key === preset.competence)) {
            notify('A competência deste recorte não está disponível no exercício carregado. Seus filtros atuais foram preservados.');
            return;
        }
        trigger.disabled = true;
        try {
            if (root.RadarCompetenceContext.getState().activeKey !== preset.competence) {
                selectPresetCompetence(root.RadarCompetenceContext, preset.competence);
                await root.RadarGlobalCompetenceSelector?.whenHydrated?.();
            }
            if (root.RadarCompetenceContext.getState().activeKey !== preset.competence) {
                throw new Error('A competência salva não pôde ser carregada.');
            }
            root.RadarCycleBCarteira.restoreSelectionState(preset.selection);
            selected = [];
            root.renderEscolas();
            emitSelection();
            notify(`Recorte “${preset.name}” aplicado a ${competenceLabel(preset.competence)}. Resultados atuais recalculados.`);
        } catch (_unavailableContext) {
            notify('Não foi possível retomar este recorte. Confira a competência e tente novamente.');
        } finally { trigger.disabled = false; }
    }
    function renderSavedViews(panel) {
        const items = readPresets();
        const details = element('details', 'school-workbench-presets');
        details.open = presetsExpanded;
        details.addEventListener('toggle', () => { presetsExpanded = details.open; });
        details.appendChild(element('summary', '', `Recortes salvos${items.length ? ` · ${items.length}` : ''}`));
        const body = element('div', 'school-workbench-presets-body');
        const header = element('div', 'school-workbench-presets-heading');
        header.append(element('p', 'school-workbench-hint', 'Seus filtros e a competência, disponíveis neste navegador. As informações são consultadas novamente a cada abertura.'),
            button('Salvar recorte atual', 'btn btn-secondary btn-sm', () => namePreset()));
        body.appendChild(header);
        const list = element('ul', 'school-workbench-preset-list');
        for (const preset of items) {
            const item = element('li');
            const open = button(preset.name, 'school-workbench-preset-open');
            open.appendChild(element('small', '', competenceLabel(preset.competence)));
            open.addEventListener('click', () => { void applyPreset(preset, open); });
            const rename = button('Renomear', 'btn btn-secondary btn-sm', () => namePreset(preset));
            rename.setAttribute('aria-label', `Renomear recorte ${preset.name}`);
            const remove = button('Excluir', 'btn btn-secondary btn-sm', () => {
                if (writePresets(readPresets().filter(value => value.id !== preset.id))) {
                    renderPanel(); notify(`Recorte “${preset.name}” excluído. Os dados das escolas foram preservados.`);
                }
            });
            remove.setAttribute('aria-label', `Excluir recorte ${preset.name}`);
            const actions = element('div', 'school-workbench-preset-actions');
            actions.append(rename, remove);
            item.append(open, actions);
            list.appendChild(item);
        }
        if (!items.length) body.appendChild(element('p', 'school-workbench-hint', 'Guarde uma busca frequente para retomá-la em um clique. Até seis recortes.'));
        body.appendChild(list);
        details.appendChild(body);
        panel.appendChild(details);
    }
    function renderPanel(input = readInput()) {
        const filterPanel = root.document.querySelector('.school-filter-panel');
        if (!filterPanel) return false;
        let panel = root.document.getElementById(PANEL_ID);
        if (!panel) {
            panel = element('section', 'school-workbench');
            panel.id = PANEL_ID;
            panel.setAttribute('aria-label', 'Trabalho com escolas selecionadas');
            filterPanel.after(panel);
        }
        panel.replaceChildren();
        const top = element('div', 'school-workbench-toolbar');
        const description = element('div', 'school-workbench-description');
        const comparisonAllowed = model().comparisonEnabled(input.capabilities);
        description.append(element('h2', '', comparisonAllowed ? 'Seleção de escolas' : 'Recortes de trabalho'),
            element('p', '', comparisonAllowed
                ? selected.length ? `${selected.length} de 4 selecionadas` : 'Marque de duas a quatro escolas para comparar.'
                : 'Retome seus filtros frequentes.'));
        const actions = element('div', 'school-workbench-actions');
        const compare = button('Comparar escolas', 'btn btn-primary', () => openComparison());
        compare.disabled = selected.length < 2 || !input.ready;
        compare.dataset.schoolComparisonOpen = '';
        if (comparisonAllowed) actions.appendChild(compare);
        if (comparisonAllowed && root.hasRadarCapability?.(root.RadarAccessPolicy?.CAPABILITIES?.REGISTER_PENDENCY_CONTACT)) {
            const communication = button('Preparar comunicações', 'btn btn-secondary');
            communication.dataset.schoolCommunicationOpen = '';
            communication.disabled = selected.length === 0 || !input.ready;
            actions.appendChild(communication);
        }
        if (selected.length) actions.appendChild(button('Limpar seleção', 'school-workbench-text-button', () => {
            selected = []; lastMessage = ''; renderPanel(); syncCheckboxes(); emitSelection();
        }));
        top.append(description, actions);
        panel.appendChild(top);
        if (selected.length) {
            const chips = element('div', 'school-workbench-selection');
            const shown = new Set(root.RadarCycleBCarteira?.getDisplayedSchoolIds?.() || []);
            selected.forEach(id => {
                const school = input.schools.find(item => String(item.id) === id);
                if (!school) return;
                const name = school.denominação || school.denominacao || id;
                const chip = button(`${name}${shown.has(id) ? '' : ' · fora do filtro'} ×`, 'school-workbench-chip', () => selectSchool(id, false));
                chip.setAttribute('aria-label', `Retirar ${name} da seleção`);
                chips.appendChild(chip);
            });
            panel.appendChild(chips);
        }
        renderSavedViews(panel);
        const status = element('p', 'school-workbench-status', lastMessage);
        status.id = 'school-workbench-status';
        status.setAttribute('role', 'status');
        panel.appendChild(status);
        return true;
    }
    function stateBadge(value) {
        const node = element('span', 'school-comparison-state', value || 'Sem informação');
        if (/^Correto|^Apta$/.test(value)) node.dataset.tone = 'positive';
        else if (/^Incorreto|^Inapta$/.test(value)) node.dataset.tone = 'negative';
        else if (/análise|apuração/.test(value)) node.dataset.tone = 'attention';
        return node;
    }
    async function openSchool(school, comparison) {
        if (!enforceComparisonAccess()) return false;
        closeDialog(dialog);
        if (comparison.programId && school.contextKey && typeof root.openOperationalGuidanceTarget === 'function') {
            await root.openOperationalGuidanceTarget({ entity: 'verification', schoolId: school.id,
                competence: comparison.competence, programId: comparison.programId, contextKey: school.contextKey });
        } else await root.switchView?.('prontuario', school.id);
    }
    function comparisonCell(school, comparison, render) {
        const cell = element('td');
        if (!comparison.ready) cell.appendChild(element('span', 'school-comparison-unknown', 'Registros ainda não carregados'));
        else if (!school.linked) cell.appendChild(element('span', 'school-comparison-unknown', 'Programa não vinculado'));
        else render(cell);
        return cell;
    }
    function renderComparison() {
        if (!enforceComparisonAccess()) return false;
        const input = readInput();
        const comparison = model().buildComparison({ ...input, programId: comparisonProgram });
        const body = dialog.querySelector('.school-workbench-dialog-body');
        body.replaceChildren();
        const controls = element('div', 'school-comparison-controls');
        const context = element('div');
        context.append(element('span', 'school-workbench-eyebrow', 'Mesma competência · leitura lado a lado'),
            element('p', 'school-comparison-month', competenceLabel(comparison.competence)));
        const label = element('label', 'school-comparison-program');
        label.appendChild(element('span', '', 'Comparar programa'));
        const select = element('select', 'form-control');
        select.setAttribute('aria-label', 'Comparar programa');
        for (const program of [{ id: '', name: 'Todos os programas — resumo' }, ...comparison.programs]) {
            const option = element('option', '', program.name);
            option.value = program.id;
            select.appendChild(option);
        }
        select.value = comparison.programId;
        select.addEventListener('change', () => { comparisonProgram = select.value; renderComparison();
            dialog.querySelector('select').focus(); });
        label.appendChild(select);
        controls.append(context, label);
        body.appendChild(controls);
        body.appendChild(element('p', 'school-workbench-hint', 'Entrega, análise técnica e pendências são dimensões distintas. Valores de despesas cadastradas não comprovam pagamento ou saldo bancário.'));
        const wrapper = element('div', 'school-comparison-scroll');
        wrapper.tabIndex = 0;
        wrapper.setAttribute('role', 'region');
        wrapper.setAttribute('aria-label', 'Comparação de escolas; role para os lados quando necessário');
        const table = element('table', 'school-comparison-table');
        const caption = element('caption', '', `Comparação de ${comparison.schools.length} escolas — ${competenceLabel(comparison.competence)}`);
        const head = element('thead');
        const headRow = element('tr');
        const corner = element('th', '', 'O que comparar');
        corner.scope = 'col';
        headRow.appendChild(corner);
        comparison.schools.forEach(school => {
            const cell = element('th'); cell.scope = 'col';
            cell.append(element('small', 'school-comparison-code', school.designation),
                element('strong', 'school-comparison-school', school.name),
                button('Abrir escola', 'school-workbench-text-button', () => { void openSchool(school, comparison); }));
            headRow.appendChild(cell);
        });
        head.appendChild(headRow);
        const rows = element('tbody');
        const addRow = (name, render) => {
            const row = element('tr');
            const labelCell = element('th', '', name); labelCell.scope = 'row'; row.appendChild(labelCell);
            comparison.schools.forEach(school => row.appendChild(comparisonCell(school, comparison, cell => render(cell, school))));
            rows.appendChild(row);
        };
        addRow('Bonificação', (cell, school) => cell.appendChild(stateBadge(BONUS[school.bonification] || 'Sem informação')));
        addRow('Análise técnica', (cell, school) => cell.appendChild(stateBadge(ANALYSIS[school.analysis] || 'Sem informação')));
        addRow('Pendências abertas', (cell, school) => cell.appendChild(element('strong', 'school-comparison-number', school.open === null ? 'Não carregadas' : String(school.open))));
        addRow('Aguardando reanálise', (cell, school) => cell.appendChild(element('strong', 'school-comparison-number', school.awaiting === null ? 'Não carregadas' : String(school.awaiting))));
        addRow('Despesas cadastradas', (cell, school) => {
            const expenses = school.expenses;
            if (!expenses.known) { cell.textContent = 'Registros não carregados'; return; }
            if (!expenses.count) { cell.textContent = 'Nenhuma despesa cadastrada'; return; }
            if (expenses.missingAmounts === expenses.count) {
                cell.append(element('strong', '', 'Valores não informados'),
                    element('small', 'school-comparison-detail', `${expenses.count} lançamento${expenses.count === 1 ? '' : 's'} sem valor válido`));
                return;
            }
            cell.append(element('strong', 'school-comparison-money', money.format(expenses.cents / 100)),
                element('small', 'school-comparison-detail', `${expenses.count} lançamento${expenses.count === 1 ? '' : 's'}${expenses.missingAmounts ? ` · subtotal; ${expenses.missingAmounts} sem valor válido` : ''}`));
        });
        addRow('Avaliações registradas', (cell, school) => {
            cell.textContent = school.existingContexts === null ? 'Contextos não carregados'
                : `${school.existingContexts} de ${school.expectedContexts} contexto${school.expectedContexts === 1 ? '' : 's'} de programa`;
        });
        if (!comparison.programId) addRow('Próxima ação registrada', (cell, school) => {
            cell.append(element('span', '', school.nextAction?.label || 'Sem ação identificada nos registros'));
            if (school.nextAction?.actor) cell.appendChild(element('small', 'school-comparison-detail', school.nextAction.actor));
        });
        if (comparison.programId) {
            const section = element('tr', 'school-comparison-section');
            const cell = element('th', '', 'Documento por documento');
            cell.colSpan = comparison.schools.length + 1;
            section.appendChild(cell); rows.appendChild(section);
            for (const [key, name] of model().DOCUMENTS) addRow(name, (cell, school) => {
                const doc = school.documents.find(record => record.key === key);
                if (!doc?.known) { cell.textContent = 'Registros não carregados'; return; }
                if (!doc.delivery && !doc.analysis) {
                    cell.appendChild(element('span', 'school-comparison-unknown', 'Sem avaliação registrada'));
                } else {
                    cell.append(element('small', 'school-comparison-detail', `Entrega: ${doc.delivery || 'Sem resposta'}`),
                        stateBadge(doc.analysis || 'Sem análise registrada'));
                }
                if (doc.open || doc.awaiting) cell.appendChild(element('small', 'school-comparison-detail',
                    [doc.open ? `${doc.open} aberta${doc.open === 1 ? '' : 's'}` : '', doc.awaiting ? `${doc.awaiting} aguardando reanálise` : ''].filter(Boolean).join(' · ')));
            });
        }
        table.append(caption, head, rows);
        wrapper.appendChild(table); body.appendChild(wrapper);
        const note = comparison.programId
            ? '“Sem avaliação registrada” descreve o cadastro do RADAR; não comprova ausência do documento no Drive. Abra a escola para conferir as evidências e realizar a análise.'
            : 'Escolha um programa acima para comparar cada documento. A síntese não soma bonificação, análise e pendências em uma nota única de regularidade.';
        body.appendChild(element('p', 'school-workbench-hint school-comparison-footer-note', note));
    }
    function openComparison() {
        if (!installed || !enforceComparisonAccess()) return false;
        selected = getSelectedSchoolIds();
        if (selected.length < 2) { notify('Selecione de duas a quatro escolas para comparar.'); return false; }
        comparisonProgram = '';
        dialog = createDialog('school-comparison-dialog', 'Comparar escolas');
        dialog.classList.add('school-comparison-dialog');
        dialog.appendChild(element('div', 'school-workbench-dialog-body'));
        renderComparison();
        dialog.showModal();
        return true;
    }
    function refresh() {
        if (!installed) return false;
        enforceComparisonAccess();
        if (!allowed() || !root.document.getElementById('escola-search-input')) return false;
        const input = readInput();
        const valid = model().selectedIds(selected, input.schools);
        if (valid.join('|') !== selected.join('|')) { selected = valid; emitSelection(); }
        renderPanel(input);
        addSelectors(input);
        return true;
    }
    function install(options = {}) {
        if (installed) return true;
        if (options.enabled !== true || !allowed() || !model()
            || typeof root.renderEscolas !== 'function' || !root.RadarCycleBCarteira
            || typeof root.captureRadarMemoryState !== 'function') return false;
        const original = root.renderEscolas.bind(root);
        root.renderEscolas = function renderSchoolsWithWorkbench(...args) {
            const result = original(...args);
            refresh();
            return result;
        };
        installed = true;
        root.addEventListener('radar:navigation-committed', () => refresh());
        root.addEventListener('radar:auth-resolved', () => refresh());
        refresh();
        return true;
    }
    return { install, refresh, openComparison, getSelectedSchoolIds, selectPresetCompetence, STORAGE_KEY };
}));
