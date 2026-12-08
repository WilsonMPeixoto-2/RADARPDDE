'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('Limpar recorte existe somente quando há filtro e volta a funcionar ao selecionar outro cartão', () => {
    let filter = 'aguardando';
    let button = null;
    const label = { textContent: '' };
    function createButton() {
        return {
            handlers: {},
            setAttribute() {},
            addEventListener(name, listener) { this.handlers[name] = listener; },
            remove() { button = null; }
        };
    }
    button = createButton();
    const status = {
        querySelector: selector => selector === '[data-dashboard-filter-label]' ? label : button,
        appendChild: child => { button = child; }
    };
    const listHeading = { querySelector: () => ({ textContent: 'Escolas e Carteiras' }) };
    const header = { querySelector: selector => selector === '.dashboard-list-heading' ? listHeading
        : selector === '.cycle-b-result-title' ? {} : status };
    const panel = { querySelector: () => header };
    const document = {
        querySelector: () => panel,
        getElementById: () => panel,
        createElement: () => createButton()
    };
    const root = {
        addEventListener() {},
        getRadarAccessProfile: () => 'controlador',
        RadarCycleBDashboard: { getActiveFilter: () => filter },
        changeCycleBDashboardFilter: value => { filter = value; }
    };
    const context = vm.createContext({ window: root, document, currentView: 'dashboard',
        MutationObserver: class { observe() {} } });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src/integration/cycle-b-dashboard-result.js'), 'utf8'), context);

    assert.equal(label.textContent, 'Aguardando reanálise');
    filter = 'all';
    root.RadarCycleBDashboardResult.enhance();
    assert.equal(label.textContent, 'Todas as escolas do recorte');
    assert.equal(button, null, 'Sem filtro, o botão deve sair do DOM, inclusive quando .btn define display.');

    filter = 'aberta';
    root.RadarCycleBDashboardResult.enhance();
    assert.equal(label.textContent, 'Providência da escola');
    assert.equal(button.textContent, 'Limpar recorte');
    button.handlers.click();
    root.RadarCycleBDashboardResult.enhance();
    assert.equal(filter, 'all');
    assert.equal(button, null);
});
