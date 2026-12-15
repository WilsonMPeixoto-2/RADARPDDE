'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { mkdtemp, writeFile, rm, mkdir, open, rename } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const test = require('node:test');
const helper = import('../../scripts/lib/hash-local-file.mjs');

async function fixture(context) {
    const dir = await mkdtemp(path.join(tmpdir(), 'radar-hash-test-'));
    context.after(() => rm(dir, { recursive: true, force: true }));
    return dir;
}

test('hash incremental preserva bytes e SHA-256 inclusive no ultimo bloco incompleto', async context => {
    const { hashLocalFile } = await helper;
    const dir = await fixture(context);
    const file = path.join(dir, 'synthetic.pdf');
    const payload = Buffer.alloc(1024 * 1024 + 17, 0xa7);
    payload.write('synthetic', 0, 'utf8');
    await writeFile(file, payload);
    assert.deepEqual(await hashLocalFile(file), {
        bytes: payload.length,
        sha256: createHash('sha256').update(payload).digest('hex')
    });
});

test('hash incremental inclui arquivo vazio e rejeita caminho ausente ou diretorio', async context => {
    const { hashLocalFile } = await helper;
    const dir = await fixture(context);
    const file = path.join(dir, 'empty');
    await writeFile(file, '');
    assert.deepEqual(await hashLocalFile(file), {
        bytes: 0, sha256: createHash('sha256').digest('hex')
    });
    await assert.rejects(hashLocalFile(path.join(dir, 'missing')), { code: 'ENOENT' });
    const subdir = path.join(dir, 'not-a-file');
    await mkdir(subdir);
    await assert.rejects(hashLocalFile(subdir), /regular-file-required/);
});

for (const operation of ['mutate', 'replace']) {
    test('hash incremental recusa arquivo ' + operation + ' durante a leitura real', async context => {
        const { hashLocalFile } = await helper;
        const dir = await fixture(context);
        const file = path.join(dir, 'synthetic.pdf');
        const payload = Buffer.alloc(1024 * 1024, 0xa7);
        await writeFile(file, payload);
        const handle = await open(file, 'r');
        const prototype = Object.getPrototypeOf(handle);
        const read = prototype.read;
        await handle.close();
        let changed = false;
        context.mock.method(prototype, 'read', async function (...args) {
            const result = await read.apply(this, args);
            if (!changed) {
                changed = true;
                if (operation === 'replace') {
                    await rename(file, path.join(dir, 'original.pdf'));
                    await writeFile(file, payload);
                } else {
                    await writeFile(file, Buffer.alloc(payload.length + 1, 0x4c));
                }
            }
            return result;
        });
        await assert.rejects(hashLocalFile(file), /file-changed-during-read/);
        assert.equal(changed, true);
    });
}
