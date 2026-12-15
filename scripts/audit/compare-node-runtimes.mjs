#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const mode = process.argv[2];

async function probe() {
    if (mode === 'build') {
        assert.equal(process.env.VERCEL_ENV, 'preview');
        const { buildVercelArtifact } = await import('../build-vercel.mjs');
        const { copyControllerGuideAssets } = await import('../copy-controller-guide-assets.mjs');
        const { buildVercelOutput } = await import('../build-vercel-output.mjs');
        const result = await buildVercelArtifact();
        assert.equal(result.manifest.dataMode, 'local');
        assert.equal(result.manifest.supabaseRepositoryEnabled, false);
        await copyControllerGuideAssets();
        await buildVercelOutput();
        return;
    }
    assert.ok(['buffer', 'stream', 'http'].includes(mode));
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'radar-node-io-'));
    const file = path.join(dir, 'synthetic.bin');
    const size = 16 * 1024 * 1024;
    const chunk = Buffer.alloc(1024 * 1024, 0x5a);
    const expected = createHash('sha256');
    let server;
    try {
        const handle = await fsp.open(file, 'wx');
        try {
            for (let i = 0; i < 16; i++) {
                await handle.writeFile(chunk);
                expected.update(chunk);
            }
        } finally { await handle.close(); }
        const digest = expected.digest('hex');
        const begin = performance.now();
        if (mode === 'buffer') {
            for (let i = 0; i < 8; i++) {
                const data = await fsp.readFile(file);
                assert.equal(data.length, size);
                assert.equal(hash(data), digest);
            }
        } else if (mode === 'stream') {
            for (let i = 0; i < 8; i++) {
                const h = createHash('sha256');
                let length = 0;
                for await (const block of fs.createReadStream(file)) {
                    h.update(block);
                    length += block.length;
                }
                assert.equal(length, size);
                assert.equal(h.digest('hex'), digest);
            }
        } else {
            const { startRadarServer } = await import('../serve-radar.mjs');
            server = await startRadarServer({ root: dir, host: '127.0.0.1', port: 0, log: false });
            const url = 'http://127.0.0.1:' + server.address().port + '/synthetic.bin';
            for (let i = 0; i < 2; i++) {
                await Promise.all(Array.from({ length: 4 }, async () => {
                    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
                    assert.equal(response.status, 200);
                    const data = Buffer.from(await response.arrayBuffer());
                    assert.equal(data.length, size);
                    assert.equal(hash(data), digest);
                }));
            }
        }
        console.log(JSON.stringify({ mode, bytes: size * 8, digest, elapsedMs: performance.now() - begin }));
    } finally {
        if (server) {
            server.closeAllConnections();
            await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
        }
        await fsp.rm(dir, { recursive: true, force: true });
    }
}

function treeDigest(dir) {
    const entries = [];
    function walk(current) {
        for (const item of fs.readdirSync(current, { withFileTypes: true })) {
            const full = path.join(current, item.name);
            if (item.isDirectory()) walk(full);
            else if (item.isFile()) entries.push([path.relative(dir, full).split(path.sep).join('/'), hash(fs.readFileSync(full))]);
            else throw new Error('unexpected file kind: ' + item.name);
        }
    }
    walk(dir);
    entries.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
    return { count: entries.length, sha256: hash(JSON.stringify(entries)) };
}

function runComparison() {
    assert.equal(process.platform, 'linux', 'uses GNU time');
    assert.ok(process.env.RUNNER_TEMP, 'only in an isolated CI runner');
    const dir = path.join(process.env.RUNNER_TEMP, 'radar-node-comparison');
    fs.mkdirSync(dir, { recursive: true });
    const binaries = { '24': process.env.RADAR_BENCH_NODE24, '26': process.execPath };
    const expected = { '24': 'v24.24.0', '26': 'v26.15.0' };
    for (const version of Object.keys(binaries)) {
        assert.ok(path.isAbsolute(binaries[version]), 'expected absolute Node binary');
        assert.equal(execFileSync(binaries[version], ['--version'], { encoding: 'utf8' }).trim(), expected[version]);
    }
    assert.equal(process.env.RADAR_BENCH_NPM, '12.2.3');
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    const lockPath = path.join(root, 'package-lock.json');
    const lockSha = hash(fs.readFileSync(lockPath));
    const report = { commit, lockSha, node: expected, npmInstall: process.env.RADAR_BENCH_NPM, runner: { platform: process.platform, arch: process.arch, cpus: os.cpus().length, cpu: os.cpus()[0]?.model, totalMemory: os.totalmem(), release: os.release() }, samples: [] };
    const save = () => fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(RADAR_|VERCEL_|NODE_OPTIONS$)/i.test(key)));
    Object.assign(env, { VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_SHA: commit, TZ: 'UTC' });
    const testFiles = fs.readdirSync(path.join(root, 'tests/unit')).filter(x => x.endsWith('.test.js')).sort().map(x => 'tests/unit/' + x);
    const probePath = fileURLToPath(import.meta.url);
    const run = (version, stage, attempt, args) => {
        const label = version + '-' + stage + '-' + attempt;
        const metrics = path.join(dir, label + '.time');
        const log = path.join(dir, label + '.log');
        const fd = fs.openSync(log, 'w');
        let result;
        try {
            result = spawnSync('/usr/bin/time', ['-f', '%e %U %S %M', '-o', metrics, binaries[version], ...args], {
                cwd: root,
                env: { ...env, PATH: path.dirname(binaries[version]) + path.delimiter + env.PATH },
                stdio: ['ignore', fd, fd],
                timeout: 300000
            });
        } finally { fs.closeSync(fd); }
        const raw = fs.existsSync(metrics) ? fs.readFileSync(metrics, 'utf8').trim().split('\n').at(-1) : '';
        const [wallSec, userSec, systemSec, maxRssKiB] = raw.split(/\s+/).map(Number);
        const sample = { version, stage, attempt, exit: result.status, signal: result.signal, wallSec, userSec, systemSec, maxRssKiB };
        if (result.error) sample.error = result.error.message;
        if (result.status === 0 && stage === 'build') sample.output = treeDigest(path.join(root, '.vercel/output'));
        if (result.status === 0 && ['buffer', 'stream', 'http'].includes(stage)) {
            sample.probe = JSON.parse(fs.readFileSync(log, 'utf8').trim().split('\n').at(-1));
        }
        report.samples.push(sample);
        save();
        console.log(JSON.stringify(sample));
    };
    save();
    // Compatibility once per version. All timing samples use the same worktree and installed node_modules.
    for (const version of ['24', '26']) run(version, 'unit', 1, ['--test', '--test-concurrency=2', ...testFiles]);
    // Interleave variants to reduce order effects; no comparison between different application commits.
    for (let i = 1; i <= 3; i++) {
        const order = i % 2 ? ['24', '26'] : ['26', '24'];
        for (const stage of ['build', 'buffer', 'stream', 'http']) {
            for (const version of order) run(version, stage, i, [probePath, stage]);
        }
    }
    assert.equal(hash(fs.readFileSync(lockPath)), lockSha, 'lockfile was changed');
    const failed = report.samples.filter(s => s.exit !== 0 || s.error);
    const outputs = report.samples.filter(s => s.stage === 'build').map(s => s.output);
    const identicalOutputs = outputs.length === 6 && outputs.every(x => x && x.sha256 === outputs[0]?.sha256 && x.count === outputs[0]?.count);
    const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length / 2)];
    report.summary = Object.fromEntries(['build','buffer','stream','http'].map(stage => [stage, Object.fromEntries(['24','26'].map(version => {
        const samples = report.samples.filter(s => s.stage === stage && s.version === version && s.exit === 0);
        return [version, { samples: samples.length, medianWallSec: samples.length ? median(samples.map(s => s.wallSec)) : null, medianPeakRssKiB: samples.length ? median(samples.map(s => s.maxRssKiB)) : null, medianProbeMs: stage !== 'build' && samples.length ? median(samples.map(s => s.probe.elapsedMs)) : null }];
    }))]));
    report.identicalOutputs = identicalOutputs;
    report.failed = failed.map(s => ({ version: s.version, stage: s.stage, attempt: s.attempt, exit: s.exit, signal: s.signal }));
    save();
    console.log('RADAR_NODE_COMPARISON_SUMMARY ' + JSON.stringify({ summary: report.summary, identicalOutputs, failed: report.failed, commit, lockSha }));
    if (failed.length || !identicalOutputs) process.exitCode = 1;
}

if (mode) await probe();
else runComparison();
