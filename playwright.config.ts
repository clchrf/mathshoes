import { defineConfig, devices } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// If Playwright's own Chromium build is not installed, use a headless shell
// already in the cache instead of downloading one (set PW_NO_FALLBACK=1 to skip).
function cachedShell(): string | undefined {
  if (process.env.PW_NO_FALLBACK) return undefined;
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return undefined;
  const dirs = readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort();
  const exe = dirs.length ? join(cache, dirs[dirs.length - 1], 'chrome-headless-shell-mac-arm64/chrome-headless-shell') : undefined;
  return exe && existsSync(exe) ? exe : undefined;
}
function needsFallback(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { chromium } = require('@playwright/test');
    return !existsSync(chromium.executablePath());
  } catch {
    return true;
  }
}
const fallback = needsFallback() ? cachedShell() : undefined;

// E2E runs against its own dev server on a fixed port so it never collides with `npm run dev`.
const PORT = 5287;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'zh-TW',
    // Animations off, so checks never measure a half-faded page.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--mute-audio'], ...(fallback ? { executablePath: fallback } : {}) } } }],
  webServer: {
    // --bypass-lock lets tests run while `npm run dev` is also open.
    command: `npx vite --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
