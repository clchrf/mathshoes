// Export every illustrated asset as a standalone .svg file (for print, Figma,
// Illustrator, slides). Renders the React components on the server through
// Vite, so the files are exactly what the site draws.
// usage: node scripts/export-assets.mjs [outDir]   (default docs/design/assets)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const out = process.argv[2] ?? 'docs/design/assets';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);

let count = 0;
function save(dir, name, element) {
  const svg = renderToStaticMarkup(element)
    .replace(/ aria-hidden="true"/g, '')
    .replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  mkdirSync(join(out, dir), { recursive: true });
  writeFileSync(join(out, dir, `${name}.svg`), svg);
  count++;
}
const tryLoad = async (p) => {
  try {
    return await load(p);
  } catch (e) {
    console.warn('skip', p, e.message.split('\n')[0]);
    return null;
  }
};

const types = await load('/src/components/characters/types.ts');
const MOODS = types.CHARACTER_MOODS;
const POSES = types.CHARACTER_POSES;

// Characters: every mood (head) and every pose (full body)
const cast = await tryLoad('/src/components/characters/cast.ts');
if (cast) {
  const list = cast.CAST ?? cast.cast ?? Object.values(cast).find(Array.isArray) ?? [];
  for (const c of list) {
    for (const mood of MOODS) save(`characters/${c.id}`, `head-${mood}`, createElement(c.Component, { mood, size: 240 }));
    for (const pose of POSES) save(`characters/${c.id}`, `body-${pose}`, createElement(c.Component, { pose, mood: pose === 'jump' ? 'happy' : 'default', size: 320 }));
  }
}

// Number shoes 1–10 (+ the packed ten)
const shoes = await tryLoad('/src/components/shoes/NumberShoe.tsx');
if (shoes?.NumberShoe) {
  for (let n = 1; n <= 10; n++) save('shoes', `shoe-${n}`, createElement(shoes.NumberShoe, { n, stepPx: 48 }));
  save('shoes', 'shoe-10-packed', createElement(shoes.NumberShoe, { n: 10, packed: true, stepPx: 48 }));
}

// Icons
const icons = await tryLoad('/src/components/icons/UiIcon.tsx');
if (icons?.UiIcon && icons.ALL_UI_ICONS) for (const name of icons.ALL_UI_ICONS) save('icons', name, createElement(icons.UiIcon, { name, size: 48 }));

await server.close();
console.log(`exported ${count} svg files to ${out}`);
