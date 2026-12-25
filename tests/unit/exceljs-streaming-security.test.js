'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');
const test = require('node:test');
const ExcelJS = require('exceljs');

const excelRequire = createRequire(require.resolve('exceljs'));
const archiverRequire = createRequire(excelRequire.resolve('archiver'));
const zipRequire = createRequire(archiverRequire.resolve('zip-stream'));

function tempDir(t) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-exceljs-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    return dir;
}

function checkRow(row, i) {
    assert.equal(row.getCell(1).value, i);
    assert.equal(row.getCell(2).value, 'row ' + i);
    assert.equal(row.getCell(3).value, i * 1.25);
    assert.equal(row.getCell(4).value.formula, 'C' + i + '*2');
    assert.equal(row.getCell(4).value.result, i * 2.5);
}

test('ExcelJS conserva o contrato CJS do Archiver e resolve Glob corrigido nos consumidores reais', (t) => {
    const manifest = require('../../package.json');
    const lock = require('../../package-lock.json');
    assert.equal(manifest.overrides.exceljs.unzipper, '0.12.5');
    assert.equal(manifest.overrides.exceljs['archiver-utils'].glob, '14.0.9');
    assert.equal(manifest.overrides.glob, undefined);
    assert.equal(excelRequire('archiver/package.json').version, '5.3.2');
    assert.equal(excelRequire('unzipper/package.json').version, '0.12.5');
    for (const [consumer, version] of [[archiverRequire, '2.1.0'], [zipRequire, '3.0.4']]) {
        const utilsRequire = createRequire(consumer.resolve('archiver-utils'));
        assert.equal(consumer('archiver-utils/package.json').version, version);
        assert.equal(utilsRequire('glob/package.json').version, '14.0.9');
    }
    assert.ok(!Object.entries(lock.packages).some(([name, pkg]) =>
        /(?:^|\/)node_modules\/rimraf$/.test(name) && /^2\./.test(pkg.version)));
    const dir = tempDir(t);
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b');
    fs.writeFileSync(path.join(dir, 'excluded.log'), 'x');
    for (const consumer of [archiverRequire, zipRequire]) {
        assert.deepEqual(consumer('archiver-utils').file.expand({ cwd: dir, filter: 'isFile' }, ['*.txt', '!b.txt']), ['a.txt']);
    }
});

for (const shared of [true, false]) {
    test('WorkbookWriter grava 50 linhas, fórmulas e estilos com sharedStrings=' + shared, async (t) => {
        const filename = path.join(tempDir(t), 'stream.xlsx');
        const writer = new ExcelJS.stream.xlsx.WorkbookWriter({ filename, useStyles: true, useSharedStrings: shared });
        const sheet = writer.addWorksheet('Rows');
        for (let i = 1; i <= 50; i++) {
            const row = sheet.addRow([i, 'row ' + i, i * 1.25, { formula: 'C' + i + '*2', result: i * 2.5 }]);
            row.getCell(3).numFmt = '0.00';
            row.commit();
        }
        sheet.commit();
        await writer.commit();
        const document = new ExcelJS.Workbook();
        await document.xlsx.readFile(filename);
        const result = document.getWorksheet('Rows');
        assert.equal(result.rowCount, 50);
        for (let i = 1; i <= 50; i++) {
            checkRow(result.getRow(i), i);
            assert.equal(result.getRow(i).getCell(3).numFmt, '0.00');
        }
        // O leitor documental verifica shared strings nos dois casos.
        // O leitor streaming sem shared strings é um contrato adicional já suportado.
        if (!shared) {
            let count = 0;
            for await (const worksheet of new ExcelJS.stream.xlsx.WorkbookReader(filename, {
                sharedStrings: 'cache', styles: 'cache', worksheets: 'emit'
            })) {
                for await (const row of worksheet) checkRow(row, ++count);
            }
            assert.equal(count, 50);
        }
    });
}

test('WorkbookWriter em memória preserva texto compartilhado e gera XLSX reabrível', async () => {
    const writer = new ExcelJS.stream.xlsx.WorkbookWriter({ useSharedStrings: true });
    const sheet = writer.addWorksheet('Memory');
    sheet.addRow([1, 'memory']).commit();
    sheet.commit();
    await writer.commit();
    const bytes = writer.stream.read();
    assert.ok(bytes && bytes.length > 0);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);
    assert.equal(workbook.getWorksheet('Memory').getCell('B1').value, 'memory');
});

test('Workbook documental mantém mesclagem, estilos, valores, fórmulas e hyperlink', async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Synthetic');
    sheet.mergeCells('A1:B1');
    sheet.getCell('A1').value = 'RADAR synthetic';
    sheet.getCell('A1').font = { bold: true };
    sheet.getCell('A2').value = 12.5;
    sheet.getCell('A2').numFmt = '0.00';
    sheet.getCell('B2').value = { formula: 'A2*2', result: 25 };
    sheet.getCell('C2').value = new Date('2026-12-07T00:00:00Z');
    sheet.getCell('D2').value = 'Ação';
    sheet.getCell('E2').value = { hyperlink: 'https://example.org', text: 'link' };
    const restored = new ExcelJS.Workbook();
    await restored.xlsx.load(await workbook.xlsx.writeBuffer());
    const result = restored.getWorksheet('Synthetic');
    assert.equal(result.getCell('B1').master.address, 'A1');
    assert.equal(result.getCell('A1').value, 'RADAR synthetic');
    assert.equal(result.getCell('A1').font.bold, true);
    assert.equal(result.getCell('A2').value, 12.5);
    assert.equal(result.getCell('A2').numFmt, '0.00');
    assert.deepEqual(result.getCell('B2').value, { formula: 'A2*2', result: 25 });
    assert.equal(result.getCell('C2').value.toISOString(), '2026-12-07T00:00:00.000Z');
    assert.equal(result.getCell('D2').value, 'Ação');
    assert.equal(result.getCell('E2').value.hyperlink, 'https://example.org');
});

test('Archiver filtra arquivos e Unzipper reabre o ZIP com conteúdo íntegro', async (t) => {
    const dir = tempDir(t);
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b');
    fs.writeFileSync(path.join(dir, 'excluded.log'), 'x');
    const filename = path.join(dir, 'archive.zip');
    const output = fs.createWriteStream(filename);
    const archive = excelRequire('archiver')('zip');
    const done = new Promise((resolve, reject) => {
        output.on('close', resolve);
        output.on('error', reject);
        archive.on('error', reject);
    });
    archive.pipe(output);
    archive.glob('*.txt', { cwd: dir, ignore: ['b.txt'] });
    await Promise.all([archive.finalize(), done]);
    const opened = await excelRequire('unzipper').Open.file(filename);
    assert.deepEqual(opened.files.map(file => file.path), ['a.txt']);
    assert.equal((await opened.files[0].buffer()).toString(), 'a');
});
