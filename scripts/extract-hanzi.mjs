// Lists every hanzi used in visible strings under src/ that has no zhuyin
// reading yet. Usage: node scripts/extract-hanzi.mjs [--all]
// Comments are ignored; references.ts (bibliography) is skipped.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SKIP = [/references[\\/]references\.ts$/, /zhuyin[\\/]data[\\/]/, /\.test\.tsx?$/];
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(f) && !SKIP.some((r) => r.test(p))) files.push(p);
  }
})(root);

export function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
}

const used = new Map();
for (const f of files) {
  const text = stripComments(readFileSync(f, 'utf8'));
  for (const ch of text.match(/\p{Script=Han}/gu) ?? []) {
    if (!used.has(ch)) used.set(ch, new Set());
    used.get(ch).add(f.slice(root.length));
  }
}
const dataDir = join(root, 'components/zhuyin/data');
const known = new Set();
const readTables = (p) => {
  const t = readFileSync(p, 'utf8');
  // object form  測: 'ㄘㄜˋ'  /  '測': 'ㄘㄜˋ'
  for (const m of t.matchAll(/['"]?(\p{Script=Han})['"]?\s*:\s*['"]/gu)) known.add(m[1]);
  // compact form used in core.ts  測ㄘㄜˋ
  for (const m of t.matchAll(/(\p{Script=Han})[˙]?[ㄅ-ㄯ]/gu)) known.add(m[1]);
};
readTables(join(dataDir, 'core.ts'));
try {
  for (const f of readdirSync(join(dataDir, 'extra'))) readTables(join(dataDir, 'extra', f));
} catch {}
const all = process.argv.includes('--all');
const missing = [...used.keys()].filter((c) => all || !known.has(c));
console.log(`${used.size} hanzi used, ${missing.length} ${all ? 'listed' : 'missing readings'}`);
console.log(missing.join(''));
