(function installRadarDataService(root, factory) {
    'use strict';

    const contract = typeof module !== 'undefined' && module.exports
        ? require('../data/repository-contract.js')
        : root.RadarRepositoryContract;
    const errorMapper = typeof module !== 'undefined' && module.exports
        ? require('./error-mapper.js')
        : root.RadarErrorMapper;
    const unitOfWorkApi = typeof module !== 'undefined' && module.exports
        ? require('./unit-of-work.js')
        : root.RadarUnitOfWork;
    const jsonContracts = typeof module !== 'undefined' && module.exports
        ? require('../domain/json-contracts.js')
        : root.RadarJsonContracts;
    const api = factory(contract, errorMapper, unitOfWorkApi, jsonContracts);

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }

    if (root) {
        root.RadarDataService = Object.freeze(api);
    }
}(typeof window !== 'undefined' ? window : globalThis, function createRadarDataServiceApi(
    contract,
    errorMapper,
    unitOfWorkApi,
    jsonContracts
) {
    'use strict';

    if (!contract || !errorMapper || !unitOfWorkApi || !jsonContracts) {
        throw new Error('Contrato, mapeador de erros, unidade de trabalho e contratos JSON são obrigatórios.');
    }

    const {
        RepositoryError,
        assertKnownEntity,
        assertRepositoryContract,
        assertLocalPersistenceFallback,
        cloneValue,
        createSnapshotEnvelope,
        isSnapshotEmpty,
        ENTITY_LIFECYCLE,
        REMOTE_BOOTSTRAP_ENTITIES,
        REMOTE_CONTEXT_ENTITIES
    } = contract;
    const { toRepositoryError } = errorMapper;
    const { UnitOfWork } = unitOfWorkApi;
    const { assertCanonicalRecords } = jsonContracts;
    const GENERATED_INSERT_FIELDS = Object.freeze(['row_version', 'created_at', 'updated_at']);
    const VOLATILE_COMPARISON_FIELDS = Object.freeze(['row_version', 'created_at', 'updated_at']);
    const COMPETENCE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
    const REMOTE_REFRESH_EXEMPT_ENTITIES = Object.freeze(
        Object.entries(ENTITY_LIFECYCLE)
            .filter(([, policy]) => policy.growth === 'append-only')
            .map(([entity]) => entity)
    );
    const SCHOOL_SCOPED_WRITE_ENTITIES = Object.freeze([
        'verifications',
        'registeredInvoices',
        'pendencies',
        'pendencyAttempts',
        'assets'
    ]);
    const SCHOOL_SCOPED_WRITE_ENTITY_SET = new Set(SCHOOL_SCOPED_WRITE_ENTITIES);
    const DIRECT_SCHOOL_COVERAGE_ENTITIES = Object.freeze([
        'verifications',
        'assets',
        'registeredInvoices'
    ]);
    const DIRECT_SCHOOL_COVERAGE_ENTITY_SET = new Set(DIRECT_SCHOOL_COVERAGE_ENTITIES);

    function isSchoolScopedOperationalWrite(changedEntities) {
        const list = Array.isArray(changedEntities) ? changedEntities : [];
        let hasOperational = false;
        for (const entity of list) {
            if (SCHOOL_SCOPED_WRITE_ENTITY_SET.has(entity)) {
                hasOperational = true;
                continue;
            }
            if (REMOTE_REFRESH_EXEMPT_ENTITIES.includes(entity)) continue;
            return false;
        }
        return hasOperational;
    }

    function assertSnapshotJson(snapshot, operation) {
        for (const [entity, records] of Object.entries(snapshot?.entities || {})) {
            assertCanonicalRecords(entity, records, { operation });
        }
        return snapshot;
    }

    function normalizedRecords(records) {
        return Array.isArray(records) ? records : [];
    }

    function recordId(record) {
        const id = record?.id;
        return id === undefined || id === null || id === '' ? null : String(id);
    }

    function comparableRecord(record) {
        const value = cloneValue(record || {});
        VOLATILE_COMPARISON_FIELDS.forEach(field => delete value[field]);
        return value;
    }

    function stableValue(value) {
        if (Array.isArray(value)) return value.map(stableValue);
        if (!value || typeof value !== 'object') return value;
        return Object.keys(value).sort().reduce((result, key) => {
            result[key] = stableValue(value[key]);
            return result;
        }, {});
    }

    function recordsDiffer(left, right) {
        return JSON.stringify(stableValue(comparableRecord(left)))
            !== JSON.stringify(stableValue(comparableRecord(right)));
    }

    function diffRecords(beforeRecords, afterRecords) {
        const before = normalizedRecords(beforeRecords);
        const after = normalizedRecords(afterRecords);
        const beforeById = new Map();
        const afterById = new Map();

        before.forEach(record => {
            const id = recordId(record);
            if (id) beforeById.set(id, record);
        });
        after.forEach(record => {
            const id = recordId(record);
            if (id) afterById.set(id, record);
        });

        const added = [];
        const updated = [];
        const removed = [];

        after.forEach(record => {
            const id = recordId(record);
            if (!id || !beforeById.has(id)) {
                added.push(record);
                return;
            }
            if (recordsDiffer(beforeById.get(id), record)) updated.push(record);
        });

        before.forEach(record => {
            const id = recordId(record);
            if (id && !afterById.has(id)) removed.push(record);
        });

        return { added, updated, removed };
    }

    function prepareInsertRecord(record) {
        const value = cloneValue(record || {});
        GENERATED_INSERT_FIELDS.forEach(field => {
            const empty = value[field] === null || value[field] === undefined || value[field] === '';
            const invalidVersion = field === 'row_version'
                && (!Number.isInteger(value[field]) || value[field] <= 0);
            if (empty || invalidVersion) delete value[field];
        });
        return value;
    }

    async function persistInsert(repository, entity, records) {
        const prepared = normalizedRecords(records).map(prepareInsertRecord);
        if (prepared.length === 0) return;
        if (typeof repository.insertOnly === 'function') {
            await repository.insertOnly(entity, prepared);
            return;
        }
        await repository.save(entity, prepared);
    }

    async function persistRemoteEntity(repository, entity, beforeRecords, afterRecords) {
        const changes = diffRecords(beforeRecords, afterRecords);

        if (entity === 'administrativeLogs') {
            await persistInsert(repository, entity, changes.added);
            return changes;
        }

        await persistInsert(repository, entity, changes.added);
        if (changes.updated.length > 0) {
            await repository.save(entity, changes.updated);
        }
        for (const record of changes.removed) {
            const id = recordId(record);
            if (id) await repository.remove(entity, id);
        }
        return changes;
    }

    const PERSISTED_RESULT_ENTITY_MAP = Object.freeze({
        app_config: 'appConfig',
        program: 'programs',
        controller: 'controllers',
        inventory_member: 'inventoryTeamMembers',
        school: 'schools',
        school_program: 'schoolPrograms',
        verification: 'verifications',
        pendency: 'pendencies',
        attempt: 'pendencyAttempts',
        contact: 'pendencyContacts',
        asset: 'assets',
        invoice: 'registeredInvoices',
        registered_invoice: 'registeredInvoices',
        administrative_log: 'administrativeLogs',
        log: 'administrativeLogs',
        competences: 'competences'
    });

    function entityForPersistedResult(key, value) {
        if (key === 'schools') return 'schools';
        if (key === 'school_programs') return 'schoolPrograms';
        if (key === 'programs') {
            const first = Array.isArray(value) ? value[0] : value;
            return first?.school_id && first?.program_id ? 'schoolPrograms' : 'programs';
        }
        return PERSISTED_RESULT_ENTITY_MAP[key] || null;
    }

    function mergeRecordsById(currentRecords, nextRecords) {
        const current = normalizedRecords(currentRecords).map(cloneValue);
        const byId = new Map(current.map((record, index) => [recordId(record) || `#${index}`, record]));
        normalizedRecords(nextRecords).forEach((record, index) => {
            const id = recordId(record);
            if (id) byId.set(id, cloneValue(record));
            else byId.set(`new#${index}`, cloneValue(record));
        });
        return [...byId.values()];
    }

    function mergePersistedResult(snapshot, persisted) {
        const next = cloneValue(snapshot);
        const appliedEntities = new Set();
        if (!persisted || typeof persisted !== 'object' || Array.isArray(persisted)) {
            return { snapshot: next, appliedEntities: [] };
        }
        Object.entries(persisted).forEach(([key, value]) => {
            const entity = entityForPersistedResult(key, value);
            if (!entity || value == null) return;
            const records = Array.isArray(value) ? value : [value];
            if (records.length === 0 || records.some(record => !record || typeof record !== 'object')) return;
            next.entities[entity] = mergeRecordsById(next.entities[entity], records);
            appliedEntities.add(entity);
        });
        assertSnapshotJson(next, 'mergePersistedResult');
        return { snapshot: next, appliedEntities: [...appliedEntities] };
    }

    function normalizedCompetence(value) {
        const key = String(value || '').trim();
        return COMPETENCE_PATTERN.test(key) ? key : '';
    }

    function resolveOperationalCompetence(snapshot, requested) {
        const explicit = normalizedCompetence(requested);
        const available = new Set(
            normalizedRecords(snapshot?.entities?.competences)
                .map(record => normalizedCompetence(record?.id))
                .filter(Boolean)
        );
        if (explicit && (available.size === 0 || available.has(explicit))) return explicit;

        const now = new Date();
        now.setMonth(now.getMonth() - 1);
        const calendar = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        if (available.has(calendar)) return calendar;

        const closing = normalizedCompetence(snapshot?.entities?.appConfig?.[0]?.closing_competence);
        if (closing && available.has(closing)) return closing;

        return [...available].sort().at(-1) || '';
    }

    function operationalSnapshot(context, options = {}) {
        const entities = {};
        REMOTE_CONTEXT_ENTITIES.forEach(entity => {
            entities[entity] = cloneValue(context?.entities?.[entity] || []);
        });
        return createSnapshotEnvelope(entities, {
            version: options.version || '1',
            importId: options.importId || `operational-context-${Date.now()}`,
            exportedAt: options.exportedAt || new Date().toISOString()
        });
    }

    function mergeOperationalContext(structuralSnapshot, context) {
        const next = cloneValue(structuralSnapshot);
        REMOTE_CONTEXT_ENTITIES.forEach(entity => {
            next.entities[entity] = cloneValue(context?.entities?.[entity] || []);
        });
        return assertSnapshotJson(next, 'mergeOperationalContext');
    }

    function normalizedHistoryStatuses(values = []) {
        return [...new Set((Array.isArray(values) ? values : [])
            .map(value => String(value || '').trim())
            .filter(Boolean))].sort();
    }

    function emptySchoolCoverage() {
        return Object.fromEntries(REMOTE_CONTEXT_ENTITIES.map(entity => [entity, []]));
    }

    function schoolCoverageForSnapshot(snapshotValue, schoolId) {
        const id = String(schoolId || '').trim();
        const source = snapshotValue?.entities || {};
        const directIds = entity => normalizedRecords(source[entity])
            .filter(record => String(record?.school_id || '').trim() === id)
            .map(recordId)
            .filter(Boolean);
        const pendencyIds = new Set(directIds('pendencies'));
        return {
            verifications: directIds('verifications'),
            pendencies: [...pendencyIds],
            pendencyAttempts: normalizedRecords(source.pendencyAttempts)
                .filter(record => pendencyIds.has(String(record?.pendency_id || '')))
                .map(recordId).filter(Boolean),
            pendencyContacts: normalizedRecords(source.pendencyContacts)
                .filter(record => pendencyIds.has(String(record?.pendency_id || '')))
                .map(recordId).filter(Boolean),
            assets: directIds('assets'),
            registeredInvoices: directIds('registeredInvoices')
        };
    }

    function createOperationalCoverage(snapshotValue, competenceId, historyStatuses = []) {
        const source = snapshotValue?.entities || {};
        const bySchool = {};
        const ensureSchool = rawSchoolId => {
            const schoolId = String(rawSchoolId || '').trim();
            if (!schoolId) return null;
            if (!bySchool[schoolId]) bySchool[schoolId] = emptySchoolCoverage();
            return bySchool[schoolId];
        };

        const pendencySchoolsById = new Map();
        const seenPendencyBySchool = new Map();
        normalizedRecords(source.pendencies).forEach(record => {
            const schoolId = String(record?.school_id || '').trim();
            const entry = ensureSchool(schoolId);
            if (!entry) return;
            const id = recordId(record);
            if (!id) return;
            let seen = seenPendencyBySchool.get(schoolId);
            if (!seen) {
                seen = new Set();
                seenPendencyBySchool.set(schoolId, seen);
            }
            if (!seen.has(id)) {
                seen.add(id);
                entry.pendencies.push(id);
            }
            let schools = pendencySchoolsById.get(id);
            if (!schools) {
                schools = new Set();
                pendencySchoolsById.set(id, schools);
            }
            schools.add(schoolId);
        });

        DIRECT_SCHOOL_COVERAGE_ENTITIES.forEach(entity => {
            normalizedRecords(source[entity]).forEach(record => {
                const entry = ensureSchool(record?.school_id);
                if (!entry) return;
                const id = recordId(record);
                if (id) entry[entity].push(id);
            });
        });

        normalizedRecords(source.pendencyAttempts).forEach(record => {
            const id = recordId(record);
            if (!id) return;
            const schools = pendencySchoolsById.get(String(record?.pendency_id || ''));
            if (!schools) return;
            schools.forEach(schoolId => {
                bySchool[schoolId].pendencyAttempts.push(id);
            });
        });

        normalizedRecords(source.pendencyContacts).forEach(record => {
            ensureSchool(record?.school_id);
            const id = recordId(record);
            if (!id) return;
            const schools = pendencySchoolsById.get(String(record?.pendency_id || ''));
            if (!schools) return;
            schools.forEach(schoolId => {
                bySchool[schoolId].pendencyContacts.push(id);
            });
        });

        return {
            competenceId: String(competenceId || ''),
            historyStatuses: normalizedHistoryStatuses(historyStatuses),
            bySchool
        };
    }

    function patchDirectEntitiesInOperationalCoverage(coverage, snapshotValue, entities = []) {
        if (!coverage || typeof coverage !== 'object' || !coverage.bySchool) return null;
        const targetEntities = [...new Set(entities)];
        if (targetEntities.length === 0) return null;
        if (!targetEntities.every(entity => (
            DIRECT_SCHOOL_COVERAGE_ENTITY_SET.has(entity)
            && Array.isArray(snapshotValue?.entities?.[entity])
        ))) {
            return null;
        }
        const bySchool = {};
        Object.entries(coverage.bySchool).forEach(([schoolId, slice]) => {
            bySchool[schoolId] = {
                verifications: [...(slice?.verifications || [])],
                pendencies: [...(slice?.pendencies || [])],
                pendencyAttempts: [...(slice?.pendencyAttempts || [])],
                pendencyContacts: [...(slice?.pendencyContacts || [])],
                assets: [...(slice?.assets || [])],
                registeredInvoices: [...(slice?.registeredInvoices || [])]
            };
            targetEntities.forEach(entity => {
                bySchool[schoolId][entity] = [];
            });
        });
        targetEntities.forEach(entity => {
            normalizedRecords(snapshotValue.entities[entity]).forEach(record => {
                const schoolId = String(record?.school_id || '').trim();
                if (!schoolId) return;
                if (!bySchool[schoolId]) bySchool[schoolId] = emptySchoolCoverage();
                const id = recordId(record);
                if (id) bySchool[schoolId][entity].push(id);
            });
        });
        return {
            competenceId: coverage.competenceId,
            historyStatuses: [...coverage.historyStatuses],
            bySchool
        };
    }

    function coverageMatches(baseline, competenceId, historyStatuses = []) {
        return Boolean(baseline)
            && baseline.competenceId === String(competenceId || '')
            && JSON.stringify(baseline.historyStatuses)
                === JSON.stringify(normalizedHistoryStatuses(historyStatuses));
    }

    function replaceSchoolOperationalSlice(currentSnapshot, envelope, previousCoverage) {
        const next = cloneValue(currentSnapshot);
        REMOTE_CONTEXT_ENTITIES.forEach(entity => {
            const removeIds = new Set(previousCoverage?.[entity] || []);
            const incoming = normalizedRecords(envelope?.entities?.[entity]).map(cloneValue);
            const incomingIds = new Set(incoming.map(recordId).filter(Boolean));
            const kept = normalizedRecords(next.entities?.[entity]).filter(record => {
                const id = recordId(record);
                return !id || (!removeIds.has(id) && !incomingIds.has(id));
            });
            next.entities[entity] = [...kept, ...incoming];
        });
        return assertSnapshotJson(next, 'replaceSchoolOperationalSlice');
    }

    class DataService {
        constructor(options = {}) {
            this.repository = assertRepositoryContract(options.repository);
            this.statePort = options.statePort;
            if (!this.statePort
                || typeof this.statePort.exportCanonical !== 'function'
                || typeof this.statePort.applyCanonical !== 'function') {
                throw new RepositoryError(
                    'INVALID_STATE_PORT',
                    'Uma porta de estado válida é obrigatória para o serviço de dados.',
                    { operation: 'construct' }
                );
            }
            this.unitOfWork = options.unitOfWork || new UnitOfWork({ statePort: this.statePort });
            this.remoteWriteTail = Promise.resolve();
            // Compatibilidade com testes e integrações que aguardam a fila de gravações.
            // Leituras operacionais não entram mais nesta fila.
            this.remoteExecutionTail = this.remoteWriteTail;
            this.currentHistoricalStatuses = [];
            this.operationalContextSequence = 0;
            this.operationalContextAbortController = null;
            this.currentOperationalCompetence = '';
            this.schoolOperationalContextSequence = 0;
            this.schoolOperationalContextAbortController = null;
            this.schoolOperationalCoverage = null;
            this.schoolOperationalCoverageMeta = null;
            this.pendingSchoolOperationalCoverage = null;
            this.schoolOperationalCoverageGeneration = 0;
        }

        async bootstrap(options = {}) {
            const capabilities = this.repository.capabilities();
            if (capabilities.remote === true) {
                this.invalidateSchoolOperationalCoverage();
                this.abortOperationalContextRead();
                this.operationalContextSequence += 1;
            }
            const requestedEntities = Array.isArray(options.entities)
                ? options.entities
                : (capabilities.remote === true ? REMOTE_BOOTSTRAP_ENTITIES : null);
            const requestedCompetence = normalizedCompetence(options.competenceId);
            const canPrefetchOperationalContext = capabilities.remote === true
                && !Array.isArray(options.entities)
                && Boolean(requestedCompetence)
                && typeof this.repository.queryOperationalContext === 'function';
            const prefetchedContext = canPrefetchOperationalContext
                ? this.repository.queryOperationalContext({ competenceId: requestedCompetence }).then(
                    value => ({ ok: true, value }),
                    error => ({ ok: false, error })
                )
                : null;
            const current = await this.repository.exportSnapshot({
                includeEmpty: true,
                ...(requestedEntities ? { entities: requestedEntities } : {})
            });
            assertSnapshotJson(current, 'bootstrap');
            const empty = isSnapshotEmpty(current);

            if (empty && capabilities.remote === true) {
                return {
                    importedLegacy: false,
                    empty: true,
                    snapshot: cloneValue(current),
                    operationalCompetence: ''
                };
            }

            if (empty && capabilities.canImportLegacy === true) {
                const legacySnapshot = await this.statePort.exportCanonical({
                    version: current.version || '1',
                    importId: `legacy-bootstrap-${Date.now()}`,
                    exportedAt: new Date().toISOString()
                });
                await this.repository.restoreSnapshot(legacySnapshot);
                await this.statePort.applyCanonical(legacySnapshot);
                return {
                    importedLegacy: true,
                    empty: false,
                    snapshot: cloneValue(legacySnapshot),
                    operationalCompetence: ''
                };
            }

            let hydrated = current;
            let operationalCompetence = '';
            if (!empty
                && capabilities.remote === true
                && !Array.isArray(options.entities)
                && typeof this.repository.queryOperationalContext === 'function') {
                operationalCompetence = resolveOperationalCompetence(current, options.competenceId);
                if (operationalCompetence) {
                    let context;
                    if (prefetchedContext && operationalCompetence === requestedCompetence) {
                        const prefetched = await prefetchedContext;
                        if (!prefetched.ok) throw prefetched.error;
                        context = prefetched.value;
                    } else {
                        context = await this.repository.queryOperationalContext({
                            competenceId: operationalCompetence
                        });
                    }
                    hydrated = mergeOperationalContext(current, context);
                    this.currentOperationalCompetence = operationalCompetence;
                }
            }

            if (!empty) {
                if (capabilities.remote === true) {
                    await this.statePort.applyCanonical(hydrated, {
                        persistStorage: false,
                        source: 'remote-bootstrap'
                    });
                    if (operationalCompetence) {
                        this.establishSchoolOperationalCoverage(hydrated, operationalCompetence, []);
                    }
                } else {
                    await this.statePort.applyCanonical(hydrated);
                }
            }
            return {
                importedLegacy: false,
                empty,
                snapshot: cloneValue(hydrated),
                operationalCompetence
            };
        }

        async readSchoolContacts(schoolId) {
            if (this.repository.capabilities().remote !== true
                || typeof this.repository.querySchoolContacts !== 'function') {
                throw new RepositoryError('MISSING_REMOTE_CAPABILITY',
                    'O histórico de contatos exige consulta contextual à escola.', { operation: 'readSchoolContacts' });
            }
            return cloneValue(await this.repository.querySchoolContacts(schoolId));
        }

        abortOperationalContextRead() {
            const controller = this.operationalContextAbortController;
            if (!controller) return false;
            this.operationalContextAbortController = null;
            if (!controller.signal?.aborted) controller.abort();
            return true;
        }

        abortSchoolOperationalContextRead() {
            const controller = this.schoolOperationalContextAbortController;
            if (!controller) return false;
            this.schoolOperationalContextAbortController = null;
            if (!controller.signal?.aborted) controller.abort();
            return true;
        }

        invalidateSchoolOperationalCoverage(options = {}) {
            this.abortSchoolOperationalContextRead();
            this.schoolOperationalContextSequence += 1;
            if (options.preserveMeta === true) {
                if (this.schoolOperationalCoverage) {
                    this.pendingSchoolOperationalCoverage = this.schoolOperationalCoverage;
                }
            } else {
                this.schoolOperationalCoverageMeta = null;
                this.pendingSchoolOperationalCoverage = null;
            }
            this.schoolOperationalCoverage = null;
            this.schoolOperationalCoverageGeneration += 1;
        }

        establishSchoolOperationalCoverage(snapshotValue, competenceId, historyStatuses = []) {
            this.schoolOperationalCoverage = createOperationalCoverage(
                snapshotValue, competenceId, historyStatuses
            );
            this.schoolOperationalCoverageMeta = {
                competenceId: String(competenceId || ''),
                historyStatuses: normalizedHistoryStatuses(historyStatuses)
            };
            this.pendingSchoolOperationalCoverage = null;
            this.schoolOperationalCoverageGeneration += 1;
            return this.schoolOperationalCoverageGeneration;
        }

        schoolOperationalCoverageFor(schoolId, competenceId, historyStatuses = []) {
            if (!coverageMatches(this.schoolOperationalCoverage, competenceId, historyStatuses)) return null;
            return cloneValue(
                this.schoolOperationalCoverage.bySchool?.[String(schoolId || '').trim()]
                || emptySchoolCoverage()
            );
        }

        async loadSchoolOperationalContext(schoolId, competenceId, options = {}) {
            const capabilities = this.repository.capabilities();
            const targetSchool = String(schoolId || '').trim();
            const targetCompetence = normalizedCompetence(competenceId);
            const historyStatuses = normalizedHistoryStatuses(options.historyStatuses);
            if (capabilities.remote !== true) {
                throw new RepositoryError('REMOTE_CONTEXT_UNAVAILABLE',
                    'A leitura escolar é exclusiva do modo Supabase.',
                    { operation: 'loadSchoolOperationalContext' });
            }
            if (!targetSchool || !targetCompetence) {
                throw new RepositoryError('INVALID_OPERATIONAL_CONTEXT',
                    'Informe escola e competência válidas para a leitura escolar.',
                    { operation: 'loadSchoolOperationalContext' });
            }
            if (capabilities.schoolOperationalContext !== true
                || typeof this.repository.querySchoolOperationalContext !== 'function') {
                throw new RepositoryError('MISSING_REMOTE_CAPABILITY',
                    'O repositório remoto não oferece leitura operacional por escola.',
                    { operation: 'loadSchoolOperationalContext' });
            }

            const hasBaselineCoverage = Boolean(
                this.schoolOperationalCoverageFor(targetSchool, targetCompetence, historyStatuses)
            );
            const pendingCoverageMatch = !hasBaselineCoverage
                && coverageMatches(
                    this.schoolOperationalCoverageMeta,
                    targetCompetence,
                    historyStatuses
                );
            if (!hasBaselineCoverage && !pendingCoverageMatch) {
                return {
                    schoolId: targetSchool, competenceId: targetCompetence,
                    stale: false, applied: false,
                    fallback: { kind: 'global', reason: 'MISSING_BASELINE_COVERAGE' }
                };
            }

            this.abortSchoolOperationalContextRead();
            const AbortControllerCtor = typeof AbortController === 'function' ? AbortController : null;
            const controller = AbortControllerCtor ? new AbortControllerCtor() : null;
            this.schoolOperationalContextAbortController = controller;
            const sequence = ++this.schoolOperationalContextSequence;
            const writeBarrier = this.remoteWriteTail;
            const readOptions = controller ? { ...options, signal: controller.signal } : options;
            const run = writeBarrier.then(() => {
                if (sequence !== this.schoolOperationalContextSequence || controller?.signal?.aborted) {
                    return {
                        schoolId: targetSchool,
                        competenceId: targetCompetence,
                        stale: true,
                        aborted: Boolean(controller?.signal?.aborted),
                        applied: false
                    };
                }
                const previousCoverage = this.schoolOperationalCoverageFor(
                    targetSchool, targetCompetence, historyStatuses
                );
                if (!previousCoverage) {
                    return {
                        schoolId: targetSchool, competenceId: targetCompetence,
                        stale: false, applied: false,
                        fallback: { kind: 'global', reason: 'MISSING_BASELINE_COVERAGE' }
                    };
                }
                const coverageGeneration = this.schoolOperationalCoverageGeneration;
                return this.readSchoolOperationalContext(
                    targetSchool, targetCompetence, historyStatuses, previousCoverage,
                    readOptions, sequence, coverageGeneration
                );
            });
            return run.finally(() => {
                if (this.schoolOperationalContextAbortController === controller) {
                    this.schoolOperationalContextAbortController = null;
                }
            });
        }

        async readSchoolOperationalContext(
            schoolId, competenceId, historyStatuses, previousCoverage, options, sequence, coverageGeneration
        ) {
            const canApply = () => sequence === this.schoolOperationalContextSequence
                && coverageGeneration === this.schoolOperationalCoverageGeneration
                && !options.signal?.aborted
                && this.currentOperationalCompetence === competenceId
                && JSON.stringify(normalizedHistoryStatuses(this.currentHistoricalStatuses))
                    === JSON.stringify(historyStatuses)
                && (typeof options.shouldApply !== 'function' || options.shouldApply());
            if (!canApply()) {
                return { schoolId, competenceId, stale: true, applied: false };
            }

            let envelope;
            try {
                envelope = await this.repository.querySchoolOperationalContext({
                    schoolId, competenceId, historyStatuses,
                    ...(options.signal ? { signal: options.signal } : {})
                });
            } catch (error) {
                if (options.signal?.aborted) {
                    return { schoolId, competenceId, stale: true, aborted: true, applied: false };
                }
                throw error;
            }
            if (!canApply()) {
                return { schoolId, competenceId, stale: true, applied: false };
            }
            if (envelope?.coverage?.complete !== true || envelope?.fallback) {
                return {
                    schoolId, competenceId, stale: false, applied: false,
                    fallback: cloneValue(envelope?.fallback || { kind: 'global', reason: 'INCOMPLETE_COVERAGE' })
                };
            }

            const previousContactIds = new Set(previousCoverage.pendencyContacts || []);
            const incomingContactIds = new Set(
                normalizedRecords(envelope.entities?.pendencyContacts).map(recordId).filter(Boolean)
            );
            const contactAuthorityNeeded = [...previousContactIds].some(id => !incomingContactIds.has(id));
            let authoritativeSchoolContacts = null;
            if (contactAuthorityNeeded) {
                if (typeof this.repository.querySchoolContacts !== 'function') {
                    return {
                        schoolId, competenceId, stale: false, applied: false,
                        fallback: { kind: 'global', reason: 'SCHOOL_CONTACT_AUTHORITY_UNAVAILABLE' }
                    };
                }
                authoritativeSchoolContacts = await this.repository.querySchoolContacts(schoolId);
                if (!canApply()) {
                    return { schoolId, competenceId, stale: true, applied: false };
                }
                if (!Array.isArray(authoritativeSchoolContacts)) {
                    throw new RepositoryError(
                        'INVALID_SCHOOL_CONTACT_CONTEXT',
                        'A autoridade de contatos da escola deve retornar uma coleção.',
                        { operation: 'loadSchoolOperationalContext' }
                    );
                }
                const contactIds = new Set();
                for (const contact of authoritativeSchoolContacts) {
                    const id = recordId(contact);
                    if (!id || contactIds.has(id)
                        || String(contact?.school_id || '').trim() !== schoolId) {
                        throw new RepositoryError(
                            'INVALID_SCHOOL_CONTACT_CONTEXT',
                            'A autoridade de contatos retornou identidade inválida ou outra escola.',
                            { operation: 'loadSchoolOperationalContext' }
                        );
                    }
                    contactIds.add(id);
                }
                authoritativeSchoolContacts = cloneValue(authoritativeSchoolContacts);
            }

            const current = typeof this.statePort.exportCanonicalEntities === 'function'
                ? await this.statePort.exportCanonicalEntities(REMOTE_CONTEXT_ENTITIES, {
                    version: '1', importId: 'school-context-' + Date.now(),
                    exportedAt: new Date().toISOString()
                })
                : await this.statePort.exportCanonical();
            if (!canApply()) {
                return { schoolId, competenceId, stale: true, applied: false };
            }
            let next = replaceSchoolOperationalSlice(current, envelope, previousCoverage);
            if (authoritativeSchoolContacts) {
                const otherSchoolContacts = normalizedRecords(next.entities?.pendencyContacts)
                    .filter(contact => String(contact?.school_id || '').trim() !== schoolId);
                next.entities.pendencyContacts = [
                    ...otherSchoolContacts,
                    ...cloneValue(authoritativeSchoolContacts)
                ];
                next = assertSnapshotJson(next, 'replaceSchoolOperationalContacts');
            }
            await this.applyRemoteState(
                next, REMOTE_CONTEXT_ENTITIES, options.source || 'remote-school-operational-context'
            );
            if (!canApply()) {
                // O estado local já recebeu o recorte da escola; qualquer cobertura
                // capturada ou republicada sem essa fatia fica obsoleta.
                this.pendingSchoolOperationalCoverage = null;
                if (this.schoolOperationalCoverage) {
                    this.schoolOperationalCoverage = null;
                    this.schoolOperationalCoverageMeta = null;
                    this.schoolOperationalCoverageGeneration += 1;
                }
                return { schoolId, competenceId, stale: true, applied: true, snapshot: cloneValue(next) };
            }

            const updatedCoverage = cloneValue(this.schoolOperationalCoverage);
            updatedCoverage.bySchool = { ...(updatedCoverage.bySchool || {}) };
            updatedCoverage.bySchool[schoolId] = schoolCoverageForSnapshot(
                { entities: envelope.entities }, schoolId
            );
            this.schoolOperationalCoverage = updatedCoverage;
            this.schoolOperationalCoverageGeneration += 1;
            return {
                schoolId, competenceId, stale: false, applied: true, snapshot: cloneValue(next)
            };
        }

        async loadOperationalContext(competenceId, options = {}) {
            const capabilities = this.repository.capabilities();
            const target = normalizedCompetence(competenceId);
            if (capabilities.remote !== true) {
                throw new RepositoryError(
                    'REMOTE_CONTEXT_UNAVAILABLE',
                    'A leitura contextual é exclusiva do modo Supabase.',
                    { operation: 'loadOperationalContext' }
                );
            }
            if (!target) {
                throw new RepositoryError(
                    'INVALID_OPERATIONAL_CONTEXT',
                    'Informe uma competência mensal válida.',
                    { operation: 'loadOperationalContext' }
                );
            }
            if (typeof this.repository.queryOperationalContext !== 'function') {
                throw new RepositoryError(
                    'MISSING_REMOTE_CAPABILITY',
                    'O repositório remoto não oferece leitura operacional por competência.',
                    { operation: 'loadOperationalContext' }
                );
            }

            this.invalidateSchoolOperationalCoverage();
            this.abortOperationalContextRead();
            const AbortControllerCtor = typeof AbortController === 'function' ? AbortController : null;
            const controller = AbortControllerCtor ? new AbortControllerCtor() : null;
            this.operationalContextAbortController = controller;
            const sequence = ++this.operationalContextSequence;
            // Leituras aguardam apenas gravações que já estavam pendentes quando foram solicitadas.
            // Uma leitura em andamento nunca entra na fila de escrita e, portanto, não pode atrasar "Salvar".
            const writeBarrier = this.remoteWriteTail;
            const readOptions = controller
                ? { ...options, signal: controller.signal }
                : options;
            const run = writeBarrier.then(() => {
                if (controller?.signal?.aborted) {
                    return { competenceId: target, stale: true, aborted: true };
                }
                return this.readOperationalContext(target, readOptions, sequence);
            });
            return run.finally(() => {
                if (this.operationalContextAbortController === controller) {
                    this.operationalContextAbortController = null;
                }
            });
        }

        async readOperationalContext(target, options, sequence) {
            const canApply = () => sequence === this.operationalContextSequence
                && !options.signal?.aborted
                && (typeof options.shouldApply !== 'function' || options.shouldApply());
            if (!canApply()) {
                return {
                    competenceId: target,
                    stale: true,
                    aborted: Boolean(options.signal?.aborted)
                };
            }
            const historyStatuses = [...new Set(options.historyStatuses || [])];
            let context;
            try {
                context = await this.repository.queryOperationalContext({
                    competenceId: target,
                    ...(historyStatuses.length ? { historyStatuses } : {}),
                    ...(options.signal ? { signal: options.signal } : {})
                });
            } catch (error) {
                if (options.signal?.aborted) {
                    return { competenceId: target, stale: true, aborted: true };
                }
                throw error;
            }
            const snapshot = assertSnapshotJson(
                operationalSnapshot(context, options),
                'loadOperationalContext'
            );
            if (!canApply()) {
                return {
                    competenceId: target,
                    stale: true,
                    aborted: Boolean(options.signal?.aborted),
                    snapshot: cloneValue(snapshot)
                };
            }

            await this.applyRemoteState(
                snapshot,
                REMOTE_CONTEXT_ENTITIES,
                options.source || 'remote-operational-context'
            );
            this.currentOperationalCompetence = target;
            this.currentHistoricalStatuses = normalizedHistoryStatuses(historyStatuses);
            this.establishSchoolOperationalCoverage(
                snapshot, target, this.currentHistoricalStatuses
            );
            return {
                competenceId: target,
                stale: false,
                snapshot: cloneValue(snapshot)
            };
        }

        stageCompatibility(options = {}) {
            const changedEntities = [...new Set(options.changedEntities || [])];
            if (changedEntities.length === 0) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A persistência de compatibilidade exige entidades alteradas.',
                    { operation: 'stageCompatibility' }
                );
            }
            changedEntities.forEach(assertKnownEntity);
            if (typeof this.statePort.captureSync !== 'function'
                || typeof this.statePort.exportCanonicalSync !== 'function'
                || typeof this.statePort.commitCurrent !== 'function'
                || typeof this.statePort.restoreSync !== 'function') {
                throw new RepositoryError(
                    'INVALID_STATE_PORT',
                    'A compatibilidade legada exige uma porta de estado síncrona.',
                    { operation: 'stageCompatibility' }
                );
            }

            const remote = this.repository.capabilities().remote === true;
            const capture = this.statePort.captureSync();
            try {
                const snapshot = this.statePort.exportCanonicalSync({
                    version: options.version || '1',
                    importId: options.importId || `compatibility-${Date.now()}`,
                    exportedAt: options.exportedAt || new Date().toISOString()
                });
                assertSnapshotJson(snapshot, 'stageCompatibility');
                if (!remote) this.statePort.commitCurrent(snapshot);
                return {
                    changedEntities,
                    snapshot: cloneValue(snapshot)
                };
            } catch (error) {
                let rollbackError = null;
                try {
                    this.statePort.restoreSync(capture);
                } catch (restoreError) {
                    rollbackError = restoreError;
                }
                throw toRepositoryError(error, {
                    code: 'TRANSACTION_FAILED',
                    operation: String(options.name || 'persist-compatibility'),
                    message: rollbackError
                        ? 'A gravação local falhou e o estado não pôde ser restaurado integralmente.'
                        : error?.message || 'A gravação local foi desfeita após uma falha.',
                    details: { rollbackCode: rollbackError?.code || null }
                });
            }
        }

        async persistSnapshot(snapshot, changedEntities, options = {}) {
            const entities = [...new Set(changedEntities || [])];
            if (entities.length === 0) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'O snapshot exige ao menos uma entidade para persistência.',
                    { operation: 'persistSnapshot' }
                );
            }
            entities.forEach(assertKnownEntity);
            if (this.repository.capabilities().remote === true) {
                throw new RepositoryError(
                    'REMOTE_SNAPSHOT_PERSISTENCE_FORBIDDEN',
                    'O modo Supabase exige persistência explícita por operação e não aceita snapshots legados.',
                    {
                        operation: String(options.name || 'persistSnapshot'),
                        details: { entities }
                    }
                );
            }
            const beforeRepository = await this.repository.exportSnapshot({ includeEmpty: true });
            try {
                assertSnapshotJson(snapshot, String(options.name || 'persistSnapshot'));
                for (const entity of entities) {
                    await this.repository.save(entity, snapshot.entities?.[entity] || []);
                }
                return { ok: true, snapshot: cloneValue(snapshot) };
            } catch (error) {
                let rollbackError = null;
                try {
                    await this.repository.restoreSnapshot(beforeRepository, { replace: true });
                } catch (restoreError) {
                    rollbackError = restoreError;
                }
                throw toRepositoryError(error, {
                    code: 'TRANSACTION_FAILED',
                    operation: String(options.name || 'persistSnapshot'),
                    message: rollbackError
                        ? 'A persistência canônica falhou e o repositório não pôde ser restaurado.'
                        : 'A persistência canônica foi desfeita após uma falha.',
                    details: { rollbackCode: rollbackError?.code || null }
                });
            }
        }

        async captureRemoteEntities(changedEntities) {
            return this.loadRemoteEntities({ entities: {} }, changedEntities);
        }

        async loadRemoteEntities(snapshot, changedEntities) {
            const refreshed = cloneValue(snapshot);
            const contextual = changedEntities.filter(entity => REMOTE_CONTEXT_ENTITIES.includes(entity));
            const canQueryContext = contextual.length > 0
                && normalizedCompetence(this.currentOperationalCompetence)
                && typeof this.repository.queryOperationalContext === 'function';
            if (canQueryContext) {
                const context = await this.repository.queryOperationalContext({
                    competenceId: this.currentOperationalCompetence,
                    ...(this.currentHistoricalStatuses.length ? { historyStatuses: this.currentHistoricalStatuses } : {})
                });
                contextual.forEach(entity => {
                    refreshed.entities[entity] = cloneValue(context.entities?.[entity] || []);
                });
            }
            const entries = await Promise.all(
                changedEntities.filter(entity => !canQueryContext || !contextual.includes(entity))
                    .map(async entity => [entity, await this.repository.load(entity)])
            );
            entries.forEach(([entity, records]) => {
                refreshed.entities[entity] = records;
            });
            assertSnapshotJson(refreshed, 'refreshRemoteEntities');
            return refreshed;
        }

        async applyRemoteState(snapshot, entities, source) {
            const targets = [...new Set(Array.isArray(entities) ? entities : [])];
            if (targets.length > 0 && typeof this.statePort.applyEntities === 'function') {
                return this.statePort.applyEntities(snapshot, targets, {
                    persistStorage: false,
                    source
                });
            }
            return this.statePort.applyCanonical(snapshot, {
                persistStorage: false,
                source
            });
        }

        async refreshRemoteEntities(snapshot, changedEntities) {
            const refreshed = await this.loadRemoteEntities(snapshot, changedEntities);
            await this.applyRemoteState(refreshed, changedEntities, 'remote-refresh');
            return refreshed;
        }

        execute(command = {}) {
            const remote = this.repository.capabilities().remote === true;
            if (!remote) return this.executeCommand(command);

            const preserveCoverageMeta = isSchoolScopedOperationalWrite(command.changedEntities);
            // Qualquer contexto iniciado antes desta intenção de escrita passa a ser obsoleto.
            // Além de invalidar a resposta, cancela fisicamente a leitura PostgREST ainda em voo.
            this.invalidateSchoolOperationalCoverage({ preserveMeta: preserveCoverageMeta });
            this.abortOperationalContextRead();
            const writeSequence = ++this.operationalContextSequence;

            const run = this.remoteWriteTail.then(
                () => this.executeCommand(command, { writeSequence, preserveCoverageMeta }),
                () => this.executeCommand(command, { writeSequence, preserveCoverageMeta })
            );
            this.remoteWriteTail = run.catch(() => undefined);
            this.remoteExecutionTail = this.remoteWriteTail;
            return run;
        }

        async executeCommand(command = {}, executionMeta = {}) {
            if (typeof command.mutate !== 'function') {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'O comando de dados exige uma mutação explícita.',
                    { operation: 'execute' }
                );
            }
            const changedEntities = [...new Set(command.changedEntities || [])];
            if (changedEntities.length === 0) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'O comando deve declarar ao menos uma entidade alterada.',
                    { operation: String(command.name || 'data-command') }
                );
            }
            changedEntities.forEach(assertKnownEntity);
            const incrementalStateEntities = [
                ...new Set(Array.isArray(command.incrementalStateEntities)
                    ? command.incrementalStateEntities
                    : [])
            ];
            incrementalStateEntities.forEach(assertKnownEntity);
            if (incrementalStateEntities.some(entity => !changedEntities.includes(entity))) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A aplicação incremental somente pode incluir entidades declaradas como alteradas.',
                    { operation: String(command.name || 'data-command') }
                );
            }
            const stateApplyEntities = incrementalStateEntities.length > 0
                ? incrementalStateEntities
                : changedEntities;
            const declaredRefreshExemptEntities = [
                ...new Set(Array.isArray(command.remoteRefreshExemptEntities)
                    ? command.remoteRefreshExemptEntities
                    : [])
            ];
            declaredRefreshExemptEntities.forEach(assertKnownEntity);
            const allowedRefreshExemptEntities = new Set(REMOTE_REFRESH_EXEMPT_ENTITIES);
            const capabilities = this.repository.capabilities();
            const remote = capabilities.remote === true;
            const hasCustomPersist = typeof command.persist === 'function';
            const authoritativeRemoteResult = remote && command.remoteResultIsAuthoritative === true;
            const authoritativeRemoteCommit = remote && command.remoteCommitIsAuthoritative === true;
            const appendOnlyChangedEntities = changedEntities.filter(entity => (
                allowedRefreshExemptEntities.has(entity)
            ));
            if (remote && appendOnlyChangedEntities.length > 0 && !hasCustomPersist) {
                throw new RepositoryError(
                    'APPEND_ONLY_PERSISTENCE_STRATEGY_REQUIRED',
                    'Entidades históricas append-only exigem uma estratégia remota incremental explícita.',
                    {
                        operation: String(command.name || 'data-command'),
                        details: { entities: appendOnlyChangedEntities }
                    }
                );
            }
            const remoteRefreshExemptEntities = new Set(
                remote
                    ? [
                        ...appendOnlyChangedEntities,
                        ...declaredRefreshExemptEntities.filter(entity => (
                            changedEntities.includes(entity)
                            && allowedRefreshExemptEntities.has(entity)
                        ))
                    ]
                    : []
            );
            const refreshEntities = changedEntities.filter(entity => !remoteRefreshExemptEntities.has(entity));
            let beforeRepository = remote
                ? ((authoritativeRemoteResult || authoritativeRemoteCommit || hasCustomPersist)
                    ? null
                    : await this.captureRemoteEntities(changedEntities))
                : await this.repository.exportSnapshot({ includeEmpty: true });
            let usedDefaultPersist = false;

            const ensureBeforeRepository = async () => {
                if (remote && beforeRepository === null) {
                    beforeRepository = await this.captureRemoteEntities(changedEntities);
                }
                return beforeRepository;
            };

            try {
                const defaultPersist = async ({ snapshot }) => {
                    // A specialized command cannot silently downgrade its remote transaction.
                    if (hasCustomPersist) assertLocalPersistenceFallback(this.repository, command.name);
                    usedDefaultPersist = true;
                    assertSnapshotJson(snapshot, String(command.name || 'data-command'));
                    const baseline = await ensureBeforeRepository();
                    for (const entity of changedEntities) {
                        if (remote) {
                            await persistRemoteEntity(
                                this.repository,
                                entity,
                                baseline.entities?.[entity] || [],
                                snapshot.entities?.[entity] || []
                            );
                        } else {
                            await this.repository.save(entity, snapshot.entities?.[entity] || []);
                        }
                    }
                };
                const result = await this.unitOfWork.run({
                    ...command,
                    changedEntities,
                    deferLocalCommit: remote,
                    remotePersistence: remote,
                    persist: async context => {
                        if (!hasCustomPersist) {
                            return defaultPersist(context);
                        }
                        return command.persist({
                            ...context,
                            repository: this.repository,
                            defaultPersist: () => defaultPersist(context)
                        });
                    }
                });

                let committedSnapshot = result.snapshot;
                let refreshPending = false;
                let stateApplyError = null;
                let localStateApplied = !remote;
                let canCommitWithoutRefresh = !remote;
                if (remote) {
                    const merged = mergePersistedResult(result.snapshot, result.persisted);
                    committedSnapshot = merged.snapshot;
                    const authoritativeEntitiesComplete = authoritativeRemoteResult
                        && changedEntities.every(entity => (
                            merged.appliedEntities.includes(entity)
                            || remoteRefreshExemptEntities.has(entity)
                        ));
                    const authoritativeCommitConfirmed = authoritativeRemoteCommit && !usedDefaultPersist;
                    canCommitWithoutRefresh = authoritativeEntitiesComplete || authoritativeCommitConfirmed;
                    if (merged.appliedEntities.length > 0 || authoritativeCommitConfirmed) {
                        try {
                            await this.applyRemoteState(
                                committedSnapshot,
                                stateApplyEntities,
                                authoritativeCommitConfirmed
                                    ? 'remote-commit-incremental'
                                    : 'remote-result-incremental'
                            );
                            localStateApplied = true;
                        } catch (applyError) {
                            stateApplyError = applyError;
                        }
                    }

                    const needsCorrectiveRefresh = !canCommitWithoutRefresh || Boolean(stateApplyError);
                    if (needsCorrectiveRefresh) {
                        if (refreshEntities.length > 0) {
                            let refreshedSnapshot = null;
                            try {
                                refreshedSnapshot = await this.loadRemoteEntities(committedSnapshot, refreshEntities);
                            } catch (refreshReadError) {
                                refreshPending = true;
                                if (stateApplyError) {
                                    localStateApplied = false;
                                } else if (merged.appliedEntities.length === 0) {
                                    try {
                                        await this.applyRemoteState(
                                            result.snapshot,
                                            stateApplyEntities,
                                            'remote-fallback-incremental'
                                        );
                                        localStateApplied = true;
                                    } catch (applyError) {
                                        stateApplyError = applyError;
                                        localStateApplied = false;
                                    }
                                }
                            }
                            if (refreshedSnapshot) {
                                committedSnapshot = refreshedSnapshot;
                                try {
                                    await this.applyRemoteState(
                                        refreshedSnapshot,
                                        refreshEntities,
                                        'remote-refresh-incremental'
                                    );
                                    localStateApplied = true;
                                    stateApplyError = null;
                                } catch (applyError) {
                                    refreshPending = true;
                                    stateApplyError = applyError;
                                    localStateApplied = false;
                                }
                            }
                        } else {
                            refreshPending = true;
                            if (stateApplyError) localStateApplied = false;
                        }
                    }
                }

                const stateApplyErrorCode = stateApplyError
                    ? (stateApplyError.code || 'LOCAL_STATE_APPLY_FAILED')
                    : null;
                const remoteCommitConfirmed = remote ? result.remoteCommitConfirmed === true : false;
                const stateSync = remote
                    ? {
                        status: stateApplyError
                            ? 'failed'
                            : (refreshPending ? 'pending' : 'applied'),
                        remoteCommitConfirmed,
                        localStateApplied,
                        refreshRequired: Boolean(refreshPending || stateApplyError)
                    }
                    : {
                        status: 'applied',
                        remoteCommitConfirmed: false,
                        localStateApplied: true,
                        refreshRequired: false
                    };

                const coveragePreservedForWrite = remote
                    && executionMeta.preserveCoverageMeta === true
                    && canCommitWithoutRefresh === true
                    && Number.isInteger(executionMeta.writeSequence)
                    && remoteCommitConfirmed === true
                    && localStateApplied === true
                    && !refreshPending
                    && !stateApplyError
                    && coverageMatches(
                        this.schoolOperationalCoverageMeta,
                        this.currentOperationalCompetence,
                        this.currentHistoricalStatuses
                    );
                if (coveragePreservedForWrite) {
                    const operationalChangedEntities = changedEntities.filter(entity => (
                        REMOTE_CONTEXT_ENTITIES.includes(entity)
                    ));
                    const allOperationalChangedApplied = operationalChangedEntities.length > 0
                        && operationalChangedEntities.every(entity => stateApplyEntities.includes(entity));
                    const patchedCoverage = allOperationalChangedApplied
                        && coverageMatches(
                            this.pendingSchoolOperationalCoverage,
                            this.currentOperationalCompetence,
                            this.currentHistoricalStatuses
                        )
                        ? patchDirectEntitiesInOperationalCoverage(
                            this.pendingSchoolOperationalCoverage,
                            committedSnapshot,
                            operationalChangedEntities
                        )
                        : null;
                    if (patchedCoverage) {
                        this.pendingSchoolOperationalCoverage = patchedCoverage;
                        if (executionMeta.writeSequence === this.operationalContextSequence) {
                            this.schoolOperationalCoverage = patchedCoverage;
                            this.pendingSchoolOperationalCoverage = null;
                            this.schoolOperationalCoverageGeneration += 1;
                        }
                    } else {
                        this.pendingSchoolOperationalCoverage = null;
                        if (executionMeta.writeSequence === this.operationalContextSequence) {
                            try {
                                const currentOperational = typeof this.statePort.exportCanonicalEntities === 'function'
                                    ? await this.statePort.exportCanonicalEntities(REMOTE_CONTEXT_ENTITIES, {
                                        version: '1',
                                        importId: 'school-coverage-sync-' + Date.now(),
                                        exportedAt: new Date().toISOString()
                                    })
                                    : await this.statePort.exportCanonical();
                                if (executionMeta.writeSequence === this.operationalContextSequence
                                    && coverageMatches(
                                        this.schoolOperationalCoverageMeta,
                                        this.currentOperationalCompetence,
                                        this.currentHistoricalStatuses
                                    )) {
                                    this.establishSchoolOperationalCoverage(
                                        currentOperational,
                                        this.currentOperationalCompetence,
                                        this.currentHistoricalStatuses
                                    );
                                }
                            } catch (_coverageError) {
                                this.schoolOperationalCoverageMeta = null;
                                this.pendingSchoolOperationalCoverage = null;
                            }
                        }
                    }
                } else if (remote && (
                    executionMeta.preserveCoverageMeta !== true
                    || canCommitWithoutRefresh !== true
                    || refreshPending
                    || stateApplyError
                    || remoteCommitConfirmed !== true
                    || localStateApplied !== true
                )) {
                    this.schoolOperationalCoverageMeta = null;
                    this.pendingSchoolOperationalCoverage = null;
                }

                return {
                    ok: true,
                    incidentId: result.incidentId,
                    value: cloneValue(result.value),
                    snapshot: cloneValue(committedSnapshot),
                    persisted: cloneValue(result.persisted),
                    refreshPending: stateSync.refreshRequired,
                    stateApplyErrorCode,
                    stateSync
                };
            } catch (error) {
                if (remote) {
                    this.schoolOperationalCoverageMeta = null;
                    this.pendingSchoolOperationalCoverage = null;
                    if (error instanceof RepositoryError
                        && error.details?.unitOfWorkPhase === 'mutate') {
                        throw error;
                    }
                    throw toRepositoryError(error, {
                        operation: String(command.name || 'data-command'),
                        message: error?.message || 'A gravação no Supabase não pôde ser concluída.'
                    });
                }

                let rollbackError = null;
                try {
                    await this.repository.restoreSnapshot(beforeRepository, { replace: true });
                } catch (restoreError) {
                    rollbackError = restoreError;
                }
                if (!rollbackError
                    && error instanceof RepositoryError
                    && error.details?.unitOfWorkPhase === 'mutate') {
                    throw error;
                }
                throw toRepositoryError(error, {
                    code: 'TRANSACTION_FAILED',
                    operation: String(command.name || 'data-command'),
                    message: rollbackError
                        ? 'A operação falhou e o repositório não pôde ser restaurado integralmente.'
                        : 'A operação de dados foi desfeita após uma falha de persistência.',
                    details: {
                        rollbackCode: rollbackError?.code || null
                    }
                });
            }
        }
    }

    return Object.freeze({
        DataService,
        REMOTE_BOOTSTRAP_ENTITIES,
        REMOTE_CONTEXT_ENTITIES,
        REMOTE_REFRESH_EXEMPT_ENTITIES
    });
}));
