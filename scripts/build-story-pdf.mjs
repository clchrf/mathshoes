// Build the design-story PDF (docs/design/mathshoes-design-story.pdf) from docs/design/story/story.html.
// usage: node scripts/build-story-pdf.mjs [--png]   (--png also writes one preview image per page to the scratch dir in $STORY_PNG_DIR)
// The page uses the screenshots in docs/pr/v2/ and the SVG assets in docs/design/assets/.
import { chromium } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function fallbackShell() {
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return undefined;
  const dir = readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().pop();
  const exe = dir && join(cache, dir, 'chrome-headless-shell-mac-arm64/chrome-headless-shell');
  return exe && existsSync(exe) ? exe : undefined;
}

const src = resolve('docs/design/story/story.html');
const out = resolve('docs/design/mathshoes-design-story.pdf');
let browser;
try {
  browser = await chromium.launch({ args: ['--mute-audio'] });
} catch {
  browser = await chromium.launch({ args: ['--mute-audio'], executablePath: fallbackShell() });
}
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
await page.goto(pathToFileURL(src).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);

// fail loudly if any page overflows its A4 box
const overflow = await page.evaluate(() =>
  [...document.querySelectorAll('.page')].flatMap((p, i) => {
    const box = p.getBoundingClientRect();
    const foot = p.querySelector('.foot')?.getBoundingClientRect();
    const limit = foot ? foot.top : box.bottom;
    const bad = [...p.querySelectorAll('*')].filter((el) => !el.closest('.foot') && !el.closest('.end') && !el.classList.contains('hero') && !el.closest('.hero') && el.getBoundingClientRect().bottom > limit + 1 && el.getBoundingClientRect().height > 0);
    return bad.length ? [`page ${i + 1}: ${bad.length} element(s) run past the footer, e.g. ${bad[0].tagName}.${bad[0].className}`] : [];
  }),
);
if (overflow.length) console.warn('OVERFLOW\n' + overflow.join('\n'));

await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
if (process.argv.includes('--png') && process.env.STORY_PNG_DIR) {
  const pages = await page.locator('.page').all();
  for (const [i, p] of pages.entries()) await p.screenshot({ path: join(process.env.STORY_PNG_DIR, `story-${String(i + 1).padStart(2, '0')}.png`) });
}
await browser.close();
console.log('saved', out);
