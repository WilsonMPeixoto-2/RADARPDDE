(function installRadarSharedInteractions(root, factory) {
    'use strict';

    const api = factory(root);

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
    if (root && root.document) {
        root.RadarSharedInteractions = Object.freeze(api);
    }
}(typeof window !== 'undefined' ? window : globalThis, function createSharedInteractionsApi(root) {
    'use strict';

    const CONTROLLER_DIALOG_ID = 'radar-controller-deactivation-dialog';
    const TEAM_REASSIGNMENT_DIALOG_ID = 'radar-team-reassignment-dialog';
    const FEEDBACK_REGION_ID = 'radar-feedback-region';
    const invoiceSubmissionLocks = new WeakSet();
    const invoiceSubmissionUiState = new WeakMap();
    const documentEscapeListeners = new WeakSet();
    let activeRequest = null;
    let activeTeamReassignment = null;

    class InteractionError extends Error {
        constructor(code, message) {
            super(message);
            this.name = 'InteractionError';
            this.code = code;
        }
    }

    function text(value) {
        return value == null ? '' : String(value).trim();
    }

    function count(value) {
        const parsed = Number.parseInt(String(value ?? 0), 10);
        return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
    }

    function pluralSchools(value) {
        return value === 1 ? '1 escola' : `${value} escolas`;
    }

    function invoiceFormFromEvent(event) {
        const target = event?.target;
        if (target?.id === 'form-dados-nota') return target;
        const currentTarget = event?.currentTarget;
        return currentTarget?.id === 'form-dados-nota' ? currentTarget : null;
    }

    function invoiceDismissButtons(form, submitButton) {
        const formButtons = Array.from(
            form?.querySelectorAll?.('.btn-secondary, .btn-close, button[type="button"]') || []
        );
        const modal = form?.closest?.('.modal-overlay') || null;
        const modalButtons = Array.from(
            modal?.querySelectorAll?.('.btn-secondary, .btn-close, button[type="button"]') || []
        );
        return [...new Set([...formButtons, ...modalButtons])]
            .filter(button => button && button !== submitButton);
    }

    async function guardInvoiceSubmission(event, handler, formOverride = null) {
        const form = formOverride || invoiceFormFromEvent(event);
        if (!form || typeof handler !== 'function') return null;

        event.preventDefault?.();
        event.stopImmediatePropagation?.();
        if (invoiceSubmissionLocks.has(form)) return false;

        const submitButton = form.querySelector?.('button[type="submit"]') || null;
        const dismissButtons = invoiceDismissButtons(form, submitButton);
        invoiceSubmissionLocks.add(form);
        invoiceSubmissionUiState.set(form, {
            submitButton,
            submitDisabled: Boolean(submitButton?.disabled),
            submitLabel: submitButton?.textContent || '',
            dismissButtons: dismissButtons.map(button => ({
                button,
                disabled: Boolean(button.disabled)
            }))
        });
        form.setAttribute?.('aria-busy', 'true');
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Salvando…';
        }
        dismissButtons.forEach(button => {
            button.disabled = true;
        });

        try {
            return await handler(event);
        } finally {
            const state = invoiceSubmissionUiState.get(form);
            form.setAttribute?.('aria-busy', 'false');
            if (state?.submitButton) {
                state.submitButton.disabled = state.submitDisabled;
                state.submitButton.textContent = state.submitLabel;
            }
            (state?.dismissButtons || []).forEach(({ button, disabled }) => {
                button.disabled = disabled;
            });
            invoiceSubmissionUiState.delete(form);
            invoiceSubmissionLocks.delete(form);
        }
    }

    function normalizeControllerRecords(records) {
        return (Array.isArray(records) ? records : []).map(record => {
            const normalized = { ...(record || {}) };
            if (normalized.id === 'erica' && ['Érica', 'Erica'].includes(text(normalized.name))) {
                normalized.name = 'Érika Reis';
            }
            return normalized;
        });
    }

    function buildControllerDeactivationModel(input = {}) {
        const controller = {
            ...(input.controller || {}),
            id: text(input.controller?.id),
            name: text(input.controller?.name)
        };
        if (!controller.id || !controller.name) {
            throw new InteractionError(
                'INVALID_CONTROLLER',
                'Não foi possível identificar a controladora que será desativada.'
            );
        }

        const schoolCount = count(input.schoolCount);
        const candidates = normalizeControllerRecords(input.controllers)
            .filter(item => item.id && item.id !== controller.id && item.active !== false)
            .map(item => ({ id: text(item.id), name: text(item.name) }))
            .filter(item => item.id && item.name)
            .sort((left, right) => left.name.localeCompare(right.name, 'pt-BR'));

        return Object.freeze({
            controller: Object.freeze(controller),
            schoolCount,
            candidates: Object.freeze(candidates.map(item => Object.freeze(item))),
            canDeactivate: schoolCount === 0,
            requiresRecipient: false,
            confirmLabel: 'Desativar controladora'
        });
    }

    function validateControllerRecipient(model, recipientId) {
        if (!model?.requiresRecipient) return null;
        const id = text(recipientId);
        if (!id) {
            throw new InteractionError(
                'RECIPIENT_REQUIRED',
                'Escolha quem receberá as escolas antes de continuar.'
            );
        }
        const recipient = model.candidates.find(item => item.id === id);
        if (!recipient) {
            throw new InteractionError(
                'INVALID_RECIPIENT',
                'A pessoa escolhida não está disponível para receber esta carteira.'
            );
        }
        return recipient;
    }

    function formatControllerDeactivationSuccess(input = {}) {
        const controllerName = text(input.controllerName) || 'A controladora';
        const schoolCount = count(input.schoolCount);
        if (schoolCount > 0) {
            throw new InteractionError(
                'SCHOOLS_ASSIGNED',
                `A desativação só pode ser confirmada após transferir ${pluralSchools(schoolCount)}.`
            );
        }
        return `${controllerName} foi desativada sem escolas vinculadas.`;
    }

    function ensureFeedbackRegion(documentRef, placement) {
        // A orientação persistente fica no fluxo, entre a competência e a página.
        // Um aviso transitório de outra operação continua com sua própria região.
        const content = placement === 'before-content' && documentRef.getElementById('main-container');
        const inline = typeof content?.before === 'function';
        const id = inline ? 'radar-refresh-status' : FEEDBACK_REGION_ID;
        let region = documentRef.getElementById(id);
        if (region) return region;
        region = documentRef.createElement('section');
        region.id = id;
        region.className = inline ? 'radar-refresh-status' : 'radar-feedback-region';
        region.setAttribute('role', 'status');
        region.setAttribute('aria-live', 'polite');
        region.setAttribute('aria-atomic', 'true');
        if (inline) content.before(region);
        else documentRef.body.appendChild(region);
        return region;
    }

    function notify(input = {}) {
        if (!root?.document) return null;
        const message = text(input.message);
        if (!message) return null;
        const type = ['success', 'error', 'warning', 'info'].includes(input.type)
            ? input.type
            : 'info';
        const region = ensureFeedbackRegion(root.document, input.placement);
        region.setAttribute('role', type === 'error' ? 'alert' : 'status');
        region.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');

        const notice = root.document.createElement('div');
        notice.className = `radar-feedback radar-feedback--${type}`;
        const messageNode = root.document.createElement('p');
        messageNode.textContent = message;
        const closeButton = root.document.createElement('button');
        closeButton.type = 'button';
        closeButton.className = 'radar-feedback__close';
        closeButton.setAttribute('aria-label', 'Fechar mensagem');
        closeButton.textContent = '×';
        closeButton.addEventListener('click', () => notice.remove());
        notice.append(messageNode, closeButton);
        region.replaceChildren(notice);

        const duration = Number.isFinite(input.duration) ? input.duration : 7000;
        if (duration > 0) root.setTimeout(() => notice.remove(), duration);
        return notice;
    }

    function ensureDocumentEscapeListener(documentRef) {
        if (!documentRef || typeof documentRef.addEventListener !== 'function') return;
        if (documentEscapeListeners.has(documentRef)) return;
        documentEscapeListeners.add(documentRef);
        // Listener no documento garante que Escape sempre resolva a Promise e
        // libere o estado mesmo quando o foco caiu em document.body (ex.: após
        // clique em texto não focável do diálogo) e modal-accessibility.js já
        // fechou o overlay na fase de captura.
        documentRef.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            if (activeTeamReassignment) {
                event.preventDefault();
                finishTeamReassignment(false);
                return;
            }
            if (activeRequest && !activeRequest.pending) {
                event.preventDefault();
                finishActiveRequest(null, { restoreFocus: true });
            }
        });
    }

    function ensureControllerDialog(documentRef) {
        ensureDocumentEscapeListener(documentRef);
        let dialog = documentRef.getElementById(CONTROLLER_DIALOG_ID);
        if (dialog) return dialog;

        dialog = documentRef.createElement('div');
        dialog.id = CONTROLLER_DIALOG_ID;
        dialog.className = 'modal-overlay radar-shared-dialog';
        dialog.setAttribute('role', 'alertdialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-labelledby', `${CONTROLLER_DIALOG_ID}-title`);
        dialog.setAttribute('aria-describedby', `${CONTROLLER_DIALOG_ID}-description`);
        dialog.setAttribute('aria-hidden', 'true');
        dialog.setAttribute('inert', '');
        dialog.innerHTML = `
            <div class="modal-content radar-controller-deactivation-dialog">
                <header class="radar-critical-dialog__header">
                    <div>
                        <h2 id="${CONTROLLER_DIALOG_ID}-title"></h2>
                        <p id="${CONTROLLER_DIALOG_ID}-description">O acesso será desativado e a controladora deixará de aparecer nas listas operacionais.</p>
                    </div>
                    <button type="button" class="btn-close" data-controller-deactivation-close aria-label="Fechar">×</button>
                </header>
                <div class="radar-critical-dialog__body">
                    <p class="radar-critical-dialog__impact" data-controller-deactivation-impact></p>
                    <div class="radar-critical-dialog__field" data-controller-deactivation-field>
                        <label for="controller-deactivation-recipient">Nova responsável</label>
                        <select class="form-control" id="controller-deactivation-recipient"></select>
                        <small>Transfira as escolas antes de solicitar a desativação.</small>
                    </div>
                    <p class="radar-critical-dialog__history" data-controller-deactivation-history></p>
                    <p class="radar-critical-dialog__error" data-controller-deactivation-error role="alert" tabindex="-1" hidden></p>
                </div>
                <footer class="modal-footer radar-critical-dialog__footer">
                    <button type="button" class="btn btn-secondary" data-controller-deactivation-cancel autofocus>Cancelar</button>
                    <button type="button" class="btn btn-danger" data-controller-deactivation-confirm></button>
                </footer>
            </div>
        `;
        documentRef.body.appendChild(dialog);

        const cancel = () => finishActiveRequest(null, { restoreFocus: true });
        dialog.querySelector('[data-controller-deactivation-close]').addEventListener('click', cancel);
        dialog.querySelector('[data-controller-deactivation-cancel]').addEventListener('click', cancel);
        dialog.querySelector('#controller-deactivation-recipient').addEventListener('change', event => {
            if (!activeRequest) return;
            activeRequest.confirmButton.disabled = activeRequest.model.requiresRecipient && !text(event.target.value);
            clearDialogError(activeRequest.dialog);
        });
        dialog.querySelector('[data-controller-deactivation-confirm]').addEventListener('click', submitActiveRequest);
        dialog.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !activeRequest) return;
            event.preventDefault();
            cancel();
        });
        return dialog;
    }

    function openDialog(dialog, trigger, cancelButton) {
        if (typeof root.openModal === 'function') {
            root.openModal(dialog.id, trigger);
        } else {
            dialog.classList.add('show');
            dialog.setAttribute('aria-hidden', 'false');
            dialog.removeAttribute('inert');
        }
        root.requestAnimationFrame(() => cancelButton.focus({ preventScroll: true }));
    }

    function closeDialog(dialog) {
        if (typeof root.closeModal === 'function') {
            root.closeModal(dialog.id);
        } else {
            dialog.classList.remove('show');
            dialog.setAttribute('aria-hidden', 'true');
            dialog.setAttribute('inert', '');
        }
    }

    function clearDialogError(dialog) {
        const error = dialog.querySelector('[data-controller-deactivation-error]');
        error.hidden = true;
        error.textContent = '';
    }

    function showDialogError(dialog, message) {
        const error = dialog.querySelector('[data-controller-deactivation-error]');
        error.textContent = text(message) || 'Não foi possível concluir a desativação.';
        error.hidden = false;
        error.focus?.({ preventScroll: true });
    }

    function setDialogBusy(request, busy) {
        request.dialog.setAttribute('aria-busy', busy ? 'true' : 'false');
        request.select.disabled = busy;
        request.cancelButton.disabled = busy;
        request.closeButton.disabled = busy;
        request.confirmButton.disabled = busy || (request.model.requiresRecipient && !text(request.select.value));
        request.confirmButton.textContent = busy
            ? 'Desativando…'
            : request.model.confirmLabel;
    }

    function finishActiveRequest(result, options = {}) {
        const request = activeRequest;
        if (!request) return;
        activeRequest = null;
        closeDialog(request.dialog);
        request.dialog.removeAttribute('aria-busy');
        request.resolve(result);
        if (options.restoreFocus && request.trigger && root.document.contains(request.trigger)) {
            root.requestAnimationFrame(() => request.trigger.focus({ preventScroll: true }));
        }
    }

    async function submitActiveRequest() {
        const request = activeRequest;
        if (!request || request.pending) return;
        let recipient;
        try {
            recipient = validateControllerRecipient(request.model, request.select.value);
        } catch (error) {
            showDialogError(request.dialog, error.message);
            request.select.focus({ preventScroll: true });
            return;
        }

        request.pending = true;
        clearDialogError(request.dialog);
        setDialogBusy(request, true);
        try {
            const result = await request.onConfirm(recipient?.id || null, recipient);
            finishActiveRequest({ result, recipient }, { restoreFocus: false });
        } catch (error) {
            request.pending = false;
            setDialogBusy(request, false);
            showDialogError(request.dialog, error?.message);
            request.confirmButton.focus({ preventScroll: true });
        }
    }

    function requestControllerDeactivation(input = {}) {
        if (!root?.document) {
            return Promise.reject(new InteractionError('DOM_UNAVAILABLE', 'Interface indisponível.'));
        }
        if (activeRequest || activeTeamReassignment) {
            return Promise.reject(new InteractionError(
                'INTERACTION_IN_PROGRESS',
                'Conclua ou cancele a confirmação aberta antes de continuar.'
            ));
        }
        if (typeof input.onConfirm !== 'function') {
            return Promise.reject(new InteractionError(
                'CONFIRM_HANDLER_REQUIRED',
                'A operação de desativação não foi configurada.'
            ));
        }

        const model = buildControllerDeactivationModel(input);
        if (!model.canDeactivate) {
            return Promise.reject(new InteractionError(
                'SCHOOLS_ASSIGNED',
                `Transfira ${pluralSchools(model.schoolCount)} para outro controlador antes de solicitar a desativação.`
            ));
        }
        const dialog = ensureControllerDialog(root.document);
        const select = dialog.querySelector('#controller-deactivation-recipient');
        const confirmButton = dialog.querySelector('[data-controller-deactivation-confirm]');
        const cancelButton = dialog.querySelector('[data-controller-deactivation-cancel]');
        const closeButton = dialog.querySelector('[data-controller-deactivation-close]');

        dialog.querySelector(`#${CONTROLLER_DIALOG_ID}-title`).textContent = `Desativar ${model.controller.name}`;
        dialog.querySelector('[data-controller-deactivation-impact]').textContent =
            'A carteira está zerada. A desativação pode ser concluída com segurança.';
        dialog.querySelector('[data-controller-deactivation-history]').textContent =
            `Os registros históricos de ${model.controller.name} serão mantidos.`;
        dialog.querySelector('[data-controller-deactivation-field]').hidden = true;
        select.replaceChildren();
        const placeholder = root.document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Selecione uma pessoa';
        select.appendChild(placeholder);
        model.candidates.forEach(candidate => {
            const option = root.document.createElement('option');
            option.value = candidate.id;
            option.textContent = candidate.name;
            select.appendChild(option);
        });
        select.value = '';
        clearDialogError(dialog);
        confirmButton.textContent = model.confirmLabel;
        confirmButton.disabled = model.requiresRecipient;

        return new Promise(resolve => {
            activeRequest = {
                model,
                dialog,
                select,
                confirmButton,
                cancelButton,
                closeButton,
                trigger: input.trigger || root.document.activeElement,
                onConfirm: input.onConfirm,
                pending: false,
                resolve
            };
            setDialogBusy(activeRequest, false);
            openDialog(dialog, activeRequest.trigger, cancelButton);
        });
    }

    function ensureTeamReassignmentDialog(documentRef) {
        ensureDocumentEscapeListener(documentRef);
        let dialog = documentRef.getElementById(TEAM_REASSIGNMENT_DIALOG_ID);
        if (dialog) return dialog;

        dialog = documentRef.createElement('div');
        dialog.id = TEAM_REASSIGNMENT_DIALOG_ID;
        dialog.className = 'modal-overlay radar-shared-dialog';
        dialog.setAttribute('role', 'alertdialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-labelledby', TEAM_REASSIGNMENT_DIALOG_ID + '-title');
        dialog.setAttribute('aria-describedby', TEAM_REASSIGNMENT_DIALOG_ID + '-description');
        dialog.setAttribute('aria-hidden', 'true');
        dialog.setAttribute('inert', '');
        // DOM explícito: evita novo sink innerHTML e mantém o lint de segurança.
        const content = documentRef.createElement('div');
        content.className = 'modal-content radar-team-reassignment-dialog';
        const header = documentRef.createElement('header');
        header.className = 'radar-critical-dialog__header';
        const headerText = documentRef.createElement('div');
        const heading = documentRef.createElement('h2');
        heading.id = TEAM_REASSIGNMENT_DIALOG_ID + '-title';
        const description = documentRef.createElement('p');
        description.id = TEAM_REASSIGNMENT_DIALOG_ID + '-description';
        headerText.append(heading, description);
        const close = documentRef.createElement('button');
        close.type = 'button';
        close.className = 'btn-close';
        close.dataset.teamReassignmentClose = '';
        close.setAttribute('aria-label', 'Fechar');
        close.textContent = '×';
        header.append(headerText, close);

        const body = documentRef.createElement('div');
        body.className = 'radar-critical-dialog__body';
        const listRegion = documentRef.createElement('section');
        listRegion.className = 'radar-team-reassignment-list-region';
        listRegion.dataset.teamReassignmentListRegion = '';
        const listHeading = documentRef.createElement('h3');
        listHeading.id = TEAM_REASSIGNMENT_DIALOG_ID + '-list-title';
        const list = documentRef.createElement('ul');
        list.className = 'radar-team-reassignment-list';
        list.tabIndex = 0;
        list.setAttribute('aria-labelledby', listHeading.id);
        listRegion.append(listHeading, list);
        body.appendChild(listRegion);

        const footer = documentRef.createElement('footer');
        footer.className = 'modal-footer radar-critical-dialog__footer';
        const cancel = documentRef.createElement('button');
        cancel.type = 'button';
        cancel.className = 'btn btn-secondary';
        cancel.dataset.teamReassignmentCancel = '';
        cancel.textContent = 'Cancelar';
        cancel.autofocus = true;
        const confirm = documentRef.createElement('button');
        confirm.type = 'button';
        confirm.className = 'btn btn-primary';
        confirm.dataset.teamReassignmentConfirm = '';
        footer.append(cancel, confirm);
        content.append(header, body, footer);
        dialog.appendChild(content);
        documentRef.body.appendChild(dialog);

        dialog.querySelector('[data-team-reassignment-close]')
            .addEventListener('click', () => finishTeamReassignment(false));
        dialog.querySelector('[data-team-reassignment-cancel]')
            .addEventListener('click', () => finishTeamReassignment(false));
        dialog.querySelector('[data-team-reassignment-confirm]')
            .addEventListener('click', () => finishTeamReassignment(true));
        dialog.addEventListener('click', event => {
            if (event.target === dialog) finishTeamReassignment(false);
        });
        // O gerenciador de modais existente aplica a mesma regra de Escape e
        // confinamento de Tab dos demais diálogos. Este listener também resolve
        // a Promise se a captura global tiver fechado o modal primeiro.
        dialog.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !activeTeamReassignment) return;
            event.preventDefault();
            finishTeamReassignment(false);
        });
        return dialog;
    }

    function finishTeamReassignment(confirmed) {
        const request = activeTeamReassignment;
        if (!request) return;
        activeTeamReassignment = null;
        closeDialog(request.dialog);
        request.resolve(Boolean(confirmed));
    }

    function requestTeamReassignmentConfirm(input = {}) {
        if (!root?.document?.body) {
            return Promise.reject(new InteractionError('DOM_UNAVAILABLE', 'Interface indisponível.'));
        }
        if (activeRequest || activeTeamReassignment) {
            return Promise.reject(new InteractionError(
                'INTERACTION_IN_PROGRESS',
                'Conclua ou cancele a confirmação aberta antes de continuar.'
            ));
        }

        const dialog = ensureTeamReassignmentDialog(root.document);
        const items = Array.isArray(input.items) ? input.items.map(text).filter(Boolean) : [];
        dialog.querySelector('#' + TEAM_REASSIGNMENT_DIALOG_ID + '-title').textContent =
            text(input.title) || 'Confirmar atribuição';
        dialog.querySelector('#' + TEAM_REASSIGNMENT_DIALOG_ID + '-description').textContent =
            text(input.message);
        dialog.querySelector('#' + TEAM_REASSIGNMENT_DIALOG_ID + '-list-title').textContent =
            text(input.listTitle) || 'Alteração proposta';
        const region = dialog.querySelector('[data-team-reassignment-list-region]');
        const contextual = input.variant === 'bonification';
        dialog.classList.toggle('is-bonification-confirmation', contextual);
        let protection = dialog.querySelector('[data-operation-preservation]');
        if (!protection) {
            protection = root.document.createElement('section');
            protection.className = 'bonification-preservation';
            protection.dataset.operationPreservation = '';
            region.after(protection);
        }
        protection.hidden = !contextual || !text(input.preserved);
        protection.replaceChildren();
        if (!protection.hidden) {
            const heading = root.document.createElement('h3');
            const mark = root.document.createElement('span');
            mark.className = 'bonification-preservation-icon';
            mark.setAttribute('aria-hidden', 'true');
            mark.textContent = '✓';
            heading.append(mark, root.document.createTextNode(' O que será preservado'));
            const copy = root.document.createElement('p');
            copy.textContent = text(input.preserved);
            protection.append(heading, copy);
        }
        region.hidden = items.length === 0;
        const list = dialog.querySelector('.radar-team-reassignment-list');
        list.replaceChildren();
        for (const [index, item] of items.entries()) {
            const row = root.document.createElement('li');
            const label = contextual ? text(input.itemLabels?.[index]) : '';
            if (label) {
                const name = root.document.createElement('span');
                name.className = 'bonification-context-label';
                name.textContent = label;
                const value = root.document.createElement('strong');
                value.textContent = item;
                row.append(name, value);
            } else row.textContent = item;
            list.appendChild(row);
        }
        const cancel = dialog.querySelector('[data-team-reassignment-cancel]');
        dialog.querySelector('[data-team-reassignment-confirm]').textContent =
            text(input.confirmLabel) || 'Confirmar reatribuição';
        const trigger = input.trigger || root.document.activeElement;

        return new Promise(resolve => {
            activeTeamReassignment = { dialog, resolve };
            openDialog(dialog, trigger, cancel);
        });
    }

    return Object.freeze({
        InteractionError,
        buildControllerDeactivationModel,
        validateControllerRecipient,
        normalizeControllerRecords,
        formatControllerDeactivationSuccess,
        guardInvoiceSubmission,
        requestControllerDeactivation,
        requestTeamReassignmentConfirm,
        // Reaproveita o diálogo genérico já acessível, com título, mensagem,
        // lista e ação final definidos pelo chamador (sem lógica de equipe).
        requestOperationalConfirmation: requestTeamReassignmentConfirm,
        notify
    });
}));
