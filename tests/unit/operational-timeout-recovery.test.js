'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const { DataService } = require('../../src/application/data-service.js');
const { OperationalSupabaseRepository } = require('../../src/data/repository-factory.js');
const { createSnapshotEnvelope } = require('../../src/data/repository-contract.js');

const { publicMessageFor } = require('../../src/application/error-mapper.js');

const { VerificationService } = require('../../src/application/verification-service.js');

const start = '2026-11';
const next = '2026-10';

function fixture() {
    const reads = [];
    let broken = false;
    let persisted = 0;
    let mode = 'ok';
    const record = { id: 'test-month', school_id: 'test-unit', competence_id: start,
        program_id: 'TEST', analysis: {}, bonification: {}, payload: {}, row_version: 1 };
    const months = [next, start].map(id => ({ id, label: id, exercise: '2026' }));
    const structure = {
        appConfig: [{ id: 'global', settings: {}, closing_competence: start, exercises: ['2026'] }],
        schools: [{ id: 'test-unit' }], programs: [{ id: 'TEST' }], competences: months
    };
    const client = {
        from() { throw new Error('Nenhuma consulta de rede é permitida neste teste.'); },
        rpc(name, args) {
            if (name === 'save_verification_with_log') {
                persisted += 1;
                assert.equal(args.p_expected_version, record.row_version);
                assert.equal(args.p_verification.bonification.extCC, 'Sim');
                if (mode === 'pool') {
                    return Promise.resolve({error: {code: 'PGRST003',
                        message: 'Timed out acquiring connection from connection pool.'}});
                }
                if (mode === 'timeout') {
                    return Promise.resolve({error: {status: 500, code: '57014',
                        message: 'canceling statement due to statement timeout'}});
                }
                record.row_version += 1;
                record.bonification = structuredClone(args.p_verification.bonification);
                if (mode === 'lost') return Promise.reject(new TypeError('Failed to fetch'));
                return Promise.resolve({data: {verification: structuredClone(record),
                    administrative_log: structuredClone(args.p_administrative_log)}});
            }
            assert.equal(name, 'read_operational_context_json');
            const month = args.p_competence_id;
            reads.push(month);
            const request = Promise.resolve(broken
                ? { error: { message: 'canceling statement due to statement timeout', code: '57014', status: 500 } }
                : { data: { competenceId: month, entities: {
                    verifications: month === start ? [structuredClone(record)] : [],
                    assets: [], pendencies: [], pendencyContacts: [], pendencyAttempts: [], registeredInvoices: []
                } } });
            request.abortSignal = () => request;
            return request;
        }
    };
    const repository = new OperationalSupabaseRepository({client});
    repository.exportSnapshot = async () => createSnapshotEnvelope(structure, { importId: 'test-start' });
    let memory;
    const statePort = {
        capture: async () => ({memory: structuredClone(memory)}),
        restore: async ({memory: before}) => { memory = before; },
        exportCanonical: async () => structuredClone(memory),
        applyCanonical: async snapshot => { memory = structuredClone(snapshot); },
        applyEntities: async (snapshot, keys) => {
            for (const key of keys) memory.entities[key] = structuredClone(snapshot.entities[key]);
        }
    };
    const service = new DataService({repository, statePort});
    return {
        service, reads, months, broken(flag) { broken = flag; }, memory: () => memory, writes: () => persisted,
        async changeBonus(scenario = 'ok') {
            mode = scenario;
            const verifications = new VerificationService({
                dataService: service,
                getState: () => ({logs: memory.entities.administrativeLogs, registeredInvoices: []}),
                ensureVerification: () => {
                    const row = memory.entities.verifications[0];
                    return {bonificacao: row.bonification, analise: row.analysis, rowVersion: row.row_version};
                },
                appendLog: () => {
                    const entry = {id: 'synthetic-log', school_id: 'test-unit', details: {}};
                    (memory.entities.administrativeLogs ??= []).push(entry);
                    return entry;
                },
                getCurrentDate: () => new Date('2026-12-18T12:00:00Z')
            });
            return verifications.setBonification({profile: 'controlador', schoolId: 'test-unit',
                compKey: start + '_TEST', documentKey: 'extCC', value: 'Sim'});
        },
        async save(scenario = 'ok') {
            mode = scenario;
            return service.execute({name: 'verification:test', changedEntities: ['verifications'],
                mutate: () => {
                    memory.entities.verifications[0].bonification = {extCC: 'Sim'};
                    return {saved: true};
                },
                persist: ({snapshot}) => repository.saveVerificationWithLog({
                    verification: snapshot.entities.verifications[0],
                    expectedVersion: snapshot.entities.verifications[0].row_version,
                    administrativeLog: {id: 'test-command', payload: {}}
                })
            });
        }
    };
}

test('57014 na abertura impede estado parcial e permite nova leitura sem escrita', async () => {
    const f = fixture();
    f.broken(true);
    await assert.rejects(f.service.bootstrap({competenceId: start}),
        error => error.code === 'REMOTE_UNAVAILABLE' && error.details?.postgresCode === '57014');
    assert.equal(f.memory(), undefined);
    assert.deepEqual(f.reads, [start]);
    f.broken(false);
    await f.service.bootstrap({competenceId: start});
    assert.equal(f.memory().entities.verifications[0].row_version, 1);
    assert.equal(f.service.currentOperationalCompetence, start);
    assert.deepEqual(f.reads, [start, start]);
    assert.equal(f.writes(), 0);
});

function mountSelector(f) {
    const alerts = [];
    const stored = new Map();
    const main = {inert: false, setAttribute(name, value) { this[name] = value; }};
    const ui = {
        config: { exercicios: ['2026'], competenciaFechamento: start },
        COMPETENCIAS: f.months, currentExercise: '2026', activeCompetenciaKey: '',
        activeProntuarioCompetencia: '', RadarDataContext: { ready: true },
        RadarApplicationServices: {data: f.service}, console: { error() {} },
        alert: (msg) => alerts.push(msg),
        document: {getElementById: name => name === 'main-container' ? main : null},
        localStorage: { getItem: k => stored.get(k), setItem: (k, v) => stored.set(k, v) }
    };
    ui.window = ui;
    vm.createContext(ui);
    for (const file of ['domain/competence-context.js','integration/global-competence-selector.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname,'../../src',file), 'utf8'), ui);
    }
    return {ui, main, alerts, stored};
}

test('57014 na mudança de competência devolve o mês anterior, libera a tela e admite nova seleção', async () => {
    const f = fixture();
    await f.service.bootstrap({competenceId: start});
    const {ui, main, alerts, stored} = mountSelector(f);
    const ctx = ui.RadarCompetenceContext;
    f.broken(true);
    ctx.select(next);
    assert.equal(main.inert, true);
    assert.equal(await ui.RadarGlobalCompetenceSelector.whenHydrated(), false);
    assert.equal(main.inert, false);
    assert.equal(main['aria-busy'], 'false');
    assert.equal(ctx.getState().activeKey, start);
    assert.equal(stored.get(ctx.STORAGE_KEY), start);
    assert.equal(ui.activeProntuarioCompetencia, start);
    assert.equal(f.service.currentOperationalCompetence, start);
    assert.match(alerts[0], /última competência confirmada/);
    assert.equal(f.memory().entities.verifications[0].competence_id, start);
    f.broken(false);
    ctx.select(next);
    assert.equal(await ui.RadarGlobalCompetenceSelector.whenHydrated(), true);
    assert.equal(f.service.currentOperationalCompetence, next);
    assert.equal(ui.activeProntuarioCompetencia, next);
    assert.equal(f.memory().entities.verifications.length, 0);
    assert.deepEqual(f.reads, [start, next, next]);
    assert.equal(f.writes(), 0);
});

test('no fluxo com releitura, 57014 depois da confirmação conserva o registro e a releitura não repete a escrita', async () => {
    const f = fixture();
    await f.service.bootstrap({competenceId: start});
    f.broken(true);
    const result = await f.save();
    assert.equal(result.stateSync.remoteCommitConfirmed, true);
    assert.equal(result.refreshPending, true);
    assert.equal(f.memory().entities.verifications[0].row_version, 2);
    assert.equal(f.writes(), 1);
    assert.deepEqual(f.reads, [start, start]);
    f.broken(false);
    await f.service.loadOperationalContext(start);
    assert.deepEqual(f.reads, [start, start, start]);
    assert.equal(f.writes(), 1);
    assert.equal(f.memory().entities.verifications[0].bonification.extCC, 'Sim');
    assert.equal(f.memory().entities.verifications[0].row_version, 2);
});

for (const [outcome, expectedVersion, expectedValue] of [['timeout', 1, undefined], ['lost', 2, 'Sim']]) {
    test(outcome === 'timeout'
        ? '57014 na própria gravação restaura o estado local, sem sucesso falso ou reenvio'
        : 'perda de resposta após gravar deixa o resultado incerto até a releitura, sem reenvio', async () => {
        const f = fixture();
        await f.service.bootstrap({competenceId: start});
        await assert.rejects(f.changeBonus(outcome), error => {
            assert.equal(error.code, 'REMOTE_UNAVAILABLE');
            assert.equal(error.details.unitOfWorkPhase, 'persist');
            assert.equal(error.details.remoteWriteStarted, true);
            assert.equal(error.details.remoteCommitConfirmed, false);
            assert.equal(error.details.localRestoreConfirmed, true);
            assert.equal(error.details.rollbackConfirmed, false);
            const msg = publicMessageFor(error.code, error);
            if (outcome === 'timeout') {
                assert.equal(error.details.postgresCode, '57014');
                assert.match(msg, /tempo limite/i);
            }
            assert.match(msg, /Código do incidente/);
            return true;
        });
        assert.equal(f.writes(), 1);
        assert.equal(f.memory().entities.verifications[0].bonification.extCC, undefined);
        assert.equal(f.memory().entities.verifications[0].row_version, 1);
        await f.service.loadOperationalContext(start);
        assert.equal(f.memory().entities.verifications[0].row_version, expectedVersion);
        assert.equal(f.memory().entities.verifications[0].bonification.extCC, expectedValue);
        assert.equal(f.writes(), 1);
        assert.deepEqual(f.reads, [start, start]);
    });
}

test('bonificação confirmada continua disponível sem releitura global, inclusive após uma falha anterior', async () => {
    const f = fixture();
    await f.service.bootstrap({competenceId: start});
    f.broken(true);
    await assert.rejects(f.service.loadOperationalContext(start), {code: 'REMOTE_UNAVAILABLE'});
    const result = await f.changeBonus();
    assert.equal(result.stateSync.remoteCommitConfirmed, true);
    assert.equal(result.refreshPending, false);
    assert.equal(f.memory().entities.verifications[0].row_version, 2);
    assert.equal(f.memory().entities.verifications[0].bonification.extCC, 'Sim');
    assert.equal(f.memory().entities.administrativeLogs.length, 1);
    assert.equal(f.writes(), 1);
    assert.deepEqual(f.reads, [start, start]);
    const same = await f.changeBonus();
    assert.equal(same.value.unchanged, true);
    assert.equal(f.writes(), 1);
    f.broken(false);
    await f.service.loadOperationalContext(start);
    assert.equal(f.memory().entities.verifications[0].bonification.extCC, 'Sim');
});

test('fila de conexões esgotada ao gravar preserva o estado anterior e não reenvia', async () => {
    const f = fixture();
    await f.service.bootstrap({competenceId: start});
    await assert.rejects(f.changeBonus('pool'), error => {
        assert.equal(error.code, 'REMOTE_UNAVAILABLE');
        assert.equal(error.details.postgresCode, 'PGRST003');
        assert.equal(error.details.remoteCommitConfirmed, false);
        assert.equal(error.details.localRestoreConfirmed, true);
        assert.match(publicMessageFor(error.code, error), /confira.*antes de repetir/i);
        return true;
    });
    await f.service.loadOperationalContext(start);
    assert.equal(f.writes(), 1);
    assert.equal(f.memory().entities.verifications[0].row_version, 1);
    assert.equal(f.memory().entities.verifications[0].bonification.extCC, undefined);
});
