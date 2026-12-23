'use strict';

// Um único Broadcast, fila real de invalidação e de atualização. Relógio e rede são locais.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createController: createRefresh } = require('../../src/integration/operational-context-refresh.js');
const { createController: createRealtime } = require('../../src/integration/operational-realtime-invalidation.js');
const { publicMessageFor } = require('../../src/application/error-mapper.js');

const CONTACT_BATCH_MS = 15000;

async function setup(t, {school = false, duration = 0, recover = Infinity, fallback = false, postgresCode = '57014'} = {}) {
    let now = 180000, seq = 0, emit, author = true, editing = false;
    t.mock.method(Date, 'now', () => now);
    const queue = new Map();
    const calls = [], notices = [], paints = [];
    const root = {
        RadarAuthContext: {user: {id: 'synthetic'}},
        getAuthenticatedUserId: () => author ? 'synthetic' : '',
        RadarCompetenceContext: {getState: () => ({activeKey: '2026-11'})},
        RadarGlobalCompetenceSelector: {refreshCurrentView: () => paints.push(now)},
        RadarNavigationHistory: {currentRoute: () => ({view: 'dashboard'})},
        RadarSharedInteractions: {notify: data => notices.push(data)},
        document: {getElementById: () => ({inert: editing}), querySelectorAll: () => []},
        setTimeout(fn, delay) { queue.set(++seq, {fn, at: now + delay}); return seq; },
        clearTimeout(id) { queue.delete(id); },
        console: {warn() {}}
    };
    async function read(scope) {
        calls.push({at: now - 180000, scope});
        if (duration) await new Promise(resolve => { root.setTimeout(resolve, duration); });
        if (calls.length >= recover || recovered) return {stale: false, applied: true};
        throw Object.assign(new Error('simulated timeout'), {
            code: 'REMOTE_UNAVAILABLE', details: {postgresCode}
        });
    }
    let recovered = false;
    const service = {
        loadOperationalContext: () => read('global'),
        loadSchoolOperationalContext: id => fallback ? Promise.resolve({fallback: true}) : read(id)
    };
    const refresh = createRefresh(root, service);
    const realtime = createRealtime(root, {
        refreshController: refresh, client: {
            realtime: {async setAuth() {}},
            channel: () => ({
                on(_event, _filter, cb) {emit = cb; return this;},
                subscribe(cb) {cb('SUBSCRIBED'); return this;}
            })
        }
    });
    await realtime.start();
    const send = (id = school ? 'S1' : '') => emit({payload: {
        entity: id ? 'verifications' : 'pendency_contacts', schoolId: id, operation: 'UPDATE'
    }});
    async function tick(delta) {
        const end = now + delta;
        for (let i = 0; i < 250; i += 1) {
            await new Promise(resolve => { setImmediate(resolve); });
            const first = [...queue].sort((a, b) => a[1].at - b[1].at)[0];
            if (!first || first[1].at > end) { now = end; return; }
            const [id, timer] = first;
            now = timer.at;
            queue.delete(id);
            timer.fn();
        }
        assert.fail('Fila de temporizadores não converge');
    }
    return {root, calls, notices, paints, send, tick, refresh, queue,
        recover() {recovered = true;}, signOut() {author = false;},
        edit(value) {editing = value;}};
}

for (const [name, school, fallback] of [
    ['geral', false, false], ['escolar', true, false], ['escolar sem cobertura', true, true]
]) {
    test('57014 persistente na leitura ' + name + ' não cria repetição indefinida', async t => {
        const h = await setup(t, {school, fallback, duration: 8000});
        h.send();
        await h.tick(300000);
        t.diagnostic(JSON.stringify({leitura: name, chamadas_em_ms: h.calls.map(c => c.at),
            avisos: h.notices.length, temporizadores: h.queue.size}));
        assert.equal(h.calls.length, 2);
        const wait = h.calls[1].at - h.calls[0].at - 8000;
        if (school && !fallback) assert.ok(wait >= 2000 && wait < 10000);
        else assert.ok(wait >= 30000);
        assert.ok(h.calls.every(c => c.scope === (school && !fallback ? 'S1' : 'global')));
        assert.equal(h.queue.size, 0);
        assert.equal(h.paints.length, 0);
        assert.equal(h.refresh.hasPendingRefresh(), true);
        assert.equal(h.notices.length, 1);
        assert.match(h.notices[0].message, /desatualizad/i);
        h.recover();
        await h.tick(5000);
        const resume = h.refresh.flushPending('click');
        await h.tick(9000);
        await resume;
        assert.equal(h.calls.length, 3);
        assert.equal(h.paints.length, 1);
        assert.equal(h.refresh.hasPendingRefresh(), false);
    });
}

for (const [name, school, fallback] of [
    ['geral', false, false], ['escolar', true, false], ['escolar sem cobertura', true, true]
]) {
    test('PGRST003 persistente na leitura ' + name + ' limita consultas e avisa uma vez', async t => {
        const h = await setup(t, {school, fallback, duration: 10000, postgresCode: 'PGRST003'});
        h.send();
        await h.tick(300000);
        t.diagnostic(JSON.stringify({poolMs: h.calls.map(c => c.at), avisos: h.notices.length, fila: h.queue.size}));
        assert.equal(h.calls.length, 2);
        assert.ok(h.calls[1].at - h.calls[0].at >= 10000 + (school && !fallback ? 2000 : 30000));
        assert.ok(h.calls.every(c => c.scope === (school && !fallback ? 'S1' : 'global')));
        assert.equal(h.queue.size, 0);
        assert.equal(h.paints.length, 0);
        assert.equal(h.refresh.hasPendingRefresh(), true);
        assert.equal(h.notices.length, 1);
        assert.match(h.notices[0].message, /desatualizad/i);
        h.recover();
        const resume = h.refresh.flushPending('click');
        await h.tick(11000);
        await resume;
        assert.equal(h.calls.length, 3);
        assert.equal(h.paints.length, 1);
        assert.equal(h.refresh.hasPendingRefresh(), false);
    });
}

test('PGRST003 transitório aguarda o intervalo global e recupera a atualização sem aviso', async t => {
    const h = await setup(t, {recover: 2, postgresCode: 'PGRST003'});
    h.send();
    await h.tick(90000);
    assert.equal(h.calls.length, 2);
    assert.ok(h.calls[1].at - h.calls[0].at >= 30000);
    assert.equal(h.paints.length, 1);
    assert.equal(h.notices.length, 0);
    assert.equal(h.queue.size, 0);
});

test('um timeout transitório recupera sozinho, sem alerta de falha persistente', async t => {
    const h = await setup(t, {recover: 2});
    h.send();
    await h.tick(90000);
    assert.equal(h.calls.length, 2);
    assert.ok(h.calls[1].at - h.calls[0].at >= 30000);
    assert.equal(h.paints.length, 1);
    assert.equal(h.refresh.hasPendingRefresh(), false);
    assert.equal(h.notices.length, 0);
    assert.equal(h.queue.size, 0);
});

test('timeout escolar transitório converge em até 10 s mesmo com 30 gestos', async t => {
    const h = await setup(t, {recover: 2, school: true});
    h.send();
    await h.tick(2100);
    for (let i = 0; i < 30; i += 1) await h.refresh.flushPending('click');
    assert.equal(h.calls.length, 1);
    await h.tick(9800);
    assert.deepEqual(h.calls.map(c => c.scope), ['S1', 'S1']);
    assert.equal(h.paints.length, 1);
    assert.equal(h.refresh.hasPendingRefresh(), false);
    await h.tick(60000);
    assert.equal(h.calls.length, 2);
    assert.equal(h.notices.length, 0);
    assert.equal(h.queue.size, 0);
});

test('invalidações de escolas distintas durante espera preservam cobertura global', async t => {
    const h = await setup(t, {recover: 2, school: true});
    h.send();
    await h.tick(2100);
    await h.refresh.refreshSchool('S2', 'realtime-school', {force: true});
    h.send('S2');
    await h.tick(5000);
    assert.equal(h.calls.length, 1);
    await h.tick(50000);
    assert.deepEqual(h.calls.map(c => c.scope), ['S1', 'global']);
    assert.equal(h.paints.length, 1);
    assert.equal(h.refresh.hasPendingRefresh(), false);
});

test('saída da sessão cancela a tentativa adiada', async t => {
    const h = await setup(t);
    h.send();
    await h.tick(CONTACT_BATCH_MS + 3000);
    h.signOut();
    await h.tick(60000);
    assert.equal(h.calls.length, 1);
    assert.equal(h.refresh.hasPendingRefresh(), false);
    assert.equal(h.queue.size, 0);
    assert.equal(h.notices.length, 0);
});

test('preserva a edição e retoma a leitura quando o formulário é fechado', async t => {
    const h = await setup(t, {recover: 2});
    h.send();
    await h.tick(CONTACT_BATCH_MS + 3000);
    h.edit(true);
    await h.tick(60000);
    assert.equal(h.calls.length, 1);
    assert.equal(h.refresh.hasPendingRefresh(), true);
    h.edit(false);
    await h.refresh.flushPending('dialog-close');
    assert.equal(h.calls.length, 2);
    assert.equal(h.paints.length, 1);
    assert.equal(h.refresh.hasPendingRefresh(), false);
});

test('resposta perdida ou timeout ao gravar exige conferência antes de repetir', () => {
    for (const postgresCode of ['57014', null]) {
        const msg = publicMessageFor('REMOTE_UNAVAILABLE',
            {details: {unitOfWorkPhase: 'persist', remoteWriteStarted: true, postgresCode}});
        assert.match(msg, /não foi possível confirmar/i);
        assert.match(msg, /confira.*antes de repetir/i);
        if (postgresCode) assert.match(msg, /tempo limite/i);
    }
    const read = publicMessageFor('REMOTE_UNAVAILABLE', {details: {postgresCode: '57014'}});
    assert.doesNotMatch(read, /gravação/i);
});

test('o aviso persistente usa o componente do RADAR e é removido ao recuperar os dados', async t => {
    const fs = require('node:fs');
    const path = require('node:path');
    const vm = require('node:vm');
    function element(tag) {
        return {
            tag, children: [], attributes: {},
            setAttribute(key, val) { this.attributes[key] = val; },
            addEventListener(type, fn) { this[type] = fn; },
            append(...nodes) { this.children.push(...nodes); },
            appendChild(node) { this.append(node); },
            replaceChildren(...nodes) { this.children = nodes; },
            remove() { this.removed = true; }
        };
    }
    const h = await setup(t);
    const doc = h.root.document;
    doc.body = element('body');
    doc.createElement = element;
    const content = element('div');
    content.id = 'main-container';
    content.before = el => doc.body.children.unshift(el);
    doc.body.append(content);
    doc.getElementById = id => doc.body.children.find(el => el.id === id);
    const source = fs.readFileSync(path.resolve(__dirname, '../../src/integration/shared-interactions.js'), 'utf8');
    vm.runInNewContext(source, {window: h.root});
    h.send();
    await h.tick(CONTACT_BATCH_MS + 68000);
    const region = doc.getElementById('radar-refresh-status');
    assert.ok(region);
    assert.equal(doc.body.children[0], region);
    assert.equal(doc.body.children[1], content);
    assert.equal(region.attributes.role, 'status');
    assert.equal(region.attributes['aria-live'], 'polite');
    const notice = region.children[0];
    assert.match(notice.children[0].textContent, /desatualizados/);
    assert.equal(notice.children[1].attributes['aria-label'], 'Fechar mensagem');
    assert.equal(notice.removed, undefined);
    assert.equal(h.queue.size, 0);
    const other = h.root.RadarSharedInteractions.notify({message: 'Aviso independente', duration: 0});
    assert.equal(region.children[0], notice);
    assert.equal(doc.getElementById('radar-feedback-region').children[0], other);
    h.recover();
    await h.refresh.flushPending('click');
    assert.equal(notice.removed, true);
    assert.equal(other.removed, undefined);
    assert.equal(h.paints.length, 1);
});

test('nenhum aviso antigo deve substituir outra mensagem depois da recuperação', async t => {
    const h = await setup(t);
    const first = {removed: false, remove() {this.removed = true;}};
    h.root.RadarSharedInteractions.notify = () => first;
    h.send();
    await h.tick(CONTACT_BATCH_MS + 66000);
    let repeats = 0;
    h.root.RadarSharedInteractions.notify = () => {repeats += 1;};
    for (let i = 0; i < 30; i += 1) h.send();
    // A interação só pode recuperar após o novo lote e a espera do timeout subsequente.
    await h.tick(CONTACT_BATCH_MS + 30000);
    assert.equal(first.removed, false);
    assert.equal(repeats, 0);
    assert.equal(h.calls.length, 3);
    h.recover();
    await h.refresh.flushPending('click');
    assert.equal(first.removed, true);
    assert.equal(h.queue.size, 0);
});

test('uma consulta de outro mês não herda a espera do mês anterior', async t => {
    const h = await setup(t, {recover: 2});
    h.send();
    await h.tick(CONTACT_BATCH_MS + 3000);
    h.root.RadarCompetenceContext.getState = () => ({activeKey: '2026-10'});
    h.send();
    await h.tick(CONTACT_BATCH_MS + 2000);
    assert.equal(h.paints.length, 1);
    await h.tick(60000);
    assert.equal(h.calls.length, 2);
    assert.equal(h.queue.size, 0);
    assert.equal(h.refresh.hasPendingRefresh(), false);
});

test('uma resposta tardia após a saída não rearma a fila de atualização', async t => {
    const h = await setup(t, {duration: 8000});
    h.send();
    await h.tick(CONTACT_BATCH_MS + 6000);
    h.signOut();
    await h.tick(90000);
    assert.equal(h.calls.length, 1);
    assert.equal(h.notices.length, 0);
    assert.equal(h.refresh.hasPendingRefresh(), false);
    assert.equal(h.queue.size, 0);
});

test('o erro do segundo pedido já em curso não restaura a pendência após sair', async t => {
    const h = await setup(t, {duration: 8000});
    h.send();
    await h.tick(CONTACT_BATCH_MS + 41000);
    assert.equal(h.calls.length, 2);
    h.signOut();
    await h.tick(90000);
    assert.equal(h.notices.length, 0);
    assert.equal(h.refresh.hasPendingRefresh(), false);
    assert.equal(h.queue.size, 0);
});

