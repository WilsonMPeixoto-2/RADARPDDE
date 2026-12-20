'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { auth, json, read, report, stats } = require('./reads.cjs');

const school = 'PERF-ESC-001';
const auditRows = 12_000;
const postgresContainer = 'supabase_db_radar-pdde';

function localSql(input) {
    return execFileSync('docker', [
        'exec', '-i', postgresContainer, 'psql', '-X', '-qAt', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'
    ], { input, encoding: 'utf8' }).trim();
}

function seedRecentLogs(actor) {
    localSql(`
        insert into public.administrative_logs (id, school_id, actor_user_id, action, event_at)
        select 'QA-AUDIT-RECENT-' || n, '${school}', '${actor}', 'QA-SINTETICO',
               '2026-12-01'::timestamptz + n * interval '1 minute'
        from generate_series(1, 150) n;
        analyze public.administrative_logs;
    `);
}

function addHistoricalLogs(actor) {
    localSql(`
        insert into public.administrative_logs (id, school_id, actor_user_id, action, details, event_at)
        select 'QA-AUDIT-PAST-' || n, '${school}', '${actor}', 'QA-SINTETICO',
               jsonb_build_object('synthetic', true, 'message', repeat('Evento de teste. ', 30)),
               '2026-01-01'::timestamptz + n * interval '1 minute'
        from generate_series(1, ${auditRows}) n;

        insert into public.audit_events (table_name, record_id, action, old_record, new_record, actor_user_id, occurred_at)
        select 'verifications', 'QA-AUDIT-PAST-' || n, 'UPDATE',
               jsonb_build_object('synthetic', true, 'message', repeat('Anterior. ', 80)),
               jsonb_build_object('synthetic', true, 'message', repeat('Posterior. ', 80)),
               '${actor}', '2026-01-01'::timestamptz + n * interval '1 minute'
        from generate_series(1, ${auditRows}) n;
        analyze public.administrative_logs;
        analyze public.audit_events;
    `);
}

const insertStats = `
    set search_path = public, extensions;
    select jsonb_build_object('calls', coalesce(sum(calls), 0), 'ms', coalesce(sum(total_exec_time), 0))
    from pg_stat_statements
    where not toplevel and query ~* '^insert[[:space:]]+into[[:space:]]+public\\.administrative_logs';
`;

function timedWrites(actor) {
    const before = JSON.parse(localSql(insertStats));
    const result = JSON.parse(localSql(`
        begin;
        set local statement_timeout = '15s';
        set local track_functions = 'pl';
        set local pg_stat_statements.track = 'all';
        set local role authenticated;
        set local request.jwt.claims = '${JSON.stringify({ sub: actor, role: 'authenticated' })}';
        create temporary table qa_audit_timings (ms double precision) on commit drop;
        do $measure$
        declare
            item public.verifications%rowtype;
            saved jsonb;
            next_version integer;
            started_at timestamptz;
        begin
            select * into strict item from public.verifications
            where school_id = '${school}' and competence_id = '2026-11' and program_id = 'BASIC';
            next_version := item.row_version;
            for n in 1..30 loop
                started_at := clock_timestamp();
                saved := public.save_verification_with_log(
                    jsonb_build_object('id', item.id, 'school_id', item.school_id,
                        'competence_id', item.competence_id, 'program_id', item.program_id,
                        'bonification', jsonb_set(item.bonification, '{extCC}',
                            to_jsonb(case when n % 2 = 0 then 'Sim'::text else 'Não'::text end))),
                    next_version,
                    jsonb_build_object('id', 'QA-AUDIT-WRITE-' || n, 'school_id', item.school_id,
                        'action', 'QA-SINTETICO')
                );
                insert into qa_audit_timings values (extract(epoch from clock_timestamp() - started_at) * 1000);
                next_version := (saved #>> '{verification,row_version}')::integer;
                if next_version is distinct from item.row_version + n then
                    raise exception 'Revisão da avaliação sintética divergiu';
                end if;
            end loop;
        end $measure$;
        select jsonb_build_object(
            'writes', count(*), 'totalMs', sum(ms),
            'medianMs', percentile_disc(0.5) within group (order by ms),
            'p95Ms', percentile_disc(0.95) within group (order by ms),
            'capture', (select jsonb_build_object('calls', calls, 'ms', total_time)
                        from pg_stat_xact_user_functions where schemaname = 'public' and funcname = 'capture_audit_event')
        ) from qa_audit_timings;
        rollback;
    `));
    const after = JSON.parse(localSql(insertStats));
    assert.equal(result.writes, 30);
    assert.equal(result.capture?.calls, 30);
    result.administrativeInsert = { calls: after.calls - before.calls, ms: after.ms - before.ms };
    return result;
}

async function readLogPage(key) {
    const url = new URL('http://127.0.0.1:54321/rest/v1/administrative_logs');
    url.search = new URLSearchParams({ select: '*', school_id: `eq.${school}`, order: 'event_at.desc,id.desc', limit: '101' });
    const start = performance.now();
    const response = await fetch(url, {
        headers: { apikey: process.env.PEAK_ANON, Authorization: `Bearer ${key}` },
        redirect: 'error', signal: AbortSignal.timeout(10000)
    });
    assert.equal(response.status, 200);
    const payload = await response.text();
    const rows = JSON.parse(payload);
    assert.equal(rows.length, 101);
    return { status: response.status, ms: Math.round(performance.now() - start), bytes: Buffer.byteLength(payload), ids: rows.map(row => row.id) };
}

async function measure(keys, actor, label) {
    const globalReads = [];
    const logPages = [];
    const currentSnapshot = localSql(`
        begin read only;
        set local role authenticated;
        set local request.jwt.claims = '${JSON.stringify({ sub: actor, role: 'authenticated' })}';
        select md5(payload::text)
        from (select public.read_operational_context('2026-11', array[]::text[]) as payload) result
        where payload->>'competenceId' = '2026-11'
          and jsonb_array_length(payload->'entities'->'verifications') > 0;
        rollback;
    `);
    assert.match(currentSnapshot, /^[0-9a-f]{32}$/, 'Contexto SQL de novembro sem avaliações');
    for (let attempt = 0; attempt < 7; attempt++) {
        const operational = await read(keys, 'global', 0, '2026-11', false);
        assert.equal(operational.status, 200, `Leitura geral com ${label} retornou ${operational.code || operational.status}`);
        assert.ok(operational.bytes > 0, 'A resposta da leitura geral veio vazia');
        const logPage = await readLogPage(keys[0]);
        if (attempt === 0) continue;
        globalReads.push(operational);
        logPages.push(logPage);
    }
    const summary = {
        label, global: { ...stats(globalReads), bytes: globalReads[0].bytes },
        auditPage: { ...stats(logPages), bytes: logPages[0].bytes },
        writes: timedWrites(actor)
    };
    report('AUDIT', summary);
    return { summary, currentSnapshot, pageIds: logPages[0].ids };
}

async function run() {
    const isolated = localSql(`
        select to_regprocedure('public.qa_peak_limits()') is not null
           and exists (select 1 from public.schools where id = '${school}');
    `);
    assert.equal(isolated, 't', 'O banco precisa ser o laboratório descartável com dados sintéticos');
    const keys = await auth();
    const actor = JSON.parse(Buffer.from(keys[0].split('.')[1], 'base64url')).sub;
    assert.match(actor, /^[0-9a-f-]{36}$/i);
    seedRecentLogs(actor);
    const before = await measure(keys, actor, 'referencia');
    addHistoricalLogs(actor);
    const after = await measure(keys, actor, 'historico-ampliado');
    assert.equal(after.currentSnapshot, before.currentSnapshot, 'Leitura operacional mudou ao acrescentar auditoria antiga');
    assert.equal(after.summary.global.bytes, before.summary.global.bytes, 'A resposta HTTP geral mudou de tamanho');
    assert.deepEqual(after.pageIds, before.pageIds, 'A primeira página da auditoria mudou ao acrescentar registros anteriores');
    json('audit-overhead', { auditRowsAddedPerTable: auditRows, sameOperationalContent: true,
        sameFirstAuditPage: true, before: before.summary, after: after.summary });
}

run().catch(error => {
    console.error(error.name, String(error.message).slice(0, 350));
    process.exitCode = 1;
});
