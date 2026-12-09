'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const appSource = fs.readFileSync(path.resolve(__dirname, '../../app.js'), 'utf8');
const cssSource = fs.readFileSync(path.resolve(__dirname, '../../styles.css'), 'utf8');
const extensionsSource = fs.readFileSync(path.resolve(__dirname, '../../src/integration/product-extensions-bootstrap.js'), 'utf8');
const polishCssPath = path.resolve(__dirname, '../../src/styles/sidebar-prontuario-polish.css');
const globalPolishCssPath = path.resolve(__dirname, '../../src/styles/global-visual-polish.css');

test('Prontuário oferece navegação para a próxima unidade preservando a competência', () => {
    assert.match(appSource, /function\s+getNextProntuarioSchool\s*\(/);
    assert.match(appSource, /function\s+navigateToNextProntuarioSchool\s*\(/);
    assert.match(appSource, /Próxima unidade/);
    assert.match(appSource, /const\s+preservedCompetence\s*=\s*activeProntuarioCompetencia/);
    assert.match(appSource, /activeProntuarioCompetencia\s*=\s*preservedCompetence/);
});

test('controles cadastrais permanecem agrupados e na ordem aprovada', () => {
    assert.match(
        appSource,
        /class="prontuario-actions prontuario-data-actions"[\s\S]*Editar cadastro[\s\S]*prontuario-data-toggle[\s\S]*Exibir dados da unidade/
    );
    assert.match(appSource, /aria-label="Dados cadastrais da unidade"/);
    assert.match(cssSource, /\.prontuario-data-toggle\s*\{[\s\S]*background:/);
});

test('camada global de polimento é carregada por último entre os estilos de produto', () => {
    assert.match(
        extensionsSource,
        /'\/src\/styles\/evaluation-retification-ui\.css',[\s\S]*'\/src\/styles\/sidebar-prontuario-polish\.css',[\s\S]*'\/src\/styles\/global-visual-polish\.css'/
    );
    assert.equal(fs.existsSync(globalPolishCssPath), true);
});

test('sidebar ganha identidade escura viva sem contraste híbrido no Dashboard', () => {
    assert.equal(fs.existsSync(polishCssPath), true);
    const polishCss = fs.readFileSync(polishCssPath, 'utf8');
    assert.match(
        polishCss,
        /body:not\(\.dark-theme\)\s+aside\.sidebar\s*\{[\s\S]*linear-gradient\(180deg,[\s\S]*#2a0f5f[\s\S]*#160b35/
    );
    assert.match(
        polishCss,
        /body\.radar-expressiva-institucional:not\(\.dark-theme\)\s+aside\.sidebar\s*\{[\s\S]*background:/
    );
    assert.match(
        polishCss,
        /aside\.sidebar::before\s*\{[\s\S]*border-top:/
    );
    assert.match(
        polishCss,
        /\.nav-item\.active[\s\S]*\{[\s\S]*background:\s*linear-gradient[\s\S]*box-shadow:/
    );
});

test('cabeçalho do Prontuário prioriza identidade, contexto e sequência de trabalho', () => {
    assert.match(appSource, /<h1>\$\{escapeHtml\(esc\.denominação\)\}<\/h1>/);
    assert.match(appSource, /class="prontuario-school-identity"[\s\S]*escapeHtml\(esc\.designação\)/);
    assert.match(appSource, /data-prontuario-active-context/);
    assert.match(appSource, /class="prontuario-sequence-control"/);
    assert.match(appSource, /class="prontuario-sequence-position"/);
});
