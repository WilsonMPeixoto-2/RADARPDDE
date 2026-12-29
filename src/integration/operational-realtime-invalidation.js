(function installRadarOperationalRealtimeInvalidation(root, factory) {
    'use strict';

    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (!root) return;
    root.RadarOperationalRealtimeInvalidation = Object.freeze(api);

    const tryInstall = () => api.install(root);
    if (tryInstall()) return;

    const retry = () => {
        if (!tryInstall()) return;
        root.removeEventListener?.('radar:application-services-ready', retry);
        root.removeEventListener?.('radar:auth-resolved', retry);
    };
    root.addEventListener?.('radar:application-services-ready', retry);
    root.addEventListener?.('radar:auth-resolved', retry);
}(typeof window !== 'undefined' ? window : globalThis, function createOperationalRealtimeInvalidationApi() {
    'use strict';

    const TOPIC = 'radar:operational';
    const EVENT = 'operational-change';
    const DEFAULT_DEBOUNCE_MS = 2000;
    const DEFAULT_JITTER_MS = 1000;
    // Janela fixa apenas para o lote de contatos; não atrasa uma releitura geral já agendada.
    const CONTACT_BATCH_WINDOW_MS = 15000;
    // A rajada pode prolongar a janela trailing, mas não adiar a releitura
    // indefinidamente. O limite é de agendamento, não de latência da RPC.
    // Limite experimental de 30 s com debounce de 2 s, alinhado ao intervalo
    // ordinário do controlador de refresh. Não é SLA de convergência.
    const MAX_DEBOUNCE_WINDOWS = 15;
    const MAX_SCOPED_SCHOOLS = 5;
    const SCHOOL_AGGREGATE_VIEWS = new Set(['dashboard', 'escolas', 'competencias']);
    const SCHOOL_SCOPED_ENTITIES = new Set([
        'verifications',
        'registered_invoices',
        'pendencies',
        'pendency_attempts',
        'assets'
    ]);

    function text(value) {
        return value == null ? '' : String(value).trim();
    }

    function decideInvalidationAction({ route = null, payload = null } = {}) {
        const entity = text(payload?.entity);
        const schoolId = text(payload?.schoolId);
        if (!schoolId || !SCHOOL_SCOPED_ENTITIES.has(entity)) return 'global';
        // A superfície agregada é uma projeção da memória já carregada. A fatia
        // completa da escola atualiza essa projeção pelo refresh compartilhado.
        if (SCHOOL_AGGREGATE_VIEWS.has(text(route?.view))) return 'school';
        if (text(route?.view) !== 'prontuario') return 'global';
        const currentSchoolId = text(route?.param);
        if (!currentSchoolId) return 'global';
        return currentSchoolId === schoolId ? 'school' : 'defer';
    }

    function currentRoute(root) {
        try {
            return root?.RadarNavigationHistory?.currentRoute?.(root) || null;
        } catch (_error) {
            return null;
        }
    }

    function authenticated(root) {
        return Boolean(root?.RadarAuthContext?.user || root?.RadarAuthContext?.authorization);
    }

    function emitStatus(root, status, error = null) {
        if (typeof root?.dispatchEvent !== 'function' || typeof root?.CustomEvent !== 'function') return;
        root.dispatchEvent(new root.CustomEvent('radar:realtime-sync-status', {
            detail: Object.freeze({
                status: String(status || ''),
                error: error ? String(error?.message || error) : null
            })
        }));
    }

    function createController(root, options = {}) {
        const client = options.client;
        const refreshController = options.refreshController;
        const debounceMs = Number.isFinite(options.debounceMs)
            ? Math.max(0, options.debounceMs)
            : DEFAULT_DEBOUNCE_MS;
        const jitterMs = Number.isFinite(options.jitterMs)
            ? Math.max(0, options.jitterMs)
            : 0;
        const randomFn = typeof options.random === 'function'
            ? options.random
            : Math.random;
        let channel = null;
        let timer = null;
        let scheduledSince = null;
        let scheduledGlobal = false;
        let scheduledSchoolIds = new Set();
        let everSubscribed = false;
        let destroyed = false;
        let startPromise = null;
        let lastStatus = 'IDLE';
        let dirtyGeneration = 0;
        const dirtySchools = new Map();
        const reconcilingSchools = new Map();
        const metrics = {
            broadcastsReceived: 0,
            coalescedBroadcasts: 0,
            refreshesScheduled: 0,
            refreshAttempts: 0,
            refreshSucceeded: 0,
            refreshFailed: 0,
            retriesScheduled: 0,
            reconnectRefreshes: 0,
            schoolRefreshesScheduled: 0,
            deferredSchoolInvalidations: 0,
            deferredSchoolReconciliations: 0,
            lastBroadcastAt: null,
            lastRefreshAt: null,
            byEntity: Object.create(null)
        };

        function metricsSnapshot() {
            return Object.freeze({
                ...metrics,
                dirtySchoolIds: Object.freeze([...dirtySchools.keys()].sort()),
                byEntity: Object.freeze({ ...metrics.byEntity })
            });
        }

        function markSchoolDirty(schoolId) {
            const normalized = text(schoolId);
            if (!normalized) return 0;
            dirtyGeneration += 1;
            dirtySchools.set(normalized, dirtyGeneration);
            metrics.deferredSchoolInvalidations += 1;
            return dirtyGeneration;
        }

        function captureDirtySnapshot(scopeSchoolIds = null) {
            if (!Array.isArray(scopeSchoolIds) || scopeSchoolIds.length === 0) {
                return new Map(dirtySchools);
            }
            const snapshot = new Map();
            for (const rawId of scopeSchoolIds) {
                const normalized = text(rawId);
                if (!normalized) continue;
                const generation = dirtySchools.get(normalized);
                if (generation != null) snapshot.set(normalized, generation);
            }
            return snapshot;
        }

        function beginReconciliation(snapshot) {
            for (const [schoolId, generation] of snapshot.entries()) {
                reconcilingSchools.set(schoolId, generation);
            }
        }

        function endReconciliation(snapshot) {
            for (const [schoolId, generation] of snapshot.entries()) {
                if (reconcilingSchools.get(schoolId) === generation) {
                    reconcilingSchools.delete(schoolId);
                }
            }
        }

        function acknowledgeDirty(snapshot) {
            for (const [schoolId, generation] of snapshot.entries()) {
                if (dirtySchools.get(schoolId) === generation) {
                    dirtySchools.delete(schoolId);
                }
            }
        }

        function acknowledgeDirtySubset(snapshot, schoolIds) {
            if (!Array.isArray(schoolIds) || schoolIds.length === 0) return;
            const partial = new Map();
            for (const rawId of schoolIds) {
                const normalized = text(rawId);
                if (!normalized) continue;
                const generation = snapshot.get(normalized);
                if (generation != null) partial.set(normalized, generation);
            }
            acknowledgeDirty(partial);
        }

        function resultIsAuthoritative(result) {
            return result?.ok !== false
                && result?.stale !== true
                && result?.skipped !== true
                && result?.applied !== false;
        }

        function clearScheduledRefresh() {
            if (timer != null) root.clearTimeout?.(timer);
            timer = null;
            scheduledSince = null;
            scheduledGlobal = false;
            scheduledSchoolIds = new Set();
        }

        function scheduleRefresh(reason = 'realtime', options = {}) {
            if (destroyed) return false;
            const incomingIds = [];
            const seen = new Set();
            const addSchoolId = value => {
                const normalized = text(value);
                if (!normalized || seen.has(normalized)) return;
                seen.add(normalized);
                incomingIds.push(normalized);
            };
            addSchoolId(options.schoolId);
            if (Array.isArray(options.schoolIds)) options.schoolIds.forEach(addSchoolId);
            const incomingGlobal = incomingIds.length === 0
                || incomingIds.length > MAX_SCOPED_SCHOOLS;
            const contactBatch = options.contactBatch === true && incomingIds.length === 0;
            const hasScheduledRefresh = timer != null;
            if (contactBatch && hasScheduledRefresh && scheduledGlobal) {
                metrics.coalescedBroadcasts += 1;
                return true;
            }

            // Um debounce agrupa todas as invalidações ainda não executadas.
            // Global domina escola; até MAX_SCOPED_SCHOOLS escolas preservam escopo delimitado.
            let nextGlobal = incomingGlobal;
            let nextSchoolIds = incomingGlobal ? new Set() : new Set(incomingIds);
            if (hasScheduledRefresh) {
                if (scheduledGlobal || incomingGlobal) {
                    nextGlobal = true;
                    nextSchoolIds = new Set();
                } else {
                    nextSchoolIds = new Set(scheduledSchoolIds);
                    incomingIds.forEach(id => nextSchoolIds.add(id));
                    if (nextSchoolIds.size > MAX_SCOPED_SCHOOLS) {
                        nextGlobal = true;
                        nextSchoolIds = new Set();
                    }
                }
            }
            if (hasScheduledRefresh && /^realtime(?:-schools?)?$/.test(reason)) metrics.coalescedBroadcasts += 1;
            const now = typeof root.performance?.now === 'function'
                ? root.performance.now() : Date.now();
            const burstStartedAt = scheduledSince ?? now;
            const elapsed = Math.max(0, now - burstStartedAt);
            const sample = Math.max(0, Math.min(0.999999, Number(randomFn()) || 0));
            let delay;
            if (contactBatch && !hasScheduledRefresh) {
                const jitter = jitterMs > 0 ? Math.floor(sample * (jitterMs + 1)) : 0;
                delay = CONTACT_BATCH_WINDOW_MS + jitter;
            } else {
                const remainingBudget = Math.max(0, debounceMs * MAX_DEBOUNCE_WINDOWS - elapsed);
                const baseDelay = Math.min(debounceMs, remainingBudget);
                const jitterCeiling = Math.min(jitterMs, Math.max(0, remainingBudget - baseDelay));
                const jitter = jitterCeiling > 0 ? Math.floor(sample * (jitterCeiling + 1)) : 0;
                delay = baseDelay + jitter;
            }
            clearScheduledRefresh();
            scheduledSince = burstStartedAt;
            scheduledGlobal = nextGlobal;
            scheduledSchoolIds = nextSchoolIds;
            const attemptSchoolIds = nextGlobal ? [] : [...nextSchoolIds];
            metrics.refreshesScheduled += 1;
            if (attemptSchoolIds.length > 0) metrics.schoolRefreshesScheduled += 1;
            if (/-retry$/.test(reason)) metrics.retriesScheduled += 1;
            if (reason === 'realtime-reconnect') metrics.reconnectRefreshes += 1;
            const schedule = typeof root.setTimeout === 'function'
                ? root.setTimeout.bind(root)
                : setTimeout;
            timer = schedule(() => {
                timer = null;
                scheduledSince = null;
                scheduledGlobal = false;
                scheduledSchoolIds = new Set();
                metrics.refreshAttempts += 1;
                const useSingleSchool = attemptSchoolIds.length === 1
                    && typeof refreshController.refreshSchool === 'function';
                const useMultiSchool = attemptSchoolIds.length > 1
                    && typeof refreshController.refreshSchools === 'function';
                const effectiveSchoolIds = useSingleSchool
                    ? [attemptSchoolIds[0]]
                    : (useMultiSchool ? attemptSchoolIds : []);
                const dirtyAtAttempt = captureDirtySnapshot(effectiveSchoolIds);
                beginReconciliation(dirtyAtAttempt);
                let runRefresh;
                if (useSingleSchool) {
                    runRefresh = () => refreshController.refreshSchool(attemptSchoolIds[0], reason, { force: true });
                } else if (useMultiSchool) {
                    runRefresh = () => refreshController.refreshSchools(attemptSchoolIds, reason, { force: true });
                } else {
                    runRefresh = () => refreshController.refresh(reason, { force: true });
                }
                const scheduleRetry = (retrySchoolIds = effectiveSchoolIds) => {
                    if (retrySchoolIds.length === 1 && typeof refreshController.refreshSchool === 'function') {
                        scheduleRefresh('realtime-school-retry', { schoolId: retrySchoolIds[0] });
                    } else if (retrySchoolIds.length > 1 && typeof refreshController.refreshSchools === 'function') {
                        scheduleRefresh('realtime-schools-retry', { schoolIds: retrySchoolIds });
                    } else {
                        scheduleRefresh('realtime-retry', {});
                    }
                };
                void Promise.resolve()
                    .then(runRefresh)
                    .then(result => {
                        metrics.lastRefreshAt = new Date().toISOString();
                        const needsRetry = result?.ok === false || result?.stale === true;
                        if (needsRetry) metrics.refreshFailed += 1;
                        else metrics.refreshSucceeded += 1;
                        if (resultIsAuthoritative(result)) {
                            acknowledgeDirty(dirtyAtAttempt);
                        } else if (
                            useMultiSchool
                            && result?.contextChanged !== true
                            && Array.isArray(result?.appliedSchoolIds)
                            && result.appliedSchoolIds.length > 0
                            && Array.isArray(result?.remainingSchoolIds)
                            && result.remainingSchoolIds.length > 0
                        ) {
                            acknowledgeDirtySubset(dirtyAtAttempt, result.appliedSchoolIds);
                        }
                        if (!needsRetry || result?.recoveryManaged === true || /-retry$/.test(reason)) return;
                        const retrySchoolIds = useMultiSchool
                            && Array.isArray(result?.remainingSchoolIds)
                            && result.remainingSchoolIds.length > 0
                            ? result.remainingSchoolIds
                            : effectiveSchoolIds;
                        scheduleRetry(retrySchoolIds);
                    })
                    .catch(error => {
                        metrics.lastRefreshAt = new Date().toISOString();
                        metrics.refreshFailed += 1;
                        root.console?.warn?.('Falha ao reler contexto após invalidação Realtime.', error);
                        if (!/-retry$/.test(reason)) scheduleRetry();
                    })
                    .finally(() => endReconciliation(dirtyAtAttempt));
            }, delay);
            return true;
        }

        function handleBroadcast(message = {}) {
            metrics.broadcastsReceived += 1;
            metrics.lastBroadcastAt = new Date().toISOString();
            const payload = message?.payload || message || {};
            const entity = String(payload.entity || 'unknown');
            metrics.byEntity[entity] = (metrics.byEntity[entity] || 0) + 1;
            const action = decideInvalidationAction({ route: currentRoute(root), payload });
            if (action === 'defer') {
                markSchoolDirty(payload.schoolId);
                return;
            }
            if (action === 'school' && typeof refreshController.refreshSchool === 'function') {
                scheduleRefresh('realtime-school', { schoolId: payload.schoolId });
                return;
            }
            scheduleRefresh('realtime', { contactBatch: entity === 'pendency_contacts' });
        }

        function handleNavigationCommitted(event) {
            if (!dirtySchools.size) return;
            const route = event?.detail?.route || currentRoute(root);
            if (!route) return;
            if (text(route.view) === 'prontuario') {
                const schoolId = text(route.param);
                const generation = dirtySchools.get(schoolId);
                if (generation == null) return;
                if (reconcilingSchools.get(schoolId) === generation) return;
                metrics.deferredSchoolReconciliations += 1;
                scheduleRefresh('realtime-deferred-navigation', { schoolId });
                return;
            }
            const uncoveredSchoolIds = [...dirtySchools].filter(([schoolId, generation]) => (
                reconcilingSchools.get(schoolId) !== generation
            )).map(([schoolId]) => schoolId);
            if (!uncoveredSchoolIds.length) return;
            metrics.deferredSchoolReconciliations += 1;
            if (SCHOOL_AGGREGATE_VIEWS.has(text(route.view))) {
                if (uncoveredSchoolIds.length === 1) {
                    scheduleRefresh('realtime-deferred-navigation', { schoolId: uncoveredSchoolIds[0] });
                    return;
                }
                if (uncoveredSchoolIds.length <= MAX_SCOPED_SCHOOLS
                    && typeof refreshController.refreshSchools === 'function') {
                    scheduleRefresh('realtime-deferred-navigation', { schoolIds: uncoveredSchoolIds });
                    return;
                }
            }
            scheduleRefresh('realtime-deferred-navigation', {});
        }

        function handleStatus(status, error) {
            lastStatus = String(status || '');
            emitStatus(root, lastStatus, error || null);
            if (lastStatus === 'SUBSCRIBED') {
                const reconnect = everSubscribed;
                everSubscribed = true;
                if (reconnect) scheduleRefresh('realtime-reconnect');
                return;
            }
            if (lastStatus === 'CHANNEL_ERROR' || lastStatus === 'TIMED_OUT') {
                root.console?.warn?.('Canal de sincronização operacional indisponível.', error || lastStatus);
            }
        }

        root.addEventListener?.('radar:navigation-committed', handleNavigationCommitted);

        function start() {
            if (destroyed || channel) return Promise.resolve(Boolean(channel));
            if (startPromise) return startPromise;
            if (!authenticated(root)) return Promise.resolve(false);
            if (!client || typeof client.channel !== 'function') return Promise.resolve(false);
            if (!refreshController || typeof refreshController.refresh !== 'function') {
                return Promise.resolve(false);
            }

            let run = null;
            run = (async () => {
                try {
                    if (typeof client.realtime?.setAuth === 'function') {
                        await client.realtime.setAuth();
                    }
                    if (destroyed) return false;

                    channel = client.channel(TOPIC, {
                        config: {
                            private: true,
                            broadcast: { self: false }
                        }
                    });
                    if (!channel || typeof channel.on !== 'function' || typeof channel.subscribe !== 'function') {
                        channel = null;
                        handleStatus(
                            'UNAVAILABLE',
                            new Error('Sincronização operacional em tempo real indisponível.')
                        );
                        return false;
                    }

                    channel
                        .on('broadcast', { event: EVENT }, handleBroadcast)
                        .subscribe(handleStatus);
                    return true;
                } catch (error) {
                    channel = null;
                    handleStatus('CHANNEL_ERROR', error);
                    throw error;
                }
            })().finally(() => {
                if (startPromise === run) startPromise = null;
            });
            startPromise = run;
            return run;
        }

        async function stop() {
            destroyed = true;
            clearScheduledRefresh();
            root.removeEventListener?.('radar:navigation-committed', handleNavigationCommitted);
            const current = channel;
            channel = null;
            if (!current) return true;
            if (typeof client.removeChannel === 'function') {
                await client.removeChannel(current);
                return true;
            }
            if (typeof current.unsubscribe === 'function') {
                await current.unsubscribe();
            }
            return true;
        }

        return Object.freeze({
            start,
            stop,
            scheduleRefresh,
            getStatus: () => lastStatus,
            getChannel: () => channel,
            getMetrics: metricsSnapshot
        });
    }

    function install(root = globalThis) {
        if (!root?.document) return false;
        if (root.__radarOperationalRealtimeInvalidationInstalled === true) return true;
        if (!authenticated(root)) return false;

        const client = root.RadarSessionContext?.service?.client;
        const refreshController = root.RadarOperationalContextRefreshController;
        if (!client || !refreshController) return false;

        const controller = createController(root, {
            client,
            refreshController,
            jitterMs: DEFAULT_JITTER_MS
        });
        root.RadarOperationalRealtimeInvalidationController = controller;
        root.__radarOperationalRealtimeInvalidationInstalled = true;

        const attemptStart = () => {
            void controller.start().then(started => {
                if (!started) {
                    root.console?.warn?.('Sincronização operacional em tempo real indisponível.');
                }
            }).catch(error => {
                root.console?.warn?.('Sincronização operacional em tempo real falhou ao iniciar.', error);
            });
        };
        const recoverInitialConnection = () => {
            if (!authenticated(root) || controller.getChannel()) return;
            attemptStart();
        };

        root.addEventListener?.('online', recoverInitialConnection);
        root.addEventListener?.('focus', recoverInitialConnection);
        attemptStart();
        return true;
    }

    return Object.freeze({
        TOPIC,
        EVENT,
        DEFAULT_DEBOUNCE_MS,
        DEFAULT_JITTER_MS,
        CONTACT_BATCH_WINDOW_MS,
        MAX_SCOPED_SCHOOLS,
        authenticated,
        decideInvalidationAction,
        createController,
        install
    });
}));
