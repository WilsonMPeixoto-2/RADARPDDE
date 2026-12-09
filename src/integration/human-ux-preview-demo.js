(function exposeHumanUxPreviewDemo(root, factory) {
    'use strict';
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root?.document) root.RadarHumanUxPreviewDemo = api;
}(typeof window !== 'undefined' ? window : globalThis, function createHumanUxPreviewDemo() {
    'use strict';

    const VERSION = 'human-ux-20261208-v1';
    const STORAGE_KEY = 'radar_human_ux_preview_demo';
    const COMPETENCE = '2026-11';
    const BANNER_ID = 'human-ux-preview-banner';
    const pending = new WeakMap();

    function isAllowed(runtimeConfig = {}, capabilities = {}) {
        return runtimeConfig.deploymentTarget === 'preview'
            && runtimeConfig.environment === 'preview'
            && runtimeConfig.dataMode === 'local'
            && runtimeConfig.activeRepository === 'local'
            && runtimeConfig.features?.supabaseRepositoryEnabled === false
            && runtimeConfig.supabase?.connectionEnabled === false
            && capabilities.remote === false;
    }

    function createDemoState(pendenciesApi, verificationApi, dataVersion = '') {
        const programs = [
            { id: 'BASIC', name: 'PDDE Básico', desc: 'Demonstração de custeio e capital.' },
            { id: 'CONECTADA', name: 'Educação Conectada', desc: 'Demonstração de conectividade.' },
            { id: 'LEITURA', name: 'Cantinho da Leitura', desc: 'Demonstração de materiais para leitura.' }
        ];
        const names = [
            'Escola Fictícia Horizonte',
            'Escola Fictícia das Descobertas e da Aprendizagem Compartilhada',
            'Escola Fictícia Jardim das Letras',
            'Escola Fictícia Caminhos do Saber',
            'Escola Fictícia Estrela do Amanhã',
            'Escola Fictícia Pontes da Imaginação',
            'Escola Fictícia Sementes do Futuro',
            'Escola Fictícia Vila dos Livros'
        ];
        const schools = names.map((name, index) => {
            const suffix = String(index + 1).padStart(2, '0');
            const region = ['10', '11', '30', '31'][index % 4];
            const programIds = index < 2 ? programs.map(program => program.id) : ['BASIC', 'LEITURA'];
            return {
                id: `demo-escola-${suffix}`,
                designação: `DEMO.${region}.${suffix.padStart(3, '0')}`,
                denominação: name,
                inep: `990000${suffix}`,
                cnpj: '',
                sici: `DEMO-${suffix}`,
                cre: '4ª CRE',
                ra: `${region}ª R.A.`,
                diretor: `Direção fictícia ${suffix}`,
                diretorAdjunto: '',
                telefone: '',
                telefoneDiretor: '',
                telefoneDiretorAdjunto: '',
                telefoneCelularInstitucional: '',
                email: '',
                processoInventario: `DEMO-INVENTARIO-${suffix}`,
                controladorId: 'demo-controlador',
                competenciaInicial: '2026-05',
                active: true,
                programasIds: programIds,
                programasVinculos: programIds.map(programaId => ({ programaId, ativo: true }))
            };
        });
        const verifications = Object.fromEntries(schools.map(school => [school.id,
            Object.fromEntries(school.programasIds.map(programId => {
                const verification = verificationApi.createEmptyVerification(programId);
                for (const key of Object.keys(verification.bonificacao)) {
                    verification.bonificacao[key] = key === 'consAssessoria' ? 'Não se aplica' : 'Sim';
                    verification.analise[key] = 'Correto';
                }
                return [`${COMPETENCE}_${programId}`, verification];
            }))
        ]));
        const audit = (id, date) => ({
            eventId: id,
            at: `${date}T12:00:00.000Z`,
            usuario: 'Equipe de demonstração',
            perfil: 'controlador'
        });
        function openPendency(number, schoolIndex, documentKey, documentName, programId = 'BASIC', invoiceId = '') {
            const id = `demo-pendencia-${number}`;
            const date = `2026-11-${String(10 + number).padStart(2, '0')}`;
            verifications[schools[schoolIndex].id][`${COMPETENCE}_${programId}`].analise[documentKey] = 'Incorreto';
            return pendenciesApi.createDocumentPendency({
                id,
                escolaId: schools[schoolIndex].id,
                competenciaOrigem: COMPETENCE,
                programaId: programId,
                documentoKey: documentKey,
                ...(invoiceId ? { registeredInvoiceId: invoiceId } : {}),
                item: `${programs.find(program => program.id === programId).name} — ${documentName}`,
                errosAtuais: ['Documento incompleto'],
                observacao: 'Exemplo fictício: falta uma informação para concluir a análise do documento.',
                dataAbertura: date
            }, audit(`${id}-abertura`, date));
        }
        function submit(pendency, date) {
            return pendenciesApi.registerCorrectiveSubmission(pendency, {
                id: `${pendency.id}-envio`,
                dataDisponibilizacao: date,
                observacao: 'Exemplo fictício: a escola disponibilizou uma versão complementada.'
            }, audit(`${pendency.id}-novo-envio`, date));
        }
        const resolvedBase = submit(openPendency(3, 2, 'extINV', 'Extrato de investimento'), '2026-11-25');
        const resolved = pendenciesApi.recordReanalysis(resolvedBase, {
            resultado: 'correto',
            observacao: 'Exemplo fictício: a versão complementada atende à solicitação.'
        }, audit('demo-pendencia-3-reanalise', '2026-12-02'));
        verifications[schools[2].id][`${COMPETENCE}_BASIC`].analise.extINV = 'Correto';
        const pendencies = [
            openPendency(1, 0, 'extCC', 'Extrato da conta corrente'),
            submit(openPendency(2, 1, 'notaFiscal', 'Nota fiscal DEMO-2001', 'BASIC', 'demo-nota-2001'), '2026-12-01'),
            resolved,
            openPendency(4, 3, 'notaFiscal', 'Despesa a identificar', 'BASIC', 'demo-nota-sem-documento'),
            openPendency(5, 4, 'extINV', 'Extrato de investimento', 'LEITURA'),
            submit(openPendency(6, 5, 'extCC', 'Extrato da conta corrente'), '2026-12-03')
        ];
        const invoice = (id, schoolIndex, programId, number, description, type, amount) => ({
            id,
            escolaId: schools[schoolIndex].id,
            compKey: `${COMPETENCE}_${programId}`,
            competencia: COMPETENCE,
            programaId: programId,
            numero: number,
            desc: description,
            descricao: description,
            tipo: type,
            valor: amount,
            analiseDocumentoFiscal: 'Correto',
            dataRegistro: '2026-11-18T10:00:00.000Z'
        });
        const registeredInvoices = [
            { ...invoice('demo-nota-1001', 0, 'BASIC', 'DEMO-1001', 'Projetor para leitura — exemplo fictício', 'permanente', 2450), bemId: 'demo-bem-1001' },
            invoice('demo-nota-1002', 0, 'LEITURA', 'DEMO-1002', 'Livros e materiais de leitura — exemplo fictício', 'consumo', 386.75),
            invoice('demo-nota-1003', 0, 'CONECTADA', 'DEMO-1003', 'Conectividade escolar — exemplo fictício', 'servico', 180),
            { ...invoice('demo-nota-2001', 1, 'BASIC', 'DEMO-2001', 'Materiais pedagógicos — exemplo fictício', 'consumo', 780.5), analiseDocumentoFiscal: 'Incorreto' },
            invoice('demo-nota-3001', 2, 'LEITURA', 'DEMO-3001', 'Materiais de leitura — exemplo fictício', 'consumo', 620),
            { ...invoice('demo-nota-sem-documento', 3, 'BASIC', '', 'Débito a identificar — exemplo fictício', 'a_identificar', 190), analiseDocumentoFiscal: 'Não analisado' }
        ];
        return {
            config: { exercicios: ['2026'], competenciaFechamento: COMPETENCE, prazoBonificacaoProrrogado: false },
            programs,
            controllers: [{ id: 'demo-controlador', name: 'Equipe de demonstração', email: '', active: true }],
            inventoryTeamMembers: [{ id: 'demo-inventario', name: 'Inventário de demonstração', email: '', active: true }],
            schools,
            verifications,
            pendencies,
            contacts: [{
                id: 'demo-contato-1', escolaId: schools[2].id, pendenciaId: resolved.id,
                tipo: 'Telefone', dataAtendimento: '2026-11-20', dataHora: '2026-11-20T14:00:00.000Z',
                descricao: 'Contato fictício para explicar a complementação do extrato.',
                desc: 'Contato fictício para explicar a complementação do extrato.', responsavel: 'Equipe de demonstração'
            }],
            assets: [{
                id: 'demo-bem-1001', escolaId: schools[0].id, competencia: COMPETENCE,
                programaId: 'BASIC', item: 'Projetor — exemplo fictício', descricao: 'Projetor para leitura — exemplo fictício',
                tipo: 'permanente', valor: 2450, notaFiscal: 'DEMO-1001', processoInventario: 'DEMO-INVENTARIO-01',
                status: 'Encaminhada', dataRegistro: '2026-11-18T10:00:00.000Z'
            }],
            registeredInvoices,
            logs: [{
                id: 'demo-log-1', escolaId: schools[2].id, usuario: 'Equipe de demonstração', perfil: 'Controlador',
                dataHora: '2026-12-02T12:00:00.000Z', acao: 'Reanálise registrada',
                detalhes: 'Exemplo fictício: extrato complementado conferido e pendência resolvida.'
            }],
            dataVersion,
            pendencySchemaVersion: String(pendenciesApi.PENDENCY_SCHEMA_VERSION)
        };
    }

    function showBanner(root, message = 'Prévia com dados fictícios — alterações ficam neste navegador.') {
        const document = root.document;
        if (!document?.createElement) return;
        let banner = document.getElementById(BANNER_ID);
        if (!banner) {
            const main = document.getElementById('main-container');
            if (!main?.parentNode) return;
            banner = document.createElement('aside');
            banner.id = BANNER_ID;
            banner.className = 'human-ux-preview-banner';
            banner.setAttribute('aria-label', 'Ambiente de demonstração');
            Object.assign(banner.style, {
                padding: '8px 20px', color: 'var(--text-main)', background: 'var(--bg-card)',
                borderBottom: '1px solid var(--border-color)', fontSize: '0.8125rem', lineHeight: '1.5', flexShrink: '0'
            });
            main.parentNode.insertBefore(banner, main);
        }
        banner.textContent = message;
    }

    async function initialize(root) {
        const capabilities = root?.RadarApplicationServices?.data?.repository?.capabilities?.() || {};
        if (!isAllowed(root?.RADAR_PDDE_CONFIG, capabilities)) return { applied: false, reason: 'not-local-preview' };
        if (pending.has(root)) return pending.get(root);
        const operation = (async () => {
            if (root.RadarDataContext?.ready !== true
                || typeof root.captureRadarMemoryState !== 'function'
                || typeof root.applyRadarMemoryState !== 'function'
                || typeof root.persist !== 'function') {
                throw new Error('A demonstração requer o gateway local pronto.');
            }
            const storage = root.localStorage;
            if (storage.getItem(STORAGE_KEY) === VERSION) {
                showBanner(root);
                return { applied: false, reason: 'preserved' };
            }
            const before = root.captureRadarMemoryState();
            // Se o marcador não pôde ser gravado depois do seed, preservar a experiência já existente.
            if (before.schools?.length && before.schools.every(school => String(school.id).startsWith('demo-escola-'))) {
                storage.setItem(STORAGE_KEY, VERSION);
                showBanner(root);
                return { applied: false, reason: 'preserved' };
            }
            const state = createDemoState(root.RadarPendencias, root.RadarFluxoOperacional, before.dataVersion);
            root.applyRadarMemoryState(state);
            try {
                const result = await root.persist();
                if (result?.ok !== true) throw new Error('Não foi possível preparar os dados fictícios neste navegador.');
            } catch (error) {
                root.applyRadarMemoryState(before);
                throw error;
            }
            storage.setItem(STORAGE_KEY, VERSION);
            root.RadarCompetenceContext?.select?.(COMPETENCE, { source: 'human-ux-preview-demo' });
            showBanner(root);
            return { applied: true, version: VERSION, schools: state.schools.length };
        })();
        pending.set(root, operation);
        try {
            return await operation;
        } finally {
            pending.delete(root);
        }
    }

    return Object.freeze({ VERSION, STORAGE_KEY, COMPETENCE, isAllowed, createDemoState, initialize });
}));
