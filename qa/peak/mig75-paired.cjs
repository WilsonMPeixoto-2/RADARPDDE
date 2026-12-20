'use strict';
// Alterna código e cota de CPU no mesmo runner para reduzir efeito da ordem.
const { auth, read, wave, stats, report, json, pause } = require('./reads.cjs');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');

const publishedRlsSql = readFileSync('supabase/migrations/20260919234500_rls_set_based_access.sql', 'utf8');
const publishedGlobalSql = readFileSync('supabase/migrations/20261218053000_optimize_read_operational_context.sql', 'utf8');
const publishedSchoolSql = readFileSync('supabase/migrations/20261004132755_read_school_operational_context.sql', 'utf8');
const candidateMig75Sql = readFileSync('peak-metrics/mig75-candidate.sql', 'utf8');

function extractSlice(source, startMarker, endMarker) {
    const start = source.indexOf(startMarker);
    const end = source.indexOf(endMarker, start);
    assert.ok(start >= 0 && end > start, 'Bloco SQL não localizado: ' + startMarker);
    return source.slice(start, end + endMarker.length);
}

function extractBefore(source, startMarker, beforeMarker) {
    const start = source.indexOf(startMarker);
    const end = source.indexOf(beforeMarker, start);
    assert.ok(start >= 0 && end > start, 'Intervalo SQL não localizado: ' + startMarker);
    return source.slice(start, end).trim();
}

const publishedHelpers = [
    extractSlice(publishedRlsSql, 'create or replace function radar_private.accessible_school_ids()', '$function$;'),
    extractSlice(publishedRlsSql, 'create or replace function radar_private.writable_school_ids()', '$function$;'),
    extractSlice(publishedRlsSql, 'create or replace function radar_private.inventory_cre_school_ids()', '$function$;')
].join('\n\n');

const publishedPolicies = extractBefore(
    publishedRlsSql,
    'alter policy assets_read on public.assets',
    'alter policy verifications_insert on public.verifications'
);

const publishedGlobal = extractSlice(
    publishedGlobalSql,
    'create or replace function public.read_operational_context(',
    '$function$;'
);
const publishedSchool = extractSlice(
    publishedSchoolSql,
    'create or replace function public.read_school_operational_context(',
    '$function$;'
);
const publishedBundle = [
    'begin;',
    'drop function if exists public.read_operational_context_json(text, text[]);',
    publishedHelpers,
    publishedPolicies,
    publishedGlobal,
    publishedSchool,
    "notify pgrst, 'reload schema';",
    'commit;'
].join('\n');

const publishedSelect = extractSlice(publishedGlobalSql.replace(/\r\n/g, '\n'), '    with\n', '    into v_result;')
    .replace(/\s*into v_result;$/, '')
    .trim();
const candidateJsonFunction = extractSlice(
    candidateMig75Sql.replace(/\r\n/g, '\n'),
    'create or replace function public.read_operational_context_json(',
    '$function$;'
);
const candidateSelect = extractSlice(candidateJsonFunction, '    with\n', '    into v_result;')
    .replace(/\s*into v_result;$/, '')
    .trim();

const db = input => execFileSync(
    'docker',
    ['exec', '-i', 'supabase_db_radar-pdde', 'psql', '-X', '-qAt', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'],
    { input, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
).trim();

const quote = s => "'" + String(s).replaceAll("'", "''") + "'";

function explainAs(identity, selectTemplate, month, history) {
    const m = quote(month) + '::text';
    const h = 'array[' + history.map(quote).join(',') + ']::text[]';
    const select = selectTemplate.replace(/\bp_competence_id\b/g, m).replace(/\bv_history_statuses\b/g, h);
    const sql = [
        'begin isolation level repeatable read read only;',
        'set local role authenticated;',
        "set local statement_timeout='8s';",
        'set local search_path=pg_catalog,public;',
        "set local work_mem='8MB';",
        'set local request.jwt.claims=' + quote(JSON.stringify({ sub: identity, role: 'authenticated' })) + ';',
        'explain (analyze, buffers, format json, timing on, summary on) ' + select + ';',
        'rollback;'
    ].join('\n');
    const raw = JSON.parse(db(sql))[0];
    return {
        executionMs: Math.round(raw['Execution Time'] * 100) / 100,
        planningMs: Math.round(raw['Planning Time'] * 100) / 100,
        sharedHit: raw.Plan['Shared Hit Blocks'] || 0,
        sharedRead: raw.Plan['Shared Read Blocks'] || 0,
        tempRead: raw.Plan['Temp Read Blocks'] || 0,
        tempWritten: raw.Plan['Temp Written Blocks'] || 0
    };
}

async function hashes(keys, includeJsonVariant = false) {
    const output = [];
    for (const key of keys) {
        const user = JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).sub;
        assert.match(user, /^[0-9a-f-]{36}$/i);
        const claims = quote(JSON.stringify({ sub: user, role: 'authenticated' }));
        for (const [m, h] of [['2026-11', []], ['2026-10', []], ['2026-11', ['Resolvida', 'Cancelada']]]) {
            const arr = 'array[' + h.map(quote).join(',') + ']::text[]';
            const legacyDigest = db(
                'begin read only; set local role authenticated; set local request.jwt.claims=' + claims
                + "; set local statement_timeout='8s'; select md5(public.read_operational_context("
                + quote(m) + ',' + arr + ")::text) || ':' || md5(public.read_school_operational_context('PERF-ESC-001',"
                + quote(m) + ',' + arr + ')::text); rollback;'
            );
            if (includeJsonVariant) {
                const jsonDigest = db(
                    'begin read only; set local role authenticated; set local request.jwt.claims=' + claims
                    + "; set local statement_timeout='8s'; select md5(public.read_operational_context_json("
                    + quote(m) + ',' + arr + ")::jsonb::text) || ':' || md5(public.read_school_operational_context('PERF-ESC-001',"
                    + quote(m) + ',' + arr + ')::text); rollback;'
                );
                assert.equal(jsonDigest, legacyDigest, 'read_operational_context_json::jsonb divergiu de read_operational_context!');
            }
            output.push(legacyDigest);
        }
    }
    return output;
}

async function readWithSchemaWait(keys, kind, i, month, check, globalRpc) {
    for (let attempt = 0; attempt < 25; attempt += 1) {
        const res = await read(keys, kind, i, month, check, globalRpc);
        if (res.code !== 'PGRST202') return res;
        await pause(100);
    }
    return read(keys, kind, i, month, check, globalRpc);
}

function stat() {
    return JSON.parse(db(readFileSync('qa/peak/stats.sql', 'utf8')));
}

function sumByRpc(rows, rpc, key) {
    return rows.filter(x => x.rpc === rpc).reduce((acc, x) => acc + x[key], 0);
}

async function run() {
    const keys = await auth();
    const firstUser = JSON.parse(Buffer.from(keys[0].split('.')[1], 'base64url')).sub;
    const output = [];
    const checked = new Set();
    const rounds = [
        ['published', '0.5', 0], ['published', '1.0', 0],
        ['candidate', '1.0', 0], ['candidate', '0.5', 0],
        ['candidate', '0.5', 1], ['candidate', '1.0', 1],
        ['published', '1.0', 1], ['published', '0.5', 1]
    ];
    let baseline;

    try {
        for (const [idx, [variant, cpu, trial]] of rounds.entries()) {
            execFileSync('docker', ['update', '--cpus', cpu, 'supabase_db_radar-pdde']);
            const actualCpu = execFileSync('docker', [
                'inspect', '-f', '{{.HostConfig.NanoCpus}}', 'supabase_db_radar-pdde'
            ], { encoding: 'utf8' }).trim();
            assert.equal(Number(actualCpu), Number(cpu) * 1e9, 'Cota de CPU não aplicada');
            report('CPU', { idx, variant, cpu, nanoCpus: Number(actualCpu) });
            const globalRpc = variant === 'candidate' ? 'read_operational_context_json' : 'read_operational_context';
            db(variant === 'published' ? publishedBundle : (candidateMig75Sql + "\nnotify pgrst, 'reload schema';"));
            const controlGlobal = await readWithSchemaWait(keys, 'global', 0, '2026-11', true, globalRpc);
            const controlSchool = await read(keys, 'school', 0, '2026-11', true, globalRpc);
            assert.equal(controlGlobal.valid, true, 'controle global RPC/RLS falhou: ' + variant + ' (' + (controlGlobal.code || controlGlobal.status) + ')');
            assert.equal(controlSchool.valid, true, 'controle escolar RPC/RLS falhou: ' + variant);

            const caseKey = `${variant}/${cpu}`;
            if (!checked.has(caseKey)) {
                const digest = await hashes(keys, variant === 'candidate');
                assert.equal(digest.length, 12);
                if (baseline === undefined) baseline = digest;
                else assert.deepEqual(digest, baseline, 'conteúdo JSONB global ou escolar divergiu sob RLS!');
                report('MIG75_PARITY', { variant, cpu, globalRpc, identities: 4, contexts: 3, globalAndSchoolExact: true });

                const tpl = variant === 'published' ? publishedSelect : candidateSelect;
                const plans = [];
                for (let r = 0; r < 3; r += 1) {
                    plans.push(explainAs(firstUser, tpl, '2026-11', []));
                }
                const historyPlan = explainAs(firstUser, tpl, '2026-11', ['Resolvida', 'Cancelada']);
                report('MIG75_EXPLAIN', { variant, cpu, globalRpc, regular: plans, history: historyPlan });
                checked.add(caseKey);
            }

            const before = stat();
            for (const [n, mode] of [[1, 'global'], [1, 'school'], [26, 'mixed'], [50, 'global'], [50, 'mixed']]) {
                const rows = mode === 'school'
                    ? [await read(keys, 'school', idx, '2026-11', false, globalRpc)]
                    : await wave(keys, n, mode, trial, globalRpc);
                const summary = {
                    idx, variant, cpu, trial, globalRpc, n, mode,
                    ...stats(rows),
                    pool: rows.filter(x => x.code === 'PGRST003').length
                };
                report('MIG75_PAIR', summary);
                output.push({ ...summary, rows });
                json('mig75-paired', output);
                await pause(1000);
            }
            const after = stat();
            for (const rpc of ['global', 'school']) {
                const calls = sumByRpc(after, rpc, 'calls') - sumByRpc(before, rpc, 'calls');
                report('MIG75_PG', {
                    idx, variant, cpu, rpc, calls,
                    meanMs: Math.round((sumByRpc(after, rpc, 'totalExecMs') - sumByRpc(before, rpc, 'totalExecMs')) / Math.max(1, calls)),
                    tempWritten: sumByRpc(after, rpc, 'tempWrite') - sumByRpc(before, rpc, 'tempWrite'),
                    sharedRead: sumByRpc(after, rpc, 'blocksRead') - sumByRpc(before, rpc, 'blocksRead')
                });
            }
        }
    } finally {
        // Deixa Migration 75 instalada e o schema cache do PostgREST atualizado para o peak-local.spec.js subsequente.
        db(candidateMig75Sql + "\nnotify pgrst, 'reload schema';");
    }

    const recovery = await readWithSchemaWait(keys, 'global', 0, '2026-11', true, 'read_operational_context_json');
    assert.equal(recovery.valid, true);
    report('MIG75_RECOVERY', { valid: true, rpc: 'read_operational_context_json', ms: recovery.ms });
}

run().catch(error => {
    console.error(error.name, String(error.message).slice(0, 300));
    process.exitCode = 1;
});
