'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
    DATA_ERROR_MESSAGES,
    classifyError,
    toRepositoryError,
    showDataOperationError
} = require('../../src/application/error-mapper.js');
const { RepositoryError } = require('../../src/data/repository-contract.js');

test('traduz falhas técnicas para as categorias e mensagens funcionais obrigatórias', () => {
    assert.equal(classifyError({ status: 401 }), 'SESSION_EXPIRED');
    assert.equal(classifyError({ code: '42501' }), 'PERMISSION_DENIED');
    assert.equal(classifyError({ status: 409 }), 'OPTIMISTIC_CONFLICT');
    assert.equal(classifyError(new TypeError('Failed to fetch')), 'NETWORK_UNAVAILABLE');
    assert.match(DATA_ERROR_MESSAGES.IMPORT_RECONCILIATION_FAILED, /reconciliação/i);

    const error = toRepositoryError({ code: 'PGRST301', message: 'JWT expired' });
    assert.equal(error.code, 'SESSION_EXPIRED');
    assert.equal(error.message, DATA_ERROR_MESSAGES.SESSION_EXPIRED);
});


test('mensagem pública canoniza falha técnica e preserva orientação de validação de negócio', () => {
    const session = showDataOperationError(new RepositoryError(
        'SESSION_EXPIRED',
        'Sessão expirada durante o salvamento.',
        { operation: 'school:save' }
    ));
    assert.equal(session.code, 'SESSION_EXPIRED');
    assert.match(session.message, /sessão expirou/i);
    assert.match(session.message, /código do incidente/i);
    assert.equal(session.operation, 'school:save');

    const business = showDataOperationError(new RepositoryError(
        'FISCAL_NOTE_REQUIRED',
        'Cadastre pelo menos uma Nota Fiscal antes de marcar como Correto.',
        { operation: 'setTechnicalAnalysis' }
    ));
    assert.equal(business.code, 'VALIDATION_FAILED');
    assert.match(business.message, /cadastre pelo menos uma Nota Fiscal/i);
    assert.equal(business.operation, 'setTechnicalAnalysis');
    assert.equal(business.details.sourceCode, 'FISCAL_NOTE_REQUIRED');
});

test('RAD-05: classifica data inválida (22007/22008), FK (23503), NOT NULL (23502) e timeout (57014) sem rotular data inválida como indisponibilidade', () => {
    for (const pgCode of ['22007', '22008', '23502', '23503']) {
        assert.equal(classifyError({ code: pgCode, status: 400 }), 'VALIDATION_FAILED');
        assert.equal(classifyError({ code: 'SUPABASE_OPERATION_FAILED', postgresCode: pgCode, status: 400 }), 'VALIDATION_FAILED');
    }
    assert.equal(classifyError({ code: '57014', status: 500, message: 'canceling statement due to statement timeout' }), 'REMOTE_UNAVAILABLE');

    const invalidDate = showDataOperationError(new RepositoryError(
        'VALIDATION_FAILED',
        'invalid input syntax for type date: "2026-02-31"',
        { operation: 'invoice:save', details: { status: 400, postgresCode: '22007' } }
    ));
    assert.equal(invalidDate.code, 'VALIDATION_FAILED');
    assert.match(invalidDate.message, /data informada é inválida/i);
    assert.doesNotMatch(invalidDate.message, /indisponível/i);

    const fkError = showDataOperationError(new RepositoryError(
        'VALIDATION_FAILED',
        'insert or update on table violates foreign key constraint',
        { operation: 'invoice:save', details: { status: 409, postgresCode: '23503' } }
    ));
    assert.equal(fkError.code, 'VALIDATION_FAILED');
    assert.match(fkError.message, /vínculo obrigatório/i);

    const timeoutError = showDataOperationError(new RepositoryError(
        'REMOTE_UNAVAILABLE',
        'canceling statement due to statement timeout',
        { operation: 'context:read', details: { status: 500, postgresCode: '57014' } }
    ));
    assert.equal(timeoutError.code, 'REMOTE_UNAVAILABLE');
    assert.match(timeoutError.message, /tempo limite/i);
});

test('PGRST003 direto ou encapsulado indica indisponibilidade sem depender da mensagem', () => {
    assert.equal(classifyError({code: 'PGRST003'}), 'REMOTE_UNAVAILABLE');
    assert.equal(classifyError({details: {postgresCode: 'PGRST003'}}), 'REMOTE_UNAVAILABLE');
    assert.equal(classifyError({status: 403, code: 'PGRST003'}), 'PERMISSION_DENIED');
});
