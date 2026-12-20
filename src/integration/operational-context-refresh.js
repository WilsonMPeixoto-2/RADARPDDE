(function installRadarOperationalContextRefresh(root, factory) {
    'use strict';

    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (!root) return;
    root.RadarOperationalContextRefresh = Object.freeze(api);

    const tryInstall = () => api.install(root);
    if (!tryInstall() && typeof root.addEventListener === 'function') {
        const onServicesReady = () => {
            if (!tryInstall()) return;
            root.removeEventListener('radar:application-services-ready', onServicesReady);
        };
        root.addEventListener('radar:application-services-ready', onServicesReady);
    }
}(typeof window !== 'undefined' ? window : globalThis, function createOperationalContextRefreshApi() {
    'use strict';

    const MIN_REFRESH_INTERVAL_MS = 30000;
    const SCHOOL_TIMEOUT_RETRY_MS = 2000;
    const MAX_SCOPED_SCHOOL_REFRESHES = 5;

    function text(value) {
        return value == null ? '' : String(value).trim();
    }

    function normalizeSchoolIds(schoolId, schoolIds) {
        const list = [];
        const seen = new Set();
        const push = value => {
            const normalized = text(value);
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            list.push(normalized);
        };
        push(schoolId);
        if (Array.isArray(schoolIds)) schoolIds.forEach(push);
        return list;
    }

    function isRemoteDataService(service) {
        try {
            return Boolean(
                service
                && typeof service.loadOperationalContext === 'function'
                && service.repository?.capabilities?.().remote === true
            );
        } catch (_error) {
            return false;
        }
    }

    function activeCompetence(root) {
        try {
            return text(root.RadarCompetenceContext?.getState?.()?.activeKey)
                || text(root.activeCompetenciaKey);
        } catch (_error) {
            return text(root.activeCompetenciaKey);
        }
    }

    function authenticated(root) {
        try {
            if (typeof root.getAuthenticatedUserId === 'function') {
                return Boolean(text(root.getAuthenticatedUserId()));
            }
        } catch (_error) {
            return false;
        }
        return Boolean(root.RadarAuthContext);
    }

    const FOCUS_CONTROLS = 'button, a[href], [role="button"], [role="tab"]';
    const FOCUS_ROWS = '[data-invoice-id], [data-pendency-ref], [data-program-id][data-document-key]';

    function focusAttributes(element, names) {
        return names.filter(name => element?.hasAttribute?.(name))
            .map(name => [name, element.getAttribute(name)]);
    }

    function captureViewFocus(root) {
        const element = root.document?.activeElement;
        const main = root.document?.getElementById?.('main-container');
        if (!main?.contains?.(element) || !element?.matches?.(FOCUS_CONTROLS)) return null;
        const snapshot = { element, tag: element.tagName, id: element.id };
        if (snapshot.id) return snapshot;
        snapshot.row = focusAttributes(element.closest(FOCUS_ROWS), [
            'data-invoice-id', 'data-pendency-ref', 'data-program-id', 'data-document-key'
        ]);
        snapshot.action = focusAttributes(element, ['data-action', 'onclick', 'href', 'aria-controls']);
        return snapshot.row.length && snapshot.action.length ? snapshot : null;
    }

    function restoreViewFocus(root, snapshot) {
        if (!snapshot || snapshot.element.isConnected) return;
        const document = root.document;
        const current = document.activeElement;
        // Um renderer que moveu foco deliberadamente tem precedência sobre o
        // fallback. Só restauramos o foco perdido pela substituição do DOM.
        if (current && current !== document.body && current !== document.documentElement) return;
        const matchesAttributes = (element, attributes) => attributes.every(([name, value]) => (
            element?.getAttribute(name) === value
        ));
        const main = document.getElementById('main-container');
        const matches = Array.from(main?.querySelectorAll(FOCUS_CONTROLS) || []).filter(element => {
            if (element.tagName !== snapshot.tag) return false;
            if (snapshot.id) return element.id === snapshot.id;
            return matchesAttributes(element, snapshot.action)
                && matchesAttributes(element.closest(FOCUS_ROWS), snapshot.row);
        });
        if (matches.length !== 1) return;
        const target = matches[0];
        if (target.matches(':disabled') || target.getAttribute('aria-disabled') === 'true'
            || hiddenByState(target) || !target.getClientRects().length) return;
        const style = root.getComputedStyle?.(target);
        if (style?.display === 'none' || ['hidden', 'collapse'].includes(style?.visibility)) return;
        target.focus({ preventScroll: true });
    }

    function refreshCurrentView(root) {
        const scrollSnapshot = root.RadarProntuarioScrollPreservation?.capture?.(root) || null;
        // Capturar depois da leitura respeita qualquer movimento de foco que o
        // operador tenha feito enquanto aguardava a resposta.
        const focusSnapshot = captureViewFocus(root);
        try {
            if (typeof root.RadarGlobalCompetenceSelector?.refreshCurrentView === 'function') {
                root.RadarGlobalCompetenceSelector.refreshCurrentView();
                return true;
            }
            if (typeof root.switchView !== 'function') return false;
            const active = root.document?.querySelector?.('.nav-item.active[data-view]');
            const view = text(active?.dataset?.view || root.currentView || 'dashboard') || 'dashboard';
            const schoolId = text(root.activeProntuarioSchoolId || root.currentSchoolId);
            root.switchView(view, schoolId || undefined);
            return true;
        } finally {
            restoreViewFocus(root, focusSnapshot);
            root.RadarProntuarioScrollPreservation?.restore?.(root, scrollSnapshot);
        }
    }

    function hiddenByState(element) {
        if (!element) return true;
        if (element.hidden === true) return true;
        if (element.getAttribute?.('aria-hidden') === 'true') return true;
        if (element.hasAttribute?.('inert')) return true;
        const hiddenAncestor = element.closest?.('[hidden], [inert], [aria-hidden="true"]');
        if (hiddenAncestor) return true;
        const overlay = element.matches?.('.modal-overlay')
            ? element
            : element.closest?.('.modal-overlay');
        if (overlay && !overlay.classList?.contains?.('show')) return true;
        return false;
    }

    function dialogActuallyOpen(root, element) {
        if (!element || hiddenByState(element)) return false;
        if (element.id === 'radar-auth-gate' && authenticated(root)) return false;
        if (element.matches?.('dialog') && !element.hasAttribute?.('open')) return false;
        try {
            const style = root.getComputedStyle?.(element);
            if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
        } catch (_error) {
            // A visibilidade estrutural acima continua sendo a autoridade em ambientes sem layout.
        }
        return true;
    }

    function editing(root) {
        const document = root.document;
        const modalDialogs = Array.from(
            document?.querySelectorAll?.(
                '.modal-overlay.show, dialog[open], [role="dialog"][aria-modal="true"]'
            ) || []
        );
        if (modalDialogs.some(element => dialogActuallyOpen(root, element))) return true;
        return Boolean(document?.activeElement?.matches?.('input, textarea, select, [contenteditable="true"]')
            || document?.getElementById?.('main-container')?.inert);
    }

    function createController(root, service, options = {}) {
        const minIntervalMs = Number.isFinite(options.minIntervalMs)
            ? Math.max(0, options.minIntervalMs)
            : MIN_REFRESH_INTERVAL_MS;
        let lastRefreshAt = 0;
        let lastAttemptAt = 0;
        let lastFailureAt = 0;
        let refreshPromise = null;
        let pendingRefreshReason = '';
        let pendingRefreshCanForce = false;
        let pendingRefreshGlobal = false;
        let pendingRefreshSchoolIds = new Set();
        let cooldownTimer = null;

        // Uma falha de leitura não informa o resultado de nenhuma gravação.
        // Apenas este controlador agenda a recuperação de um timeout.
        let timeoutRecovery = null;

        function cancelCooldownFlush() {
            if (cooldownTimer == null) return;
            root.clearTimeout?.(cooldownTimer);
            cooldownTimer = null;
        }

        function clearTimeoutRecovery() {
            if (!timeoutRecovery) return;
            cancelCooldownFlush();
            timeoutRecovery?.notice?.remove?.();
            timeoutRecovery = null;
        }

        function remainingCooldownMs() {
            const cooldownAnchor = Math.max(lastRefreshAt, lastAttemptAt);
            if (cooldownAnchor <= 0) return 0;
            return Math.max(0, minIntervalMs - (Date.now() - cooldownAnchor));
        }

        function scheduleCooldownFlush(delayMs) {
            if (cooldownTimer != null || typeof root.setTimeout !== 'function') return;
            cooldownTimer = root.setTimeout(() => {
                cooldownTimer = null;
                if (refreshPromise) {
                    const currentRefresh = refreshPromise;
                    void currentRefresh.finally(() => {
                        if (!pendingRefreshReason || cooldownTimer != null) return;
                        scheduleCooldownFlush(remainingCooldownMs());
                    });
                    return;
                }
                void flushPending('cooldown-expired');
            }, Math.max(0, Number(delayMs) || 0) + 50);
        }

        function singlePendingSchoolId() {
            if (pendingRefreshGlobal || pendingRefreshSchoolIds.size !== 1) return '';
            return [...pendingRefreshSchoolIds][0];
        }

        function pendingScopedSchoolIds() {
            if (
                pendingRefreshGlobal
                || pendingRefreshSchoolIds.size === 0
                || pendingRefreshSchoolIds.size > MAX_SCOPED_SCHOOL_REFRESHES
            ) {
                return [];
            }
            return [...pendingRefreshSchoolIds];
        }

        function clearPending() {
            pendingRefreshReason = '';
            pendingRefreshCanForce = false;
            pendingRefreshGlobal = false;
            pendingRefreshSchoolIds = new Set();
        }

        function markPending(reason, { canForce = false, schoolId = '', schoolIds = null } = {}) {
            const normalizedReason = text(reason);
            const requestedIds = normalizeSchoolIds(schoolId, schoolIds);
            const requestedGlobal = requestedIds.length === 0
                || requestedIds.length > MAX_SCOPED_SCHOOL_REFRESHES;
            const hadPending = Boolean(pendingRefreshReason);

            if (!hadPending) {
                pendingRefreshReason = normalizedReason || 'editing';
                if (requestedGlobal) {
                    pendingRefreshGlobal = true;
                    pendingRefreshSchoolIds = new Set();
                } else {
                    pendingRefreshGlobal = false;
                    pendingRefreshSchoolIds = new Set(requestedIds);
                }
            } else {
                pendingRefreshReason = normalizedReason || pendingRefreshReason;
                if (pendingRefreshGlobal || requestedGlobal) {
                    pendingRefreshGlobal = true;
                    pendingRefreshSchoolIds = new Set();
                } else {
                    const merged = new Set(pendingRefreshSchoolIds);
                    requestedIds.forEach(id => merged.add(id));
                    if ((timeoutRecovery?.schoolId && merged.size > 1)
                        || merged.size > MAX_SCOPED_SCHOOL_REFRESHES) {
                        pendingRefreshGlobal = true;
                        pendingRefreshSchoolIds = new Set();
                    } else {
                        pendingRefreshSchoolIds = merged;
                    }
                }
            }
            pendingRefreshCanForce = pendingRefreshCanForce || canForce;
            return pendingRefreshReason;
        }

        async function refresh(reason = 'resume', refreshOptions = {}) {
            const supportsSchoolRead = typeof service.loadSchoolOperationalContext === 'function';
            let requestedSchoolIds = supportsSchoolRead
                ? normalizeSchoolIds(refreshOptions.schoolId, refreshOptions.schoolIds)
                : [];
            let scopeGlobal = requestedSchoolIds.length === 0
                || requestedSchoolIds.length > MAX_SCOPED_SCHOOL_REFRESHES;
            // O pedido novo não pode estreitar uma pendência já mais ampla.
            if (pendingRefreshReason) {
                if (pendingRefreshGlobal || scopeGlobal) {
                    scopeGlobal = true;
                    requestedSchoolIds = [];
                } else {
                    const merged = new Set(pendingRefreshSchoolIds);
                    requestedSchoolIds.forEach(id => merged.add(id));
                    if ((timeoutRecovery?.schoolId && merged.size > 1)
                        || merged.size > MAX_SCOPED_SCHOOL_REFRESHES) {
                        scopeGlobal = true;
                        requestedSchoolIds = [];
                    } else {
                        requestedSchoolIds = [...merged];
                    }
                }
            }
            const singleSchoolId = !scopeGlobal && requestedSchoolIds.length === 1
                ? requestedSchoolIds[0]
                : '';
            const scopeOption = scopeGlobal ? {} : { schoolIds: requestedSchoolIds };
            if (refreshPromise) {
                const queueAfterInflight = refreshOptions.force === true
                    || refreshOptions.resumeAfterHidden === true
                    || refreshOptions.resumeAfterBlur === true;
                if (!queueAfterInflight) return refreshPromise;
                markPending(reason, { canForce: true, ...scopeOption });
                const currentRefresh = refreshPromise;
                return currentRefresh.then(result => flushPending('inflight-finished', {
                    force: result?.ok !== false && result?.stale !== true
                }));
            }
            if (!authenticated(root)) {
                clearPending();
                clearTimeoutRecovery();
                return { skipped: true, reason: 'unauthenticated' };
            }
            if (editing(root)) {
                markPending(reason, {
                    canForce: /^realtime(?:-|$)/.test(reason)
                        || refreshOptions.force === true
                        || refreshOptions.resumeAfterHidden === true
                        || refreshOptions.resumeAfterBlur === true,
                    ...scopeOption
                });
                return { skipped: true, reason: 'editing', pending: true };
            }
            const competenceKey = activeCompetence(root);
            if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(competenceKey)) {
                return { skipped: true, reason: 'invalid-competence' };
            }
            if (timeoutRecovery && timeoutRecovery.competenceKey !== competenceKey) clearTimeoutRecovery();
            const now = Date.now();
            // Agrupa novos Broadcasts durante a espera, inclusive os que pedem force.
            // Troca de competência e comandos de gravação não passam por esta fila.
            // Só a primeira recuperação da mesma escola pode abreviar a espera.
            // Uma fila ampliada para várias escolas volta a respeitar o intervalo global.
            const quickRetry = Boolean(singleSchoolId)
                && timeoutRecovery?.schoolId === singleSchoolId
                && !timeoutRecovery.warned;
            const retryAt = lastFailureAt + (quickRetry
                ? Math.min(SCHOOL_TIMEOUT_RETRY_MS, minIntervalMs) : minIntervalMs);
            if (timeoutRecovery && now < retryAt) {
                const retryAfterMs = retryAt - now;
                markPending(reason, scopeOption);
                scheduleCooldownFlush(retryAfterMs);
                return { skipped: true, reason: 'throttled', pending: true, retryAfterMs };
            }
            const cooldownAnchor = Math.max(lastRefreshAt, lastAttemptAt);
            if (
                !quickRetry && refreshOptions.force !== true
                && cooldownAnchor > 0
                && (now - cooldownAnchor) < minIntervalMs
            ) {
                const retryAfterMs = Math.max(0, minIntervalMs - (now - cooldownAnchor));
                if (!pendingRefreshReason
                    && refreshOptions.resumeAfterHidden !== true
                    && refreshOptions.resumeAfterBlur !== true) {
                    return { skipped: true, reason: 'throttled', pending: false, retryAfterMs };
                }
                markPending(reason, scopeOption);
                scheduleCooldownFlush(retryAfterMs);
                return {
                    skipped: true,
                    reason: 'throttled',
                    pending: true,
                    retryAfterMs
                };
            }

            lastAttemptAt = now;
            clearPending();

            const startedAt = now;
            let executedGlobal = scopeGlobal;
            const appliedSchoolIds = [];
            let remainingSchoolIds = [...requestedSchoolIds];
            let run = null;
            run = Promise.resolve().then(async () => {
                const readOptions = {
                    source: `session-${reason}-refresh`,
                    historyStatuses: root.RadarTask9PendencyPage?.requestedHistoryStatuses?.() || [],
                    shouldApply: () => authenticated(root) && !editing(root)
                        && activeCompetence(root) === competenceKey
                        && (typeof refreshOptions.shouldApply !== 'function' || refreshOptions.shouldApply())
                };
                let result;
                if (!executedGlobal) {
                    for (let index = 0; index < requestedSchoolIds.length; index += 1) {
                        const currentSchoolId = requestedSchoolIds[index];
                        result = await service.loadSchoolOperationalContext(
                            currentSchoolId,
                            competenceKey,
                            readOptions
                        );
                        if (result?.fallback) {
                            executedGlobal = true;
                            appliedSchoolIds.length = 0;
                            remainingSchoolIds = [];
                            break;
                        }
                        if (result?.stale === true) {
                            remainingSchoolIds = requestedSchoolIds.slice(index);
                            break;
                        }
                        appliedSchoolIds.push(currentSchoolId);
                        remainingSchoolIds = requestedSchoolIds.slice(index + 1);
                    }
                }
                if (executedGlobal) {
                    result = await service.loadOperationalContext(competenceKey, readOptions);
                }
                const pendingAfterOutcome = executedGlobal
                    ? {}
                    : { schoolIds: remainingSchoolIds.length ? remainingSchoolIds : requestedSchoolIds };
                if (result?.stale === true) {
                    if (authenticated(root) && activeCompetence(root) === competenceKey) {
                        markPending(reason, pendingAfterOutcome);
                        if (/^realtime(?:-schools?)?-retry(?:-|$)/.test(reason)) {
                            scheduleCooldownFlush(remainingCooldownMs());
                        }
                    }
                    return executedGlobal
                        ? result
                        : {
                            ...result,
                            appliedSchoolIds: [...appliedSchoolIds],
                            remainingSchoolIds: [...remainingSchoolIds]
                        };
                }
                if (!authenticated(root)) return { ...result, stale: true };
                if (editing(root)) {
                    markPending(reason, pendingAfterOutcome);
                    return executedGlobal
                        ? { ...result, stale: true, pending: true }
                        : {
                            ...result,
                            stale: true,
                            pending: true,
                            appliedSchoolIds: [...appliedSchoolIds],
                            remainingSchoolIds: remainingSchoolIds.length
                                ? [...remainingSchoolIds]
                                : [...requestedSchoolIds]
                        };
                }
                if (activeCompetence(root) !== competenceKey) return { ...result, stale: true };

                lastFailureAt = 0;
                clearTimeoutRecovery();
                refreshCurrentView(root);
                lastRefreshAt = Date.now();
                if (executedGlobal && typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
                    root.dispatchEvent(new root.CustomEvent('radar:operational-context-refreshed', {
                        detail: {
                            competenceKey,
                            source: `session-${reason}-refresh`,
                            durationMs: Math.max(0, lastRefreshAt - startedAt),
                            refreshedAt: new Date(lastRefreshAt).toISOString()
                        }
                    }));
                }
                return result;
            }).catch(error => {
                // A espera por conexão também pode saturar a fila se a leitura for repetida sem limite.
                const remoteCode = String(error?.details?.postgresCode || error?.postgresCode || error?.code || '').trim().toUpperCase();
                const timedOut = remoteCode === '57014' || remoteCode === 'PGRST003';
                if (timedOut && (!authenticated(root) || activeCompetence(root) !== competenceKey)) {
                    clearTimeoutRecovery();
                    return { stale: true, contextChanged: true, recoveryManaged: true };
                }
                const failedSchoolIds = executedGlobal
                    ? []
                    : (remainingSchoolIds.length ? remainingSchoolIds : requestedSchoolIds);
                const scopeSummary = executedGlobal
                    ? {}
                    : {
                        appliedSchoolIds: [...appliedSchoolIds],
                        remainingSchoolIds: [...failedSchoolIds]
                    };
                lastFailureAt = Date.now();
                markPending(reason, failedSchoolIds.length ? { schoolIds: failedSchoolIds } : {});
                if (timedOut) {
                    const repeated = Boolean(timeoutRecovery);
                    timeoutRecovery ??= {
                        competenceKey,
                        schoolId: singlePendingSchoolId(),
                        warned: false,
                        notice: null
                    };
                    cancelCooldownFlush();
                    if (!repeated) {
                        scheduleCooldownFlush(singlePendingSchoolId()
                            ? Math.min(SCHOOL_TIMEOUT_RETRY_MS, minIntervalMs) : minIntervalMs);
                    } else if (!timeoutRecovery.warned) {
                        timeoutRecovery.warned = true;
                        try {
                            timeoutRecovery.notice = root.RadarSharedInteractions?.notify?.({
                                type: 'warning', duration: 0, placement: 'before-content',
                                message: 'Os dados podem estar desatualizados. Guarde o que digitou e atualize a página. Confira o registro antes de repetir um lançamento.'
                            });
                        } catch (noticeError) {
                            root.console?.warn?.('Falha ao exibir o aviso de atualização.', noticeError);
                        }
                    }
                    root.console?.warn?.('A atualização do contexto operacional excedeu o tempo limite.', error);
                    return { ok: false, error, pending: true, recoveryManaged: true, ...scopeSummary };
                }
                if (/^realtime(?:-schools?)?-retry(?:-|$)/.test(reason)) {
                    scheduleCooldownFlush(remainingCooldownMs());
                }
                root.console?.warn?.('Não foi possível atualizar o contexto operacional ao retomar a sessão.', error);
                return { ok: false, error, pending: true, ...scopeSummary };
            }).finally(() => {
                if (refreshPromise === run) refreshPromise = null;
            });
            refreshPromise = run;
            return run;
        }

        function refreshSchool(schoolId, reason = 'realtime-school', refreshOptions = {}) {
            // A seleção da leitura muda; a política de recuperação é a mesma do #408.
            return refresh(reason, { force: true, ...refreshOptions, schoolId });
        }

        function refreshSchools(schoolIds, reason = 'realtime-schools', refreshOptions = {}) {
            const normalized = normalizeSchoolIds('', schoolIds);
            if (normalized.length === 1) {
                return refreshSchool(normalized[0], reason, refreshOptions);
            }
            if (normalized.length === 0 || normalized.length > MAX_SCOPED_SCHOOL_REFRESHES) {
                return refresh(reason, { force: true, ...refreshOptions });
            }
            return refresh(reason, { force: true, ...refreshOptions, schoolIds: normalized });
        }

        async function flushPending(reason = 'editing-ended', flushOptions = {}) {
            if (!pendingRefreshReason) return { skipped: true, reason: 'no-pending-refresh' };
            if (!authenticated(root)) {
                clearPending();
                clearTimeoutRecovery();
                return { skipped: true, reason: 'unauthenticated' };
            }
            if (editing(root)) return { skipped: true, reason: 'editing', pending: true };
            if (refreshPromise) return refreshPromise;

            const pendingReason = pendingRefreshReason;
            const pendingCanForce = pendingRefreshCanForce;
            const scopedSchoolIds = pendingScopedSchoolIds();
            const now = Date.now();
            const failureCooldownActive = lastFailureAt > 0 && (now - lastFailureAt) < minIntervalMs;
            const force = flushOptions.force === true || (pendingCanForce && !failureCooldownActive);
            const scopedReason = `${pendingReason}-${reason}`;
            let result;
            if (scopedSchoolIds.length === 1) {
                result = await refreshSchool(scopedSchoolIds[0], scopedReason, { force });
            } else if (scopedSchoolIds.length > 1) {
                result = await refreshSchools(scopedSchoolIds, scopedReason, { force });
            } else {
                result = await refresh(scopedReason, { force });
            }
            // A leitura antiga não pode devolver uma pendência à nova sessão ou ao novo mês.
            if (result?.contextChanged === true) return result;
            if (
                result?.ok === false
                || result?.stale === true
                || (result?.skipped === true && ['editing', 'throttled'].includes(result.reason))
            ) {
                const preserveCanForce = pendingCanForce
                    && result?.skipped === true
                    && ['editing', 'throttled'].includes(result.reason);
                if (pendingRefreshReason) {
                    pendingRefreshReason = text(pendingReason) || pendingRefreshReason;
                    pendingRefreshCanForce = pendingRefreshCanForce || preserveCanForce;
                } else {
                    markPending(pendingReason, {
                        canForce: preserveCanForce,
                        ...(scopedSchoolIds.length ? { schoolIds: scopedSchoolIds } : {})
                    });
                }
            }
            return result;
        }

        return Object.freeze({
            refresh,
            refreshSchool,
            refreshSchools,
            flushPending,
            hasPendingRefresh: () => Boolean(pendingRefreshReason),
            getLastRefreshAt: () => lastRefreshAt,
            getLastAttemptAt: () => lastAttemptAt,
            getLastFailureAt: () => lastFailureAt
        });
    }

    function install(root = globalThis) {
        if (!root?.document) return false;
        if (root.__radarOperationalContextRefreshInstalled === true) return true;
        const service = root.RadarApplicationServices?.data;
        if (!service) return false;

        if (!isRemoteDataService(service)) {
            root.__radarOperationalContextRefreshInstalled = true;
            root.RadarOperationalContextRefreshController = Object.freeze({
                refresh: async () => ({ skipped: true, reason: 'local-mode' }),
                refreshSchool: async () => ({ skipped: true, reason: 'local-mode' }),
                refreshSchools: async () => ({ skipped: true, reason: 'local-mode' }),
                flushPending: async () => ({ skipped: true, reason: 'local-mode' }),
                hasPendingRefresh: () => false
            });
            return true;
        }

        const controller = createController(root, service);
        root.RadarOperationalContextRefreshController = controller;
        let hiddenSinceVisible = root.document.visibilityState === 'hidden';
        let blurredSinceFocus = false;

        const flushPending = reason => {
            if (!controller.hasPendingRefresh()) return;
            const schedule = typeof root.setTimeout === 'function'
                ? root.setTimeout.bind(root)
                : setTimeout;
            schedule(() => {
                void controller.flushPending(reason);
            }, 0);
        };

        root.addEventListener?.('blur', () => {
            blurredSinceFocus = true;
        });
        root.addEventListener?.('focus', () => {
            const resumeAfterBlur = blurredSinceFocus;
            blurredSinceFocus = false;
            if (resumeAfterBlur && hiddenSinceVisible && root.document.visibilityState === 'visible') {
                hiddenSinceVisible = false;
            }
            void controller.refresh('focus', { resumeAfterBlur });
        });
        root.document.addEventListener?.('visibilitychange', () => {
            if (root.document.visibilityState !== 'visible') {
                hiddenSinceVisible = true;
                return;
            }
            const resumeAfterHidden = hiddenSinceVisible;
            hiddenSinceVisible = false;
            if (resumeAfterHidden) blurredSinceFocus = false;
            void controller.refresh('visibility', { resumeAfterHidden });
        });
        root.document.addEventListener?.('focusout', () => flushPending('focusout'));
        root.document.addEventListener?.('click', () => flushPending('click'));
        root.document.addEventListener?.('transitionend', event => {
            const target = event?.target;
            if (!target?.matches?.('.modal-overlay, dialog, [role="dialog"]')) return;
            flushPending('dialog-transition');
        });
        root.document.addEventListener?.('close', () => flushPending('dialog-close'), true);

        if (typeof root.MutationObserver === 'function') {
            const isDialogNode = node => Boolean(
                node?.matches?.('.modal-overlay, dialog, [role="dialog"][aria-modal="true"]')
                || node?.querySelector?.('.modal-overlay, dialog, [role="dialog"][aria-modal="true"]')
            );
            const observer = new root.MutationObserver(records => {
                if (!controller.hasPendingRefresh()) return;
                const relevant = records.some(record => {
                    const target = record?.target;
                    if (record?.type === 'childList') {
                        return Array.from(record.removedNodes || []).some(isDialogNode)
                            || Array.from(record.addedNodes || []).some(isDialogNode);
                    }
                    return Boolean(
                        target?.matches?.('.modal-overlay, dialog, [role="dialog"][aria-modal="true"], #main-container')
                        || target?.querySelector?.('[role="dialog"][aria-modal="true"]')
                    );
                });
                if (relevant) flushPending('dialog-state-change');
            });
            observer.observe(root.document.body || root.document.documentElement, {
                subtree: true,
                attributes: true,
                childList: true,
                attributeFilter: ['class', 'hidden', 'aria-hidden', 'inert', 'open']
            });
            root.__radarOperationalContextRefreshObserver = observer;
        }

        root.__radarOperationalContextRefreshInstalled = true;
        return true;
    }

    return Object.freeze({
        MIN_REFRESH_INTERVAL_MS,
        MAX_SCOPED_SCHOOL_REFRESHES,
        activeCompetence,
        hiddenByState,
        dialogActuallyOpen,
        editing,
        createController,
        install
    });
}));
