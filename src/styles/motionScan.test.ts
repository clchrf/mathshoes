// The motion standard (DESIGN_SYSTEM.md 「動態」), checked in every stylesheet:
// - keyframes and transitions move only transform and opacity (colour may
//   change on a state change; no layout, shadow or filter, no `all`);
// - every time is a named token (--t-*, or a local alias made from one) —
//   never a raw ms/s value or a new multiple of --dur;
// - every curve is a token (--ease, --ease-out, --ease-in, --ease-spring,
//   --ease-in-out), `linear` or `steps()`.
// The short allowlist below says why each exception is there.
/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(import.meta.url).replace(/\\/g, '/').replace(/\/src\/styles\/[^/]+$/, '');
const FILES: Record<string, string> = {};
(function walk(dir: string) {
  for (const e of readdirSync(ROOT + dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p);
    else if (/\.(css|tsx)$/.test(e.name) && !/\.test\./.test(e.name)) FILES[p.replace(/^\/src\//, '')] = readFileSync(ROOT + p, 'utf8');
  }
})('/src');

/** Files (or file:keyframes / file:property) allowed to break a rule, and why. */
const ALLOW = {
  times: {
    'styles/tokens.css': 'defines --dur and the --t-* tokens',
    'components/branding/frog-motion.css': "the frog's own slow idle rhythm (owner-approved exception, CLAUDE.md §6); switched off by its selectors, not by --dur",
    'features/toolbox/previews/cardPreview.css': 'the previews are choreographed in --dur units per part (--t, --len); owner-approved loop, CLAUDE.md §6',
  } as Record<string, string>,
  easings: {
    'styles/tokens.css': 'defines the curves',
    'components/branding/frog-motion.css': 'breathing and blinking follow a sine-like ease-in-out',
    'features/toolbox/previews/cardPreview.css': 'the previews have weight: launch, fall and landing need their own gravity curves',
  } as Record<string, string>,
  keyframeProps: {
    'styles/motion.css:ex-draw': 'stroke-dashoffset on a small explainer line (pathLength 1): the only way to draw a line',
    'styles/math.css:nl-draw': 'stroke-dashoffset on one number-line arc while it is drawn',
  } as Record<string, string>,
};

/** Composited: these never trigger layout or repaint. */
const MOVE = new Set(['transform', 'translate', 'scale', 'rotate', 'opacity']);
/** A colour change on a state change (press, select) is fine: one small repaint, then still. */
const COLOUR = new Set(['background-color', 'border-color', 'color', 'outline-color', 'fill', 'stroke']);
/** Declarations that may appear inside a keyframe besides the moving ones. */
const IN_FRAME = new Set(['animation-timing-function', 'offset']);

const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** All `name: value;` declarations in a stylesheet (outside keyframes). */
function declarations(file: string): Array<{ prop: string; value: string }> {
  const css = strip(FILES[file]).replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  return [...css.matchAll(/(?:^|[;{\s])((?:animation|transition)(?:-[a-z-]+)?)\s*:\s*([^;{}]+)/g)].map((m) => ({ prop: m[1], value: m[2].trim() }));
}

/** Inline style strings in components: transition: '…' / animation: '…'. */
function inlineDecls(file: string): Array<{ prop: string; value: string }> {
  return [...FILES[file].matchAll(/\b(transition|animation)\s*:\s*(?:[^'`\n,]*\?\s*)?['`]([^'`]+)['`]/g)].map((m) => ({ prop: m[1], value: m[2] }));
}

function keyframes(file: string): Array<{ name: string; props: string[] }> {
  const css = strip(FILES[file]);
  const out: Array<{ name: string; props: string[] }> = [];
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    let i = m.index! + m[0].length;
    for (let depth = 1; depth > 0 && i < css.length; i++) depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
    const body = css.slice(m.index! + m[0].length, i);
    out.push({ name: m[1], props: [...new Set([...body.matchAll(/([a-z-]+)\s*:/g)].map((x) => x[1]))] });
  }
  return out;
}

const cssFiles = Object.keys(FILES).filter((f) => f.endsWith('.css'));
const tsxFiles = Object.keys(FILES).filter((f) => f.endsWith('.tsx'));
const allDecls = () => [
  ...cssFiles.flatMap((f) => declarations(f).map((d) => ({ file: f, ...d }))),
  ...tsxFiles.flatMap((f) => inlineDecls(f).map((d) => ({ file: f, ...d }))),
];

describe('motion standard', () => {
  it('keyframes move only transform and opacity', () => {
    const bad: string[] = [];
    for (const f of cssFiles)
      for (const k of keyframes(f)) {
        const off = k.props.filter((p) => !MOVE.has(p) && !IN_FRAME.has(p));
        if (off.length && !ALLOW.keyframeProps[`${f}:${k.name}`]) bad.push(`${f} @keyframes ${k.name}: ${off.join(', ')}`);
      }
    expect(bad).toEqual([]);
  });

  it('transitions move only transform and opacity (or change a colour), never `all`', () => {
    const bad: string[] = [];
    for (const { file, prop, value } of allDecls()) {
      if (prop !== 'transition' && prop !== 'transition-property') continue;
      for (const part of value.split(/,(?![^(]*\))/)) {
        const name = part.trim().split(/\s+/)[0];
        if (name === 'none' || name.startsWith('var(')) continue;
        if (!MOVE.has(name) && !COLOUR.has(name)) bad.push(`${file}: ${prop}: ${value}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('times come from the tokens: no raw ms/s and no new multiples of --dur', () => {
    const bad: string[] = [];
    for (const { file, prop, value } of allDecls()) {
      if (ALLOW.times[file] || /-(timing-function|name|fill-mode|play-state|iteration-count|direction|property)$/.test(prop)) continue;
      // a raw time (0 is fine: it means "none") or --dur used directly
      const raw = value.replace(/var\([^()]*\)/g, '').match(/(?<![\w-])(?!0m?s\b)\d*\.?\d+m?s\b/);
      if (raw || /var\(--dur\b/.test(value)) bad.push(`${file}: ${prop}: ${value}`);
    }
    expect(bad).toEqual([]);
  });

  it('curves come from the tokens', () => {
    const bad: string[] = [];
    for (const { file, prop, value } of allDecls()) {
      if (ALLOW.easings[file] || /-(duration|delay|name|fill-mode|play-state|iteration-count|direction|property)$/.test(prop)) continue;
      const bare = value.replace(/var\(--ease[\w-]*\)/g, '');
      if (/cubic-bezier\(|(?<![\w-])(ease|ease-in|ease-out|ease-in-out)(?![\w-])/.test(bare)) bad.push(`${file}: ${prop}: ${value}`);
    }
    expect(bad).toEqual([]);
  });

  it('every allowlisted file still exists (the list stays short and true)', () => {
    for (const key of [...Object.keys(ALLOW.times), ...Object.keys(ALLOW.easings), ...Object.keys(ALLOW.keyframeProps)]) {
      expect(FILES[key.split(':')[0]], key).toBeDefined();
    }
  });
});
