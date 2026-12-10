'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Preview cromatico exige branch e ambiente exatos e nao habilita deploy Git automatico', () => {
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../../vercel.json'), 'utf8'));
    assert.deepEqual(config.git.deploymentEnabled, {'*': false, main: true});
    assert.equal(config.ignoreCommand, "case \"$VERCEL_GIT_COMMIT_REF:$VERCEL_ENV\" in main:*) exit 1 ;; feat/color-engine-v2-preview-20261209:preview) exit 1 ;; dependabot/*) exit 0 ;; *) exit 0 ;; esac");
});
