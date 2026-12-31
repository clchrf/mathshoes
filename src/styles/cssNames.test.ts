// Guards against screens that change with the order pages were visited.
// A feature's stylesheet is downloaded with that feature and never unloaded,
// so (1) two features that style the same top-level class name fight
// (whichever loaded last wins), and (2) a class whose only rules sit in
// another feature's stylesheet looks right only after that feature was
// opened. Shared classes belong in src/styles/ (shared.css).
/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Every source file as text, keyed by its path from the project root ('/src/…').
// (Read from disk: vitest hands stylesheets to tests as empty strings.)
const ROOT = fileURLToPath(import.meta.url).replace(/\\/g, '/').replace(/\/src\/styles\/[^/]+$/, '');
const RAW: Record<string, string> = {};
(function walk(dir: string) {
  for (const e of readdirSync(ROOT + dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p);
    else if (/\.(css|ts|tsx)$/.test(e.name)) RAW[p] = readFileSync(ROOT + p, 'utf8');
  }
})('/src');
const GLOBAL = '/src/styles/';
const ALL = Object.keys(RAW);
const rel = (f: string) => f.replace(/^\/src\//, '');

/** Posix path helpers on those keys. */
const dirname = (f: string) => f.slice(0, f.lastIndexOf('/'));
function resolve(base: string, spec: string): string {
  const out: string[] = [];
  for (const part of `${base}/${spec}`.split('/')) {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  }
  return `/${out.join('/')}`;
}

/** CSS without comments and without print-only blocks (those may restyle anything for paper). */
function cssOf(file: string): string {
  let css = RAW[file].replace(/\/\*[\s\S]*?\*\//g, '');
  for (let at = css.indexOf('@media print'); at >= 0; at = css.indexOf('@media print')) {
    let i = css.indexOf('{', at) + 1;
    for (let depth = 1; depth > 0 && i < css.length; i++) depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
    css = css.slice(0, at) + css.slice(i);
  }
  return css;
}

/** Split a selector list at its top-level commas (not those inside :is(…) or :not(…)). */
function splitTop(sel: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < sel.length; i++) {
    if (sel[i] === '(') depth++;
    else if (sel[i] === ')') depth--;
    else if (sel[i] === ',' && depth === 0) {
      parts.push(sel.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(sel.slice(start).trim());
  return parts;
}

/** Each selector list in the file (at-rule preludes and keyframe steps left out). */
function selectorsOf(css: string): string[] {
  const out: string[] = [];
  for (const m of css.matchAll(/([^{};]+)\{/g)) {
    const sel = m[1].trim();
    if (!sel || sel.startsWith('@') || /^(from|to|[\d.]+%)(\s*,|$)/.test(sel)) continue;
    out.push(...splitTop(sel));
  }
  return out;
}

/** The block of a class: `cp__tray--empty` → `cp`. */
const blockOf = (cls: string) => cls.split('__')[0].split('--')[0];

const CSS = ALL.filter((f) => f.endsWith('.css'));
// motion.css (the shared animations) and forced-colors.css (high-contrast
// borders) are overlays on classes defined elsewhere, by design
const SCANNED = CSS.filter((f) => !/styles\/(motion|forced-colors)\.css$/.test(f));

/**
 * Blocks that more than one stylesheet may start a rule with, on purpose:
 * one feature extending its own family, or a global component that a page
 * adjusts in place. Anything new here needs a reason.
 */
const SHARED_BLOCKS: Record<string, string> = {
  activity: 'toolbox kit layout; world.css hides 我做完了 under a piece end',
  'activity-tile': 'toolbox tile; its preview variant lives with the previews',
  hero: 'global hero; the home page adds its own parts',
  'print-sheet': 'printables; the story sheet adjusts its own sheet',
  'theater-stage': 'theater; the frog keeps still (no hop) on its stage, in frog-motion.css',
  tile: 'global tile; the home page adds an icon',
};

describe('CSS class names', () => {
  it('gives every feature its own class names (no two stylesheets start rules with the same block)', () => {
    const owners = new Map<string, Set<string>>();
    for (const file of SCANNED) {
      for (const sel of selectorsOf(cssOf(file))) {
        const lead = /^\.([a-zA-Z][\w-]*)/.exec(sel);
        if (!lead) continue;
        const block = blockOf(lead[1]);
        if (!owners.has(block)) owners.set(block, new Set());
        owners.get(block)!.add(rel(file));
      }
    }
    const clashes = [...owners]
      // the global stylesheets (src/styles) are one layered whole: components, shared, lesson, …
      .filter(([block, files]) => files.size > 1 && [...files].some((f) => !f.startsWith('styles/')) && !(block in SHARED_BLOCKS))
      .map(([block, files]) => `.${block}: ${[...files].sort().join(' + ')}`);
    expect(clashes).toEqual([]);
  });

  it('lists only shared blocks that are still shared', () => {
    const used = new Set<string>();
    const count = new Map<string, Set<string>>();
    for (const file of SCANNED)
      for (const sel of selectorsOf(cssOf(file))) {
        const lead = /^\.([a-zA-Z][\w-]*)/.exec(sel);
        if (!lead) continue;
        const block = blockOf(lead[1]);
        used.add(block);
        if (!count.has(block)) count.set(block, new Set());
        count.get(block)!.add(file);
      }
    const stale = Object.keys(SHARED_BLOCKS).filter((b) => (count.get(b)?.size ?? 0) < 2);
    expect(stale).toEqual([]);
  });

  it('finds the stylesheet of every class a component uses, whatever page was opened first', () => {
    // where each class is styled
    const styledIn = new Map<string, Set<string>>();
    for (const file of CSS)
      for (const sel of selectorsOf(cssOf(file)))
        for (const m of sel.matchAll(/\.([a-zA-Z][\w-]*)/g)) {
          if (!styledIn.has(m[1])) styledIn.set(m[1], new Set());
          styledIn.get(m[1])!.add(file);
        }

    const code = ALL.filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f));
    const resolveImport = (from: string, spec: string): string | undefined => {
      if (!spec.startsWith('.')) return undefined;
      const base = resolve(dirname(from), spec);
      return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find((c) => c in RAW);
    };
    const source = new Map(code.map((f) => [f, RAW[f]]));
    // static imports: loaded together
    const staticDeps = new Map<string, string[]>();
    for (const [f, src] of source) {
      const deps: string[] = [];
      for (const m of src.matchAll(/^(?:import|export)\s+(?!type\s)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)) {
        const r = resolveImport(f, m[1]);
        if (r) deps.push(r);
      }
      staticDeps.set(f, deps);
    }
    // what loads a file: a static importer, or a parent that loads it later (import(), import.meta.glob)
    const loadedBy = new Map<string, Set<string>>();
    const link = (child: string, parent: string) => {
      if (!loadedBy.has(child)) loadedBy.set(child, new Set());
      loadedBy.get(child)!.add(parent);
    };
    for (const [f, src] of source) {
      for (const d of staticDeps.get(f)!) link(d, f);
      for (const m of src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
        const r = resolveImport(f, m[1]);
        if (r) link(r, f);
      }
      for (const m of src.matchAll(/import\.meta\.glob(?:<[^>]*>)?\(\s*['"]([^'"]+)['"]/g)) {
        const pattern = resolve(dirname(f), m[1]);
        const re = new RegExp(`^${pattern.replace(/[.+^${}()|[\]]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);
        for (const g of code) if (re.test(g)) link(g, f);
      }
    }
    const closure = (start: string) => {
      const seen = new Set([start]);
      const todo = [start];
      while (todo.length) {
        for (const d of staticDeps.get(todo.pop()!) ?? []) {
          if (seen.has(d)) continue;
          seen.add(d);
          todo.push(d);
        }
      }
      return seen;
    };
    const ancestors = (start: string) => {
      const seen = new Set([start]);
      const todo = [start];
      while (todo.length) {
        for (const p of loadedBy.get(todo.pop()!) ?? []) {
          if (seen.has(p)) continue;
          seen.add(p);
          todo.push(p);
        }
      }
      return seen;
    };

    const missing: string[] = [];
    for (const [f, src] of source) {
      if (!f.endsWith('.tsx')) continue;
      const used = new Set<string>();
      for (const m of src.matchAll(/className=(?:"([^"]+)"|\{'([^']+)'\}|\{`([^`]+)`\})/g))
        for (const t of (m[1] ?? m[2] ?? m[3]).split(/\s+/)) if (/^[a-z][\w-]*$/.test(t)) used.add(t);
      if (!used.size) continue;
      const loaded = new Set<string>();
      for (const a of ancestors(f)) for (const d of closure(a)) loaded.add(d);
      for (const cls of used) {
        const where = styledIn.get(cls);
        if (!where) continue; // a hook for tests or scripts, not a style
        if ([...where].some((c) => c.startsWith(GLOBAL) || loaded.has(c))) continue;
        missing.push(`${rel(f)}: .${cls} is styled only in ${[...where].map(rel).join(', ')}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
