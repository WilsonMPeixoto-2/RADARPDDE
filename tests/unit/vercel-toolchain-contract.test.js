'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const config = require('../../vercel.json');

const originalBuild = 'npm run check && npm run test:unit && node scripts/build-vercel.mjs && node scripts/copy-controller-guide-assets.mjs && node scripts/build-vercel-output.mjs';
const prefix = "unset npm_config_cache_dir NPM_CONFIG_CACHE_DIR && echo 'RADAR Node/npm:' && node -v && npm -v && ";

for (const [field, command] of [
    ['installCommand', 'npm ci'],
    ['buildCommand', originalBuild]
]) {
    test(`Vercel ${field}: registra versoes reais, remove apenas cache-dir e preserva o gate`, () => {
        assert.equal(config[field], prefix + command);
        assert.ok(config[field].length <= 256, 'limite da configuração administrativa');
    });
}

test('comandos de Vercel limpam somente a chave obsoleta, registram versoes e propagam falhas dos gates', {
    skip: process.platform === 'win32' ? 'shell POSIX do build hospedado; exercitado no CI Ubuntu' : false
}, context => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-vercel-toolchain-'));
    context.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const stub = [
        '#!/bin/sh',
        'if [ "${npm_config_cache_dir+x}${NPM_CONFIG_CACHE_DIR+x}" != "" ] || [ "$npm_config_cache" != "/synthetic/cache" ]; then exit 91; fi',
        'tool=${0##*/}',
        'printf "%s:%s\\n" "$tool" "$*"',
        'if [ "$*" = "-v" ]; then',
        '    if [ "$tool" = "node" ]; then echo "v26.15.0 (fixture)"; else echo "12.2.3 (fixture)"; fi',
        'fi',
        'if [ "$tool:$*" = "npm:run check" ] && [ "${FAIL_CHECK:-0}" = "1" ]; then exit 17; fi',
        ''
    ].join('\n');
    for (const tool of ['node', 'npm']) fs.writeFileSync(path.join(dir, tool), stub, { mode: 0o755 });
    const env = {
        PATH: dir + path.delimiter + (process.env.PATH || ''),
        npm_config_cache: '/synthetic/cache',
        npm_config_cache_dir: '/obsolete',
        NPM_CONFIG_CACHE_DIR: '/obsolete-uppercase'
    };
    const run = (command, extra = {}) => spawnSync('sh', ['-c', command], {
        env: { ...env, ...extra },
        encoding: 'utf8',
        timeout: 10000
    });
    assert.equal(run(originalBuild).status, 91, 'contraprova sem a limpeza');
    const install = run(config.installCommand);
    assert.equal(install.status, 0, install.stderr);
    const versions = ['RADAR Node/npm:', 'node:-v', 'v26.15.0 (fixture)', 'npm:-v', '12.2.3 (fixture)'];
    assert.deepEqual(install.stdout.trim().split('\n'), [...versions, 'npm:ci']);
    const result = run(config.buildCommand);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.stdout.trim().split('\n'), [
        ...versions, 'npm:run check', 'npm:run test:unit', 'node:scripts/build-vercel.mjs',
        'node:scripts/copy-controller-guide-assets.mjs', 'node:scripts/build-vercel-output.mjs'
    ]);
    const failure = run(config.buildCommand, { FAIL_CHECK: '1' });
    assert.equal(failure.status, 17);
    assert.doesNotMatch(failure.stdout, /npm:run test:unit|node:scripts\//);
});
