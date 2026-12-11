import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ALL_UI_ICONS, UI_ICON_STROKE, UiIcon, type UiIconName } from './UiIcon';

// Names of the current icon set, read from its source so a new name there
// fails this test until the new set covers it too.
const oldSource = Object.values(
  import.meta.glob('/src/components/accessibility/Icon.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
)[0];
const OLD_NAMES = [...(oldSource.match(/export type IconName =([\s\S]*?);/)?.[1] ?? '').matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);

const REQUIRED_NEW: UiIconName[] = [
  'map',
  'parent',
  'story',
  'shoe',
  'footsteps',
  'hint',
  'reselect',
  'confirm',
  'zhuyin',
  'font-size',
  'motion-on',
  'motion-off',
  'sound-on',
  'sound-off',
  'break',
  'place-path',
  'place-night',
  'place-warehouse',
  'place-garden',
  'place-town',
  'place-shop',
];

describe('UiIcon set', () => {
  it('covers every name of the current Icon set plus the new ones', () => {
    expect(OLD_NAMES.length).toBeGreaterThan(20);
    for (const n of [...OLD_NAMES, ...REQUIRED_NEW]) expect(ALL_UI_ICONS).toContain(n);
    expect(new Set(ALL_UI_ICONS).size).toBe(ALL_UI_ICONS.length);
  });

  it('every icon is a 24 x 24 currentColor drawing with the one shared stroke', () => {
    for (const name of ALL_UI_ICONS) {
      const { container, unmount } = render(<UiIcon name={name} size={48} />);
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.getAttribute('width')).toBe('48');
      expect(svg.getAttribute('stroke')).toBe('currentColor');
      expect(svg.getAttribute('fill')).toBe('none');
      expect(svg.getAttribute('stroke-width')).toBe(String(UI_ICON_STROKE));
      expect(svg.getAttribute('stroke-linecap')).toBe('round');
      expect(svg.getAttribute('stroke-linejoin')).toBe('round');
      expect(svg.getAttribute('data-icon')).toBe(name);
      // something is drawn, and only with currentColor (never a fixed color)
      const shapes = svg.querySelectorAll('path, circle, ellipse, rect');
      expect(shapes.length, name).toBeGreaterThan(0);
      svg.querySelectorAll('*').forEach((el) => {
        for (const attr of ['fill', 'stroke']) {
          const v = el.getAttribute(attr);
          if (v !== null) expect(['currentColor', 'none'], `${name} ${attr}=${v}`).toContain(v);
        }
        // nested elements never override the shared stroke weight
        expect(el.getAttribute('stroke-width'), name).toBeNull();
      });
      // no text, images, gradients or filters
      expect(svg.querySelector('text, image, foreignObject, linearGradient, radialGradient, filter, mask'), name).toBeNull();
      unmount();
    }
  });

  it('is decorative unless given a title', () => {
    const { container, rerender } = render(<UiIcon name="hint" />);
    let svg = container.querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('role')).toBeNull();
    expect(svg.getAttribute('focusable')).toBe('false');
    rerender(<UiIcon name="hint" title="提示" />);
    svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('提示');
    expect(svg.getAttribute('aria-hidden')).toBeNull();
  });

  it('directional icons point the way the spatial rules say', () => {
    // Walk the arrow paths (M/L/H/V and their relative forms) and find the
    // point where the two head strokes meet: the tip.
    const points = (name: UiIconName) => {
      const { container, unmount } = render(<UiIcon name={name} />);
      const d = container.querySelector('path')!.getAttribute('d')!;
      unmount();
      const pts: Array<[number, number]> = [];
      let x = 0;
      let y = 0;
      for (const [, cmd, args] of d.matchAll(/([MLHVmlhv])([^MLHVmlhv]*)/g)) {
        const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
        const rel = cmd === cmd.toLowerCase();
        const c = cmd.toUpperCase();
        if (c === 'H') for (const v of n) pts.push([(x = rel ? x + v : v), y]);
        else if (c === 'V') for (const v of n) pts.push([x, (y = rel ? y + v : v)]);
        else for (let i = 0; i < n.length; i += 2) pts.push([(x = rel ? x + n[i] : n[i]), (y = rel ? y + n[i + 1] : n[i + 1])]);
      }
      return pts;
    };
    const xs = (name: UiIconName) => points(name).map((p) => p[0]);
    const ys = (name: UiIconName) => points(name).map((p) => p[1]);
    // the head (where three segments meet) is at the far end of travel
    expect(Math.min(...xs('arrow-left'))).toBeLessThan(6);
    expect(Math.max(...xs('arrow-left'))).toBeGreaterThan(18);
    const headLeft = points('arrow-left').filter(([px]) => px < 6);
    expect(headLeft.every(([, py]) => py === 12)).toBe(true);
    const headRight = points('arrow-right').filter(([px]) => px > 18);
    expect(headRight.every(([, py]) => py === 12)).toBe(true);
    // the two head barbs sit on the side the arrow points to
    expect(points('arrow-left').filter(([, py]) => py !== 12).every(([px]) => px < 12)).toBe(true);
    expect(points('arrow-right').filter(([, py]) => py !== 12).every(([px]) => px > 12)).toBe(true);
    expect(Math.min(...ys('arrow-up'))).toBeLessThan(6);
    expect(Math.max(...ys('arrow-down'))).toBeGreaterThan(18);
  });
});
