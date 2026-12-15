#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baselineRef = '27d589cf1e45cd23fdb55e739cf550558fe70122';
const relative = 'ops/document-intelligence-poc/local-pdf-pilot';
const hash = data => createHash('sha256').update(data).digest('hex');
assert.equal(process.platform, 'linux');
assert.equal(process.version, 'v26.15.0');
assert.ok(process.env.RUNNER_TEMP, 'disposable CI only');

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-document-io-bench-'));
const evidence = path.join(process.env.RUNNER_TEMP, 'radar-document-hash-evidence');
fs.mkdirSync(evidence, { recursive: true });
const report = { baselineRef, candidateRef: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), node: process.version, workload: 'local CLI identity verification; synthetic byte files and text manifest; not PDF extraction', samples: [] };
const save = () => fs.writeFileSync(path.join(evidence, 'report.json'), JSON.stringify(report, null, 2) + '\n');
try {
    const baselineDir = path.join(directory, 'baseline', relative);
    fs.mkdirSync(baselineDir, { recursive: true });
    for (const filename of ['run.mjs', 'analyze.mjs']) {
        const source = execFileSync('git', ['show', baselineRef + ':' + relative + '/' + filename], { cwd: root });
        fs.writeFileSync(path.join(baselineDir, filename), source);
    }
    assert.equal(hash(fs.readFileSync(path.join(root, relative, 'analyze.mjs'))), hash(fs.readFileSync(path.join(baselineDir, 'analyze.mjs'))), 'analysis rules must be identical');
    const inputDir = path.join(directory, 'inputs');
    fs.mkdirSync(inputDir);
    const sizesMiB = [16, 32, 48, 64];
    const documents = [];
    for (const [index, size] of sizesMiB.entries()) {
        const sourcePath = path.join(inputDir, 'synthetic-' + index + '.pdf');
        const block = Buffer.alloc(1024 * 1024, index + 1);
        const digest = createHash('sha256');
        const fd = fs.openSync(sourcePath, 'wx', 0o600);
        try {
            for (let i = 0; i < size; i++) {
                fs.writeFileSync(fd, block);
                digest.update(block);
            }
        } finally { fs.closeSync(fd); }
        const text = 'CEC DO/A ESCOLA SINTETICA ' + index + '\nCNPJ 00.000.000/0000-00\nTERMO DE COMPROMISSO\nPERÍODO: de 01 a 31 de agosto de 2025\nDeclaração para a Solução BB Gestão Ágil.\n';
        const sha256 = digest.digest('hex');
        documents.push({ id: 'synthetic-' + index, source: { path: sourcePath, pdfSha256: sha256, version: 'sha256:' + sha256 }, pageCount: 1, pages: [{ page: 1, text, textSha256: hash(text) }], textSha256: hash(text) });
    }
    const manifestPath = path.join(inputDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify({ schemaVersion: 1, synthetic: true, extractor: { version: 'synthetic-manifest/1' }, documents }), { mode: 0o600 });
    report.fileSizesMiB = sizesMiB;
    report.totalMiB = sizesMiB.reduce((sum, size) => sum + size, 0);
    const clis = { baseline: path.join(baselineDir, 'run.mjs'), candidate: path.join(root, relative, 'run.mjs') };
    let referenceDigest;
    for (let attempt = 1; attempt <= 3; attempt++) {
        for (const variant of attempt % 2 ? ['baseline', 'candidate'] : ['candidate', 'baseline']) {
            const output = path.join(inputDir, variant + '-' + attempt + '.json');
            const timePath = path.join(directory, 'time.txt');
            const result = spawnSync('/usr/bin/time', ['-f', '%e %U %S %M', '-o', timePath, process.execPath, clis[variant], '--manifest', manifestPath, '--output', output, '--target-exercise', '2025'], { encoding: 'utf8', timeout: 60000 });
            assert.equal(result.status, 0, 'synthetic CLI failed: ' + variant);
            const analysis = JSON.parse(fs.readFileSync(output, 'utf8'));
            assert.equal(analysis.execution.currentPdfBytesVerified, true);
            assert.equal(analysis.documents.length, documents.length);
            const internalMs = analysis.execution.analysisAndByteVerificationMs;
            delete analysis.execution;
            const outputDigest = hash(JSON.stringify(analysis));
            referenceDigest ??= outputDigest;
            assert.equal(outputDigest, referenceDigest, 'analysis changed');
            const [wallSec, userSec, systemSec, peakRssKiB] = fs.readFileSync(timePath, 'utf8').trim().split(/\s+/).map(Number);
            const sample = { variant, attempt, wallSec, userSec, systemSec, peakRssKiB, internalMs, outputDigest };
            report.samples.push(sample);
            save();
            console.log(JSON.stringify(sample));
        }
    }
    const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length / 2)];
    report.summary = Object.fromEntries(['baseline','candidate'].map(variant => {
        const samples = report.samples.filter(x => x.variant === variant);
        return [variant, Object.fromEntries(['wallSec','peakRssKiB','internalMs'].map(key => [key, median(samples.map(x => x[key]))]))];
    }));
    report.identicalAnalysis = true;
    report.analysisSha256 = referenceDigest;
    save();
    console.log('RADAR_DOCUMENT_HASH_SUMMARY ' + JSON.stringify({ ...report, samples: undefined }));
} finally {
    fs.rmSync(directory, { recursive: true, force: true });
}
