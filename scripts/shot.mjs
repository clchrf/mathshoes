// Dev: screenshot any page of the running dev server.
// usage: node scripts/shot.mjs <path> [width] [outPath] [--height=900] [--dark]
// The older form still works: node scripts/shot.mjs <http url> <out.png> [selector] [width] [height]
//   e.g. node scripts/shot.mjs /place/night 390 /tmp/night.png
// Clicks nothing; set localStorage first with SHOT_STORAGE='{"mathshoes:v1:progress":"…"}' if a page needs state.
import { chromium } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

function fallbackShell() {
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return undefined;
  const dir = readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().pop();
  const exe = dir && join(cache, dir, 'chrome-headless-shell-mac-arm64/chrome-headless-shell');
  return exe && existsSync(exe) ? exe : undefined;
}
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (args[0]?.startsWith('http')) {
  // legacy usage: <url> <out.png> [selector] [width] [height]
  const [url, out, selector, w = '1100', h = '900'] = args;
  let lb;
  try {
    lb = await chromium.launch({ args: ['--mute-audio'] });
  } catch {
    lb = await chromium.launch({ args: ['--mute-audio'], executablePath: fallbackShell() });
  }
  const page = await lb.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'vite-error-overlay{display:none!important}' });
  await page.waitForTimeout(300);
  if (selector) await page.locator(selector).first().screenshot({ path: out });
  else await page.screenshot({ path: out, fullPage: true });
  await lb.close();
  console.log('saved', out);
  process.exit(0);
}
const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const [path = '/', width = '1200', out] = args;
const height = Number(flags.find((f) => f.startsWith('--height='))?.split('=')[1] ?? 900);
const dark = flags.includes('--dark');
async function findBase() {
  if (process.env.APP_URL) return process.env.APP_URL;
  for (const port of [5175, 5176, 5173, 5174, 5201, 5202, 5203, 5204]) {
    try {
      const r = await fetch(`http://localhost:${port}/`, { signal: AbortSignal.timeout(1500) });
      if (r.ok) return `http://localhost:${port}`;
    } catch {}
  }
  throw new Error('no dev server found: start one (npx vite --port 5201 --strictPort --bypass-lock) or set APP_URL');
}
const base = await findBase();
const file = out ?? `docs/screenshots/pages/${path.replace(/\W+/g, '_') || 'home'}-${width}.png`;
let b;
try {
  b = await chromium.launch({ args: ['--mute-audio'] });
} catch {
  b = await chromium.launch({ args: ['--mute-audio'], executablePath: fallbackShell() });
}
const ctx = await b.newContext({ viewport: { width: +width, height }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce', locale: 'zh-TW' });
if (process.env.SHOT_STORAGE) {
  const entries = JSON.parse(process.env.SHOT_STORAGE);
  await ctx.addInitScript((e) => { for (const [k, v] of Object.entries(e)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, entries);
}
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(`${base}${path}`);
await p.waitForTimeout(700);
await p.screenshot({ path: file, fullPage: true });
const sw = await p.evaluate(() => document.documentElement.scrollWidth);
console.log('saved', file, 'scrollWidth', sw, 'errors', JSON.stringify(errs));
await b.close();
