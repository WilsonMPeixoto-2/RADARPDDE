'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { DataService, REMOTE_CONTEXT_ENTITIES } = require('../../src/application/data-service.js');
const { createSnapshotEnvelope } = require('../../src/data/repository-contract.js');
const {
    MAX_SCOPED_SCHOOL_REFRESHES,
    createController: createRefreshController
} = require('../../src/integration/operational-context-refresh.js');
const {
    TOPIC,
    EVENT,
    DEFAULT_DEBOUNCE_MS,
    DEFAULT_JITTER_MS,
    CONTACT_BATCH_WINDOW_MS,
    MAX_SCOPED_SCHOOLS,
    createController: createRealtimeController,
    install: installRealtime
} = require('../../src/integration/operational-realtime-invalidation.js');

const settle = () => new Promise(resolve => setImmediate(resolve));

function snapshot(entities = {}) {
    return createSnapshotEnvelope({
        verifications: [],
        pendencies: [],
        pendencyAttempts: [],
        pendencyContacts: [],
        assets: [],
        registeredInvoices: [],
        administrativeLogs: [],
        schools: [],
        ...structuredClone(entities)
    }, {
        version: '1',
        importId: 'global-read-amplification-test',
        exportedAt: '2026-12-20T00:00:00.000Z'
    });
}

function schoolEnvelope(schoolId, data = {}, competenceId = '2026-11') {
    return {
        schemaVersion: 1,
        schoolId,
        competenceId,
        historyStatuses: [],
        coverage: {
            kind: 'competence-and-dependencies',
            complete: true,
            contacts: 'selected-pendencies',
            collections: [...REMOTE_CONTEXT_ENTITIES]
        },
        fallback: null,
        entities: {
            verifications: [],
            pendencies: [],
            pendencyAttempts: [],
            pendencyContacts: [],
            assets: [],
            registeredInvoices: [],
            ...structuredClone(data)
        }
    };
}

function createDataServiceHarness(initialEntities = {}) {
    let current = snapshot(initialEntities);
    let globalReads = 0;
    const schoolReads = [];
    const exportedEntityBatches = [];
    let schoolHandler = async ({ schoolId, competenceId }) => schoolEnvelope(schoolId, {}, competenceId);
    let applyEntitiesHook = null;

    const repository = {
        capabilities: () => ({
            mode: 'supabase',
            remote: true,
            writable: true,
            schoolOperationalContext: true
        }),
        load: async () => [],
        save: async () => [],
        remove: async () => ({ removed: 0 }),
        exportSnapshot: async () => snapshot({}),
        restoreSnapshot: async () => undefined,
        healthCheck: async () => ({ ok: true }),
        queryOperationalContext: async ({ competenceId }) => {
            globalReads += 1;
            return { competenceId, entities: structuredClone(current.entities) };
        },
        querySchoolOperationalContext: async request => {
            schoolReads.push(request.schoolId);
            return schoolHandler(request);
        },
        querySchoolContacts: async () => []
    };

    const statePort = {
        capture: async () => structuredClone(current),
        restore: async captured => { current = structuredClone(captured); },
        exportCanonical: async () => structuredClone(current),
        applyCanonical: async next => { current = structuredClone(next); },
        exportCanonicalEntities: async requested => {
            exportedEntityBatches.push([...requested]);
            return createSnapshotEnvelope(
                Object.fromEntries(requested.map(entity => [entity, structuredClone(current.entities[entity] || [])])),
                { version: '1', importId: 'export', exportedAt: '2026-12-20T00:00:00.000Z' }
            );
        },
        applyEntities: async (next, requested, options) => {
            for (const entity of requested) {
                current.entities[entity] = structuredClone(next.entities?.[entity] || []);
            }
            if (typeof applyEntitiesHook === 'function') {
                await applyEntitiesHook({ next, requested, options });
            }
            return structuredClone(current);
        }
    };

    const service = new DataService({ repository, statePort });
    return {
        service,
        getCurrent: () => structuredClone(current),
        mutateCurrent(fn) { fn(current); },
        getGlobalReads: () => globalReads,
        schoolReads,
        exportedEntityBatches,
        setSchoolHandler(fn) { schoolHandler = fn; },
        setApplyEntitiesHook(fn) { applyEntitiesHook = fn; }
    };
}

test('gravação operacional autoritativa preserva a cobertura escolar e evita fallback global no próximo Broadcast', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 },
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ]
    });

    await harness.service.loadOperationalContext('2026-11');
    assert.equal(harness.getGlobalReads(), 1);

    // Escrita operacional (verifications + administrativeLogs) confirma e aplica localmente.
    const write = await harness.service.execute({
        name: 'verification:bonification',
        changedEntities: ['verifications', 'administrativeLogs'],
        remoteResultIsAuthoritative: true,
        mutate: () => {
            harness.mutateCurrent(draft => {
                draft.entities.verifications.push({
                    id: 'v-s1-new',
                    school_id: 'S1',
                    competence_id: '2026-11',
                    program_id: 'QUALIDADE',
                    bonification: { extCC: 'Sim' },
                    analysis: {},
                    payload: {},
                    row_version: 1
                });
            });
            return { updated: true };
        },
        persist: async () => ({
            verification: {
                id: 'v-s1-new',
                school_id: 'S1',
                competence_id: '2026-11',
                program_id: 'QUALIDADE',
                bonification: { extCC: 'Sim' },
                analysis: {},
                payload: {},
                row_version: 1
            },
            administrative_log: { id: 'log-1', school_id: 'S1', event_at: '2026-12-20T00:00:00.000Z', payload: {} }
        })
    });
    assert.equal(write.ok, true);
    assert.equal(write.refreshPending, false);

    // Próximo Broadcast da escola S2 usa leitura escolar sem cair em MISSING_BASELINE_COVERAGE.
    harness.setSchoolHandler(async () => schoolEnvelope('S2', {
        verifications: [
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: { extCC: 'Sim' }, analysis: {}, payload: {}, row_version: 2 }
        ]
    }));
    const s2Read = await harness.service.loadSchoolOperationalContext('S2', '2026-11');
    assert.equal(s2Read.applied, true);
    assert.equal(s2Read.fallback, undefined);
    assert.deepEqual(harness.schoolReads, ['S2']);

    // E uma releitura posterior de S1 substitui inclusive o registro criado na escrita local.
    harness.setSchoolHandler(async () => schoolEnvelope('S1', {
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ]
    }));
    const s1Read = await harness.service.loadSchoolOperationalContext('S1', '2026-11');
    assert.equal(s1Read.applied, true);
    assert.deepEqual(
        harness.getCurrent().entities.verifications.map(item => item.id).sort(),
        ['v-s1', 'v-s2']
    );
    assert.equal(harness.getGlobalReads(), 1, 'nenhuma leitura global extra foi necessária');
});

test('gravação somente auditável (administrativeLogs), contato ou falha preserva fallback global conservador', async () => {
    for (const scenario of ['audit-only', 'contact', 'failed-write']) {
        const harness = createDataServiceHarness({
            verifications: [
                { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
            ]
        });
        await harness.service.loadOperationalContext('2026-11');

        if (scenario === 'audit-only') {
            await harness.service.execute({
                name: 'audit:theme',
                changedEntities: ['administrativeLogs'],
                remoteResultIsAuthoritative: true,
                mutate: () => ({ ok: true }),
                persist: async () => ({
                    administrative_log: { id: 'log-theme', school_id: null, event_at: '2026-12-20T00:00:00.000Z', payload: {} }
                })
            });
        } else if (scenario === 'contact') {
            await harness.service.execute({
                name: 'pendency:contact',
                changedEntities: ['pendencyContacts', 'administrativeLogs'],
                remoteResultIsAuthoritative: true,
                mutate: () => ({ ok: true }),
                persist: async () => ({
                    contact: { id: 'c-1', school_id: 'S1', pendency_id: null, contact_type: 'E-mail', contact_date: '2026-12-20', description: 'Teste', payload: {} }
                })
            });
        } else {
            await assert.rejects(harness.service.execute({
                name: 'verification:timeout',
                changedEntities: ['verifications', 'administrativeLogs'],
                remoteResultIsAuthoritative: true,
                mutate: () => ({ ok: true }),
                persist: async () => { throw Object.assign(new Error('timeout'), { code: '57014' }); }
            }));
        }

        const nextRead = await harness.service.loadSchoolOperationalContext('S1', '2026-11');
        assert.equal(nextRead.applied, false, scenario);
        assert.equal(nextRead.fallback?.reason, 'MISSING_BASELINE_COVERAGE', scenario);
    }
});

test('duas escritas operacionais enfileiradas só restabelecem a cobertura após a última concluir', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ]
    });
    await harness.service.loadOperationalContext('2026-11');

    let releaseFirst;
    const firstGate = new Promise(resolve => { releaseFirst = resolve; });
    let releaseSecond;
    const secondGate = new Promise(resolve => { releaseSecond = resolve; });

    const first = harness.service.execute({
        name: 'write-1',
        changedEntities: ['verifications'],
        remoteCommitIsAuthoritative: true,
        mutate: () => ({ step: 1 }),
        persist: async () => { await firstGate; return { ok: true }; }
    });
    const second = harness.service.execute({
        name: 'write-2',
        changedEntities: ['verifications'],
        remoteCommitIsAuthoritative: true,
        mutate: () => ({ step: 2 }),
        persist: async () => { await secondGate; return { ok: true }; }
    });

    releaseFirst();
    await first;
    assert.equal(harness.service.schoolOperationalCoverage, null, 'cobertura não deve voltar enquanto a segunda escrita está em curso');

    releaseSecond();
    await second;
    assert.ok(harness.service.schoolOperationalCoverage, 'cobertura volta após drenar a fila de escritas');
});

function createSyncHarness(t, { route = { view: 'dashboard', param: null }, debounceMs = 2000, jitterMs = 0, random } = {}) {
    let now = 200000;
    let timerId = 0;
    let broadcastHandler = null;
    const timers = new Map();
    const listeners = new Map();
    t.mock.method(Date, 'now', () => now);

    const paints = [];
    const calls = [];
    let inflight = 0;
    let maxConcurrency = 0;
    let schoolHandler = async schoolId => ({ schoolId, stale: false, applied: true });
    let globalHandler = async () => ({ stale: false });

    const root = {
        RadarAuthContext: { user: { id: 'u-1' }, authorization: { role: 'controller' } },
        RadarCompetenceContext: { getState: () => ({ activeKey: '2026-11' }) },
        RadarNavigationHistory: { currentRoute: () => ({ ...route }) },
        RadarGlobalCompetenceSelector: { refreshCurrentView: () => paints.push(now) },
        document: { querySelectorAll: () => [], activeElement: null, getElementById: () => null },
        addEventListener(type, fn) {
            const list = listeners.get(type) || [];
            list.push(fn);
            listeners.set(type, list);
        },
        removeEventListener(type, fn) {
            listeners.set(type, (listeners.get(type) || []).filter(item => item !== fn));
        },
        setTimeout(fn, delay) {
            const id = ++timerId;
            timers.set(id, { fn, at: now + delay, delay });
            return id;
        },
        clearTimeout(id) { timers.delete(id); },
        console: { warn() {} }
    };

    const service = {
        async loadSchoolOperationalContext(schoolId) {
            inflight += 1;
            maxConcurrency = Math.max(maxConcurrency, inflight);
            calls.push({ kind: 'school', schoolId, at: now - 200000 });
            try {
                return await schoolHandler(schoolId);
            } finally {
                inflight -= 1;
            }
        },
        async loadOperationalContext() {
            inflight += 1;
            maxConcurrency = Math.max(maxConcurrency, inflight);
            calls.push({ kind: 'global', at: now - 200000 });
            try {
                return await globalHandler();
            } finally {
                inflight -= 1;
            }
        }
    };

    const refresh = createRefreshController(root, service, { minIntervalMs: 30000 });
    const realtime = createRealtimeController(root, {
        refreshController: refresh,
        debounceMs,
        jitterMs,
        random,
        client: {
            realtime: { async setAuth() {} },
            channel(topic) {
                assert.equal(topic, TOPIC);
                return {
                    on(type, filter, cb) {
                        assert.equal(type, 'broadcast');
                        assert.deepEqual(filter, { event: EVENT });
                        broadcastHandler = cb;
                        return this;
                    },
                    subscribe(cb) { cb('SUBSCRIBED'); return this; }
                };
            }
        }
    });

    return {
        root,
        refresh,
        realtime,
        calls,
        paints,
        timers,
        getMaxConcurrency: () => maxConcurrency,
        setSchoolHandler(fn) { schoolHandler = fn; },
        setGlobalHandler(fn) { globalHandler = fn; },
        emit(payload) { broadcastHandler?.({ payload }); },
        navigate(nextRoute) {
            route = { ...nextRoute };
            for (const fn of listeners.get('radar:navigation-committed') || []) {
                fn({ detail: { route: { ...route } } });
            }
        },
        async advance(ms) {
            const until = now + ms;
            for (let step = 0; step < 300; step += 1) {
                await settle();
                const next = [...timers].filter(([, item]) => item.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
                if (!next) break;
                now = next[1].at;
                timers.delete(next[0]);
                next[1].fn();
                await settle();
            }
            now = until;
            await settle();
        }
    };
}

test('rajada de 2 a 5 escolas no Dashboard reconcilia sequencialmente por escola sem escalar para leitura global', async t => {
    assert.equal(MAX_SCOPED_SCHOOLS, 5);
    assert.equal(MAX_SCOPED_SCHOOL_REFRESHES, 5);
    const h = createSyncHarness(t);
    await h.realtime.start();

    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
    h.emit({ entity: 'registered_invoices', operation: 'INSERT', schoolId: 'S2' });
    h.emit({ entity: 'pendencies', operation: 'UPDATE', schoolId: 'S3' });
    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S2' });

    await h.advance(2100);

    assert.deepEqual(
        h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
        ['school:S1', 'school:S2', 'school:S3']
    );
    assert.equal(h.getMaxConcurrency(), 1, 'lote escolar executa uma consulta por vez sem fan-out paralelo');
    assert.equal(h.paints.length, 1, 'a tela é repintada uma única vez ao fim do lote');
    assert.equal(h.refresh.hasPendingRefresh(), false);
});

test('rajada acima de 5 escolas distintas ou com evento global escala para uma única leitura global', async t => {
    const h = createSyncHarness(t);
    await h.realtime.start();

    for (const id of ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']) {
        h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: id });
    }
    await h.advance(2100);

    assert.deepEqual(h.calls.map(item => item.kind), ['global']);
    assert.equal(h.paints.length, 1);
});

test('navegação diferida do Prontuário ao Dashboard com 3 escolas sujas reconcilia só as 3 escolas', async t => {
    const h = createSyncHarness(t, { route: { view: 'prontuario', param: 'S0' } });
    await h.realtime.start();

    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
    h.emit({ entity: 'assets', operation: 'UPDATE', schoolId: 'S2' });
    h.emit({ entity: 'pendencies', operation: 'UPDATE', schoolId: 'S3' });
    await h.advance(2100);
    assert.equal(h.calls.length, 0);
    assert.deepEqual(h.realtime.getMetrics().dirtySchoolIds, ['S1', 'S2', 'S3']);

    h.navigate({ view: 'dashboard', param: null });
    await h.advance(2100);

    assert.deepEqual(
        h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
        ['school:S1', 'school:S2', 'school:S3']
    );
    assert.deepEqual(h.realtime.getMetrics().dirtySchoolIds, []);
    assert.equal(h.paints.length, 1);
});

test('fallback na segunda escola do lote interrompe imediatamente e executa uma única leitura global', async t => {
    const h = createSyncHarness(t);
    h.setSchoolHandler(async schoolId => (
        schoolId === 'S2'
            ? { schoolId, stale: false, applied: false, fallback: { kind: 'global', reason: 'NON_ISOLATABLE_RELATION' } }
            : { schoolId, stale: false, applied: true }
    ));
    await h.realtime.start();

    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S2' });
    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S3' });
    await h.advance(2100);

    assert.deepEqual(
        h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
        ['school:S1', 'school:S2', 'global:']
    );
    assert.equal(h.paints.length, 1);
});

test('jitter distribui agendamentos dentro de [debounceMs, debounceMs + jitterMs] sem ultrapassar o teto de rajada', async t => {
    const early = createSyncHarness(t, { debounceMs: DEFAULT_DEBOUNCE_MS, jitterMs: DEFAULT_JITTER_MS, random: () => 0 });
    const late = createSyncHarness(t, { debounceMs: DEFAULT_DEBOUNCE_MS, jitterMs: DEFAULT_JITTER_MS, random: () => 0.9999 });
    await early.realtime.start();
    await late.realtime.start();

    early.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
    late.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });

    const earlyDelay = [...early.timers.values()][0].delay;
    const lateDelay = [...late.timers.values()][0].delay;
    assert.equal(earlyDelay, DEFAULT_DEBOUNCE_MS);
    assert.equal(lateDelay, DEFAULT_DEBOUNCE_MS + DEFAULT_JITTER_MS);

    await early.advance(2100);
    await late.advance(2100);
    assert.equal(early.calls.length, 1);
    assert.equal(late.calls.length, 0, 'sessão com jitter alto ainda não disparou no mesmo milissegundo');

    await late.advance(1000);
    assert.equal(late.calls.length, 1);
});

test('install configura jitter padrão nas sessões de navegador sem quebrar contratos de canal', async () => {
    const delays = [];
    const channel = {
        on() { return this; },
        subscribe(cb) { cb('SUBSCRIBED'); return this; }
    };
    const root = {
        document: {},
        RadarAuthContext: { user: { id: 'u-1' } },
        RadarSessionContext: {
            service: {
                client: {
                    realtime: { async setAuth() {} },
                    channel() { return channel; }
                }
            }
        },
        RadarOperationalContextRefreshController: {
            async refresh() { return { stale: false }; },
            async refreshSchool() { return { stale: false, applied: true }; },
            async refreshSchools() { return { stale: false, applied: true }; }
        },
        setTimeout(fn, delay) { delays.push(delay); return setTimeout(fn, 100000); },
        clearTimeout(id) { clearTimeout(id); },
        console: { warn() {} }
    };

    assert.equal(installRealtime(root), true);
    await settle();
    root.RadarOperationalRealtimeInvalidationController.scheduleRefresh('realtime-school', { schoolId: 'S1' });
    assert.equal(delays.length, 1);
    assert.ok(
        delays[0] >= DEFAULT_DEBOUNCE_MS && delays[0] <= DEFAULT_DEBOUNCE_MS + DEFAULT_JITTER_MS,
        `delay ${delays[0]} fora da faixa [${DEFAULT_DEBOUNCE_MS}, ${DEFAULT_DEBOUNCE_MS + DEFAULT_JITTER_MS}]`
    );
    await root.RadarOperationalRealtimeInvalidationController.stop();
});

test('edição ativa acumula até 5 escolas distintas e drena por escola sem leitura global', async t => {
    const h = createSyncHarness(t);
    let editing = true;
    h.root.document.activeElement = { matches: () => editing };
    await h.realtime.start();

    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
    h.emit({ entity: 'assets', operation: 'UPDATE', schoolId: 'S2' });
    h.emit({ entity: 'pendencies', operation: 'UPDATE', schoolId: 'S3' });
    await h.advance(2100);

    assert.equal(h.calls.length, 0);
    assert.equal(h.refresh.hasPendingRefresh(), true);

    editing = false;
    await h.refresh.flushPending('editing-ended');
    assert.deepEqual(
        h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
        ['school:S1', 'school:S2', 'school:S3']
    );
    assert.equal(h.paints.length, 1);
    assert.equal(h.refresh.hasPendingRefresh(), false);
});

test('stale na segunda escola do lote preserva somente as escolas restantes para recuperação', async t => {
    const h = createSyncHarness(t);
    let failSecondOnce = true;
    h.setSchoolHandler(async schoolId => {
        if (schoolId === 'S2' && failSecondOnce) {
            failSecondOnce = false;
            return { schoolId, stale: true, applied: false };
        }
        return { schoolId, stale: false, applied: true };
    });
    await h.realtime.start();

    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S2' });
    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S3' });
    await h.advance(2100);
    // Primeira tentativa: S1 ok, S2 stale -> agenda retry controlado.
    assert.deepEqual(
        h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
        ['school:S1', 'school:S2']
    );
    assert.equal(h.paints.length, 0);

    await h.advance(2500);
    assert.deepEqual(
        h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
        ['school:S1', 'school:S2', 'school:S2', 'school:S3'],
        'retry deve reler apenas S2 e S3 sem repetir S1 já aplicada'
    );
    assert.equal(h.paints.length, 1);
    assert.equal(h.refresh.hasPendingRefresh(), false);
    assert.ok(h.calls.every(item => item.kind === 'school'), 'recuperação permanece escolar sem escalar para global');
});

test('leitura escolar durante escrita operacional em voo aguarda writeBarrier e evita fallback global', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 },
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ]
    });

    await harness.service.loadOperationalContext('2026-11');
    assert.equal(harness.getGlobalReads(), 1);

    let releaseWrite;
    const writeGate = new Promise(resolve => { releaseWrite = resolve; });
    const writePromise = harness.service.execute({
        name: 'verification:bonification',
        changedEntities: ['verifications', 'administrativeLogs'],
        remoteResultIsAuthoritative: true,
        mutate: () => ({ updated: true }),
        persist: async () => {
            await writeGate;
            return {
                verification: {
                    id: 'v-s1',
                    school_id: 'S1',
                    competence_id: '2026-11',
                    program_id: 'BASIC',
                    bonification: { extCC: 'Sim' },
                    analysis: {},
                    payload: {},
                    row_version: 2
                },
                administrative_log: { id: 'log-1', school_id: 'S1', event_at: '2026-12-20T00:00:00.000Z', payload: {} }
            };
        }
    });

    harness.setSchoolHandler(async () => schoolEnvelope('S2', {
        verifications: [
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: { extCC: 'Não' }, analysis: {}, payload: {}, row_version: 2 }
        ]
    }));

    // Broadcast de S2 chega enquanto a escrita de S1 ainda está em curso.
    const schoolReadPromise = harness.service.loadSchoolOperationalContext('S2', '2026-11');
    assert.deepEqual(harness.schoolReads, [], 'leitura escolar deve aguardar o término da escrita pendente');

    releaseWrite();
    await writePromise;
    const schoolResult = await schoolReadPromise;

    assert.equal(schoolResult.applied, true);
    assert.equal(schoolResult.fallback, undefined);
    assert.deepEqual(harness.schoolReads, ['S2']);
    assert.equal(harness.getGlobalReads(), 1, 'não deve cair em MISSING_BASELINE_COVERAGE durante escrita operacional em voo');
});

test('falha da escrita em voo ou refresh corretivo parcial preserva fallback global conservador', async () => {
    // 1) Escrita em voo falha -> leitura escolar que aguardava writeBarrier recebe fallback global.
    const failingHarness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ]
    });
    await failingHarness.service.loadOperationalContext('2026-11');

    let rejectWrite;
    const writeGate = new Promise((_resolve, reject) => { rejectWrite = reject; });
    const failedWrite = failingHarness.service.execute({
        name: 'verification:timeout',
        changedEntities: ['verifications', 'administrativeLogs'],
        remoteResultIsAuthoritative: true,
        mutate: () => ({ ok: true }),
        persist: async () => writeGate
    });
    const waitingSchoolRead = failingHarness.service.loadSchoolOperationalContext('S1', '2026-11');
    rejectWrite(Object.assign(new Error('timeout'), { code: '57014' }));
    await assert.rejects(failedWrite);
    const fallbackResult = await waitingSchoolRead;
    assert.equal(fallbackResult.applied, false);
    assert.equal(fallbackResult.fallback?.reason, 'MISSING_BASELINE_COVERAGE');

    // 2) Escrita não-autoritativa (com refresh corretivo parcial) não forja baseline escolar completa.
    const partialHarness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ]
    });
    await partialHarness.service.loadOperationalContext('2026-11');
    await partialHarness.service.execute({
        name: 'verification:non-authoritative',
        changedEntities: ['verifications'],
        mutate: () => ({ ok: true }),
        persist: async () => ({ ok: true })
    });
    const afterPartial = await partialHarness.service.loadSchoolOperationalContext('S1', '2026-11');
    assert.equal(afterPartial.applied, false);
    assert.equal(afterPartial.fallback?.reason, 'MISSING_BASELINE_COVERAGE');
});

test('erro transitório na segunda escola do lote diferido confirma S1 e retenta somente S2 e S3', async t => {
    const h = createSyncHarness(t, { route: { view: 'prontuario', param: 'S0' } });
    let failSecondOnce = true;
    h.setSchoolHandler(async schoolId => {
        if (schoolId === 'S2' && failSecondOnce) {
            failSecondOnce = false;
            throw Object.assign(new Error('temporary 500'), { code: 'REMOTE_UNAVAILABLE', status: 500 });
        }
        return { schoolId, stale: false, applied: true };
    });
    await h.realtime.start();

    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S2' });
    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S3' });
    await h.advance(2100);
    assert.deepEqual(h.realtime.getMetrics().dirtySchoolIds, ['S1', 'S2', 'S3']);

    h.navigate({ view: 'dashboard', param: null });
    await h.advance(2100);
    // S1 aplicada já pode sair de dirtySchoolIds; S2 e S3 permanecem sujas até o retry.
    assert.deepEqual(
        h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
        ['school:S1', 'school:S2']
    );
    assert.deepEqual(h.realtime.getMetrics().dirtySchoolIds, ['S2', 'S3']);

    await h.advance(2500);
    assert.deepEqual(
        h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
        ['school:S1', 'school:S2', 'school:S2', 'school:S3']
    );
    assert.deepEqual(h.realtime.getMetrics().dirtySchoolIds, []);
    assert.equal(h.paints.length, 1);
});

test('segunda escola recebida enquanto S1 está em voo não amplifica para global quando S1 sofre 57014 ou PGRST003', async t => {
    for (const remoteCode of ['57014', 'PGRST003']) {
        const h = createSyncHarness(t);
        let rejectS1;
        let firstCall = true;
        h.setSchoolHandler(async schoolId => {
            if (schoolId === 'S1' && firstCall) {
                firstCall = false;
                return new Promise((_resolve, reject) => { rejectS1 = reject; });
            }
            return { schoolId, stale: false, applied: true };
        });

        const first = h.refresh.refreshSchool('S1', 'realtime-school', { force: true });
        await settle();
        const second = h.refresh.refreshSchool('S2', 'realtime-school', { force: true });
        rejectS1(Object.assign(new Error(remoteCode), {
            code: 'REMOTE_UNAVAILABLE',
            details: { postgresCode: remoteCode }
        }));
        await Promise.all([first, second]);

        await h.advance(35000);
        assert.equal(h.calls.some(item => item.kind === 'global'), false, `${remoteCode}: não deve escalar para global`);
        assert.deepEqual(
            h.calls.map(item => `${item.kind}:${item.schoolId || ''}`),
            ['school:S1', 'school:S2', 'school:S1'],
            remoteCode
        );
        assert.equal(h.paints.length, 1, remoteCode);
        assert.equal(h.refresh.hasPendingRefresh(), false, remoteCode);
    }
});

test('fallback global por ausência de refreshSchools confirma todas as escolas diferidas', async t => {
    let now = 250000;
    let timerId = 0;
    let broadcastHandler = null;
    const timers = new Map();
    const listeners = new Map();
    t.mock.method(Date, 'now', () => now);
    let route = { view: 'prontuario', param: 'S0' };
    const globalCalls = [];

    const root = {
        RadarAuthContext: { user: { id: 'u-1' }, authorization: { role: 'controller' } },
        RadarNavigationHistory: { currentRoute: () => ({ ...route }) },
        addEventListener(type, fn) {
            const list = listeners.get(type) || [];
            list.push(fn);
            listeners.set(type, list);
        },
        removeEventListener(type, fn) {
            listeners.set(type, (listeners.get(type) || []).filter(item => item !== fn));
        },
        setTimeout(fn, delay) {
            const id = ++timerId;
            timers.set(id, { fn, at: now + delay });
            return id;
        },
        clearTimeout(id) { timers.delete(id); },
        console: { warn() {} }
    };

    const refreshControllerWithoutMulti = {
        async refresh(reason) {
            globalCalls.push(reason);
            return { stale: false, applied: true };
        },
        async refreshSchool() {
            throw new Error('não deveria executar refreshSchool para múltiplas escolas');
        }
    };

    const realtime = createRealtimeController(root, {
        refreshController: refreshControllerWithoutMulti,
        debounceMs: 2000,
        client: {
            realtime: { async setAuth() {} },
            channel() {
                return {
                    on(_type, _filter, cb) { broadcastHandler = cb; return this; },
                    subscribe(cb) { cb('SUBSCRIBED'); return this; }
                };
            }
        }
    });
    await realtime.start();

    broadcastHandler({ payload: { entity: 'verifications', schoolId: 'S1' } });
    broadcastHandler({ payload: { entity: 'verifications', schoolId: 'S2' } });
    broadcastHandler({ payload: { entity: 'verifications', schoolId: 'S3' } });
    assert.deepEqual(realtime.getMetrics().dirtySchoolIds, ['S1', 'S2', 'S3']);

    // Navega para Dashboard e recebe também S4 no mesmo lote -> cai em refresh() global por ausência de refreshSchools.
    route = { view: 'dashboard', param: null };
    realtime.scheduleRefresh('realtime-school', { schoolIds: ['S1', 'S2'] });
    const next = [...timers.values()][0];
    now = next.at;
    timers.clear();
    next.fn();
    await settle();
    await settle();

    assert.equal(globalCalls.length, 1);
    assert.deepEqual(
        realtime.getMetrics().dirtySchoolIds,
        [],
        'refresh global efetivo deve limpar todas as escolas diferidas, inclusive S3'
    );
});

test('57014 e PGRST003 em lote multiescola entram em backoff limitado sem escalar para global nem entrar em loop', async t => {
    for (const remoteCode of ['57014', 'PGRST003']) {
        const h = createSyncHarness(t);
        let fail = true;
        h.setSchoolHandler(async schoolId => {
            if (fail && schoolId === 'S2') {
                throw Object.assign(new Error(remoteCode), {
                    code: 'REMOTE_UNAVAILABLE',
                    details: { postgresCode: remoteCode }
                });
            }
            return { schoolId, stale: false, applied: true };
        });
        await h.realtime.start();

        h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
        h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S2' });
        h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S3' });
        await h.advance(300000);

        // Tentativa inicial (S1 ok, S2 falha) + 1 retry único após cooldown de 30s (S2 falha) -> para!
        assert.equal(h.calls.filter(c => c.schoolId === 'S2').length, 2, remoteCode);
        assert.equal(h.calls.some(c => c.kind === 'global'), false, `${remoteCode}: não deve amplificar para leitura global`);
        assert.equal(h.timers.size, 0, remoteCode);
        assert.equal(h.refresh.hasPendingRefresh(), true, remoteCode);

        fail = false;
        await h.refresh.flushPending('click');
        assert.equal(h.paints.length, 1, remoteCode);
        assert.equal(h.refresh.hasPendingRefresh(), false, remoteCode);
        assert.equal(h.calls.some(c => c.kind === 'global'), false, `${remoteCode}: recuperação permanece escolar`);
    }
});

test('escrita fiscal/avaliação atualiza cobertura escolar incrementalmente sem reexportar as 6 entidades pós-HTTP 200', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: [
            { id: 'p-s1', school_id: 'S1', competence_origin: '2026-11', program_id: 'BASIC', document_key: 'notaFiscal', status: 'Aberta', payload: {}, row_version: 1 }
        ],
        pendencyAttempts: [
            { id: 'a-s1', pendency_id: 'p-s1', attempt_number: 1, payload: {}, row_version: 1 }
        ],
        pendencyContacts: [
            { id: 'c-s1', school_id: 'S1', pendency_id: 'p-s1', contact_type: 'E-mail', contact_date: '2026-11-10', description: 'Cobrança', payload: {} }
        ],
        registeredInvoices: []
    });

    await harness.service.loadOperationalContext('2026-11');
    harness.exportedEntityBatches.length = 0;

    // 1) Criar NF (registeredInvoices + verifications + administrativeLogs) não deve reexportar REMOTE_CONTEXT_ENTITIES.
    const created = await harness.service.execute({
        name: 'invoice:save',
        changedEntities: ['registeredInvoices', 'verifications', 'administrativeLogs'],
        remoteRefreshExemptEntities: ['administrativeLogs'],
        remoteCommitIsAuthoritative: true,
        mutate: () => {
            harness.mutateCurrent(draft => {
                draft.entities.registeredInvoices.push({
                    id: 'nf-1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC',
                    expense_type: 'consumo', invoice_number: '100', description: 'Material', amount: 250, payload: {}, row_version: 1
                });
            });
            return { operation: 'create' };
        },
        persist: async () => ({
            invoice: {
                id: 'nf-1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC',
                expense_type: 'consumo', invoice_number: '100', description: 'Material', amount: 250, payload: {}, row_version: 1
            }
        })
    });
    assert.equal(created.ok, true);
    assert.equal(
        harness.exportedEntityBatches.some(batch => batch.length === REMOTE_CONTEXT_ENTITIES.length),
        false,
        'não deve reexportar todas as 6 entidades operacionais pós-HTTP 200 em escrita direta'
    );

    const covAfterCreate = harness.service.schoolOperationalCoverageFor('S1', '2026-11');
    assert.deepEqual(covAfterCreate.registeredInvoices, ['nf-1']);
    assert.deepEqual(covAfterCreate.pendencies, ['p-s1']);
    assert.deepEqual(covAfterCreate.pendencyAttempts, ['a-s1']);
    assert.deepEqual(covAfterCreate.pendencyContacts, ['c-s1']);

    // 2) Excluir a mesma NF remove o id da cobertura sem reexportar as 6 entidades.
    harness.exportedEntityBatches.length = 0;
    await harness.service.execute({
        name: 'invoice:remove',
        changedEntities: ['registeredInvoices', 'verifications', 'administrativeLogs'],
        remoteRefreshExemptEntities: ['administrativeLogs'],
        remoteCommitIsAuthoritative: true,
        mutate: () => {
            harness.mutateCurrent(draft => {
                draft.entities.registeredInvoices = [];
            });
            return { operation: 'delete' };
        },
        persist: async () => ({ removed_invoice_id: 'nf-1' })
    });
    assert.equal(
        harness.exportedEntityBatches.some(batch => batch.length === REMOTE_CONTEXT_ENTITIES.length),
        false
    );
    assert.deepEqual(harness.service.schoolOperationalCoverageFor('S1', '2026-11').registeredInvoices, []);
});

test('duas escritas diretas enfileiradas acumulam ambas na cobertura sem reexportar 6 entidades', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        registeredInvoices: []
    });
    await harness.service.loadOperationalContext('2026-11');
    harness.exportedEntityBatches.length = 0;

    let releaseFirst;
    const firstGate = new Promise(resolve => { releaseFirst = resolve; });

    const first = harness.service.execute({
        name: 'verification:bonification',
        changedEntities: ['verifications', 'administrativeLogs'],
        remoteResultIsAuthoritative: true,
        mutate: () => {
            harness.mutateCurrent(draft => {
                draft.entities.verifications.push({
                    id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC',
                    bonification: {}, analysis: {}, payload: {}, row_version: 1
                });
            });
            return { step: 1 };
        },
        persist: async () => {
            await firstGate;
            return {
                verification: {
                    id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC',
                    bonification: {}, analysis: {}, payload: {}, row_version: 1
                }
            };
        }
    });
    const second = harness.service.execute({
        name: 'invoice:save',
        changedEntities: ['registeredInvoices', 'administrativeLogs'],
        remoteCommitIsAuthoritative: true,
        mutate: () => {
            harness.mutateCurrent(draft => {
                draft.entities.registeredInvoices.push({
                    id: 'nf-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC',
                    expense_type: 'consumo', invoice_number: '200', description: 'Teste', amount: 50, payload: {}, row_version: 1
                });
            });
            return { step: 2 };
        },
        persist: async () => ({
            invoice: {
                id: 'nf-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC',
                expense_type: 'consumo', invoice_number: '200', description: 'Teste', amount: 50, payload: {}, row_version: 1
            }
        })
    });

    releaseFirst();
    await Promise.all([first, second]);

    assert.equal(
        harness.exportedEntityBatches.some(batch => batch.length === REMOTE_CONTEXT_ENTITIES.length),
        false
    );
    const covS2 = harness.service.schoolOperationalCoverageFor('S2', '2026-11');
    assert.deepEqual(covS2.verifications, ['v-s2']);
    assert.deepEqual(covS2.registeredInvoices, ['nf-s2']);
});

test('escrita em pendencies seguida de escrita direta enfileirada cai para reexportação completa ao final', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: [],
        pendencyContacts: [
            { id: 'c-new', school_id: 'S1', pendency_id: 'p-new', contact_type: 'E-mail', contact_date: '2026-11-10', description: 'Vínculo', payload: {} }
        ]
    });
    await harness.service.loadOperationalContext('2026-11');
    harness.exportedEntityBatches.length = 0;

    let releaseFirst;
    const firstGate = new Promise(resolve => { releaseFirst = resolve; });

    const first = harness.service.execute({
        name: 'pendency:open',
        changedEntities: ['pendencies', 'administrativeLogs'],
        remoteResultIsAuthoritative: true,
        mutate: () => {
            harness.mutateCurrent(draft => {
                draft.entities.pendencies.push({
                    id: 'p-new', school_id: 'S1', competence_origin: '2026-11', program_id: 'BASIC',
                    document_key: 'notaFiscal', status: 'Aberta', payload: {}, row_version: 1
                });
            });
            return { step: 1 };
        },
        persist: async () => {
            await firstGate;
            return {
                pendency: {
                    id: 'p-new', school_id: 'S1', competence_origin: '2026-11', program_id: 'BASIC',
                    document_key: 'notaFiscal', status: 'Aberta', payload: {}, row_version: 1
                }
            };
        }
    });
    const second = harness.service.execute({
        name: 'verification:bonification',
        changedEntities: ['verifications', 'administrativeLogs'],
        remoteResultIsAuthoritative: true,
        mutate: () => ({ step: 2 }),
        persist: async () => ({
            verification: {
                id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC',
                bonification: { extCC: 'Sim' }, analysis: {}, payload: {}, row_version: 2
            }
        })
    });

    releaseFirst();
    await Promise.all([first, second]);

    assert.equal(
        harness.exportedEntityBatches.some(batch => batch.length === REMOTE_CONTEXT_ENTITIES.length),
        true,
        'escrita em pendencies deve invalidar fast-path incremental e reconstruir cobertura completa no último commit'
    );
    const covS1 = harness.service.schoolOperationalCoverageFor('S1', '2026-11');
    assert.deepEqual(covS1.pendencies, ['p-new']);
    assert.deepEqual(covS1.pendencyContacts, ['c-new']);
});

test('createOperationalCoverage em passagem única preserva cobertura exata de contatos vinculados, gerais e múltiplas escolas', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: [
            { id: 'p-1', school_id: 'S1', competence_origin: '2026-11', program_id: 'BASIC', document_key: 'notaFiscal', status: 'Aberta', payload: {}, row_version: 1 },
            { id: 'p-1', school_id: 'S1', competence_origin: '2026-11', program_id: 'BASIC', document_key: 'notaFiscal', status: 'Aberta', payload: {}, row_version: 1 }
        ],
        pendencyAttempts: [
            { id: 'att-1', pendency_id: 'p-1', attempt_number: 1, payload: {}, row_version: 1 },
            { id: 'att-orphan', pendency_id: 'p-other', attempt_number: 1, payload: {}, row_version: 1 }
        ],
        pendencyContacts: [
            { id: 'c-linked', school_id: 'S1', pendency_id: 'p-1', contact_type: 'E-mail', contact_date: '2026-11-10', description: 'Ligado', payload: {} },
            { id: 'c-general', school_id: 'S1', pendency_id: null, contact_type: 'Telefone', contact_date: '2026-11-11', description: 'Geral', payload: {} },
            { id: 'c-only-general', school_id: 'S3', pendency_id: null, contact_type: 'Telefone', contact_date: '2026-11-12', description: 'Geral S3', payload: {} }
        ],
        assets: [
            { id: 'bem-1', school_id: 'S2', competence_id: '2026-11', description: 'Notebook', amount: 3000, status: 'Pendente', payload: {}, row_version: 1 }
        ],
        registeredInvoices: [
            { id: 'nf-1', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', expense_type: 'permanente', invoice_number: '55', description: 'Notebook', amount: 3000, payload: {}, row_version: 1 }
        ]
    });

    await harness.service.loadOperationalContext('2026-11');
    assert.deepEqual(harness.service.schoolOperationalCoverageFor('S1', '2026-11'), {
        verifications: ['v-1'],
        pendencies: ['p-1'],
        pendencyAttempts: ['att-1'],
        pendencyContacts: ['c-linked'],
        assets: [],
        registeredInvoices: []
    });
    assert.deepEqual(harness.service.schoolOperationalCoverageFor('S2', '2026-11'), {
        verifications: [],
        pendencies: [],
        pendencyAttempts: [],
        pendencyContacts: [],
        assets: ['bem-1'],
        registeredInvoices: ['nf-1']
    });
    assert.deepEqual(harness.service.schoolOperationalCoverageFor('S3', '2026-11'), {
        verifications: [],
        pendencies: [],
        pendencyAttempts: [],
        pendencyContacts: [],
        assets: [],
        registeredInvoices: []
    });
});

test('avaliação e consulta à Assessoria com incrementalStateEntities completo atualizam cobertura sem reexportar 6 entidades', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: { extCC: '' }, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: [
            { id: 'p-s1', school_id: 'S1', competence_origin: '2026-11', program_id: 'BASIC', document_key: 'notaFiscal', status: 'Aberta', payload: {}, row_version: 1 }
        ],
        registeredInvoices: [
            { id: 'nf-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', expense_type: 'servico', invoice_number: '10', description: 'Serviço', amount: 120, payload: {}, row_version: 1 }
        ]
    });

    await harness.service.loadOperationalContext('2026-11');
    harness.exportedEntityBatches.length = 0;

    // 1) Contrato real de verification-service.js: incrementalStateEntities === changedEntities
    const verificationResult = await harness.service.execute({
        name: 'verification:set-bonification',
        changedEntities: ['verifications', 'administrativeLogs'],
        incrementalStateEntities: ['verifications', 'administrativeLogs'],
        remoteResultIsAuthoritative: true,
        mutate: () => {
            harness.mutateCurrent(draft => {
                draft.entities.verifications.push({
                    id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC',
                    bonification: { extCC: 'Sim' }, analysis: {}, payload: {}, row_version: 1
                });
            });
            return { ok: true };
        },
        persist: async () => ({
            verification: {
                id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC',
                bonification: { extCC: 'Sim' }, analysis: {}, payload: {}, row_version: 1
            }
        })
    });
    assert.equal(verificationResult.ok, true);
    assert.equal(
        harness.exportedEntityBatches.some(batch => batch.length === REMOTE_CONTEXT_ENTITIES.length),
        false,
        'verification:set-bonification com incrementalStateEntities completo não deve reexportar as 6 entidades pós-HTTP 200'
    );
    assert.deepEqual(harness.service.schoolOperationalCoverageFor('S2', '2026-11').verifications, ['v-s2']);
    assert.deepEqual(harness.service.schoolOperationalCoverageFor('S1', '2026-11').pendencies, ['p-s1']);

    // 2) Contrato real de invoice-service.js (updateServiceAdvisory): incrementalStateEntities === changedEntities
    harness.exportedEntityBatches.length = 0;
    const advisoryResult = await harness.service.execute({
        name: 'invoice:update-service-advisory',
        changedEntities: ['registeredInvoices', 'verifications', 'administrativeLogs'],
        incrementalStateEntities: ['registeredInvoices', 'verifications', 'administrativeLogs'],
        remoteCommitIsAuthoritative: true,
        mutate: () => {
            harness.mutateCurrent(draft => {
                draft.entities.registeredInvoices.push({
                    id: 'nf-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC',
                    expense_type: 'servico', invoice_number: '20', description: 'Serviço 2', amount: 200, payload: {}, row_version: 1
                });
            });
            return { ok: true };
        },
        persist: async () => ({
            invoice: {
                id: 'nf-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC',
                expense_type: 'servico', invoice_number: '20', description: 'Serviço 2', amount: 200, payload: {}, row_version: 1
            }
        })
    });
    assert.equal(advisoryResult.ok, true);
    assert.equal(
        harness.exportedEntityBatches.some(batch => batch.length === REMOTE_CONTEXT_ENTITIES.length),
        false,
        'invoice:update-service-advisory com incrementalStateEntities completo não deve reexportar as 6 entidades pós-HTTP 200'
    );
    assert.deepEqual(harness.service.schoolOperationalCoverageFor('S2', '2026-11').registeredInvoices, ['nf-s2']);
});

test('incrementalStateEntities parcial que omite entidade operacional alterada cai para reexportação completa das 6 entidades', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        registeredInvoices: []
    });

    await harness.service.loadOperationalContext('2026-11');
    harness.exportedEntityBatches.length = 0;

    await harness.service.execute({
        name: 'partial:incremental-apply',
        changedEntities: ['registeredInvoices', 'verifications', 'administrativeLogs'],
        incrementalStateEntities: ['verifications', 'administrativeLogs'],
        remoteCommitIsAuthoritative: true,
        mutate: () => ({ ok: true }),
        persist: async () => ({
            verification: {
                id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC',
                bonification: { extCC: 'Sim' }, analysis: {}, payload: {}, row_version: 2
            }
        })
    });

    assert.equal(
        harness.exportedEntityBatches.some(batch => batch.length === REMOTE_CONTEXT_ENTITIES.length),
        true,
        'aplicação incremental parcial que omite registeredInvoices deve reconstruir cobertura completa a partir do estado aplicado'
    );
});

test('escrita direta que interrompe applyRemoteState de loadSchoolOperationalContext não deixa registro fantasma na cobertura', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 },
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: []
    });

    await harness.service.loadOperationalContext('2026-11');
    harness.exportedEntityBatches.length = 0;

    harness.setSchoolHandler(async ({ schoolId, competenceId }) => schoolEnvelope(schoolId, {
        verifications: [
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: [
            { id: 'p-s2-new', school_id: 'S2', competence_origin: '2026-11', program_id: 'BASIC', document_key: 'notaFiscal', status: 'Aberta', payload: {}, row_version: 1 }
        ]
    }, competenceId));

    let writePromise = null;
    let releasePersist;
    const persistGate = new Promise(resolve => { releasePersist = resolve; });

    harness.setApplyEntitiesHook(async ({ options }) => {
        if (options?.source !== 'remote-school-operational-context') return;
        // Simula escrita direta em S1 iniciada enquanto loadSchoolOperationalContext(S2)
        // já aplicou p-s2-new na memória e ainda está aguardando o fim de applyRemoteState.
        writePromise = harness.service.execute({
            name: 'invoice:save',
            changedEntities: ['registeredInvoices', 'verifications', 'administrativeLogs'],
            remoteRefreshExemptEntities: ['administrativeLogs'],
            remoteCommitIsAuthoritative: true,
            mutate: () => ({ ok: true }),
            persist: async () => {
                await persistGate;
                return {
                    verification: {
                        id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC',
                        bonification: { extCC: 'Sim' }, analysis: {}, payload: {}, row_version: 2
                    }
                };
            }
        });
    });

    const staleRead = await harness.service.loadSchoolOperationalContext('S2', '2026-11');
    assert.equal(staleRead.stale, true);
    assert.equal(staleRead.applied, true);
    assert.ok(writePromise, 'escrita concorrente deve ter iniciado durante applyRemoteState');

    harness.setApplyEntitiesHook(null);
    releasePersist();
    await writePromise;

    // A cobertura de S2 precisa refletir p-s2-new já aplicado em memória (via reexportação completa).
    const covS2 = harness.service.schoolOperationalCoverageFor('S2', '2026-11');
    assert.ok(covS2, 'cobertura deve estar reconstruída após escrita encerrar');
    assert.deepEqual(covS2.pendencies, ['p-s2-new']);

    // Próxima leitura escolar de S2 removendo p-s2-new deve removê-lo sem registro fantasma.
    harness.setSchoolHandler(async ({ schoolId, competenceId }) => schoolEnvelope(schoolId, {
        verifications: [
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: []
    }, competenceId));
    const cleanupRead = await harness.service.loadSchoolOperationalContext('S2', '2026-11');
    assert.equal(cleanupRead.applied, true);
    assert.deepEqual(harness.getCurrent().entities.pendencies, []);
});

test('se escrita direta concluir antes de applyRemoteState obsoleto retornar, cobertura obsoleta é invalidada com segurança', async () => {
    const harness = createDataServiceHarness({
        verifications: [
            { id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 },
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: []
    });

    await harness.service.loadOperationalContext('2026-11');
    harness.setSchoolHandler(async ({ schoolId, competenceId }) => schoolEnvelope(schoolId, {
        verifications: [
            { id: 'v-s2', school_id: 'S2', competence_id: '2026-11', program_id: 'BASIC', bonification: {}, analysis: {}, payload: {}, row_version: 1 }
        ],
        pendencies: [
            { id: 'p-s2-raced', school_id: 'S2', competence_origin: '2026-11', program_id: 'BASIC', document_key: 'notaFiscal', status: 'Aberta', payload: {}, row_version: 1 }
        ]
    }, competenceId));

    harness.setApplyEntitiesHook(async ({ options }) => {
        if (options?.source !== 'remote-school-operational-context') return;
        // Escrita direta conclui totalmente antes de applyRemoteState da leitura escolar resolver.
        await harness.service.execute({
            name: 'invoice:save',
            changedEntities: ['registeredInvoices', 'verifications', 'administrativeLogs'],
            remoteRefreshExemptEntities: ['administrativeLogs'],
            remoteCommitIsAuthoritative: true,
            mutate: () => ({ ok: true }),
            persist: async () => ({
                verification: {
                    id: 'v-s1', school_id: 'S1', competence_id: '2026-11', program_id: 'BASIC',
                    bonification: { extCC: 'Sim' }, analysis: {}, payload: {}, row_version: 2
                }
            })
        });
    });

    const staleRead = await harness.service.loadSchoolOperationalContext('S2', '2026-11');
    assert.equal(staleRead.stale, true);
    assert.equal(staleRead.applied, true);

    // Não pode permanecer uma cobertura publicada sem p-s2-raced; deve invalidar para fallback global seguro.
    assert.equal(harness.service.schoolOperationalCoverageFor('S2', '2026-11'), null);
    const nextRead = await harness.service.loadSchoolOperationalContext('S2', '2026-11');
    assert.deepEqual(nextRead.fallback, { kind: 'global', reason: 'MISSING_BASELINE_COVERAGE' });
});

test('lote de contatos (15 s) com jitter distribui sessões sem reiniciar o relógio em novos contatos', async t => {
    assert.equal(CONTACT_BATCH_WINDOW_MS, 15000);
    const early = createSyncHarness(t, {
        debounceMs: DEFAULT_DEBOUNCE_MS,
        jitterMs: DEFAULT_JITTER_MS,
        random: () => 0
    });
    const late = createSyncHarness(t, {
        debounceMs: DEFAULT_DEBOUNCE_MS,
        jitterMs: DEFAULT_JITTER_MS,
        random: () => 0.9999
    });
    await early.realtime.start();
    await late.realtime.start();

    early.emit({ entity: 'pendency_contacts', operation: 'INSERT', schoolId: 'S1' });
    late.emit({ entity: 'pendency_contacts', operation: 'INSERT', schoolId: 'S1' });

    const [earlyId, earlyTimer] = [...early.timers.entries()][0];
    const [lateId, lateTimer] = [...late.timers.entries()][0];
    assert.equal(earlyTimer.delay, CONTACT_BATCH_WINDOW_MS);
    assert.equal(lateTimer.delay, CONTACT_BATCH_WINDOW_MS + DEFAULT_JITTER_MS);

    await early.advance(5000);
    await late.advance(5000);
    for (const id of ['S2', 'S3', 'S4']) {
        early.emit({ entity: 'pendency_contacts', operation: 'INSERT', schoolId: id });
        late.emit({ entity: 'pendency_contacts', operation: 'INSERT', schoolId: id });
    }
    assert.deepEqual([...early.timers.keys()], [earlyId], 'novos contatos não rearmam a janela fixa');
    assert.deepEqual([...late.timers.keys()], [lateId], 'novos contatos preservam o timer com jitter');

    await early.advance(10000);
    await late.advance(10000);
    assert.deepEqual(early.calls.map(item => item.kind), ['global']);
    assert.equal(late.calls.length, 0, 'sessão com jitter alto ainda aguarda dentro de [15 s, 16 s]');

    await late.advance(1000);
    assert.deepEqual(late.calls.map(item => item.kind), ['global']);
});

test('evento escolar no Dashboard antecipa lote de contatos mantendo escopo global e novo contato não o atrasa', async t => {
    const h = createSyncHarness(t, { route: { view: 'dashboard', param: null } });
    await h.realtime.start();

    h.emit({ entity: 'pendency_contacts', operation: 'INSERT', schoolId: 'S1' });
    assert.equal([...h.timers.values()][0].delay, CONTACT_BATCH_WINDOW_MS);

    await h.advance(5000);
    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S2' });
    const [prioritizedId, prioritizedTimer] = [...h.timers.entries()][0];
    assert.equal(prioritizedTimer.delay, DEFAULT_DEBOUNCE_MS);

    h.emit({ entity: 'pendency_contacts', operation: 'INSERT', schoolId: 'S3' });
    assert.deepEqual([...h.timers.keys()], [prioritizedId], 'contato posterior não atrasa leitura global já antecipada');

    await h.advance(DEFAULT_DEBOUNCE_MS);
    assert.deepEqual(h.calls.map(item => item.kind), ['global']);
    assert.equal(h.paints.length, 1);
});

test('contato durante rajada multiescola (2 a 5 escolas) promove para leitura global no debounce comum sem atrasar para 15 s', async t => {
    const h = createSyncHarness(t, { route: { view: 'dashboard', param: null } });
    await h.realtime.start();

    h.emit({ entity: 'verifications', operation: 'UPDATE', schoolId: 'S1' });
    h.emit({ entity: 'registered_invoices', operation: 'INSERT', schoolId: 'S2' });
    h.emit({ entity: 'pendencies', operation: 'UPDATE', schoolId: 'S3' });
    assert.equal([...h.timers.values()][0].delay, DEFAULT_DEBOUNCE_MS);

    await h.advance(500);
    h.emit({ entity: 'pendency_contacts', operation: 'INSERT', schoolId: 'S4' });
    const [promotedId, promotedTimer] = [...h.timers.entries()][0];
    assert.equal(promotedTimer.delay, DEFAULT_DEBOUNCE_MS, 'eventos operacionais em lote multiescola não aguardam janela de 15 s');

    h.emit({ entity: 'pendency_contacts', operation: 'INSERT', schoolId: 'S5' });
    assert.deepEqual([...h.timers.keys()], [promotedId], 'segundo contato coalescido sem rearmar o prazo comum');

    await h.advance(DEFAULT_DEBOUNCE_MS);
    assert.deepEqual(h.calls.map(item => item.kind), ['global']);
    assert.equal(h.paints.length, 1);
});
