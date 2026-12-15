'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Preview cromatico exige branch e ambiente exatos e nao habilita deploy Git automatico', () => {
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../../vercel.json'), 'utf8'));
    assert.deepEqual(config.git.deploymentEnabled, {'*': false, main: true});
    assert.equal(config.ignoreCommand, "case \"$VERCEL_GIT_COMMIT_REF:$VERCEL_ENV\" in main:*) exit 1 ;; preview/v4-integrada-8178b455:preview) exit 1 ;; preview/node26-integrada-20261215:preview) exit 1 ;; dependabot/*) exit 0 ;; *) exit 0 ;; esac");
});

test('exceção de homologação Node 26 só permite a branch exata no ambiente Preview', {
    skip: process.platform === 'win32' ? 'shell POSIX do ambiente Vercel' : false
}, () => {
    const { spawnSync } = require('node:child_process');
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../../vercel.json'), 'utf8'));
    for (const [ref, environment, status] of [
        ['preview/node26-integrada-20261215', 'preview', 1],
        ['preview/node26-integrada-20261215', 'production', 0],
        ['preview/node26-integrada-20261215', 'development', 0],
        ['preview/node26-integrada-20261215', '', 0],
        ['preview/node26-integrada-20261215-other', 'preview', 0],
        ['preview/node26-homologacao-20261215', 'preview', 0],
        ['dependabot/npm/test', 'preview', 0],
        ['main', 'production', 1],
        ['preview/v4-integrada-8178b455', 'preview', 1]
    ]) {
        const run = spawnSync('sh', ['-c', config.ignoreCommand], {
            env: { PATH: process.env.PATH, VERCEL_GIT_COMMIT_REF: ref, VERCEL_ENV: environment }
        });
        assert.equal(run.status, status, ref + ':' + environment);
    }
});
