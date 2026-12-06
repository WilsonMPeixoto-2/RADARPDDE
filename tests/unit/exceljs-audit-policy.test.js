'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

const POLICY_URL = pathToFileURL(
    path.resolve(__dirname, '../../scripts/check-exceljs-audit-policy.mjs')
).href;

function advisory(id, severity = 'high') {
    return {
        source: id === 'GHSA-mh99-v99m-4gvg' ? 1124334 : 1119441,
        name: id === 'GHSA-mh99-v99m-4gvg' ? 'brace-expansion' : 'uuid',
        dependency: id === 'GHSA-mh99-v99m-4gvg' ? 'brace-expansion' : 'uuid',
        title: id,
        url: `https://github.com/advisories/${id}`,
        severity
    };
}

function entry(name, via, effects, { severity = 'high', isDirect = false } = {}) {
    return {
        severity,
        isDirect,
        via,
        effects,
        range: '*',
        nodes: [`node_modules/${name}`],
        fixAvailable: false
    };
}

function allowedReport() {
    return {
        auditReportVersion: 2,
        vulnerabilities: {
            'brace-expansion': entry('brace-expansion', [advisory('GHSA-mh99-v99m-4gvg')], ['minimatch']),
            minimatch: entry('minimatch', ['brace-expansion'], ['glob', 'readdir-glob']),
            glob: entry('glob', ['minimatch'], ['archiver-utils', 'rimraf']),
            'archiver-utils': entry('archiver-utils', ['glob'], ['archiver', 'zip-stream']),
            archiver: entry('archiver', ['archiver-utils'], ['exceljs']),
            'readdir-glob': entry('readdir-glob', ['minimatch'], ['archiver']),
            'zip-stream': entry('zip-stream', ['archiver-utils'], ['archiver']),
            rimraf: entry('rimraf', ['glob'], ['exceljs']),
            exceljs: entry('exceljs', ['archiver'], [], { isDirect: true })
        },
        metadata: {
            vulnerabilities: { info: 0, low: 0, moderate: 0, high: 9, critical: 0, total: 9 }
        }
    };
}

function stylelintBracesReport() {
    return {
        auditReportVersion: 2,
        vulnerabilities: {
            braces: entry('braces', [advisory('GHSA-vfj7-8cjw-p6xm')], ['micromatch']),
            micromatch: entry('micromatch', ['braces'], ['fast-glob', 'globby', 'stylelint']),
            'fast-glob': entry('fast-glob', ['micromatch'], ['globby', 'stylelint']),
            globby: entry('globby', ['fast-glob', 'micromatch'], ['stylelint']),
            stylelint: entry('stylelint', ['fast-glob', 'globby', 'micromatch'], ['stylelint-config-recommended'], { isDirect: true }),
            'stylelint-config-recommended': entry('stylelint-config-recommended', ['stylelint'], [], { isDirect: true })
        },
        metadata: {
            vulnerabilities: { info: 0, low: 0, moderate: 0, high: 6, critical: 0, total: 6 }
        }
    };
}

function minimatchAmplificationReport() {
    return {
        auditReportVersion: 2,
        vulnerabilities: {
            '@eslint-community/eslint-utils': entry('@eslint-community/eslint-utils', ['eslint'], ['eslint'], { severity: 'moderate' }),
            '@eslint/config-array': entry('@eslint/config-array', ['minimatch'], ['eslint'], { severity: 'moderate' }),
            '@eslint/js': entry('@eslint/js', ['eslint'], [], { severity: 'moderate', isDirect: true }),
            archiver: entry('archiver', ['archiver-utils', 'readdir-glob', 'zip-stream'], ['exceljs'], { severity: 'moderate' }),
            'archiver-utils': entry('archiver-utils', ['glob'], ['archiver', 'zip-stream'], { severity: 'moderate' }),
            eslint: entry('eslint', ['@eslint-community/eslint-utils', '@eslint/config-array', 'minimatch'], ['@eslint-community/eslint-utils', '@eslint/js', 'eslint-plugin-no-unsanitized', 'eslint-plugin-playwright'], { severity: 'moderate', isDirect: true }),
            'eslint-plugin-no-unsanitized': entry('eslint-plugin-no-unsanitized', ['eslint'], [], { severity: 'moderate', isDirect: true }),
            'eslint-plugin-playwright': entry('eslint-plugin-playwright', ['eslint'], [], { severity: 'moderate', isDirect: true }),
            exceljs: entry('exceljs', ['archiver'], [], { severity: 'moderate', isDirect: true }),
            glob: entry('glob', ['minimatch'], ['archiver-utils', 'rimraf'], { severity: 'moderate' }),
            minimatch: entry('minimatch', [advisory('GHSA-g3hv-75wg-m249', 'moderate')], ['@eslint/config-array', 'eslint', 'glob', 'readdir-glob'], { severity: 'moderate' }),
            'readdir-glob': entry('readdir-glob', ['minimatch'], ['archiver'], { severity: 'moderate' }),
            rimraf: entry('rimraf', ['glob'], [], { severity: 'moderate' }),
            'zip-stream': entry('zip-stream', ['archiver-utils'], ['archiver'], { severity: 'moderate' })
        },
        metadata: {
            vulnerabilities: { info: 0, low: 0, moderate: 14, high: 0, critical: 0, total: 14 }
        }
    };
}

function minimatchAmplificationLockfile() {
    return {
        packages: {
            'node_modules/exceljs': { dependencies: { unzipper: '^0.10.11' } },
            'node_modules/unzipper': { dependencies: { fstream: '^1.0.12' } },
            'node_modules/fstream': { dependencies: { rimraf: '2' } },
            'node_modules/rimraf': { dependencies: { glob: '^7.1.3' } },
            'node_modules/glob': { dependencies: { minimatch: '^3.1.1' } },
            'node_modules/eslint': {
                dependencies: {
                    '@eslint-community/eslint-utils': '^4.9.1',
                    '@eslint/config-array': '^0.23.0',
                    minimatch: '^10.2.6'
                }
            },
            'node_modules/@eslint/config-array': { dependencies: { minimatch: '^10.2.4' } }
        }
    };
}

test('aceita somente o advisory remanescente da cadeia glob nos caminhos documentados', async () => {
    const policy = await import(POLICY_URL);
    const result = policy.evaluateAuditReport(allowedReport());

    assert.equal(result.passed, true);
    assert.equal(result.counts.high, 9);
    assert.equal(result.counts.moderate, 0);
    assert.deepEqual(new Set(result.accepted.map(item => item.advisory)), new Set([
        'GHSA-mh99-v99m-4gvg'.toUpperCase()
    ]));
    assert.deepEqual(result.violations, []);
});

test('bloqueia pacote transitivo da exceção ExcelJS quando ele aparece como dependência direta', async () => {
    const policy = await import(POLICY_URL);
    const report = allowedReport();
    report.vulnerabilities.glob.isDirect = true;

    const result = policy.evaluateAuditReport(report);

    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => (
        item.code === 'PACKAGE_OUTSIDE_ALLOWED_PATH'
        && item.packageName === 'glob'
        && item.advisory === 'GHSA-MH99-V99M-4GVG'
    )));
});

test('não mantém allowlist para o advisory histórico de braces removido pelo Stylelint 18', async () => {
    const policy = await import(POLICY_URL);
    const result = policy.evaluateAuditReport(stylelintBracesReport());

    assert.equal(policy.ALLOWED_ADVISORIES.has('GHSA-VFJ7-8CJW-P6XM'), false);
    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => (
        item.code === 'NEW_ADVISORY'
        && item.advisory === 'GHSA-VFJ7-8CJW-P6XM'
    )));
});

test('aceita o advisory moderado recente de minimatch apenas nas cadeias documentadas de tooling e ExcelJS', async () => {
    const policy = await import(POLICY_URL);
    const report = minimatchAmplificationReport();
    const withoutLock = policy.evaluateAuditReport(report);
    assert.equal(withoutLock.passed, false);
    assert.ok(withoutLock.violations.some(item => (
        item.packageName === 'rimraf'
        && item.code === 'PACKAGE_OUTSIDE_ALLOWED_PATH'
    )));

    const result = policy.evaluateAuditReport(report, minimatchAmplificationLockfile());

    assert.equal(result.passed, true);
    assert.equal(result.counts.moderate, 14);
    assert.deepEqual(new Set(result.accepted.map(item => item.advisory)), new Set([
        'GHSA-G3HV-75WG-M249'
    ]));
    assert.deepEqual(result.violations, []);
});

test('bloqueia o advisory de minimatch fora das cadeias explicitamente autorizadas', async () => {
    const policy = await import(POLICY_URL);
    const report = minimatchAmplificationReport();
    report.vulnerabilities['runtime-package'] = entry(
        'runtime-package',
        ['minimatch'],
        [],
        { severity: 'moderate', isDirect: true }
    );
    report.vulnerabilities.minimatch.effects.push('runtime-package');
    report.metadata.vulnerabilities.moderate += 1;
    report.metadata.vulnerabilities.total += 1;

    const result = policy.evaluateAuditReport(report, minimatchAmplificationLockfile());

    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => (
        item.code === 'PACKAGE_OUTSIDE_ALLOWED_PATH'
        && item.advisory === 'GHSA-G3HV-75WG-M249'
    )));
});

test('rejeita entrada de auditoria incompleta em vez de tratá-la como limpa', async () => {
    const policy = await import(POLICY_URL);
    const report = stylelintBracesReport();
    delete report.vulnerabilities.braces.nodes;

    const result = policy.evaluateAuditReport(report);

    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => (
        item.code === 'INVALID_AUDIT_ENTRY' && item.packageName === 'braces'
    )));
});

test('rejeita metadados de auditoria que não correspondem às vulnerabilidades recebidas', async () => {
    const policy = await import(POLICY_URL);
    const report = stylelintBracesReport();
    report.metadata.vulnerabilities.high = 5;
    report.metadata.vulnerabilities.total = 5;

    const result = policy.evaluateAuditReport(report);

    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => item.code === 'AUDIT_COUNT_MISMATCH'));
});

test('bloqueia a vulnerabilidade de uuid se ela reaparecer na árvore ExcelJS', async () => {
    const policy = await import(POLICY_URL);
    const report = allowedReport();
    report.vulnerabilities.uuid = entry(
        'uuid',
        [advisory('GHSA-w5hq-g745-h8pq', 'moderate')],
        ['exceljs'],
        { severity: 'moderate' }
    );
    report.vulnerabilities.exceljs.via.push('uuid');
    report.metadata.vulnerabilities.moderate = 1;
    report.metadata.vulnerabilities.total += 1;

    const result = policy.evaluateAuditReport(report);

    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => (
        item.code === 'NEW_ADVISORY'
        && item.advisory === 'GHSA-W5HQ-G745-H8PQ'
    )));
});

test('bloqueia advisory novo mesmo quando a severidade não é crítica', async () => {
    const policy = await import(POLICY_URL);
    const report = allowedReport();
    report.vulnerabilities['new-package'] = entry('new-package', [advisory('GHSA-aaaa-bbbb-cccc')], []);
    report.metadata.vulnerabilities.high += 1;
    report.metadata.vulnerabilities.total += 1;

    const result = policy.evaluateAuditReport(report);

    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => item.code === 'NEW_ADVISORY'));
});

test('bloqueia vulnerabilidade crítica independentemente do pacote ou advisory', async () => {
    const policy = await import(POLICY_URL);
    const report = allowedReport();
    report.vulnerabilities.exceljs = entry(
        'exceljs',
        [advisory('GHSA-mh99-v99m-4gvg')],
        [],
        { severity: 'critical', isDirect: true }
    );
    report.metadata.vulnerabilities.high -= 1;
    report.metadata.vulnerabilities.critical = 1;

    const result = policy.evaluateAuditReport(report);

    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => item.code === 'CRITICAL_VULNERABILITY'));
});

test('bloqueia o advisory conhecido quando aparece fora do caminho autorizado', async () => {
    const policy = await import(POLICY_URL);
    const report = allowedReport();
    report.vulnerabilities['unrelated-package'] = entry('unrelated-package', [advisory('GHSA-mh99-v99m-4gvg')], []);
    report.metadata.vulnerabilities.high += 1;
    report.metadata.vulnerabilities.total += 1;

    const result = policy.evaluateAuditReport(report);

    assert.equal(result.passed, false);
    assert.ok(result.violations.some(item => item.code === 'PACKAGE_OUTSIDE_ALLOWED_PATH'));
});

test('confere que o bundle versionado é idêntico ao distribuído pelo pacote', async () => {
    const policy = await import(POLICY_URL);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-exceljs-policy-'));
    fs.mkdirSync(path.join(root, 'node_modules/exceljs/dist'), { recursive: true });
    fs.mkdirSync(path.join(root, 'vendor'), { recursive: true });
    fs.writeFileSync(path.join(root, 'node_modules/exceljs/dist/exceljs.min.js'), 'bundle-oficial');
    fs.writeFileSync(path.join(root, 'vendor/exceljs.min.js'), 'bundle-oficial');

    assert.deepEqual(policy.verifyBundleIdentity(root), { bytes: 14 });

    fs.writeFileSync(path.join(root, 'vendor/exceljs.min.js'), 'bundle-alterado');
    assert.throws(() => policy.verifyBundleIdentity(root), /diverge do bundle oficial/);
});

test('bloqueia capacidades de Node e writer streaming no runtime do Excel SME', async () => {
    const policy = await import(POLICY_URL);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-exceljs-runtime-'));
    for (const relativePath of policy.RUNTIME_FILES) {
        const target = path.join(root, relativePath);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, "'use strict';\n");
    }

    assert.deepEqual(policy.verifyRuntimeScope(root), { checkedFiles: policy.RUNTIME_FILES.length });

    fs.writeFileSync(path.join(root, policy.RUNTIME_FILES[0]), "const fs = require('node:fs');\n");
    assert.throws(() => policy.verifyRuntimeScope(root), /capacidades fora da exceção/);
});

function picomatchOnlyReport() {
  return {
    auditReportVersion: 2,
    vulnerabilities: {
      'dependency-cruiser': entry('dependency-cruiser', ['picomatch'], [], { isDirect: true }),
      fdir: entry('fdir', ['picomatch'], ['tinyglobby']),
      knip: entry('knip', ['picomatch', 'tinyglobby'], [], { isDirect: true }),
      picomatch: entry('picomatch', [{
        name: 'picomatch',
        url: 'https://github.com/advisories/GHSA-fc5q-39xc-vjpf',
        severity: 'high'
      }], ['dependency-cruiser', 'fdir', 'knip', 'stylelint', 'tinyglobby']),
      stylelint: entry('stylelint', ['picomatch', 'tinyglobby'], ['stylelint-config-recommended'], { isDirect: true }),
      'stylelint-config-recommended': entry('stylelint-config-recommended', ['stylelint'], [], { isDirect: true }),
      tinyglobby: entry('tinyglobby', ['fdir', 'picomatch'], ['knip', 'stylelint'])
    },
    metadata: {
      vulnerabilities: { info: 0, low: 0, moderate: 0, high: 7, critical: 0, total: 7 }
    }
  };
}
function picomatchOnlyLockfile() {
  const names = Object.keys(picomatchOnlyReport().vulnerabilities);
  return { packages: Object.fromEntries(names.map(name => ['node_modules/' + name, { dev: true }])) };
}
test('permite temporariamente apenas o advisory picomatch nos sete caminhos dev', async () => {
  const policy = await import(POLICY_URL);
  const result = policy.evaluateAuditReport(picomatchOnlyReport(), picomatchOnlyLockfile(), new Date('2026-11-18T00:00:00Z'));
  assert.equal(result.passed, true, JSON.stringify(result.violations));
  assert.equal(result.accepted.length, 7);
  assert.ok(result.accepted.every(v => v.advisory === 'GHSA-FC5Q-39XC-VJPF'));
});
test('bloqueia se a vulnerabilidade passar a ser dependência de runtime', async () => {
  const policy = await import(POLICY_URL);
  const lock = picomatchOnlyLockfile();
  lock.packages['node_modules/picomatch'].dev = false;
  const result = policy.evaluateAuditReport(picomatchOnlyReport(), lock, new Date('2026-11-18T00:00:00Z'));
  assert.equal(result.passed, false);
  assert.ok(result.violations.some(v => v.code === 'DEV_ONLY_SCOPE_VIOLATION' && v.packageName === 'picomatch'));
});
test('bloqueia pacote novo como consumidor direto da exceção', async () => {
  const policy = await import(POLICY_URL);
  const report = picomatchOnlyReport();
  report.vulnerabilities.fdir.isDirect = true;
  const result = policy.evaluateAuditReport(report, picomatchOnlyLockfile(), new Date('2026-11-18T00:00:00Z'));
  assert.equal(result.passed, false);
  assert.ok(result.violations.some(v => v.code === 'PACKAGE_OUTSIDE_ALLOWED_PATH'));
});
test('bloqueia qualquer consumidor de picomatch fora do alcance conhecido', async () => {
  const policy = await import(POLICY_URL);
  const report = picomatchOnlyReport();
  report.vulnerabilities.picomatch.effects.push('unexpected-consumer');
  const result = policy.evaluateAuditReport(report, picomatchOnlyLockfile(), new Date('2026-11-18T00:00:00Z'));
  assert.equal(result.passed, false);
  assert.ok(result.violations.some(v => v.code === 'PACKAGE_OUTSIDE_ALLOWED_PATH'));
});
test('reabre bloqueio após vencimento da aceitação de risco', async () => {
  const policy = await import(POLICY_URL);
  const result = policy.evaluateAuditReport(picomatchOnlyReport(), picomatchOnlyLockfile(), new Date('2026-12-19T00:00:00Z'));
  assert.equal(result.passed, false);
  assert.ok(result.violations.some(v => v.code === 'RISK_ACCEPTANCE_EXPIRED'));
});
test('não admite vulnerabilidade crítica ou advisory novo na exceção', async () => {
  const policy = await import(POLICY_URL);
  const report = picomatchOnlyReport();
  report.vulnerabilities.picomatch.severity = 'critical';
  report.metadata.vulnerabilities.high -= 1;
  report.metadata.vulnerabilities.critical += 1;
  const critical = policy.evaluateAuditReport(report, picomatchOnlyLockfile(), new Date('2026-11-18T00:00:00Z'));
  assert.equal(critical.passed, false);
  assert.ok(critical.violations.some(v => v.code === 'CRITICAL_VULNERABILITY'));
  const added = picomatchOnlyReport();
  added.vulnerabilities['unknown-package'] = entry('unknown-package', [{ url: 'https://github.com/advisories/GHSA-AAAA-BBBB-CCCC' }], []);
  added.metadata.vulnerabilities.high += 1;
  added.metadata.vulnerabilities.total += 1;
  const extra = policy.evaluateAuditReport(added, picomatchOnlyLockfile(), new Date('2026-11-18T00:00:00Z'));
  assert.equal(extra.passed, false);
  assert.ok(extra.violations.some(v => v.code === 'NEW_ADVISORY'));
});


function globBaselineReport() {
    const m = { severity: 'moderate' };
    const report = {
        auditReportVersion: 2,
        vulnerabilities: {
            archiver: entry('archiver', ['archiver-utils', 'zip-stream'], ['exceljs'], m),
            'archiver-utils': entry('archiver-utils', ['glob'], ['archiver', 'zip-stream'], m),
            exceljs: entry('exceljs', ['archiver'], [], { ...m, isDirect: true }),
            glob: entry('glob', [{ name: 'glob', url: 'https://github.com/advisories/GHSA-c6wh-w8c3-cv3g', severity: 'moderate' }], ['archiver-utils', 'rimraf'], m),
            rimraf: entry('rimraf', ['glob'], [], m),
            'zip-stream': entry('zip-stream', ['archiver-utils'], ['archiver'], m)
        },
        metadata: { vulnerabilities: { info: 0, low: 0, moderate: 6, high: 0, critical: 0, total: 6 } }
    };
    report.vulnerabilities['archiver-utils'].nodes.push('node_modules/zip-stream/node_modules/archiver-utils');
    return report;
}
function globBaselineLockfile() {
    return { packages: {
        "node_modules/archiver": {
            "version": "5.3.2",
            "integrity": "sha512-+25nxyyznAXF7Nef3y0EbBeqmGZgeN/BxHX29Rs39djAfaFalmQ89SE6CWyDCHzGL0yt/ycBtNOmGTW0FyGWNw==",
            "dependencies": {
                "archiver-utils": "^2.1.0",
                "async": "^3.2.4",
                "buffer-crc32": "^0.2.1",
                "readable-stream": "^3.6.0",
                "readdir-glob": "^1.1.2",
                "tar-stream": "^2.2.0",
                "zip-stream": "^4.1.0"
            }
        },
        "node_modules/archiver-utils": {
            "version": "2.1.0",
            "integrity": "sha512-bEL/yUb/fNNiNTuUz979Z0Yg5L+LzLxGJz8x79lYmR54fmTIb6ob/hNQgkQnIUDWIFjZVQwl9Xs356I6BAMHfw==",
            "dependencies": {
                "glob": "^7.1.4",
                "graceful-fs": "^4.2.0",
                "lazystream": "^1.0.0",
                "lodash.defaults": "^4.2.0",
                "lodash.difference": "^4.5.0",
                "lodash.flatten": "^4.4.0",
                "lodash.isplainobject": "^4.0.6",
                "lodash.union": "^4.6.0",
                "normalize-path": "^3.0.0",
                "readable-stream": "^2.0.0"
            }
        },
        "node_modules/zip-stream/node_modules/archiver-utils": {
            "version": "3.0.4",
            "integrity": "sha512-KVgf4XQVrTjhyWmx6cte4RxonPLR9onExufI1jhvw/MQ4BB6IsZD5gT8Lq+u/+pRkWna/6JoHpiQioaqFP5Rzw==",
            "dependencies": {
                "glob": "^7.2.3",
                "graceful-fs": "^4.2.0",
                "lazystream": "^1.0.0",
                "lodash.defaults": "^4.2.0",
                "lodash.difference": "^4.5.0",
                "lodash.flatten": "^4.4.0",
                "lodash.isplainobject": "^4.0.6",
                "lodash.union": "^4.6.0",
                "normalize-path": "^3.0.0",
                "readable-stream": "^3.6.0"
            }
        },
        "node_modules/exceljs": {
            "version": "4.4.0",
            "integrity": "sha512-XctvKaEMaj1Ii9oDOqbW/6e1gXknSY4g/aLCDicOXqBE4M0nRWkUu0PTp++UPNzoFY12BNHMfs/VadKIS6llvg==",
            "dependencies": {
                "archiver": "^5.0.0",
                "dayjs": "^1.8.34",
                "fast-csv": "^4.3.1",
                "jszip": "^3.10.1",
                "readable-stream": "^3.6.0",
                "saxes": "^5.0.1",
                "tmp": "^0.2.0",
                "unzipper": "^0.10.11",
                "uuid": "^8.3.0"
            }
        },
        "node_modules/glob": {
            "version": "7.2.3",
            "integrity": "sha512-nFR0zLpU2YCaRxwoCJvL6UvCH2JFyFVIvwTLsIf21AuHlMskA1hhTdk+LlYJtOlYt9v6dvszD2BGRqBL+iQK9Q==",
            "dependencies": {
                "fs.realpath": "^1.0.0",
                "inflight": "^1.0.4",
                "inherits": "2",
                "minimatch": "^3.1.1",
                "once": "^1.3.0",
                "path-is-absolute": "^1.0.0"
            }
        },
        "node_modules/rimraf": {
            "version": "2.7.1",
            "integrity": "sha512-uWjbaKIK3T1OSVptzX7Nl6PvQ3qAGtKEtVRjRuazjfL3Bx5eI409VZSqgND+4UNnmzLVdPj9FqFJNPqBZFve4w==",
            "dependencies": {
                "glob": "^7.1.3"
            }
        },
        "node_modules/zip-stream": {
            "version": "4.1.1",
            "integrity": "sha512-9qv4rlDiopXg4E69k+vMHjNN63YFMe9sZMrdlvKnCjlCRWeCBswPPMPUfx+ipsAWq1LXHe70RcbaHdJJpS6hyQ==",
            "dependencies": {
                "archiver-utils": "^3.0.4",
                "compress-commons": "^4.1.2",
                "readable-stream": "^3.6.0"
            }
        },
        "node_modules/unzipper": {
            "dependencies": {
                "big-integer": "^1.6.17",
                "binary": "~0.3.0",
                "bluebird": "~3.4.1",
                "buffer-indexof-polyfill": "~1.0.0",
                "duplexer2": "~0.1.4",
                "fstream": "^1.0.12",
                "graceful-fs": "^4.2.2",
                "listenercount": "~1.0.1",
                "readable-stream": "~2.3.6",
                "setimmediate": "~1.0.4"
            }
        },
        "node_modules/fstream": {
            "dependencies": {
                "graceful-fs": "^4.1.2",
                "inherits": "~2.0.0",
                "mkdirp": ">=0.5 0",
                "rimraf": "2"
            }
        }
    } };
}
const GLOB_BASELINE_DATE = new Date('2026-12-06T22:00:00Z');

test('aceita somente o advisory moderado Glob na cadeia preexistente de sete nós', async () => {
    const policy = await import(POLICY_URL);
    const result = policy.evaluateAuditReport(globBaselineReport(), globBaselineLockfile(), GLOB_BASELINE_DATE);
    assert.equal(result.passed, true, JSON.stringify(result.violations));
    assert.equal(result.accepted.length, 6);
    assert.ok(result.accepted.every(v => v.advisory === 'GHSA-C6WH-W8C3-CV3G'));
});

test('rejeita baseline Glob ausente, versão, integridade, alcance ou caminho alterado', async () => {
    const policy = await import(POLICY_URL);
    const missing = policy.evaluateAuditReport(globBaselineReport(), null, GLOB_BASELINE_DATE);
    assert.ok(!missing.passed && missing.violations.some(v => v.code === 'BASELINE_NODE_CHANGED'));
    for (const field of ['version', 'integrity', 'dev']) {
        const lock = globBaselineLockfile();
        lock.packages['node_modules/glob'][field] = field === 'dev' ? true : 'changed';
        const result = policy.evaluateAuditReport(globBaselineReport(), lock, GLOB_BASELINE_DATE);
        assert.ok(!result.passed && result.violations.some(v => v.code === 'BASELINE_NODE_CHANGED'), field);
    }
    const report = globBaselineReport();
    const lock = globBaselineLockfile();
    const added = 'node_modules/another-consumer/node_modules/glob';
    report.vulnerabilities.glob.nodes.push(added);
    lock.packages[added] = { ...lock.packages['node_modules/glob'] };
    const result = policy.evaluateAuditReport(report, lock, GLOB_BASELINE_DATE);
    assert.ok(!result.passed && result.violations.some(v => v.code === 'BASELINE_NODE_CHANGED'));
});

test('rejeita escalada, novo consumidor, novo advisory e vencimento do Glob', async () => {
    const policy = await import(POLICY_URL);
    for (const severity of ['high', 'critical']) {
        const report = globBaselineReport();
        report.vulnerabilities.glob.severity = severity;
        report.metadata.vulnerabilities.moderate -= 1;
        report.metadata.vulnerabilities[severity] += 1;
        const result = policy.evaluateAuditReport(report, globBaselineLockfile(), GLOB_BASELINE_DATE);
        assert.ok(!result.passed && result.violations.some(v => v.code === (severity === 'high' ? 'ADVISORY_SEVERITY_CHANGED' : 'CRITICAL_VULNERABILITY')));
    }
    const report = globBaselineReport();
    report.vulnerabilities.glob.effects.push('unexpected-consumer');
    const expanded = policy.evaluateAuditReport(report, globBaselineLockfile(), GLOB_BASELINE_DATE);
    assert.ok(!expanded.passed && expanded.violations.some(v => v.code === 'PACKAGE_OUTSIDE_ALLOWED_PATH'));
    const expired = policy.evaluateAuditReport(globBaselineReport(), globBaselineLockfile(), new Date('2026-12-19T00:00:00Z'));
    assert.ok(!expired.passed && expired.violations.some(v => v.code === 'RISK_ACCEPTANCE_EXPIRED'));
    const unrelated = globBaselineReport();
    unrelated.vulnerabilities.glob.via.push(advisory('GHSA-aaaa-bbbb-cccc', 'moderate'));
    const extra = policy.evaluateAuditReport(unrelated, globBaselineLockfile(), GLOB_BASELINE_DATE);
    assert.ok(!extra.passed && extra.violations.some(v => v.code === 'NEW_ADVISORY'));
});
