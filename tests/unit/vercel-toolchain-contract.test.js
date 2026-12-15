'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../../vercel.json');

const originalBuild = 'npm run check && npm run test:unit && node scripts/build-vercel.mjs && node scripts/copy-controller-guide-assets.mjs && node scripts/build-vercel-output.mjs';

for (const [field, stage, command] of [
    ['installCommand', 'install', 'npm ci'],
    ['buildCommand', 'build', originalBuild]
]) {
    test(`Vercel ${stage}: registra versoes reais, remove apenas cache-dir e preserva o gate`, () => {
        assert.equal(config[field], `unset npm_config_cache_dir NPM_CONFIG_CACHE_DIR && printf 'RADAR ${stage} Node.js: ' && node --version && printf 'RADAR ${stage} npm: ' && npm --version && ${command}`);
    });
}
