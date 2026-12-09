'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const demo = require('../../src/integration/human-ux-preview-demo.js');
const { remoteAppearanceAllowed } = require('../../src/integration/human-ux-product-revision.js');
const pendencies = require('../../src/domain/pendencias.js');
const verifications = require('../../src/domain/fluxo-operacional.js');
const bridge = require('../../src/data/state-bridge-metadata.js');
const snapshots = require('../../src/data/snapshot-tools.js');

function allowedConfig() {
    return {
        deploymentTarget: 'preview', environment: 'preview', dataMode: 'local', activeRepository: 'local',
        features: { supabaseRepositoryEnabled: false }, supabase: { connectionEnabled: false }
    };
}

function rootFixture() {
    const values = new Map();
    let memory = { schools: [], dataVersion: 'demo-test-version' };
    let writes = 0;
    const root = {
        RADAR_PDDE_CONFIG: allowedConfig(),
        RadarDataContext: { ready: true },
        RadarApplicationServices: { data: { repository: { capabilities: () => ({ remote: false }) } } },
        RadarPendencias: pendencies,
        RadarFluxoOperacional: verifications,
        RadarCompetenceContext: { select() {} },
        localStorage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
        captureRadarMemoryState: () => structuredClone(memory),
        applyRadarMemoryState: state => { memory = structuredClone(state); },
        persist: async () => { writes++; return { ok: true }; }
    };
    return { root, values, get memory() { return memory; }, get writes() { return writes; } };
}

test('demonstração exige preview local e rejeita Production, Supabase e configuração incompleta', async () => {
    for (const change of [
        { deploymentTarget: 'production' }, { environment: 'production' }, { environment: 'local' },
        { dataMode: 'supabase-preview' }, { activeRepository: 'supabase' },
        { features: { supabaseRepositoryEnabled: true } }, { supabase: { connectionEnabled: true } },
        { features: {} }, { deploymentTarget: '' }
    ]) {
        const fixture = rootFixture();
        Object.assign(fixture.root.RADAR_PDDE_CONFIG, change);
        const result = await demo.initialize(fixture.root);
        assert.equal(result.applied, false);
        assert.equal(fixture.writes, 0);
        assert.deepEqual(fixture.memory.schools, []);
    }
    const fixture = rootFixture();
    fixture.root.RadarApplicationServices.data.repository.capabilities = () => ({ remote: true });
    assert.equal((await demo.initialize(fixture.root)).applied, false);
    assert.equal(fixture.writes, 0);
});

test('conjunto fictício tem relações válidas e conserva a semântica de estados na ponte canônica', () => {
    const state = demo.createDemoState(pendencies, verifications, 'fixture');
    assert.equal(state.schools.length, 8);
    assert.ok(state.schools.every(school => school.denominação.startsWith('Escola Fictícia')));
    assert.equal(state.schools[0].programasIds.length, 3);
    assert.deepEqual(new Set(state.pendencies.map(item => item.status)), new Set(['Aberta', 'Aguardando reanálise', 'Resolvida']));
    for (const invoice of state.registeredInvoices.filter(item => item.tipo === 'permanente')) {
        const asset = state.assets.find(item => item.id === invoice.bemId);
        assert.ok(asset);
        assert.equal(asset.escolaId, invoice.escolaId);
        assert.equal(asset.valor, invoice.valor);
        assert.equal(asset.notaFiscal, invoice.numero);
    }
    const transformed = bridge.transformLegacyState(state);
    assert.deepEqual(transformed.rejected, []);
    const snapshot = snapshots.createSnapshot(transformed.entities);
    const validation = snapshots.validateSnapshot(snapshot);
    assert.equal(validation.ok, true, JSON.stringify(validation.errors));
    const restored = bridge.canonicalEntitiesToLegacyState(snapshot.entities);
    assert.equal(restored.schools.length, 8);
    assert.equal(restored.registeredInvoices.length, 6);
    assert.equal(restored.pendencies.find(item => item.id === 'demo-pendencia-3').status, 'Resolvida');
    assert.ok(restored.pendencies.find(item => item.id === 'demo-pendencia-3').historico.length >= 3);
});

test('prepara uma vez e preserva alterações feitas pelo usuário depois de recarregar', async () => {
    const fixture = rootFixture();
    const first = await demo.initialize(fixture.root);
    assert.equal(first.applied, true);
    assert.equal(fixture.writes, 1);
    fixture.memory.registeredInvoices[0].descricao = 'Descrição alterada durante a demonstração';
    const reloadedRoot = { ...fixture.root };
    const second = await demo.initialize(reloadedRoot);
    assert.equal(second.reason, 'preserved');
    assert.equal(fixture.writes, 1);
    assert.equal(fixture.memory.registeredInvoices[0].descricao, 'Descrição alterada durante a demonstração');
});

test('falha de persistência não marca demonstração como pronta nem deixa estado parcial em memória', async () => {
    for (const persist of [async () => ({ ok: false }), async () => { throw new Error('Falha local de demonstração'); }]) {
        const fixture = rootFixture();
        fixture.root.persist = persist;
        await assert.rejects(demo.initialize(fixture.root));
        assert.deepEqual(fixture.memory.schools, []);
        assert.equal(fixture.values.has(demo.STORAGE_KEY), false);
    }
});


test('aparência remota exige produção autorizada ou Supabase descartável de teste; nunca habilita a demonstração', async () => {
    const production = {
        deploymentTarget: 'production', environment: 'production', dataMode: 'supabase-production',
        activeRepository: 'supabase', productionActivationApproved: true, productionBlocked: false,
        features: { supabaseRepositoryEnabled: true },
        supabase: { connectionEnabled: true, url: 'https://fixture.supabase.co' }
    };
    assert.equal(remoteAppearanceAllowed(production, { remote: true }), true);
    assert.equal(remoteAppearanceAllowed(production, { remote: false }), false);
    for (const patch of [
        { productionActivationApproved: false }, { productionBlocked: true },
        { environment: 'preview' }, { dataMode: 'local' }, { dataMode: 'supabase-preview' },
        { activeRepository: 'local' }, { features: {} }, { supabase: { connectionEnabled: false } },
        { deploymentTarget: 'preview' }
    ]) assert.equal(remoteAppearanceAllowed({ ...production, ...patch }, { remote: true }), false, JSON.stringify(patch));
    const local = { ...production, deploymentTarget: 'local', environment: 'test',
        dataMode: 'supabase-preview', productionActivationApproved: false,
        supabase: { connectionEnabled: true, url: 'http://127.0.0.1:54321' } };
    assert.equal(remoteAppearanceAllowed(local, { remote: true }), true);
    assert.equal(remoteAppearanceAllowed({ ...local, environment: 'preview' }, { remote: true }), false);
    assert.equal(remoteAppearanceAllowed({ ...local, supabase: { connectionEnabled: true, url: 'https://fixture.supabase.co' } }, { remote: true }), false);
    for (const config of [production, local]) {
        const fixture = rootFixture();
        fixture.root.RADAR_PDDE_CONFIG = config;
        fixture.root.RadarApplicationServices.data.repository.capabilities = () => ({ remote: true });
        assert.equal((await demo.initialize(fixture.root)).applied, false);
        assert.equal(fixture.writes, 0);
        assert.deepEqual(fixture.memory.schools, []);
    }
});
