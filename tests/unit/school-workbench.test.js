const test = require('node:test');
const assert = require('node:assert/strict');
const workbench = require('../../src/domain/school-workbench.js');
const demo = require('../../src/integration/human-ux-preview-demo.js');
const pendencies = require('../../src/domain/pendencias.js');
const flow = require('../../src/domain/fluxo-operacional.js');
const projection = require('../../src/domain/operational-projection.js');
const invoiceAnalysis = require('../../src/domain/invoice-document-analysis.js');
const accessPolicy = require('../../src/domain/access-policy.js');
const { createCompetenceContext } = require('../../src/domain/competence-context.js');
const { selectPresetCompetence } = require('../../src/integration/school-workbench.js');

function demoInput() {
    const state = demo.createDemoState(pendencies, flow);
    return {
        ready: true, competence: '2026-11',
        capabilities: { viewTechnicalAnalysis: true, operatePendencies: true },
        selectedSchoolIds: ['demo-escola-01', 'demo-escola-02'],
        schools: state.schools, programs: state.programs,
        invoices: state.registeredInvoices, pendencies: state.pendencies,
        verifications: state.verifications,
        deriveInvoiceAnalysis: invoiceAnalysis.deriveInvoiceDocumentAnalysis,
        getDocumentState: flow.getEffectiveDocumentState,
        projection: projection.buildOperationalProjection({
            escolas: state.schools, pendencias: state.pendencies,
            programas: state.programs, competencia: '2026-11', now: '2026-12-08T12:00:00Z'
        })
    };
}

test('compara despesas cadastradas e duas providências diferentes do cenário demonstrativo', () => {
    const result = workbench.buildComparison(demoInput());
    assert.equal(result.schools.length, 2);
    const [horizonte, descobertas] = result.schools;
    assert.equal(horizonte.expenses.cents, 301675);
    assert.equal(horizonte.expenses.count, 3);
    assert.equal(horizonte.open, 1);
    assert.equal(horizonte.awaiting, 0);
    assert.equal(descobertas.expenses.cents, 78050);
    assert.equal(descobertas.open, 0);
    assert.equal(descobertas.awaiting, 1);
    assert.equal(horizonte.existingContexts, 3);
});

test('comparação respeita as capacidades existentes e não produz matriz técnica para SME ou Inventário', () => {
    const input = demoInput();
    for (const profile of ['controlador', 'assistente', 'technical_admin', 'sme', 'inventario']) {
        const capabilities = {
            viewTechnicalAnalysis: accessPolicy.hasCapability(profile, accessPolicy.CAPABILITIES.VIEW_TECHNICAL_ANALYSIS),
            operatePendencies: accessPolicy.hasCapability(profile, accessPolicy.CAPABILITIES.OPEN_PENDENCY)
        };
        const result = workbench.buildComparison({ ...input, capabilities });
        const operational = ['controlador', 'assistente', 'technical_admin'].includes(profile);
        assert.equal(result.available, operational, profile);
        assert.equal(result.schools.length, operational ? 2 : 0, profile);
    }
    assert.equal(workbench.buildComparison({ ...input, capabilities: undefined }).available, false);
});

test('seletor compara um programa sem misturar despesas ou análise individual de outro', () => {
    const result = workbench.buildComparison({ ...demoInput(), programId: 'BASIC' });
    const [horizonte, descobertas] = result.schools;
    assert.equal(horizonte.expenses.cents, 245000);
    assert.equal(horizonte.expenses.count, 1);
    assert.equal(horizonte.documents.find(document => document.key === 'notaFiscal').analysis, 'Correto');
    assert.equal(descobertas.documents.find(document => document.key === 'notaFiscal').analysis, 'Incorreto');
    assert.equal(descobertas.documents.find(document => document.key === 'notaFiscal').awaiting, 1);
    assert.equal(horizonte.contextKey, '2026-11_BASIC');
});

test('programa não vinculado e contexto não carregado permanecem diferentes de zero', () => {
    const input = demoInput();
    const result = workbench.buildComparison({ ...input,
        selectedSchoolIds: ['demo-escola-01', 'demo-escola-03'], programId: 'CONECTADA'
    });
    assert.equal(result.schools[1].linked, false);
    assert.equal(result.schools[1].open, null);
    assert.equal(result.schools[1].expenses.known, false);
    const loading = workbench.buildComparison({ ...input, ready: false });
    assert.equal(loading.schools[0].expenses.cents, null);
    assert.equal(loading.schools[0].open, null);
    assert.equal(loading.schools[0].existingContexts, null);
    const absentSource = workbench.buildComparison({ ...input, invoices: undefined });
    assert.equal(absentSource.schools[0].expenses.known, false);
});

test('ausência de cadastro é apresentada sem inventar análise e sem criar verificação', () => {
    const input = demoInput();
    delete input.verifications['demo-escola-01']['2026-11_BASIC'];
    const before = JSON.stringify(input.verifications);
    const result = workbench.buildComparison({ ...input, programId: 'BASIC' });
    assert.equal(result.schools[0].existingContexts, 0);
    assert.equal(result.schools[0].contextKey, null);
    assert.equal(result.schools[0].documents.find(document => document.key === 'extCC').delivery, '');
    assert.equal(JSON.stringify(input.verifications), before);
});

test('matriz usa o estado documental canônico, incluindo a declaração que não se aplica', () => {
    const input = demoInput();
    const verification = input.verifications['demo-escola-01']['2026-11_BASIC'];
    verification.bonificacao.declBBAgil = 'Não se aplica';
    verification.analise.declBBAgil = '';
    const result = workbench.buildComparison({ ...input, programId: 'BASIC' });
    const declaration = result.schools[0].documents.find(document => document.key === 'declBBAgil');
    assert.equal(declaration.delivery, 'Não se aplica');
    assert.equal(declaration.analysis, 'Correto');
    assert.equal(verification.analise.declBBAgil, '');
});

test('valores decimais somam centavos e valores ausentes geram subtotal incompleto', () => {
    assert.deepEqual(workbench.summarizeExpenses([{ valor: 0.1 }, { valor: '0.20' }, { valor: null }], true), {
        known: true, count: 3, cents: 30, missingAmounts: 1
    });
    assert.equal(workbench.cents('2450.00'), 245000);
    assert.equal(workbench.cents('texto'), null);
    assert.equal(workbench.cents(true), null);
    assert.equal(workbench.cents(-20), null);
    assert.equal(workbench.cents(Number.MAX_SAFE_INTEGER), null);
});

test('seleção é explícita, única, autorizada e limitada a quatro', () => {
    const input = demoInput();
    assert.deepEqual(workbench.selectedIds(['desconhecida', 'demo-escola-03', 'demo-escola-03',
        'demo-escola-02', 'demo-escola-01', 'demo-escola-04', 'demo-escola-05'], input.schools),
    ['demo-escola-03', 'demo-escola-02', 'demo-escola-01', 'demo-escola-04']);
});

test('recortes armazenam somente preferências, nunca uma cópia dos dados institucionais', () => {
    const serialized = workbench.serializePresets([{
        id: 'view-1', name: '  Minha   reanálise ', competence: '2026-11',
        schools: [{ name: 'Não persistir' }], selectedSchoolIds: ['id-restrito'],
        selection: { query: 'Horizonte', filters: { pendencias: 'aguardando', invoices: 'segredo' },
            documentaryFilter: 'all', pendencies: [{ id: 'id-restrito' }] }
    }]);
    const saved = JSON.parse(serialized);
    assert.deepEqual(saved, { version: 1, items: [{ id: 'view-1', name: 'Minha reanálise', competence: '2026-11',
        selection: { query: 'Horizonte', filters: { pendencias: 'aguardando' }, documentaryFilter: 'all' } }] });
    assert.equal(serialized.includes('Não persistir'), false);
    assert.equal(serialized.includes('id-restrito'), false);
});

test('preferência corrompida ou fora do contrato é ignorada sem bloquear a carteira', () => {
    assert.deepEqual(workbench.readPresets('{invalido'), []);
    assert.deepEqual(workbench.readPresets({ version: 1, items: [{ id: 'x', name: 'X', competence: '2026-99' }] }), []);
    const items = Array.from({ length: 8 }, (_, index) => ({ id: String(index), name: `Vista ${index}`, competence: '2026-11' }));
    assert.equal(workbench.readPresets({ version: 1, items }).length, 6);
});

test('retomar recorte de outro exercício usa a autoridade canônica e preserva contexto se indisponível', () => {
    const context = createCompetenceContext({
        competences: [{ key: '2026-11', label: 'Novembro 2026' }, { key: '2027-01', label: 'Janeiro 2027' }],
        currentExercise: '2027', initialCompetence: '2027-01'
    });
    assert.throws(() => context.select('2026-11'), { code: 'INVALID_COMPETENCE_SELECTION' });
    const result = selectPresetCompetence(context, '2026-11');
    assert.equal(result.exercise, '2026');
    assert.equal(result.activeKey, '2026-11');
    assert.throws(() => selectPresetCompetence(context, '2028-01'), /não está disponível/);
    assert.equal(context.getState().activeKey, '2026-11');
});
