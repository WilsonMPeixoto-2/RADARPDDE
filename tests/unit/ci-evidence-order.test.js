'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function workflow(name) {
    return fs.readFileSync(path.resolve(__dirname, '../../.github/workflows', name), 'utf8');
}

test('a cota de artefatos não interrompe a auditoria funcional antes da execução', () => {
    const yaml = workflow('validate.yml').split('\n  homologacao-supabase-preview:')[0];
    const audit = yaml.search(/^ +run: npm run audit:functional *$/m);
    const firstUpload = yaml.indexOf('uses: actions/upload-artifact@');
    assert.ok(audit >= 0 && firstUpload > audit, 'auditoria deve ocorrer antes do primeiro upload');
    assert.match(yaml, /name: unit-tests-report/);
    assert.match(yaml, /name: functional-persistence-audit/);
    assert.doesNotMatch(yaml.slice(audit, firstUpload), /continue-on-error: true/);
});

test('o comparador recebe prioridade sobre os vídeos, sem suprimir o resultado bruto', () => {
    const yaml = workflow('operational-real-usage-gate.yml');
    const metrics = yaml.indexOf('name: operational-metrics-');
    const raw = yaml.indexOf('name: operational-sustained-');
    assert.ok(metrics >= 0 && raw > metrics, 'métricas devem subir antes dos vídeos');
    assert.match(yaml.slice(metrics, raw), /test-results\/operational-sustained\//);
    assert.match(yaml.slice(raw), /playwright-report\//);
    assert.match(yaml.slice(raw), /pattern: operational-metrics-\*/);
});
