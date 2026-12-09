'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const acorn = require('acorn');
const communication = require('../../src/integration/school-communication-workbench.js');
const competence = require('../../src/domain/competencia.js');
const access = require('../../src/domain/access-policy.js');

const appSource = fs.readFileSync(path.join(__dirname, '../../app.js'), 'utf8');
const names = new Set(['formatCompetenciaText', 'sanitizePendencyPublicText', 'isInternalTestPendency',
    'formatTextCobranca', 'getFormattedPendencyData', 'buildCobrancaPreview']);
const functions = acorn.parse(appSource, { ecmaVersion: 'latest', sourceType: 'script' }).body
    .filter(node => node.type === 'FunctionDeclaration' && names.has(node.id.name))
    .map(node => appSource.slice(node.start, node.end)).join('\n');

function fixture() {
    const preview = { innerText: '' };
    const state = {
        schools: [
            { id: 'A', denominação: 'Escola Fictícia Aurora', designação: 'DEMO.01', email: 'aurora@example.invalid' },
            { id: 'B', denominação: 'Escola Fictícia Boreal', designação: 'DEMO.02' },
            { id: 'C', denominação: 'Escola Fictícia Caminhos', designação: 'DEMO.03' }
        ],
        pendencies: [
            { id: 'A-1', escolaId: 'A', status: 'Aberta', responsavel: 'Escola', competencia: '2026-11_BASIC', item: 'BASIC - Extrato Conta Corrente', motivo: 'Documento incompleto', observacao: 'Falta a página de 2026-11. A análise “Incorreto” será gravada somente ao confirmar esta pendência.' },
            { id: 'A-2', escolaId: 'A', status: 'Aberta', responsavel: 'Escola', competencia: '2026-10_LEITURA', item: 'LEITURA - Demonstrativo', motivo: 'Divergência de valores' },
            { id: 'A-review', escolaId: 'A', status: 'Aguardando reanálise', responsavel: 'Controlador', competencia: '2026-11', item: 'Nota fiscal — em reanálise' },
            { id: 'A-resolved', escolaId: 'A', status: 'Resolvida', responsavel: 'Escola', competencia: '2026-11', item: 'Extrato resolvido' },
            { id: 'A-cancelled', escolaId: 'A', status: 'Cancelada', responsavel: 'Escola', competencia: '2026-11', item: 'Extrato cancelado' },
            { id: 'A-internal', escolaId: 'A', status: 'Aberta', responsavel: 'Escola', competencia: '2026-11', item: 'TESTE CONTROLADO' },
            { id: 'A-team', escolaId: 'A', status: 'Aberta', responsavel: 'Controlador', competencia: '2026-11', item: 'Providência interna' },
            { id: 'B-1', escolaId: 'B', status: 'Aguardando reanálise', responsavel: 'Controlador', competencia: '2026-11', item: 'BASIC - Extrato Investimento' }
        ]
    };
    const context = vm.createContext({
        window: { RadarCompetencia: competence, RadarAccessPolicy: access },
        escolas: state.schools,
        pendencias: state.pendencies,
        programas: [{ id: 'BASIC', name: 'PDDE Básico' }, { id: 'LEITURA', name: 'Cantinho da Leitura' }],
        COMPETENCIAS: [{ key: '2026-11', label: 'Novembro 2026' }, { key: '2026-10', label: 'Outubro 2026' }],
        hasRadarCapability: () => true,
        document: { querySelectorAll: () => [{ value: 'A-1' }, { value: 'A-2' }], getElementById: () => preview }
    });
    vm.runInContext(functions, context);
    const host = {
        RadarAccessPolicy: access, captureRadarMemoryState: () => state,
        hasRadarCapability: (...args) => context.hasRadarCapability(...args),
        getFormattedPendencyData: (...args) => context.getFormattedPendencyData(...args),
        formatTextCobranca: (...args) => context.formatTextCobranca(...args),
        isInternalTestPendency: (...args) => context.isInternalTestPendency(...args)
    };
    return { context, state, preview, draft: (...args) => communication.getDraft(host, ...args) };
}

test('adaptador inclui apenas solicitações atuais devidas à escola, em todas as competências', () => {
    const f = fixture();
    const before = JSON.stringify(f.state);
    const draft = f.draft('A');
    assert.deepEqual(Array.from(draft.selectedIds), ['A-1', 'A-2']);
    assert.equal(draft.awaitingCount, 1);
    assert.match(draft.text, /Novembro\/2026 - PDDE Básico/);
    assert.match(draft.text, /Outubro\/2026 - Cantinho da Leitura/);
    assert.match(draft.text, /Falta a página de 11-2026\./);
    assert.doesNotMatch(draft.text, /TESTE CONTROLADO|Providência interna|em reanálise|Extrato resolvido|Extrato cancelado|será gravada|RADAR PDDE/);
    assert.equal(JSON.stringify(f.state), before, 'preparação não muda os registros de origem');
});

test('seleção de itens não permite incluir outra escola, item resolvido nem id arbitrário', () => {
    const f = fixture();
    const draft = f.draft('A', ['A-2', 'A-2', 'B-1', 'A-resolved', 'inventado']);
    assert.deepEqual(Array.from(draft.selectedIds), ['A-2']);
    assert.equal(draft.items.length, 2, 'itens disponíveis continuam acessíveis para revisão');
    assert.doesNotMatch(draft.text, /Extrato Conta Corrente/);
    assert.match(draft.text, /1\. Competência: Outubro\/2026/);
    assert.equal(f.draft('A', []).text, '');
});

test('escola com somente reanálise ou sem pendência não recebe texto de cobrança', () => {
    const f = fixture();
    assert.equal(f.draft('B').text, '');
    assert.equal(f.draft('B').awaitingCount, 1);
    assert.equal(f.draft('C').text, '');
    assert.equal(f.draft('inacessivel'), null);
    f.context.hasRadarCapability = () => false;
    assert.equal(f.draft('A'), null);
});

test('rodada mantém equivalência com o texto do gerador individual canônico sem modificá-lo', () => {
    const f = fixture();
    f.context.buildCobrancaPreview('A');
    assert.equal(f.preview.innerText, f.draft('A').text);
    const round = communication.createRound(['A', 'B', 'C'], f.draft);
    assert.equal(round[0].text, f.preview.innerText);
    assert.equal(round[1].text, '');
    assert.equal(round[2].text, '');
});

test('rodada separa mensagens individuais e exclui rascunhos sem solicitação selecionada do TXT', () => {
    const f = fixture();
    const round = communication.createRound(['A', 'A', 'B', 'C', 'ausente'], f.draft);
    assert.deepEqual(round.map(item => item.schoolId), ['A', 'B', 'C']);
    round[0].text += '\n\nComplemento revisado pelo operador.';
    const text = communication.makeDownloadText(round);
    assert.match(text, /Escola Fictícia Aurora/);
    assert.match(text, /aurora@example.invalid/);
    assert.match(text, /Complemento revisado pelo operador/);
    assert.doesNotMatch(text, /Escola Fictícia Boreal|Escola Fictícia Caminhos/);
    round[0].selectedIds = [];
    assert.equal(communication.makeDownloadText(round), '');
});

test('releitura atual detecta que a escola já enviou o documento e retira a cobrança', () => {
    const f = fixture();
    const [draft] = communication.createRound(['A'], f.draft);
    f.state.pendencies[0].status = 'Aguardando reanálise';
    f.state.pendencies[0].responsavel = 'Controlador';
    const current = f.draft('A', draft.selectedIds);
    assert.notEqual(communication.fingerprint(current), draft.sourceFingerprint);
    assert.deepEqual(Array.from(current.selectedIds), ['A-2']);
    assert.doesNotMatch(current.text, /Extrato Conta Corrente/);
});

test('seleção mantém ordem, remove inválidos e limita quatro escolas por rodada', () => {
    assert.deepEqual(communication.normalizeSelection(['B', 'A', 'A', null, undefined, {}, '', 'C', 'D', 'E']), ['B', 'A', 'C', 'D']);
    assert.deepEqual(communication.normalizeSelection(null), []);
});
