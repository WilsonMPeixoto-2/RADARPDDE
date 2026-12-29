'use strict';

const http = require('node:http');
const { test, expect } = require('@playwright/test');
const { installReadOnlyGuard } = require('../support/production-authenticated-read.js');

test('monitor permite leituras RPC e impede escrita antes de alcançar o servidor', async ({ page }) => {
  const received = [];
  const server = http.createServer((request, response) => {
    if (request.url.startsWith('/rest/')) received.push(`${request.method} ${request.url}`);
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<!doctype html><title>Monitor sintético local</title>');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const mutations = [];
  try {
    await installReadOnlyGuard(page, mutations);
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const results = await page.evaluate(async () => {
      const paths = [
        '/rest/v1/rpc/read_operational_context',
        '/rest/v1/rpc/read_operational_context_json',
        '/rest/v1/rpc/read_school_operational_context',
        '/rest/v1/rpc/save_school_with_programs'
      ];
      return Promise.all(paths.map(url => fetch(url, { method: 'POST', body: '{}' })
        .then(response => response.ok, () => false)));
    });
    expect(results).toEqual([true, true, true, false]);
    expect(received.sort()).toEqual([
      'POST /rest/v1/rpc/read_operational_context',
      'POST /rest/v1/rpc/read_operational_context_json',
      'POST /rest/v1/rpc/read_school_operational_context'
    ]);
    expect(mutations).toEqual(['POST /rest/v1/rpc']);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
