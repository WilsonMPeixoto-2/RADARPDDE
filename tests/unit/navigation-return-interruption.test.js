'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const navigation = require('../../src/integration/navigation-context.js');

function returnHarness() {
    const values = new Map();
    const frames = [];
    const listeners = new Map();
    const scrolls = [];
    let route = { view: 'prontuario', param: 'A' };
    let focusCount = 0;
    const document = { body: {}, activeElement: null };
    const schoolLink = {
        dataset: { schoolId: 'A' },
        getAttribute: name => name === 'href' ? '/escolas/A' : null,
        focus() { focusCount++; document.activeElement = schoolLink; }
    };
    Object.assign(document, {
        querySelector: () => null,
        getElementById: () => null,
        querySelectorAll: selector => route.view !== 'escolas' ? []
            : selector.includes('table.data-table') ? [{ dataset: { schoolId: 'A' } }] : [schoolLink],
        addEventListener(name, callback) { listeners.set(name, callback); },
        removeEventListener(name, callback) { if (listeners.get(name) === callback) listeners.delete(name); }
    });
    const root = {
        document,
        sessionStorage: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) },
        location: { href: 'https://radar.invalid/carteira' },
        requestAnimationFrame: callback => frames.push(callback),
        scrollTo: options => scrolls.push(options),
        RadarNavigationHistory: {
            currentRoute: () => route,
            navigate(_root, destination) { route = destination; return destination; }
        },
        RadarCycleBCarteira: { getSelectionState: () => ({ query: 'Aurora Um', filters: {} }) }
    };
    navigation.pushReturnContext(root.sessionStorage, {
        origin: { view: 'escolas' }, target: { view: 'prontuario', param: 'A' },
        schoolSequence: ['A', 'B'], focus: { schoolId: 'A' }, scrollY: 180
    });
    async function nextFrame() {
        frames.shift()?.();
        await new Promise(resolve => setImmediate(resolve));
    }
    async function finish(promise) {
        let done = false;
        promise.finally(() => { done = true; });
        for (let count = 0; count < 80 && !done; count++) await nextFrame();
        assert.equal(done, true, 'A restauração deve terminar sem aguardar indefinidamente.');
        return promise;
    }
    return { root, document, schoolLink, scrolls, listeners, nextFrame, finish,
        focusCount: () => focusCount, setRoute: value => { route = value; } };
}

test('uma nova abertura imediata captura o último recorte enquanto o retorno anterior termina', async () => {
    const h = returnHarness();
    const pendingReturn = navigation.returnToOrigin(h.root);
    const captured = navigation.captureNavigation(h.root, { view: 'prontuario', param: 'A' });
    h.setRoute({ view: 'prontuario', param: 'A' });
    await h.finish(pendingReturn);

    assert.deepEqual(captured?.schoolSequence, ['A']);
    assert.equal(captured.walletSelection.query, 'Aurora Um');
    assert.deepEqual(navigation.getSchoolSequence(h.root, [{ id: 'A' }, { id: 'B' }], 'A').schoolIds, ['A']);
    assert.deepEqual(h.scrolls, [], 'O retorno antigo não deve mover o scroll do novo destino.');
});

test('digitar depois de voltar interrompe o refoco automático sem impedir a nova interação', async () => {
    const h = returnHarness();
    const pendingReturn = navigation.returnToOrigin(h.root);
    await h.nextFrame();
    await h.nextFrame();
    assert.ok(h.focusCount() > 0);
    const input = { id: 'escola-search-input' };
    h.document.activeElement = input;
    h.listeners.get('input')?.({ target: input });
    const focusCount = h.focusCount();
    const scrollCount = h.scrolls.length;
    await h.finish(pendingReturn);

    assert.equal(h.document.activeElement, input);
    assert.equal(h.focusCount(), focusCount);
    assert.equal(h.scrolls.length, scrollCount);
    assert.equal(h.listeners.size, 0, 'Os listeners temporários devem ser removidos.');
});
