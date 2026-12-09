'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const navigation = require('../../src/integration/navigation-context.js');
const search = require('../../src/domain/global-search-index.js');

function storage() {
    const values = new Map();
    return { getItem: key => values.get(key) || null,
        setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}

test('sequência preserva a ordem escolhida e termina dentro do recorte, mesmo após mudança de elegibilidade', () => {
    const root = { sessionStorage: storage() };
    navigation.pushReturnContext(root.sessionStorage, {
        origin: { view: 'escolas' }, target: { view: 'prontuario', param: 'C' },
        schoolSequence: ['C', 'A', 'B'],
        walletSelection: { query: 'Turma', filters: { pendencias: 'aberta' } }
    });
    const liveSchools = [{ id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }];
    assert.deepEqual(navigation.getSchoolSequence(root, liveSchools, 'C'), {
        schoolIds: ['C', 'A', 'B'], index: 0, sourceView: 'escolas', label: 'Carteira'
    });
    assert.equal(navigation.getSchoolSequence(root, liveSchools, 'B').index, 2);
    assert.equal(navigation.getSchoolSequence(root, liveSchools, 'D'), null);
    assert.deepEqual(navigation.getSchoolSequence(root, [{ id: 'B' }, { id: 'C' }], 'C').schoolIds, ['C', 'B']);
});

test('lista com uma escola conserva apenas essa escola; entrada direta continua sem sequência', () => {
    const root = { sessionStorage: storage() };
    assert.equal(navigation.getSchoolSequence(root, [{ id: 'A' }], 'A'), null);
    navigation.pushReturnContext(root.sessionStorage, {
        origin: { view: 'escolas' }, target: { view: 'prontuario', param: 'A' }, schoolSequence: ['A']
    });
    assert.deepEqual(navigation.getSchoolSequence(root, [{ id: 'A' }, { id: 'B' }], 'A').schoolIds, ['A']);
});

test('captura a ordem visível e não reaproveita uma lista antiga após outra origem', () => {
    const root = {
        sessionStorage: storage(),
        document: { querySelector: () => null, querySelectorAll: () => [
            { dataset: { schoolId: 'B' } }, { dataset: { schoolId: 'A' } }
        ] },
        RadarCycleBCarteira: { getSelectionState: () => ({ query: 'Aurora', filters: { pendencias: 'aberta' } }) }
    };
    const context = navigation.captureContext(root, { view: 'escolas' }, { view: 'prontuario', param: 'B' });
    assert.deepEqual(context.schoolSequence, ['B', 'A']);
    assert.equal(context.walletSelection.query, 'Aurora');
    navigation.pushReturnContext(root.sessionStorage, context);
    navigation.pushReturnContext(root.sessionStorage, {
        origin: { view: 'pendencias' }, target: { view: 'prontuario', param: 'A' }
    });
    assert.equal(navigation.getSchoolSequence(root, [{ id: 'A' }, { id: 'B' }], 'A'), null);
});

test('retorno restaura seleção da Carteira antes da renderização e não altera o objeto salvo', async () => {
    const calls = [];
    const selection = { query: 'Horizonte', filters: { programa: 'BASIC', pendencias: 'aguardando' }, documentaryFilter: 'all' };
    const root = { sessionStorage: storage(), document: { querySelector: () => null, querySelectorAll: () => [] },
        requestAnimationFrame: callback => callback(),
        RadarCycleBCarteira: { restoreSelectionState(value) { calls.push(['restore', value]); } },
        RadarNavigationHistory: { navigate(_root, route) { calls.push(['navigate', route.view]); } }
    };
    navigation.pushReturnContext(root.sessionStorage, {
        origin: { view: 'escolas' }, target: { view: 'prontuario', param: 'A' }, walletSelection: selection
    });
    await navigation.returnToOrigin(root);
    assert.deepEqual(calls, [['restore', selection], ['navigate', 'escolas']]);
    assert.equal(selection.query, 'Horizonte');
});

test('busca apresenta escola, competência, programa e situação antes de abrir a pendência', () => {
    const [item] = search.createSearchCatalog({
        schools: [{ id: 'A', denominação: 'Escola Horizonte', programasIds: ['BASIC'] }],
        programs: [{ id: 'BASIC', name: 'PDDE Básico' }],
        pendencies: [{ id: 'P', escolaId: 'A', programaId: 'BASIC', competenciaOrigem: '2026-10', status: 'Aguardando reanálise', documento: 'Extrato' }]
    }).filter(value => value.type === 'pendency');
    assert.equal(item.subtitle, 'Escola Horizonte · 10/2026 · PDDE Básico · Aguardando reanálise');
    assert.equal(item.competenceKey, '2026-10');
    assert.equal(item.programId, 'BASIC');
});

test('digitar, fechar e selecionar na busca global preserva o estado da busca local', async () => {
    const listeners = new Map();
    const createElement = () => ({
        hidden: false, children: [], attributes: new Map(),
        classList: { add() {}, remove() {}, toggle() {} },
        setAttribute(key, value) { this.attributes.set(key, value); },
        getAttribute(key) { return this.attributes.get(key); },
        removeAttribute(key) { this.attributes.delete(key); },
        appendChild(child) { this.children.push(child); },
        replaceChildren() { this.children = []; },
        querySelectorAll() { return []; },
        addEventListener(name, callback) { listeners.set(name, callback); }
    });
    const container = createElement();
    const input = Object.assign(createElement(), { value: '', closest: () => container, focus() {} });
    const document = { createElement, getElementById: id => id === 'global-search' ? input : null,
        querySelectorAll: () => [], addEventListener() {} };
    const routes = [];
    const root = { document, RadarGlobalSearchIndex: search,
        Fuse: class { search() { return []; } },
        switchView: (view, id) => routes.push([view, id]),
        CustomEvent: class {}, dispatchEvent() {} };
    const context = vm.createContext({ window: root, document, escolaSearchQuery: 'Aurora',
        searchResultFiltered: 'local-selection', escolas: [], programas: [], pendencias: [], notasRegistradas: [] });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src/integration/global-search.js'), 'utf8'), context);
    input.value = 'Inventário';
    await root.handleGlobalSearch({ target: input });
    root.__radarGlobalSearchController.close();
    assert.equal(context.escolaSearchQuery, 'Aurora');
    assert.equal(context.searchResultFiltered, 'local-selection');
    root.__radarGlobalSearchController.navigateToResult({ type: 'school', route: { view: 'prontuario', param: 'A' } });
    assert.equal(input.value, '');
    assert.deepEqual(routes, [['prontuario', 'A']]);
    assert.equal(context.escolaSearchQuery, 'Aurora');
    assert.equal(context.searchResultFiltered, 'local-selection');
});

test('composição real de busca e navegação retorna à competência e seleção anteriores', async () => {
    const values = new Map();
    const element = () => ({
        dataset: {}, children: [], attributes: new Map(), style: {},
        classList: { add() {}, remove() {}, toggle() {} },
        setAttribute(key, value) { this.attributes.set(key, value); },
        getAttribute(key) { return this.attributes.get(key); },
        removeAttribute(key) { this.attributes.delete(key); },
        appendChild(child) { this.children.push(child); },
        querySelectorAll: () => [], addEventListener() {}, focus() {}
    });
    const container = element();
    const input = Object.assign(element(), { id: 'global-search', value: '', closest: () => container });
    const document = { head: element(), body: element(), activeElement: input, createElement: element,
        getElementById: id => id === input.id ? input : null,
        querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
    const context = vm.createContext({
        document, URL, URLSearchParams, currentProfile: 'controlador', currentView: 'escolas', activeSchoolId: null,
        escolas: [{ id: 'A', programasIds: ['BASIC'] }], programas: [], pendencias: [], notasRegistradas: [],
        escolaSearchQuery: 'Aurora',
        history: { state: null, replaceState(value) { this.state = value; }, pushState(value) { this.state = value; } },
        location: { pathname: '/carteira', search: '', href: 'https://radar.invalid/carteira', origin: 'https://radar.invalid' },
        sessionStorage: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) },
        addEventListener() {}, dispatchEvent() {}, CustomEvent: class {},
        requestAnimationFrame: callback => callback(),
        getRadarAccessProfile: () => 'controlador',
        switchView(view, id) { context.currentView = view; context.activeSchoolId = id; },
        openPendencyDetail() {},
        RadarCycleBCarteira: {
            getSelectionState: () => ({ query: 'Aurora', filters: { pendencias: 'aberta' } }),
            getDisplayedSchoolIds: () => ['A'],
            restoreSelectionState(value) { context.escolaSearchQuery = value.query; }
        }
    });
    context.window = context;
    for (const file of ['domain/competence-context', 'integration/navigation-routes', 'integration/navigation-policy',
        'integration/navigation-bootstrap', 'integration/navigation-history', 'integration/navigation-context',
        'domain/global-search-index', 'integration/global-search']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, `../../src/${file}.js`), 'utf8'), context);
    }
    context.RadarCompetenceContext.initialize({ competences: ['2026-05', '2026-10'], currentExercise: '2026', closingCompetence: '2026-05' });
    context.RadarNavigationHistory.applyPendingRoute(context);
    context.__radarGlobalSearchController.navigateToResult({
        type: 'pendency', pendencyId: 'P', competenceKey: '2026-10',
        route: { view: 'pendencias', filters: { escola: 'A' } }
    });
    assert.equal(context.currentView, 'pendencias');
    assert.equal(context.RadarCompetenceContext.getState().activeKey, '2026-10');
    const captured = context.RadarNavigationContext.peekReturnContext(context.sessionStorage);
    assert.equal(captured?.competenceKey, '2026-05');
    assert.equal(captured.walletSelection.query, 'Aurora');
    await context.RadarNavigationContext.returnToOrigin(context);
    assert.equal(context.currentView, 'escolas');
    assert.equal(context.RadarCompetenceContext.getState().activeKey, '2026-05');
    assert.equal(context.escolaSearchQuery, 'Aurora');
});

function walletHarness() {
    const context = vm.createContext({
        window: {}, document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
        currentView: 'prontuario', activeEscolaFilters: { pendencias: 'all', programa: 'all' },
        DEFAULT_ESCOLA_FILTERS: { pendencias: 'all', programa: 'all' }, escolaSearchQuery: '',
        escolas: [{ id: 'open' }, { id: 'review' }, { id: 'both' }, { id: 'none' }],
        pendencias: [], contatos: [], programas: [], controladores: [],
        escapeHtml: value => String(value)
    });
    context.window.RadarCompetenceContext = { isInitialized: () => true, getState: () => ({ activeKey: '2026-10' }) };
    context.window.RadarOperationalProjection = { buildOperationalProjection: ({ escolas }) => ({ schools: escolas.map(school => ({
        schoolId: school.id, openCount: ['open', 'both'].includes(school.id) ? 1 : 0,
        awaitingCount: ['review', 'both'].includes(school.id) ? 1 : 0,
        activeCount: school.id === 'none' ? 0 : school.id === 'both' ? 2 : 1,
        technicalStatus: school.id === 'none' ? 'incorreto' : 'correto'
    })) }) };
    context.window.renderEscolas = () => false;
    context.window.getFilteredEscolas = () => context.escolas;
    context.window.schoolMatchesSearch = () => true;
    context.window.switchView = () => {};
    context.window.clearEscolaFilters = () => { context.activeEscolaFilters = { ...context.DEFAULT_ESCOLA_FILTERS }; };
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src/integration/cycle-b-carteira.js'), 'utf8'), context);
    return context;
}

test('providência unificada preserva combinação escola + reanálise e condição técnica sem pendência', () => {
    const h = walletHarness();
    h.window.RadarCycleBCarteira.restoreSelectionState({ query: '', filters: { pendencias: 'aberta' }, documentaryFilter: 'aguardando' });
    assert.equal(h.window.RadarCycleBCarteira.getProvidenceFilter(), 'aberta-e-aguardando');
    assert.deepEqual(Array.from(h.window.getFilteredEscolas('2026-10'), school => school.id), ['both']);
    h.window.changeCycleBProvidenceFilter('incorreto-sem-pendencia');
    assert.deepEqual(Array.from(h.window.getFilteredEscolas('2026-10'), school => school.id), ['none']);
    h.window.changeCycleBProvidenceFilter('aguardando');
    assert.deepEqual(Array.from(h.window.getFilteredEscolas('2026-10'), school => school.id), ['review', 'both']);
    assert.equal(h.window.RadarCycleBCarteira.getDocumentaryFilter(), 'all');
});
