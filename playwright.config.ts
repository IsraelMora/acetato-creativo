import { defineConfig, devices } from '@playwright/test';

const basePath = (process.env.BASE_PATH ?? '').replace(/^\/+|\/+$/g, '');
const baseURL =
  process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:4324/${basePath ? basePath + '/' : ''}`;

export default defineConfig({
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --ignore-lock --host 127.0.0.1 --port 4324',
        url: baseURL,
        timeout: 120_000,
      },
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'firefox',
      testIgnore: ['**/visual.spec.ts', '**/geometry.spec.ts', '**/contact.spec.ts'],
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      testIgnore: ['**/visual.spec.ts', '**/geometry.spec.ts', '**/contact.spec.ts'],
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
