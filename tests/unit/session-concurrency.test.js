'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { SessionService } = require('../../src/auth/session-service.js');
const { prepareAuthenticatedClient } = require('../../src/integration/auth-bootstrap.js');

function deferred() {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return { promise, resolve };
}

function session(userId) {
    return { access_token: `synthetic-token-${userId}`, user: { id: userId, email: `${userId}@example.test` } };
}

function harness(initialUser = null, options = {}) {
    let currentSession = initialUser ? session(initialUser) : null;
    let listener;
    const gates = new Map();
    const starts = [];
    let signOutCalls = 0;
    const gate = userId => {
        if (!gates.has(userId)) gates.set(userId, deferred());
        return gates.get(userId);
    };
    const emit = (event, userId, changes = {}) => {
        currentSession = userId ? { ...session(userId), ...changes } : null;
        listener(event, currentSession);
    };
    const client = {
        auth: {
            getSession: async () => options.restore?.promise || { data: { session: currentSession }, error: null },
            async signInWithPassword({ email }) {
                const userId = email.split('@')[0];
                emit('SIGNED_IN', userId);
                return { data: { session: currentSession }, error: null };
            },
            async signOut() {
                signOutCalls += 1;
                emit('SIGNED_OUT', null);
                return { error: null };
            },
            onAuthStateChange(callback) {
                listener = callback;
                return { data: { subscription: { unsubscribe() {} } } };
            }
        },
        from(table) {
            let userId;
            const query = {
                select() { return query; },
                eq(_column, value) { userId = value; return query; },
                order() { return query; },
                then(resolve, reject) {
                    starts.push([userId, table]);
                    return gate(userId).promise.then(failure => {
                        if (failure && table === 'user_profiles') return { data: null, error: { code: 'synthetic_failure' } };
                        return { error: null, data: table === 'user_profiles' ? [{
                            user_id: userId, profile_id: 'controller', controller_id: `controller-${userId}`,
                            active: true, profiles: { id: 'controller', active: true }
                        }] : [{ school_id: `school-${userId}`, can_write: true }] };
                    }).then(resolve, reject);
                }
            };
            return query;
        },
        async rpc(name) {
            assert.equal(name, 'current_app_role');
            const userId = currentSession?.user?.id;
            if (!userId) return { data: null, error: null };
            await gate(userId).promise;
            return { data: 'controller', error: null };
        }
    };
    return {
        client, emit, starts,
        release: (userId, failure = false) => gate(userId).resolve(failure),
        signOutCalls: () => signOutCalls
    };
}

const flush = () => new Promise(resolve => setImmediate(resolve));

test('SIGNED_OUT invalida autorização pendente e impede ressuscitar a sessão', async () => {
    const h = harness('a');
    const service = new SessionService({ client: h.client });
    const published = [];
    service.onChange(state => published.push(state.status));
    const pending = service.initialize();
    await flush();
    h.emit('SIGNED_OUT', null);
    h.release('a');
    const result = await pending;
    assert.equal(result.status, 'signed_out');
    assert.equal(service.getAuthorizationContext(), null);
    assert.deepEqual(published, ['signed_out']);
});

test('evento SIGNED_IN enfileirado não inicia autorização depois de SIGNED_OUT', async () => {
    const h = harness();
    const service = new SessionService({ client: h.client });
    await service.initialize();
    h.emit('SIGNED_IN', 'a');
    h.emit('SIGNED_OUT', null);
    await flush();
    h.release('a');
    await flush();
    assert.equal(h.starts.length, 0);
    assert.equal(service.getState().status, 'signed_out');
});

test('autorização lenta da conta anterior não substitui identidade e escopos da conta nova', async () => {
    const h = harness('a');
    const service = new SessionService({ client: h.client });
    const pending = service.initialize();
    await flush();
    h.emit('SIGNED_IN', 'b');
    h.release('b');
    await flush();
    assert.equal(service.getState().user.id, 'b');
    h.release('a');
    const result = await pending;
    assert.equal(result.user.id, 'b');
    assert.equal(service.getAuthorizationContext().userId, 'b');
    assert.deepEqual(service.getAuthorizationContext().scopes, [{ schoolId: 'school-b', canWrite: true }]);
});

test('refresh de token durante autorização mantém a versão mais recente da mesma sessão', async () => {
    const h = harness('a');
    const service = new SessionService({ client: h.client });
    const pending = service.initialize();
    await flush();
    h.emit('TOKEN_REFRESHED', 'a', { access_token: 'synthetic-refreshed-token', expires_at: 2000000000 });
    await flush();
    h.release('a');
    await pending;
    await flush();
    assert.equal(service.getState().session.expiresAt, 2000000000);
    assert.equal(Object.hasOwn(service.getState().session, 'access_token'), false);
});

test('erro tardio de autorização de login anterior não encerra a sessão nova', async () => {
    const h = harness();
    const service = new SessionService({ client: h.client });
    await service.initialize();
    const pending = service.signIn({ email: 'a@example.test', password: 'synthetic' });
    const observed = pending.then(value => ({ value }), error => ({ error }));
    await flush();
    h.emit('SIGNED_IN', 'b');
    h.release('b');
    await flush();
    h.release('a', true);
    const result = await observed;
    assert.equal(result.error, undefined);
    assert.equal(result.value.user.id, 'b');
    assert.equal(service.getState().user.id, 'b');
    assert.equal(h.signOutCalls(), 0);
});

test('falha de autorização da sessão atual continua explícita e encerra o login recusado', async () => {
    const h = harness();
    const service = new SessionService({ client: h.client });
    await service.initialize();
    const pending = service.signIn({ email: 'a@example.test', password: 'synthetic' });
    const observed = pending.then(value => ({ value }), error => ({ error }));
    await flush();
    h.release('a', true);
    const result = await observed;
    assert.equal(result.error?.code, 'AUTHORIZATION_UNAVAILABLE');
    assert.equal(service.getState().status, 'signed_out');
    assert.equal(h.signOutCalls(), 1);
});

test('resultado antigo de getSession é ignorado depois do evento de logout', async () => {
    const restore = deferred();
    const h = harness('a', { restore });
    const service = new SessionService({ client: h.client });
    const pending = service.initialize();
    h.emit('SIGNED_OUT', null);
    restore.resolve({ data: { session: session('a') }, error: null });
    h.release('a');
    const result = await pending;
    assert.equal(result.status, 'signed_out');
    assert.equal(h.starts.length, 0);
});

test('bootstrap real mantém gate após logout durante leitura e resolve apenas com nova sessão', async () => {
    const h = harness('a');
    const events = [];
    const root = {
        supabase: { createClient: () => h.client },
        RadarSessionService: { SessionService },
        CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
        dispatchEvent: event => events.push(event)
    };
    const pending = prepareAuthenticatedClient({ root, runtimeConfig: {
        supabase: { connectionEnabled: true, url: 'http://127.0.0.1:54321', publishableKey: 'synthetic' }
    } });
    await flush();
    h.emit('SIGNED_OUT', null);
    h.release('a');
    await flush();
    assert.equal(events.some(event => event.type === 'radar:auth-resolved'), false);
    h.emit('SIGNED_IN', 'b');
    h.release('b');
    const result = await pending;
    assert.equal(result.authentication.user.id, 'b');
    assert.equal(events.filter(event => event.type === 'radar:auth-resolved').length, 1);
});
