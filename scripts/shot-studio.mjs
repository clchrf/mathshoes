// Dev: screenshot one /studio section (or all) to check illustrated assets.
// usage: node scripts/shot-studio.mjs <sectionId|all> [width] [outPath]
// Needs a dev server; finds one on common ports or uses STUDIO_URL.
import { chromium } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// Use Playwright's own browser when it is installed; otherwise fall back to any
// headless shell already in the cache (avoids a download just for screenshots).
function fallbackShell() {
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return undefined;
  const dir = readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().pop();
  const exe = dir && join(cache, dir, 'chrome-headless-shell-mac-arm64/chrome-headless-shell');
  return exe && existsSync(exe) ? exe : undefined;
}
const [id = 'all', width = '1200', out] = process.argv.slice(2);
// Find a running dev server: STUDIO_URL, else the first port that answers.
async function findBase() {
  if (process.env.STUDIO_URL) return process.env.STUDIO_URL;
  for (const port of [5175, 5176, 5173, 5174, 5201, 5202, 5203, 5204]) {
    try {
      const r = await fetch(`http://localhost:${port}/studio`, { signal: AbortSignal.timeout(1500) });
      if (r.ok) return `http://localhost:${port}`;
    } catch {}
  }
  throw new Error('no dev server found: start one (npx vite --port 5201 --strictPort --bypass-lock) or set STUDIO_URL');
}
const base = await findBase();
const path = out ?? `docs/screenshots/studio/${id}-${width}.png`;
let b;
try {
  b = await chromium.launch({ args: ['--mute-audio'] });
} catch {
  b = await chromium.launch({ args: ['--mute-audio'], executablePath: fallbackShell() });
}
const p = await b.newPage({ viewport: { width: +width, height: 900 }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(`${base}/studio${id === 'all' ? '' : `/${id}`}`);
await p.waitForTimeout(600);
await p.screenshot({ path, fullPage: true });
console.log('saved', path, 'errors', JSON.stringify(errs));
await b.close();
