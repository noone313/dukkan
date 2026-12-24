import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  // Specs that change the seed store's appearance use `appearanceIsolation()` (e2e/appearance.ts):
  // they snapshot/restore settings and hold a file lock, so other specs still run in parallel.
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
      // E2E-only headroom: the suite creates many orders from one localhost IP in a
      // short window. Production defaults stay tighter (30/min per IP, 5/10min per phone).
      env: {
        CHECKOUT_RATE_LIMIT_PER_IP: '200',
        CHECKOUT_PHONE_LIMIT: '50',
      },
    },
    {
      command: 'pnpm --filter @dukkan/web dev',
      url: 'http://localhost:3000/ar',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
