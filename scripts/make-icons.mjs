// Draws the app icons (public/icons/*.png) from the frog in public/favicon.svg,
// exactly as drawn there, on the site's background colour.
// Usage: node scripts/make-icons.mjs   (needs the Playwright Chromium)
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
// the drawing inside the favicon (everything but the <svg> wrapper and <title>)
const frog = svg
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<title>[\s\S]*?<\/title>/, '');
const BG = '#F5F6F3';
// the frog head spans about x 8–112, y 10–86 in favicon units (centre 60, 48)
const icon = (pad) => {
  const half = 52 + pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${60 - half} ${48 - half} ${2 * half} ${2 * half}"><rect x="${60 - half}" y="${48 - half}" width="${2 * half}" height="${2 * half}" fill="${BG}"/>${frog}</svg>`;
};
const OUT = [
  // purpose "any": a little room around the frog
  { file: 'icon-192.png', size: 192, pad: 10 },
  { file: 'icon-512.png', size: 512, pad: 10 },
  { file: 'apple-touch-icon.png', size: 180, pad: 10 },
  // purpose "maskable": the frog stays inside the central safe circle (radius 40%)
  { file: 'icon-maskable-512.png', size: 512, pad: 30 },
];

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage();
for (const { file, size, pad } of OUT) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0">${icon(pad).replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  writeFileSync(new URL(`../public/icons/${file}`, import.meta.url), await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } }));
  console.log('wrote public/icons/' + file);
}
await browser.close();
