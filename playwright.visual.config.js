const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  testMatch: /(?:global-visual-polish|unidentified-expense-visual|school-timeline|controller-guide|document-intelligence-poc|human-ux-preview|school-workbench-preview|school-communication-workbench|radar-appearance-preview)\.spec\.js/,
  grep: /(?:camada final é carregada|Prontuário, abas, formulários|fluxo de despesa a identificar|estado visual|school-timeline\.spec\.js|controller-guide\.spec\.js|document-intelligence-poc\.spec\.js|human-ux-preview\.spec\.js|school-workbench-preview\.spec\.js|school-communication-workbench\.spec\.js|radar-appearance-preview\.spec\.js)/,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 90000,
  expect: { timeout: 15000 },
  reporter: process.env.CI
    ? [['line'], ['html', { open: 'never', outputFolder: 'playwright-report-visual' }]]
    : [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-visual' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:4175',
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    trace: {
      mode: 'on-first-retry',
      screenshots: true,
      snapshots: { dom: true, aria: true, screen: true },
      sources: true
    },
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  webServer: {
    command: 'npm run start',
    url: 'http://127.0.0.1:4175',
    reuseExistingServer: !process.env.CI,
    timeout: 120000
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
    }
  ]
});
