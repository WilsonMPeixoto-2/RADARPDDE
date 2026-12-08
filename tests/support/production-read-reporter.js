'use strict';

const { SUPPORTED_PROFILES, sanitizeObservedError } = require('./production-authenticated-read.js');

const OUTCOMES = new Set(['passed', 'failed', 'timedOut', 'skipped', 'interrupted']);

// O reporter padrão imprime call logs, locators, URLs e valores de fill quando
// um teste falha. Em Production esses detalhes podem ser dados institucionais.
class ProductionReadReporter {
  constructor(options = {}) {
    this.write = options.write || (line => process.stdout.write(`${line}\n`));
  }

  printsToStdio() { return true; }

  onBegin(_config, suite) {
    this.write(JSON.stringify({ monitor: 'production-authenticated', planned: suite.allTests().length }));
  }

  onStdOut() {}
  onStdErr() {}

  onTestEnd(test, result) {
    const profile = SUPPORTED_PROFILES.find(value => test.title.startsWith(`${value} `)) || 'suite';
    this.write(JSON.stringify({
      monitor: 'production-authenticated', profile,
      outcome: OUTCOMES.has(result.status) ? result.status : 'unknown',
      retry: Number.isSafeInteger(result.retry) && result.retry >= 0 ? result.retry : 0,
      errors: [...new Set((result.errors || []).map(error => sanitizeObservedError(error.message)))]
    }));
  }

  onError(error) {
    this.write(JSON.stringify({ monitor: 'production-authenticated', error: sanitizeObservedError(error.message) }));
  }

  onEnd(result) {
    this.write(JSON.stringify({
      monitor: 'production-authenticated',
      outcome: OUTCOMES.has(result.status) ? result.status : 'unknown'
    }));
  }
}

module.exports = ProductionReadReporter;
