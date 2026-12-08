(function exposeSchoolWorkbenchModel(root, factory) {
    'use strict';
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.RadarSchoolWorkbenchModel = Object.freeze(api);
}(typeof window !== 'undefined' ? window : globalThis, function createSchoolWorkbenchModel() {
    'use strict';

    const MAX_SCHOOLS = 4;
    const MAX_PRESETS = 6;
    const FILTER_KEYS = Object.freeze(['controlador', 'programa', 'situacao', 'pendencias', 'inventario', 'ra']);
    const DOCUMENTS = Object.freeze([
        ['extCC', 'Extrato da conta corrente'], ['extINV', 'Extrato de investimento'],
        ['notaFiscal', 'Documentos fiscais'], ['consAssessoria', 'Consulta à Assessoria'],
        ['declBBAgil', 'Declaração BB Ágil'], ['encampInventario', 'Encaminhamento para inventariação']
    ]);
    const text = value => value == null ? '' : String(value).trim();
    const list = value => Array.isArray(value) ? value : [];
    const validCompetence = value => /^\d{4}-(0[1-9]|1[0-2])$/.test(text(value));

    function comparisonEnabled(capabilities = {}) {
        return capabilities.viewTechnicalAnalysis === true && capabilities.operatePendencies === true;
    }

    function selectedIds(values, availableSchools) {
        const allowed = new Set(list(availableSchools).map(school => text(school.id)));
        return [...new Set(list(values).map(text))].filter(id => allowed.has(id)).slice(0, MAX_SCHOOLS);
    }

    function contextOf(record = {}) {
        const match = /^(\d{4}-(?:0[1-9]|1[0-2]))_(.+)$/.exec(text(record.compKey || record.source_context_key));
        return {
            competence: text(record.competenciaOrigem || record.competencia || record.competence_id || match?.[1]),
            programId: text(record.programaId || record.program_id || match?.[2]),
            schoolId: text(record.escolaId || record.school_id)
        };
    }

    // Valores persistidos usam reais decimais. Somar centavos evita acumular
    // arredondamento binário; campo ausente/inválido nunca vira zero conhecido.
    function cents(value) {
        if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
        const normalized = text(value);
        if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
        const [integer, decimal = ''] = normalized.split('.');
        const result = Number(integer) * 100 + Number(decimal.padEnd(2, '0'));
        return Number.isSafeInteger(result) ? result : null;
    }

    function summarizeExpenses(records, ready) {
        if (!ready || !Array.isArray(records)) return { known: false, count: null, cents: null, missingAmounts: null };
        let total = 0;
        let missing = 0;
        records.forEach(record => {
            const amount = cents(record.valor ?? record.amount);
            if (amount === null || !Number.isSafeInteger(total + amount)) missing += 1;
            else total += amount;
        });
        return { known: true, count: records.length, cents: total, missingAmounts: missing };
    }

    function buildComparison(input = {}) {
        const competence = text(input.competence);
        if (!comparisonEnabled(input.capabilities)) {
            return { competence, ready: false, available: false, programId: '', programs: [], schools: [] };
        }
        const ready = input.ready === true && validCompetence(competence);
        const ids = selectedIds(input.selectedSchoolIds, input.schools);
        const schoolById = new Map(list(input.schools).map(school => [text(school.id), school]));
        const schoolIds = new Set(ids);
        const programIds = new Set(ids.flatMap(id => list(schoolById.get(id).programasIds).map(text)));
        const programs = list(input.programs).filter(program => programIds.has(text(program.id)))
            .map(program => ({ id: text(program.id), name: text(program.name || program.nome || program.id) }));
        const programId = programs.some(program => program.id === text(input.programId)) ? text(input.programId) : '';
        const projectionById = new Map(list(input.projection?.schools).map(school => [text(school.schoolId), school]));
        const pendenciesKnown = ready && Array.isArray(input.pendencies);
        const invoicesKnown = ready && Array.isArray(input.invoices);
        const verificationsKnown = ready && Boolean(input.verifications) && typeof input.verifications === 'object';
        const inScope = record => {
            const context = contextOf(record);
            return schoolIds.has(context.schoolId) && context.competence === competence
                && (!programId || context.programId === programId);
        };
        const pendencies = list(input.pendencies).filter(inScope);
        const invoices = list(input.invoices).filter(inScope);
        const schools = ids.map(id => {
            const school = schoolById.get(id);
            const projection = projectionById.get(id);
            const linkedPrograms = list(school.programasIds).map(text);
            const linked = !programId || linkedPrograms.includes(programId);
            const schoolPendencies = pendencies.filter(record => contextOf(record).schoolId === id);
            const schoolInvoices = invoices.filter(record => contextOf(record).schoolId === id);
            const verification = programId ? input.verifications?.[id]?.[`${competence}_${programId}`] : null;
            const programProjection = programId ? list(projection?.programs).find(program => text(program.programId) === programId) : projection;
            const contexts = linkedPrograms.filter(pid => !programId || pid === programId)
                .filter(pid => input.verifications?.[id]?.[`${competence}_${pid}`]);
            const documents = DOCUMENTS.map(([key, label]) => {
                const bonuses = verification?.bonificacao || verification?.bonification || {};
                const analyses = verification?.analise || verification?.analysis || {};
                const effective = verification && typeof input.getDocumentState === 'function'
                    ? input.getDocumentState(verification, programId, key) : null;
                const relevantPendencies = schoolPendencies.filter(record => text(record.documentoKey || record.document_key) === key);
                let analysis = text(effective?.analysis ?? analyses[key]);
                if (key === 'notaFiscal' && invoicesKnown && typeof input.deriveInvoiceAnalysis === 'function'
                    && (schoolInvoices.length || analysis)) {
                    analysis = input.deriveInvoiceAnalysis(schoolInvoices, analysis || 'Não analisado');
                }
                return {
                    key, label, known: verificationsKnown && linked, hasContext: Boolean(verification),
                    delivery: text(effective?.bonification ?? bonuses[key]), analysis,
                    open: pendenciesKnown ? relevantPendencies.filter(record => record.status === 'Aberta').length : null,
                    awaiting: pendenciesKnown ? relevantPendencies.filter(record => record.status === 'Aguardando reanálise').length : null
                };
            });
            return {
                id, name: text(school.denominação || school.denominacao || school.name || id),
                designation: text(school.designação || school.designacao), linked,
                controller: text(projection?.controllerName) || 'Responsável não informado',
                bonification: ready && linked ? text(programProjection?.bonificationStatus) : '',
                analysis: ready && linked ? text(programProjection?.technicalStatus) : '',
                open: pendenciesKnown && linked ? schoolPendencies.filter(record => record.status === 'Aberta').length : null,
                awaiting: pendenciesKnown && linked ? schoolPendencies.filter(record => record.status === 'Aguardando reanálise').length : null,
                expenses: summarizeExpenses(linked ? schoolInvoices : null, invoicesKnown && linked),
                existingContexts: verificationsKnown && linked ? contexts.length : null,
                expectedContexts: linkedPrograms.filter(pid => !programId || pid === programId).length,
                nextAction: !programId && ready ? projection?.nextAction || null : null,
                documents, contextKey: verification ? `${competence}_${programId}` : null
            };
        });
        return { competence, ready, available: true, programId, programs, schools };
    }

    function normalizeSelection(selection = {}) {
        const filters = {};
        for (const key of FILTER_KEYS) {
            const value = selection.filters?.[key];
            if (typeof value === 'string' && value.length <= 120) filters[key] = value;
        }
        return {
            query: typeof selection.query === 'string' ? selection.query.slice(0, 160) : '',
            filters,
            documentaryFilter: typeof selection.documentaryFilter === 'string'
                ? selection.documentaryFilter.slice(0, 80) : 'all'
        };
    }

    function normalizePreset(preset = {}) {
        const id = text(preset.id).slice(0, 100);
        const name = text(preset.name).replace(/\s+/g, ' ').slice(0, 60);
        if (!id || !name || !validCompetence(preset.competence)) return null;
        // Whitelist deliberada: nunca persistir escolas, análises, seleções ou valores.
        return { id, name, competence: text(preset.competence), selection: normalizeSelection(preset.selection) };
    }

    function readPresets(raw) {
        try {
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            if (parsed?.version !== 1 || !Array.isArray(parsed.items)) return [];
            const seen = new Set();
            return parsed.items.map(normalizePreset).filter(preset => {
                if (!preset || seen.has(preset.id)) return false;
                seen.add(preset.id);
                return true;
            }).slice(0, MAX_PRESETS);
        } catch (_invalidPreference) { return []; }
    }

    function serializePresets(items) {
        return JSON.stringify({ version: 1, items: readPresets({ version: 1, items }) });
    }

    return { MAX_SCHOOLS, MAX_PRESETS, DOCUMENTS, comparisonEnabled, selectedIds, contextOf, cents, summarizeExpenses,
        buildComparison, normalizeSelection, normalizePreset, readPresets, serializePresets };
}));
