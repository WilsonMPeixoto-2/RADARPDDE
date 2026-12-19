(function installSupabaseRepository(root, factory) {
    'use strict';

    const contract = typeof module !== 'undefined' && module.exports
        ? require('./repository-contract.js')
        : root.RadarRepositoryContract;
    const errorMapper = typeof module !== 'undefined' && module.exports
        ? require('../application/error-mapper.js')
        : root.RadarErrorMapper;
    const api = factory(contract, errorMapper);

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.RadarSupabaseRepository = Object.freeze(api);
}(typeof window !== 'undefined' ? window : globalThis, function createSupabaseRepositoryApi(contract, errorMapper) {
    'use strict';

    if (!contract || !errorMapper) {
        throw new Error('Contrato e mapeador de erros devem ser carregados antes do repositório Supabase.');
    }

    const {
        SNAPSHOT_FORMAT,
        RADAR_ENTITIES,
        RepositoryError,
        assertKnownEntity,
        cloneValue,
        normalizeCollection,
        createSnapshotEnvelope
    } = contract;

    const DEFAULT_TABLE_MAP = Object.freeze({
        appConfig: 'app_config',
        programs: 'programs',
        profiles: 'profiles',
        userProfiles: 'user_profiles',
        userSchoolScopes: 'user_school_scopes',
        controllers: 'controllers',
        inventoryTeamMembers: 'inventory_team_members',
        schools: 'schools',
        schoolPrograms: 'school_programs',
        competences: 'competences',
        verifications: 'verifications',
        pendencies: 'pendencies',
        pendencyAttempts: 'pendency_attempts',
        pendencyContacts: 'pendency_contacts',
        assets: 'assets',
        registeredInvoices: 'registered_invoices',
        administrativeLogs: 'administrative_logs',
        dataImportRuns: 'data_import_runs',
        auditEvents: 'audit_events'
    });

    const IMPORT_ENTITY_ORDER = Object.freeze([
        'competences',
        'programs',
        'appConfig',
        'controllers',
        'inventoryTeamMembers',
        'profiles',
        'schools',
        'schoolPrograms',
        'verifications',
        'pendencies',
        'pendencyAttempts',
        'pendencyContacts',
        'assets',
        'registeredInvoices',
        'administrativeLogs',
        'userProfiles',
        'userSchoolScopes',
        'dataImportRuns',
        'auditEvents'
    ]);

    const NON_RESTORABLE_ENTITIES = Object.freeze(['auditEvents']);
    const NON_RESTORABLE_SET = new Set(NON_RESTORABLE_ENTITIES);
    const DEFAULT_PAGE_SIZE = 500;
    const DEFAULT_WRITE_BATCH_SIZE = 250;
    const DEFAULT_READ_CONCURRENCY = 6;
    // Expense commands own technical effects, never the consolidated bonus decision.
    // Keep the full projection for the specialized RPC validators, which check it
    // against the authoritative row; the SQL helpers also preserve manual fields.
    const EXPENSE_RPC_NAMES = new Set([
        'save_invoice_with_effects', 'save_invoice_with_effects_v2',
        'delete_invoice_with_effects', 'save_unidentified_expense_with_pendency',
        'identify_quality_provisional_movement',
        'save_invoice_document_with_pendency', 'register_invoice_document_attempt',
        'reanalyze_invoice_document_pendency', 'save_service_advisory_with_pendency',
        'register_service_advisory_attempt', 'reanalyze_service_advisory_pendency'
    ]);

    function positiveInteger(value, fallback) {
        return Number.isInteger(value) && value > 0 ? value : fallback;
    }

    function chunks(records, size) {
        const result = [];
        for (let offset = 0; offset < records.length; offset += size) {
            result.push(records.slice(offset, offset + size));
        }
        return result;
    }

    function selectedEntities(value) {
        if (value === undefined) return [...RADAR_ENTITIES];
        if (!Array.isArray(value)) {
            throw new RepositoryError(
                'INVALID_ENTITY_SELECTION',
                'A seleção de entidades do snapshot deve ser um array.',
                { operation: 'exportSnapshot' }
            );
        }
        const entities = [...new Set(value.map(String))];
        entities.forEach(assertKnownEntity);
        return entities;
    }

    async function mapWithConcurrency(items, limit, worker) {
        const results = new Array(items.length);
        let cursor = 0;
        async function consume() {
            while (true) {
                const index = cursor;
                cursor += 1;
                if (index >= items.length) return;
                results[index] = await worker(items[index], index);
            }
        }
        const workers = Array.from(
            { length: Math.min(positiveInteger(limit, DEFAULT_READ_CONCURRENCY), items.length) },
            () => consume()
        );
        await Promise.all(workers);
        return results;
    }

    function jsonContracts() {
        const contracts = typeof window !== 'undefined' && window.RadarJsonContracts
            ? window.RadarJsonContracts
            : require('../domain/json-contracts.js');
        if (!contracts || typeof contracts.assertCanonicalRecords !== 'function') {
            throw new RepositoryError(
                'MISSING_JSON_CONTRACTS',
                'A validação canônica de dados não está disponível.',
                { operation: 'jsonContracts' }
            );
        }
        return contracts;
    }

    function validateRecords(entity, records, operation) {
        return jsonContracts().assertCanonicalRecords(entity, records, {
            entity,
            operation,
            message: `A entidade ${entity} contém JSON incompatível com o contrato canônico.`
        });
    }

    function headerValue(headers, name) {
        if (!headers || typeof headers.get !== 'function') return '';
        try {
            return String(headers.get(name) || '');
        } catch (_error) {
            return '';
        }
    }

    const VALIDATION_POSTGRES_CODES = new Set([
        '23514',
        '22P02',
        '22023',
        '22007',
        '22008',
        '23502',
        '23503'
    ]);

    function classifyRemoteError(error) {
        const status = Number(error?.status || error?.context?.status || 0) || null;
        const postgresCode = String(error?.code || '').trim().toUpperCase();
        const message = String(error?.message || '').trim();
        const normalized = message.toLowerCase();
        let code = 'SUPABASE_OPERATION_FAILED';

        if (status === 401 || normalized.includes('jwt') || normalized.includes('session')) {
            code = 'SESSION_EXPIRED';
        } else if (status === 403 || postgresCode === '42501' || normalized.includes('row-level security')) {
            code = 'PERMISSION_DENIED';
        } else if (VALIDATION_POSTGRES_CODES.has(postgresCode)) {
            code = 'VALIDATION_FAILED';
        } else if (status === 409 || postgresCode === '23505' || normalized.includes('duplicate key')) {
            code = 'CONFLICT';
        } else if (status === 404 || postgresCode === 'PGRST116') {
            code = 'NOT_FOUND';
        } else if (
            postgresCode === '57014'
            || postgresCode === 'PGRST003'
            || normalized.includes('failed to fetch')
            || normalized.includes('network')
            || normalized.includes('timeout')
            || normalized.includes('load failed')
        ) {
            code = 'REMOTE_UNAVAILABLE';
        }

        const requestId = headerValue(error?.context?.headers, 'x-request-id')
            || headerValue(error?.context?.headers, 'x-supabase-request-id')
            || String(error?.requestId || '');
        return { code, status, postgresCode, requestId };
    }

    function repositoryError(error, options = {}) {
        if (error instanceof RepositoryError) return error;
        const classified = classifyRemoteError(error);
        const causeMessage = String(error?.message || '').trim();
        const contextMessage = String(options.message || '').trim();
        const message = contextMessage
            ? `${contextMessage}${causeMessage ? `: ${causeMessage}` : ''}`
            : (causeMessage || 'Falha na operação Supabase.');
        const mapped = new RepositoryError(classified.code, message, {
            entity: options.entity || null,
            operation: options.operation || null,
            cause: error,
            details: {
                status: classified.status,
                postgresCode: classified.postgresCode || null,
                requestId: classified.requestId || null,
                remoteMessage: causeMessage || null,
                remoteDetails: error?.details || null,
                hint: error?.hint || null,
                table: options.table || null,
                rpc: options.rpc || null
            }
        });
        mapped.status = classified.status;
        mapped.postgresCode = classified.postgresCode || null;
        mapped.requestId = classified.requestId || null;
        return mapped;
    }

    class SupabaseRepository {
        constructor(options = {}) {
            if (!options.client || typeof options.client.from !== 'function') {
                throw new RepositoryError(
                    'MISSING_CLIENT',
                    'Cliente Supabase válido é obrigatório.',
                    { operation: 'construct' }
                );
            }
            this.client = options.client;
            this.tableMap = Object.freeze({ ...DEFAULT_TABLE_MAP, ...(options.tableMap || {}) });
            this.pageSize = positiveInteger(options.pageSize, DEFAULT_PAGE_SIZE);
            this.writeBatchSize = positiveInteger(options.writeBatchSize, DEFAULT_WRITE_BATCH_SIZE);
            this.readConcurrency = positiveInteger(options.readConcurrency, DEFAULT_READ_CONCURRENCY);
        }

        tableFor(entity) {
            assertKnownEntity(entity);
            const table = this.tableMap[entity];
            if (!table) {
                throw new RepositoryError(
                    'UNMAPPED_ENTITY',
                    `A entidade ${entity} não possui tabela Supabase configurada.`,
                    { entity }
                );
            }
            return table;
        }

        async execute(entity, operation, query) {
            const table = this.tableFor(entity);
            try {
                const result = await query;
                if (result?.error) throw result.error;
                return cloneValue(result?.data || []);
            } catch (error) {
                throw repositoryError(error, {
                    entity,
                    operation,
                    table,
                    message: `Falha na operação ${operation} da entidade ${entity}`
                });
            }
        }


        async loadPage(entity, offset = 0, limit = this.pageSize) {
            const table = this.tableFor(entity);
            const pageSize = positiveInteger(limit, this.pageSize);
            const start = Math.max(0, Number.isInteger(offset) ? offset : 0);
            let query = this.client.from(table).select('*');
            if (typeof query.order !== 'function' || typeof query.range !== 'function') {
                throw new RepositoryError(
                    'MISSING_BOUNDED_PAGE_QUERY',
                    'A leitura remota paginada exige ordenação determinística e range explícito no servidor.',
                    { entity, operation: 'loadPage' }
                );
            }
            query = query.order('id', { ascending: true });
            query = query.range(start, start + pageSize - 1);
            const data = await this.execute(entity, 'loadPage', query);
            return normalizeCollection(data);
        }

        async loadAfterId(entity, afterId = null, limit = this.pageSize) {
            const table = this.tableFor(entity);
            const pageSize = positiveInteger(limit, this.pageSize);
            const cursor = afterId === undefined || afterId === null || afterId === ''
                ? null
                : String(afterId);
            let query = this.client.from(table).select('*');
            if (typeof query.order !== 'function') {
                throw new RepositoryError(
                    'MISSING_KEYSET_PAGINATION',
                    'A leitura remota exige ordenação determinística por identificador.',
                    { entity, operation: 'loadAfterId' }
                );
            }
            query = query.order('id', { ascending: true });
            if (cursor !== null) {
                if (typeof query.gt !== 'function') {
                    throw new RepositoryError(
                        'MISSING_KEYSET_PAGINATION',
                        'A leitura remota exige paginação por cursor de identificador.',
                        { entity, operation: 'loadAfterId' }
                    );
                }
                query = query.gt('id', cursor);
            }
            if (typeof query.limit !== 'function') {
                throw new RepositoryError(
                    'MISSING_KEYSET_PAGINATION',
                    'A leitura remota exige limite explícito por página.',
                    { entity, operation: 'loadAfterId' }
                );
            }
            query = query.limit(pageSize);
            const data = await this.execute(entity, 'loadAfterId', query);
            return normalizeCollection(data);
        }

        async load(entity) {
            const rows = [];
            let afterId = null;
            while (true) {
                const page = await this.loadAfterId(entity, afterId, this.pageSize);
                rows.push(...page);
                if (page.length < this.pageSize) break;
                const nextCursorValue = page[page.length - 1]?.id;
                if (nextCursorValue === undefined || nextCursorValue === null || nextCursorValue === '') {
                    throw new RepositoryError(
                        'INVALID_PAGINATION_CURSOR',
                        `A entidade ${entity} retornou uma página sem identificador utilizável.`,
                        { entity, operation: 'load' }
                    );
                }
                const nextCursor = String(nextCursorValue);
                if (afterId !== null && nextCursor === afterId) {
                    throw new RepositoryError(
                        'INVALID_PAGINATION_CURSOR',
                        `A paginação da entidade ${entity} não avançou.`,
                        { entity, operation: 'load', details: { cursor: afterId } }
                    );
                }
                afterId = nextCursor;
            }
            return cloneValue(rows);
        }

        async save(entity, records, options = {}) {
            const table = this.tableFor(entity);
            const collection = normalizeCollection(records);
            if (collection.length === 0) return [];
            validateRecords(entity, collection, 'save');
            const batchSize = positiveInteger(options.batchSize, this.writeBatchSize);
            for (const batch of chunks(collection, batchSize)) {
                await this.execute(entity, 'save', this.client.from(table).upsert(batch));
            }
            return cloneValue(collection);
        }

        async insertOnly(entity, records, options = {}) {
            const table = this.tableFor(entity);
            const collection = normalizeCollection(records);
            if (collection.length === 0) return [];
            validateRecords(entity, collection, 'insertOnly');
            const batchSize = positiveInteger(options.batchSize, this.writeBatchSize);
            for (const batch of chunks(collection, batchSize)) {
                await this.execute(entity, 'insertOnly', this.client.from(table).insert(batch));
            }
            return cloneValue(collection);
        }

        async updateWithVersion(entity, record, expectedVersion) {
            const table = this.tableFor(entity);
            const id = record?.id;
            if (id === undefined || id === null || id === '') {
                throw new RepositoryError(
                    'MISSING_RECORD_ID',
                    'A atualização otimista exige um identificador explícito.',
                    { entity, operation: 'updateWithVersion' }
                );
            }
            if (!Number.isInteger(expectedVersion) || expectedVersion <= 0) {
                throw new RepositoryError(
                    'INVALID_ROW_VERSION',
                    'A atualização otimista exige row_version positivo.',
                    { entity, operation: 'updateWithVersion', details: { id, expectedVersion } }
                );
            }
            validateRecords(entity, [record], 'updateWithVersion');
            const payload = cloneValue(record);
            delete payload.id;
            delete payload.row_version;
            let query = this.client.from(table)
                .update(payload)
                .eq('id', id)
                .eq('row_version', expectedVersion);
            if (typeof query.select === 'function') query = query.select('*');
            const updatedRows = await this.execute(entity, 'updateWithVersion', query);
            if (updatedRows.length === 0) {
                throw new RepositoryError(
                    'OPTIMISTIC_CONFLICT',
                    `O registro ${String(id)} foi alterado por outra sessão.`,
                    { entity, operation: 'updateWithVersion', details: { id, expectedVersion } }
                );
            }
            return cloneValue(updatedRows[0]);
        }

        async remove(entity, id) {
            if (id === undefined || id === null || id === '') {
                throw new RepositoryError(
                    'MISSING_RECORD_ID',
                    'A exclusão Supabase exige um identificador explícito.',
                    { entity, operation: 'remove' }
                );
            }
            const table = this.tableFor(entity);
            let query = this.client.from(table).delete().eq('id', id);
            if (typeof query.select === 'function') query = query.select('id');
            const removed = await this.execute(entity, 'remove', query);
            if (removed.length === 0) {
                throw new RepositoryError(
                    'NOT_FOUND_OR_FORBIDDEN',
                    `O registro ${String(id)} não foi removido.`,
                    { entity, operation: 'remove', details: { id } }
                );
            }
            return { removedId: id };
        }

        async exportSnapshot(options = {}) {
            const entityNames = selectedEntities(options.entities);
            const entries = await mapWithConcurrency(
                entityNames,
                options.readConcurrency || this.readConcurrency,
                async entity => [entity, await this.load(entity)]
            );
            const entities = {};
            entries.forEach(([entity, records]) => {
                if (records.length > 0 || options.includeEmpty === true) entities[entity] = records;
            });
            return createSnapshotEnvelope(entities, {
                version: options.version || options.schemaVersion || '1',
                importId: options.importId,
                exportedAt: options.exportedAt
            });
        }

        async restoreSnapshot(snapshot, options = {}) {
            if (!snapshot
                || typeof snapshot !== 'object'
                || snapshot.format !== SNAPSHOT_FORMAT
                || !snapshot.entities
                || typeof snapshot.entities !== 'object') {
                throw new RepositoryError(
                    'INVALID_SNAPSHOT',
                    'Snapshot Supabase inválido.',
                    { operation: 'restoreSnapshot' }
                );
            }
            const entityNames = Object.keys(snapshot.entities);
            entityNames.forEach(assertKnownEntity);
            const skippedEntities = entityNames
                .filter(entity => NON_RESTORABLE_SET.has(entity) && snapshot.entities[entity].length > 0)
                .sort();
            const orderIndex = new Map(IMPORT_ENTITY_ORDER.map((entity, index) => [entity, index]));
            const orderedEntities = entityNames
                .filter(entity => !NON_RESTORABLE_SET.has(entity))
                .slice()
                .sort((left, right) => (
                    (orderIndex.get(left) ?? Number.MAX_SAFE_INTEGER)
                    - (orderIndex.get(right) ?? Number.MAX_SAFE_INTEGER)
                ));
            for (const entity of orderedEntities) {
                await this.save(entity, snapshot.entities[entity], options);
            }
            return {
                restoredEntities: orderedEntities.length,
                orderedEntities,
                skippedEntities,
                version: String(snapshot.version || '1'),
                importId: String(snapshot.importId || ''),
            };
        }

        async healthCheck() {
            try {
                await this.loadPage('appConfig', 0, 1);
                return { ok: true, mode: 'supabase', writable: null };
            } catch (error) {
                return {
                    ok: false,
                    mode: 'supabase',
                    writable: null,
                    errorCode: error.code || 'SUPABASE_OPERATION_FAILED',
                    requestId: error.requestId || null
                };
            }
        }

        async executeRpc(name, args, operation, options = {}) {
            if (typeof this.client.rpc !== 'function') {
                throw new RepositoryError(
                    'MISSING_RPC_CLIENT',
                    'O cliente Supabase não oferece execução de RPC.',
                    { operation }
                );
            }
            try {
                const rpcArgs = cloneValue(args || {});
                if (EXPENSE_RPC_NAMES.has(name) && rpcArgs.p_verification_patch) {
                    delete rpcArgs.p_verification_patch.bonus_result;
                }
                let request = this.client.rpc(name, rpcArgs);
                if (options.signal) {
                    if (!request || typeof request.abortSignal !== 'function') {
                        throw new RepositoryError(
                            'MISSING_RPC_ABORT_CAPABILITY',
                            'A leitura RPC cancelável exige suporte a AbortSignal.',
                            { operation, details: { rpc: name } }
                        );
                    }
                    request = request.abortSignal(options.signal);
                }
                const result = await request;
                if (result?.error) throw result.error;
                return cloneValue(result?.data ?? null);
            } catch (error) {
                if (error?.name === 'AbortError') throw error;
                if (error instanceof RepositoryError) throw error;
                const remoteMessage = String(error?.message || 'Falha em operação transacional Supabase.');
                let code = classifyRemoteError(error).code;
                if (remoteMessage.includes('OPTIMISTIC_CONFLICT')) code = 'OPTIMISTIC_CONFLICT';
                else if (remoteMessage.includes('AUTHORIZATION_DENIED')) code = 'PERMISSION_DENIED';
                else if (remoteMessage.includes('VALIDATION_ERROR')) code = 'VALIDATION_FAILED';
                else if (remoteMessage.includes('NOT_FOUND')) code = 'NOT_FOUND';
                if (code === 'CONFLICT' && EXPENSE_RPC_NAMES.has(name)) code = 'OPTIMISTIC_CONFLICT';
                const mapped = repositoryError(error, {
                    operation,
                    rpc: name,
                    message: `Falha na operação transacional ${operation}`
                });
                mapped.code = code;
                throw mapped;
            }
        }

        async saveVerificationWithLog(input = {}) {
            if (!input.verification || typeof input.verification !== 'object') {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC de verificação exige o registro canônico da verificação.',
                    { operation: 'saveVerificationWithLog' }
                );
            }
            validateRecords('verifications', [input.verification], 'saveVerificationWithLog');
            if (!input.administrativeLog || typeof input.administrativeLog !== 'object') {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC de verificação exige o log administrativo da operação.',
                    { operation: 'saveVerificationWithLog' }
                );
            }
            validateRecords('administrativeLogs', [input.administrativeLog], 'saveVerificationWithLog');
            return this.executeRpc('save_verification_with_log', {
                p_verification: cloneValue(input.verification),
                p_expected_version: input.expectedVersion ?? null,
                p_administrative_log: input.administrativeLog
                    ? cloneValue(input.administrativeLog)
                    : null
            }, 'saveVerificationWithLog');
        }

        async savePendencyCommand(input = {}) {
            const operation = String(input.operation || '');
            if (!['open', 'register_attempt', 'update_status'].includes(operation)) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'Operação de pendência não reconhecida.',
                    { operation: 'savePendencyCommand' }
                );
            }
            if (!input.pendency || typeof input.pendency !== 'object'
                || !input.administrativeLog || typeof input.administrativeLog !== 'object') {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC de pendência exige o registro e o log administrativo.',
                    { operation: 'savePendencyCommand' }
                );
            }
            validateRecords('pendencies', [input.pendency], 'savePendencyCommand');
            validateRecords('administrativeLogs', [input.administrativeLog], 'savePendencyCommand');
            if (input.attempt) validateRecords('pendencyAttempts', [input.attempt], 'savePendencyCommand');
            if (input.verification) validateRecords('verifications', [input.verification], 'savePendencyCommand');
            return this.executeRpc('save_pendency_command', {
                p_operation: operation,
                p_pendency: cloneValue(input.pendency),
                p_expected_pendency_version: input.expectedPendencyVersion ?? null,
                p_attempt: input.attempt ? cloneValue(input.attempt) : null,
                p_verification: input.verification ? cloneValue(input.verification) : null,
                p_expected_verification_version: input.expectedVerificationVersion ?? null,
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'savePendencyCommand');
        }

        async savePendencyContactWithLog(input = {}) {
            if (!input.contact || typeof input.contact !== 'object') {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC de contato exige o registro canônico do contato.',
                    { operation: 'savePendencyContactWithLog' }
                );
            }
            if (!input.operationId) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC de contato exige um identificador idempotente da operação.',
                    { operation: 'savePendencyContactWithLog' }
                );
            }
            if (!input.administrativeLog || typeof input.administrativeLog !== 'object') {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC de contato exige o log administrativo da operação.',
                    { operation: 'savePendencyContactWithLog' }
                );
            }
            validateRecords('pendencyContacts', [input.contact], 'savePendencyContactWithLog');
            validateRecords('administrativeLogs', [input.administrativeLog], 'savePendencyContactWithLog');
            return this.executeRpc('save_pendency_contact_with_log', {
                p_contact: cloneValue(input.contact),
                p_operation_id: String(input.operationId),
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'savePendencyContactWithLog');
        }

        async saveProgramWithLog(input = {}) {
            if (!input.program || typeof input.program !== 'object'
                || !input.administrativeLog || typeof input.administrativeLog !== 'object') {
                throw new RepositoryError('VALIDATION_FAILED', 'Programa e log são obrigatórios.', {
                    operation: 'saveProgramWithLog'
                });
            }
            validateRecords('programs', [input.program], 'saveProgramWithLog');
            validateRecords('administrativeLogs', [input.administrativeLog], 'saveProgramWithLog');
            return this.executeRpc('save_program_with_log', {
                p_program: cloneValue(input.program),
                p_expected_version: input.expectedVersion ?? null,
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'saveProgramWithLog');
        }

        async saveCalendarWithLog(input = {}) {
            if (!input.appConfig || typeof input.appConfig !== 'object'
                || !input.administrativeLog || typeof input.administrativeLog !== 'object') {
                throw new RepositoryError('VALIDATION_FAILED', 'Calendário e log são obrigatórios.', {
                    operation: 'saveCalendarWithLog'
                });
            }
            validateRecords('appConfig', [input.appConfig], 'saveCalendarWithLog');
            validateRecords('administrativeLogs', [input.administrativeLog], 'saveCalendarWithLog');
            return this.executeRpc('save_calendar_with_log', {
                p_config: cloneValue(input.appConfig),
                p_expected_version: input.expectedVersion ?? null,
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'saveCalendarWithLog');
        }

        async assignControllerWithLog(input = {}) {
            if (!Array.isArray(input.schools) || input.schools.length === 0
                || !input.administrativeLog || typeof input.administrativeLog !== 'object') {
                throw new RepositoryError('VALIDATION_FAILED', 'Escolas e log são obrigatórios na redistribuição.', {
                    operation: 'assignControllerWithLog'
                });
            }
            validateRecords('administrativeLogs', [input.administrativeLog], 'assignControllerWithLog');
            return this.executeRpc('assign_controller_with_log', {
                p_schools: cloneValue(input.schools),
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'assignControllerWithLog');
        }

        async saveAssetWithLog(input = {}) {
            if (!input.asset || typeof input.asset !== 'object'
                || !input.administrativeLog || typeof input.administrativeLog !== 'object') {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC patrimonial exige o bem e o log administrativo.',
                    { operation: 'saveAssetWithLog' }
                );
            }
            validateRecords('assets', [input.asset], 'saveAssetWithLog');
            validateRecords('administrativeLogs', [input.administrativeLog], 'saveAssetWithLog');
            return this.executeRpc('save_asset_with_log', {
                p_asset: cloneValue(input.asset),
                p_expected_version: input.expectedVersion ?? null,
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'saveAssetWithLog');
        }

        async saveInvoiceWithEffects(input = {}) {
            if (!input.invoice || typeof input.invoice !== 'object') {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC de nota exige o registro da nota fiscal.',
                    { operation: 'saveInvoiceWithEffects' }
                );
            }
            const operationKey = input.operationKey == null ? '' : String(input.operationKey).trim();
            if (input.qualityProvisionalId && !operationKey) {
                throw new RepositoryError('VALIDATION_FAILED',
                    'A identificação de movimentação provisória exige uma chave idempotente.',
                    { operation: 'saveInvoiceWithEffects' });
            }
            const rpcName = input.qualityProvisionalId
                ? 'identify_quality_provisional_movement'
                : (operationKey ? 'save_invoice_with_effects_v2' : 'save_invoice_with_effects');
            const args = {
                ...(operationKey ? { p_operation_key: operationKey } : {}),
                ...(input.qualityProvisionalId ? {
                    p_provisional_id: input.qualityProvisionalId,
                    p_expected_provisional_version: input.qualityProvisionalVersion
                } : {}),
                p_invoice: cloneValue(input.invoice),
                p_asset: input.asset ? cloneValue(input.asset) : null,
                p_verification_patch: input.verificationPatch ? cloneValue(input.verificationPatch) : null,
                p_expected_invoice_version: input.expectedInvoiceVersion ?? null,
                p_expected_asset_version: input.expectedAssetVersion ?? null,
                p_expected_verification_version: input.expectedVerificationVersion ?? null,
                p_administrative_log: input.administrativeLog ? cloneValue(input.administrativeLog) : null
            };
            return this.executeRpc(rpcName, args, 'saveInvoiceWithEffects');
        }

        async deleteInvoiceWithEffects(input = {}) {
            if (!input.invoiceId) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A RPC de remoção exige o identificador da nota fiscal.',
                    { operation: 'deleteInvoiceWithEffects' }
                );
            }
            return this.executeRpc('delete_invoice_with_effects', {
                p_invoice_id: input.invoiceId,
                p_expected_invoice_version: input.expectedInvoiceVersion ?? null,
                p_delete_linked_asset: input.deleteLinkedAsset !== false,
                p_expected_asset_version: input.expectedAssetVersion ?? null,
                p_verification_patch: input.verificationPatch ? cloneValue(input.verificationPatch) : null,
                p_expected_verification_version: input.expectedVerificationVersion ?? null,
                p_administrative_log: input.administrativeLog ? cloneValue(input.administrativeLog) : null
            }, 'deleteInvoiceWithEffects');
        }

        async saveExerciseWithCompetences(input = {}) {
            if (!input.administrativeLog) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A criação de exercício exige histórico administrativo atômico.',
                    { operation: 'saveExerciseWithCompetences' }
                );
            }
            validateRecords('appConfig', [input.appConfig || {}], 'saveExerciseWithCompetences');
            validateRecords('competences', input.competences || [], 'saveExerciseWithCompetences');
            validateRecords('administrativeLogs', [input.administrativeLog], 'saveExerciseWithCompetences');
            return this.executeRpc('save_exercise_with_competences', {
                p_config: cloneValue(input.appConfig || {}),
                p_competences: cloneValue(input.competences || []),
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'saveExerciseWithCompetences');
        }

        async saveSchoolWithPrograms(input = {}) {
            if (!input.administrativeLog) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A gravação de escola exige histórico administrativo atômico.',
                    { operation: 'saveSchoolWithPrograms' }
                );
            }
            validateRecords('schools', [input.school || {}], 'saveSchoolWithPrograms');
            validateRecords('schoolPrograms', input.programs || [], 'saveSchoolWithPrograms');
            validateRecords('administrativeLogs', [input.administrativeLog], 'saveSchoolWithPrograms');
            return this.executeRpc('save_school_with_programs', {
                p_school: cloneValue(input.school || {}),
                p_programs: cloneValue(input.programs || []),
                p_expected_school_version: input.expectedSchoolVersion ?? null,
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'saveSchoolWithPrograms');
        }

        async reanalyzePendencyWithVerification(input = {}) {
            if (!input.administrativeLog) {
                throw new RepositoryError(
                    'VALIDATION_FAILED',
                    'A reanálise exige histórico administrativo atômico.',
                    { operation: 'reanalyzePendencyWithVerification' }
                );
            }
            validateRecords('pendencies', [input.pendency || {}], 'reanalyzePendencyWithVerification');
            if (input.attempt) validateRecords('pendencyAttempts', [input.attempt], 'reanalyzePendencyWithVerification');
            validateRecords('verifications', [input.verification || {}], 'reanalyzePendencyWithVerification');
            validateRecords('administrativeLogs', [input.administrativeLog], 'reanalyzePendencyWithVerification');
            return this.executeRpc('reanalyze_pendency_with_verification', {
                p_pendency: cloneValue(input.pendency || {}),
                p_attempt: input.attempt ? cloneValue(input.attempt) : null,
                p_verification_patch: cloneValue(input.verification || {}),
                p_expected_pendency_version: input.expectedPendencyVersion ?? null,
                p_expected_verification_version: input.expectedVerificationVersion ?? null,
                p_administrative_log: cloneValue(input.administrativeLog)
            }, 'reanalyzePendencyWithVerification');
        }

        async beginImport(input = {}) {
            return this.executeRpc('begin_data_import', {
                p_import_id: input.importId,
                p_snapshot_format: input.format,
                p_snapshot_version: input.version,
                p_source_hash: input.hash || input.sourceHash,
                p_entity_counts: cloneValue(input.counts || {})
            }, 'beginImport');
        }

        async stageImportBatch(input = {}) {
            return this.executeRpc('stage_data_import_batch', {
                p_import_id: input.importId,
                p_entity: input.entity,
                p_batch_index: input.batchIndex,
                p_records: cloneValue(input.records || []),
                p_source_hash: input.hash || input.sourceHash
            }, 'stageImportBatch');
        }

        async loadStagedSnapshot(importId) {
            return this.executeRpc('load_staged_import', { p_import_id: importId }, 'loadStagedSnapshot');
        }

        async promoteImportSnapshot(input = {}) {
            return this.executeRpc('promote_data_import', {
                p_import_id: input.importId,
                p_source_hash: input.hash || input.sourceHash,
                p_entity_counts: cloneValue(input.counts || {}),
                p_snapshot: cloneValue(input.snapshot || {})
            }, 'promoteImportSnapshot');
        }

        async completeImport(input = {}) {
            return this.executeRpc('complete_data_import', {
                p_import_id: input.importId,
                p_source_hash: input.hash || input.sourceHash,
                p_reconciliation: cloneValue(input.reconciliation || {})
            }, 'completeImport');
        }

        async rollbackImport(input) {
            const importId = typeof input === 'object' ? input.importId : input;
            return this.executeRpc('rollback_data_import', { p_import_id: importId }, 'rollbackImport');
        }

        capabilities() {
            return Object.freeze({
                mode: 'supabase',
                remote: true,
                writable: true,
                canImportLegacy: false,
                atomicTransactions: false,
                atomicVerificationLogs: true,
                atomicInvoiceEffects: true,
                atomicExerciseCreation: true,
                atomicSchoolPrograms: true,
                atomicPendencyReanalysis: true,
                resumableImport: true,
                reversibleImport: true,
                optimisticConcurrency: true,
                safeReadRetry: true
            });
        }
    }

    return Object.freeze({
        DEFAULT_TABLE_MAP,
        IMPORT_ENTITY_ORDER,
        NON_RESTORABLE_ENTITIES,
        DEFAULT_PAGE_SIZE,
        DEFAULT_WRITE_BATCH_SIZE,
        SupabaseRepository
    });
}));
