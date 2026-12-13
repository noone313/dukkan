import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    locale: 'ar-IQ',
    // Locally we reuse the installed browser (no download); CI installs Chromium.
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL as 'chrome' } : {}),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'pnpm --filter @dukkan/api dev',
      url: 'http://localhost:4000/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: 'pnpm --filter @dukkan/web dev',
      url: 'http://localhost:3000/ar',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
