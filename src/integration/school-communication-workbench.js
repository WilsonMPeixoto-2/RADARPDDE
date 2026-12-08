(function exposeSchoolCommunication(root, factory) {
    'use strict';
    const api = factory(root);
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root?.document) root.RadarSchoolCommunication = api;
}(typeof window !== 'undefined' ? window : globalThis, function createSchoolCommunication(root) {
    'use strict';

    const DIALOG_ID = 'school-communication-workbench';
    const MAX_SCHOOLS = 4;
    let installed = false;
    let dialog = null;
    let returnFocus = null;
    let round = [];
    let activeId = '';
    let copiedIds = new Set();

    function formatMessage(schoolName, items) {
        let message = `Prezado(a) Diretor(a) de ${schoolName},\n\nIdentificamos pendências de documentação do PDDE que exigem regularização da unidade escolar:\n\n`;
        items.forEach((item, index) => {
            message += `${index + 1}. Competência: ${item.competence}\n   • Documento: ${item.documentLabel}\n   • Pendência: ${item.reason}\n\n`;
        });
        return message + 'Solicitamos que os documentos corretos sejam inseridos no Drive institucional da escola.\n\nAtenciosamente';
    }

    // Adaptador de leitura da rodada: usa o snapshot e os formatadores públicos
    // do gerador individual existente. Não altera app.js nem sua operação.
    // O teste de equivalência acompanha a seleção e o texto do gerador canônico.
    function getDraft(host, escolaId, selectedIds = null) {
        if (host.hasRadarCapability?.(host.RadarAccessPolicy?.CAPABILITIES.REGISTER_PENDENCY_CONTACT) !== true) return null;
        if (typeof host.captureRadarMemoryState !== 'function'
            || typeof host.getFormattedPendencyData !== 'function'
            || typeof host.formatTextCobranca !== 'function'
            || typeof host.isInternalTestPendency !== 'function') return null;
        const state = host.captureRadarMemoryState();
        const school = state.schools?.find(item => String(item.id) === String(escolaId));
        if (!school || !Array.isArray(state.pendencies)) return null;
        const schoolPendencies = state.pendencies.filter(item => String(item.escolaId) === String(school.id));
        const items = schoolPendencies.filter(item => (
            item.status === 'Aberta' && item.responsavel === 'Escola' && !host.isInternalTestPendency(item)
        )).map(item => {
            const formatted = host.getFormattedPendencyData(item);
            return {
                id: String(item.id), competence: formatted.competencia, documentLabel: formatted.item,
                reason: [item.motivo, host.formatTextCobranca(item.observacao)].filter(Boolean).join(' — ')
                    || 'Regularização documental necessária'
            };
        });
        const selected = selectedIds === null ? new Set(items.map(item => item.id))
            : new Set((Array.isArray(selectedIds) ? selectedIds : []).map(String));
        const included = items.filter(item => selected.has(item.id));
        return {
            schoolId: String(school.id), schoolName: school.denominação,
            schoolCode: school.designação || '', email: school.email || '', items,
            selectedIds: included.map(item => item.id),
            awaitingCount: schoolPendencies.filter(item => item.status === 'Aguardando reanálise').length,
            text: included.length ? formatMessage(school.denominação, included) : ''
        };
    }

    function normalizeSelection(ids) {
        return [...new Set((Array.isArray(ids) ? ids : [])
            .filter(id => typeof id === 'string' || (typeof id === 'number' && Number.isFinite(id)))
            .map(id => String(id).trim()).filter(Boolean))].slice(0, MAX_SCHOOLS);
    }

    function fingerprint(draft) {
        return JSON.stringify([draft?.schoolId, draft?.schoolName, draft?.schoolCode, draft?.email,
            draft?.items, draft?.awaitingCount]);
    }

    function createRound(ids, getDraft) {
        return normalizeSelection(ids).map(id => getDraft(id)).filter(Boolean).map(draft => ({
            ...draft,
            selectedIds: [...draft.selectedIds],
            sourceFingerprint: fingerprint(draft),
            customized: false
        }));
    }

    function makeDownloadText(drafts) {
        return drafts.filter(draft => draft.selectedIds.length && draft.text.trim()).map(draft => (
            `${draft.schoolName}\n${draft.schoolCode}${draft.email ? ` · ${draft.email}` : ''}\n\n${draft.text.trim()}`
        )).join('\n\n────────────────────────────────────────\n\n');
    }

    function isAllowed() {
        try {
            const capabilities = root.RadarApplicationServices?.data?.repository?.capabilities?.() || {};
            return root.RadarHumanUxPreviewDemo?.isAllowed(root.RADAR_PDDE_CONFIG, capabilities) === true
                && root.hasRadarCapability?.(root.RadarAccessPolicy?.CAPABILITIES.REGISTER_PENDENCY_CONTACT) === true
                && typeof root.captureRadarMemoryState === 'function'
                && typeof root.getFormattedPendencyData === 'function'
                && typeof root.formatTextCobranca === 'function'
                && typeof root.isInternalTestPendency === 'function';
        } catch (_error) {
            return false;
        }
    }

    function element(tag, className, value) {
        const node = root.document.createElement(tag);
        if (className) node.className = className;
        if (value != null) node.textContent = value;
        return node;
    }

    function button(label, action, className = 'btn btn-secondary') {
        const node = element('button', className, label);
        node.type = 'button';
        node.dataset.communicationAction = action;
        return node;
    }

    function current() {
        return round.find(draft => draft.schoolId === activeId) || round[0];
    }

    function notice(message) {
        const target = dialog?.querySelector('[data-communication-feedback]');
        if (target) target.textContent = message;
    }

    function close() {
        if (!dialog?.open) return;
        dialog.close();
    }

    function clear() {
        round = [];
        activeId = '';
        copiedIds = new Set();
        if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
        returnFocus = null;
    }

    function createDialog() {
        if (dialog) return dialog;
        dialog = element('dialog', 'school-communication-dialog');
        dialog.id = DIALOG_ID;
        dialog.setAttribute('aria-labelledby', 'school-communication-title');
        dialog.addEventListener('close', clear);
        dialog.addEventListener('click', handleClick);
        dialog.addEventListener('change', handleChange);
        dialog.addEventListener('input', event => {
            if (!event.target.matches('[data-communication-text]')) return;
            const draft = current();
            if (!draft) return;
            draft.text = event.target.value;
            draft.customized = true;
            copiedIds.delete(draft.schoolId);
            syncActions();
        });
        root.document.body.appendChild(dialog);
        return dialog;
    }

    function renderSchoolList() {
        const navigation = element('nav', 'communication-school-list');
        navigation.setAttribute('aria-label', 'Escolas da rodada de comunicação');
        round.forEach(draft => {
            const item = button('', 'school', 'communication-school-option');
            item.dataset.schoolId = draft.schoolId;
            item.setAttribute('aria-current', String(draft.schoolId === activeId));
            item.append(element('strong', '', draft.schoolName));
            item.append(element('span', '', draft.schoolCode));
            const count = draft.items.length;
            item.append(element('small', count ? 'communication-count' : '',
                copiedIds.has(draft.schoolId) ? 'Texto copiado' : count
                    ? `${count} ${count === 1 ? 'solicitação disponível' : 'solicitações disponíveis'}`
                    : 'Sem solicitação disponível'));
            navigation.append(item);
        });
        return navigation;
    }

    function renderDraft(draft) {
        const content = element('section', 'communication-draft');
        content.setAttribute('aria-labelledby', 'communication-school-title');
        const heading = element('div', 'communication-draft-heading');
        const title = element('h3', '', draft.schoolName);
        title.id = 'communication-school-title';
        heading.append(title, element('p', '', `${draft.schoolCode}${draft.email ? ` · ${draft.email}` : ' · E-mail não cadastrado'}`));
        const openSchool = button('Ver prontuário', 'prontuario', 'btn btn-secondary btn-sm');
        openSchool.dataset.schoolId = draft.schoolId;
        heading.append(openSchool);
        content.append(heading);

        if (!draft.items.length) {
            const empty = element('div', 'communication-empty');
            empty.append(element('strong', '', 'Nenhuma solicitação devida nos registros disponíveis'));
            empty.append(element('p', '', draft.awaitingCount
                ? `${draft.awaitingCount} ${draft.awaitingCount === 1 ? 'pendência aguarda' : 'pendências aguardam'} reanálise. Essa providência é da equipe, por isso não entra na comunicação à escola.`
                : 'A seleção não contém pendências abertas sob responsabilidade desta escola. Isso não constitui uma declaração de regularidade documental.'));
            content.append(empty);
            return content;
        }

        const checklist = element('fieldset', 'communication-item-list');
        checklist.append(element('legend', '', 'O que solicitar à escola'));
        draft.items.forEach((item, index) => {
            const label = element('label', 'communication-item');
            const input = element('input');
            input.type = 'checkbox';
            input.value = item.id;
            input.checked = draft.selectedIds.includes(item.id);
            input.dataset.communicationItem = 'true';
            input.id = `communication-item-${index}`;
            const text = element('span');
            text.append(element('small', '', item.competence), element('strong', '', item.documentLabel),
                element('span', '', item.reason));
            label.append(input, text);
            checklist.append(label);
        });
        content.append(checklist);
        const label = element('label', 'communication-text-label', 'Mensagem para revisão');
        label.htmlFor = 'communication-draft-text';
        const help = element('p', 'communication-draft-help',
            'Você pode ajustar o texto. Alterar os itens recompõe a mensagem. Os rascunhos permanecem apenas enquanto esta janela estiver aberta.');
        help.id = 'communication-draft-help';
        const textarea = element('textarea', 'form-control communication-draft-text');
        textarea.id = 'communication-draft-text';
        textarea.dataset.communicationText = 'true';
        textarea.setAttribute('aria-describedby', help.id);
        textarea.rows = 12;
        textarea.value = draft.text;
        textarea.placeholder = 'Selecione ao menos uma solicitação para preparar a mensagem.';
        textarea.disabled = !draft.selectedIds.length;
        content.append(label, help, textarea);
        return content;
    }

    function render(message = '') {
        if (!dialog || !round.length) return;
        const header = element('header', 'communication-header');
        const heading = element('div');
        const title = element('h2', '', 'Preparar comunicações');
        title.id = 'school-communication-title';
        heading.append(title, element('p', '', `${round.length} ${round.length === 1 ? 'escola selecionada' : 'escolas selecionadas'} · Pendências de todas as competências`));
        header.append(heading, button('Fechar', 'close', 'btn btn-secondary btn-sm'));
        const body = element('div', 'communication-body');
        body.append(renderSchoolList(), renderDraft(current()));
        const footer = element('footer', 'communication-footer');
        const state = element('p', 'communication-feedback', message);
        state.dataset.communicationFeedback = 'true';
        state.setAttribute('role', 'status');
        state.setAttribute('aria-live', 'polite');
        const actions = element('div', 'communication-actions');
        actions.append(button('Atualizar pendências', 'refresh'), button('Baixar rodada em TXT', 'download'),
            button('Copiar esta mensagem', 'copy', 'btn btn-primary'));
        footer.append(state, actions, element('small', 'communication-scope',
            'Preparar, copiar ou baixar não envia mensagens nem registra contato. Reanálises e pendências resolvidas não entram nos rascunhos.'));
        dialog.replaceChildren(header, body, footer);
        syncActions();
    }

    function syncActions() {
        if (!dialog) return;
        const draft = current();
        const copy = dialog.querySelector('[data-communication-action="copy"]');
        const download = dialog.querySelector('[data-communication-action="download"]');
        if (copy) copy.disabled = !draft?.selectedIds?.length || !draft?.text?.trim();
        if (download) download.disabled = !round.some(item => item.selectedIds.length && item.text.trim());
    }

    function refresh({ explicit = false } = {}) {
        if (!isAllowed()) {
            close();
            return false;
        }
        let changed = false;
        round = round.map(previous => {
            const latest = getDraft(root, previous.schoolId);
            if (!latest) { changed = true; return null; }
            if (fingerprint(latest) === previous.sourceFingerprint) return previous;
            changed = true;
            copiedIds.delete(previous.schoolId);
            return { ...latest, sourceFingerprint: fingerprint(latest), customized: false };
        }).filter(Boolean);
        if (!round.length) { close(); return false; }
        if (!round.some(item => item.schoolId === activeId)) activeId = round[0].schoolId;
        if (changed) render('As pendências mudaram. Os rascunhos afetados foram atualizados; revise antes de copiar ou baixar.');
        else if (explicit) notice('Pendências conferidas. Os rascunhos continuam atuais.');
        return !changed;
    }

    async function copy() {
        if (!refresh()) return false;
        const draft = current();
        if (!draft?.selectedIds.length || !draft.text.trim()) return false;
        try {
            await root.navigator.clipboard.writeText(draft.text);
            copiedIds.add(draft.schoolId);
            notice('Texto copiado. Nenhuma mensagem foi enviada e nenhum contato foi registrado.');
            const schoolButton = [...dialog.querySelectorAll('[data-communication-action="school"]')]
                .find(item => item.dataset.schoolId === draft.schoolId);
            const status = schoolButton?.querySelector('small');
            if (status) status.textContent = 'Texto copiado';
            return true;
        } catch (_error) {
            const textarea = dialog.querySelector('[data-communication-text]');
            textarea?.focus();
            textarea?.select();
            notice('O navegador não permitiu a cópia automática. O texto está selecionado: use Ctrl+C ou o comando Copiar do dispositivo.');
            return false;
        }
    }

    function download() {
        if (!refresh()) return false;
        const content = makeDownloadText(round);
        if (!content) return false;
        const blob = new root.Blob(['Rascunhos de comunicação — para revisão\n\n', content], { type: 'text/plain;charset=utf-8' });
        const url = root.URL.createObjectURL(blob);
        const link = element('a');
        link.href = url;
        link.download = 'rascunhos-comunicacao-pdde.txt';
        root.document.body.appendChild(link);
        link.click();
        link.remove();
        root.setTimeout(() => root.URL.revokeObjectURL(url), 1000);
        notice('Rascunhos baixados para revisão. Nenhuma mensagem foi enviada.');
        return true;
    }

    function handleClick(event) {
        const control = event.target.closest('[data-communication-action]');
        if (!control) return;
        const action = control.dataset.communicationAction;
        if (action === 'close') close();
        if (action === 'copy') void copy();
        if (action === 'download') download();
        if (action === 'refresh') refresh({ explicit: true });
        if (action === 'school') {
            activeId = control.dataset.schoolId;
            render();
            const heading = dialog.querySelector('#communication-school-title');
            heading.tabIndex = -1;
            heading.focus({ preventScroll: true });
        }
        if (action === 'prontuario' && isAllowed()) {
            const schoolId = control.dataset.schoolId;
            close();
            root.switchView?.('prontuario', schoolId);
        }
    }

    function handleChange(event) {
        if (!event.target.matches('[data-communication-item]')) return;
        const previous = current();
        if (!previous || !isAllowed()) return;
        const selection = [...dialog.querySelectorAll('[data-communication-item]:checked')].map(input => input.value);
        const latest = getDraft(root, previous.schoolId, selection);
        if (!latest) { close(); return; }
        const index = round.findIndex(item => item.schoolId === previous.schoolId);
        round[index] = { ...latest, sourceFingerprint: fingerprint(latest), customized: false };
        copiedIds.delete(previous.schoolId);
        const focusId = event.target.id;
        render();
        dialog.querySelector(`#${focusId}`)?.focus({ preventScroll: true });
    }

    function open(ids) {
        if (!installed || !isAllowed()) return false;
        const selection = normalizeSelection(ids ?? root.RadarSchoolWorkbench?.getSelectedSchoolIds?.());
        round = createRound(selection, id => getDraft(root, id));
        if (!round.length) return false;
        activeId = (round.find(draft => draft.items.length) || round[0]).schoolId;
        copiedIds = new Set();
        returnFocus = root.document.activeElement;
        createDialog();
        render();
        if (!dialog.open) dialog.showModal();
        dialog.querySelector('[data-communication-action="close"]')?.focus();
        return true;
    }

    function install({ enabled = false } = {}) {
        if (installed) return true;
        if (!enabled || !root.document || !isAllowed()) return false;
        root.document.addEventListener('click', event => {
            if (event.target.closest('[data-school-communication-open]')) open();
        });
        installed = true;
        return true;
    }

    return Object.freeze({ install, open, close, getDraft, normalizeSelection, fingerprint, createRound, makeDownloadText });
}));
