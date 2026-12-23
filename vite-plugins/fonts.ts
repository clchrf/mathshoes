// Lighter font CSS for slow networks, without changing how any text looks.
//
// The fonts come from @fontsource (served from this site, never a CDN). Each
// weight is ~100 @font-face rules, one per slice of characters (unicode-range),
// so a page downloads only the slices it shows. Three things made the
// stylesheet large (about 1 MB, ~400 kB gzip, render-blocking):
// 1. every rule also listed a .woff fallback. Every browser that can run this
//    site reads .woff2, so the .woff files are dropped (never built or cached);
// 2. small slices (Latin, Cyrillic, Vietnamese…) were inlined into the CSS as
//    base64 even though most pages never need them; now they stay files and
//    are only downloaded when a page shows such characters (see vite.config.ts
//    `assetsInlineLimit`);
// 3. the same long unicode-range lists are repeated for every weight and the
//    pond's Huninn font, too far apart for gzip to notice. The rules are
//    regrouped so that the rules for the same characters sit together; the
//    order of the rules within one family and weight is kept exactly (the
//    plugin checks this and leaves the CSS untouched otherwise).
import type { Plugin } from 'vite';

const WOFF_FALLBACK = /,\s*url\([^)]*\.woff\)\s*format\(\s*['"]woff['"]\s*\)/g;
const FONT_FACE = /@font-face\s*\{[^}]*\}/g;

/** family + weight + style of a minified @font-face rule */
function faceOf(rule: string): string {
  const get = (prop: string) => rule.match(new RegExp(`${prop}\\s*:\\s*([^;}]*)`))?.[1]?.trim() ?? '';
  return `${get('font-family')}|${get('font-weight')}|${get('font-style')}`;
}

/** the characters a rule covers (rules with the same range are grouped) */
function rangeOf(rule: string): string {
  return rule.match(/unicode-range\s*:\s*([^;}]*)/)?.[1]?.trim() ?? '';
}

/**
 * Regroup @font-face rules by unicode-range (see 3. above), never changing the
 * order of the rules of one family/weight/style (where slices overlap, the
 * later rule wins). A rule joins the latest group with its range only if that
 * group comes at or after the group of its face's previous rule; otherwise it
 * starts a new group. Exported for tests.
 */
export function groupFontFaces(css: string): string {
  const rules = css.match(FONT_FACE);
  if (!rules || rules.length < 2) return css;
  const groups: string[][] = [];
  const latest = new Map<string, number>();
  const lastOfFace = new Map<string, number>();
  for (const r of rules) {
    const key = rangeOf(r);
    const face = faceOf(r);
    let g = latest.get(key);
    if (g === undefined || g < (lastOfFace.get(face) ?? 0)) {
      g = groups.push([]) - 1;
      latest.set(key, g);
    }
    groups[g].push(r);
    lastOfFace.set(face, g);
  }
  const grouped = groups.flat();
  // Belt and braces: if any face's order changed, keep the original CSS.
  const orderOf = (list: string[]) => {
    const by = new Map<string, string>();
    for (const r of list) by.set(faceOf(r), (by.get(faceOf(r)) ?? '') + r);
    return by;
  };
  const after = orderOf(grouped);
  for (const [face, list] of orderOf(rules)) if (after.get(face) !== list) return css;
  const first = css.search(FONT_FACE);
  const rest = css.replace(FONT_FACE, '');
  return rest.slice(0, first) + grouped.join('') + rest.slice(first);
}

export function leanFonts(): Plugin {
  return {
    name: 'mathshoes-lean-fonts',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]@fontsource[\\/].*\.css($|\?)/.test(id)) return null;
      return { code: code.replace(WOFF_FALLBACK, ''), map: null };
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const file of Object.values(bundle)) {
          if (file.type !== 'asset' || !file.fileName.endsWith('.css') || typeof file.source !== 'string') continue;
          file.source = groupFontFaces(file.source);
        }
      },
    },
  };
}
