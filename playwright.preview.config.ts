import { defineConfig, devices } from '@playwright/test';

// Tests that need the BUILT site (what phones and the offline copy really get):
// e2e/phones.spec.ts and e2e/offline.spec.ts. Run with `npm run test:preview`
// (builds first). The everyday `npm run test:e2e` uses the dev server instead
// and skips these two files.
const PORT = 5216;
process.env.PREVIEW_URL ??= `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  testMatch: ['phones.spec.ts', 'offline.spec.ts'],
  timeout: 240_000,
  // one at a time: the slow-network timings must not share the machine
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  use: { locale: 'zh-TW', trace: 'retain-on-failure' },
  // each phone test starts its own engine (WebKit or Chromium) itself
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
