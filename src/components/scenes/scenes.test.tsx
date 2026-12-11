import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { FROG, PALETTE, SCENE } from '../../design/palette';
import { PlaceBadge } from './PlaceBadge';
import { BACKDROPS, PLACE_BADGE_TILE, PLACES, SCENE_STAGE, WORLD_MAP_SPOTS } from './places';
import { SceneBackdrop } from './SceneBackdrop';
import { TONE } from './sceneTones';
import { WorldMap } from './WorldMap';

// Every color an illustration may use: palette.ts plus the shared scene shades.
const ALLOWED = new Set<string>(['NONE']);
const collect = (o: unknown): void => {
  if (typeof o === 'string') ALLOWED.add(o.toUpperCase());
  else if (o && typeof o === 'object') Object.values(o).forEach(collect);
};
collect(PALETTE);
collect(TONE);

/** Flat-style rules shared by badges, backdrops and the map. */
function expectFlat(root: Element, label: string) {
  expect(root.querySelector('linearGradient, radialGradient, pattern, filter, mask, image, text, foreignObject'), label).toBeNull();
  root.querySelectorAll('*').forEach((el) => {
    expect(el.getAttribute('filter'), label).toBeNull();
    expect(el.getAttribute('mask'), label).toBeNull();
    for (const attr of ['fill', 'stroke']) {
      const v = el.getAttribute(attr);
      if (v !== null && !v.startsWith('url(')) expect(ALLOWED.has(v.toUpperCase()), `${label}: ${attr}=${v}`).toBe(true);
    }
  });
}

describe('PlaceBadge', () => {
  it('draws every place on the same rounded tile, flat and decorative', () => {
    for (const p of PLACES) {
      const { container, unmount } = render(<PlaceBadge place={p.id} size={160} />);
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('viewBox')).toBe(`0 0 ${PLACE_BADGE_TILE.size} ${PLACE_BADGE_TILE.size}`);
      expect(svg.getAttribute('width')).toBe('160');
      expect(svg.getAttribute('data-place')).toBe(p.id);
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      // clipped to the tile through a unique clipPath (no masks)
      const clip = svg.querySelector('clipPath')!;
      expect(clip.querySelector('rect')!.getAttribute('rx')).toBe(String(PLACE_BADGE_TILE.radius));
      expect(svg.querySelector(`[clip-path="url(#${clip.id})"]`)).not.toBeNull();
      expect(svg.querySelectorAll('path, rect, circle, ellipse').length, p.id).toBeGreaterThan(5);
      expectFlat(svg, p.id);
      unmount();
    }
  });

  it('gets a name only when titled, and two badges never share a clip id', () => {
    const { container } = render(
      <>
        <PlaceBadge place="path" title="數鞋步道" />
        <PlaceBadge place="path" />
      </>,
    );
    const [a, b] = Array.from(container.querySelectorAll('svg'));
    expect(a.getAttribute('role')).toBe('img');
    expect(a.getAttribute('aria-label')).toBe('數鞋步道');
    expect(a.querySelector('clipPath')!.id).not.toBe(b.querySelector('clipPath')!.id);
  });

  it('only the night badge is dark (distinct by value, not only hue)', () => {
    const lum = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
    };
    for (const p of PLACES) {
      const { container, unmount } = render(<PlaceBadge place={p.id} />);
      const bg = container.querySelector('g[clip-path] > rect')!.getAttribute('fill')!;
      if (p.id === 'night') expect(lum(bg)).toBeLessThan(80);
      else expect(lum(bg)).toBeGreaterThan(200);
      unmount();
    }
  });
});

describe('SceneBackdrop', () => {
  it('renders every backdrop with its stage color and safe-area variables', () => {
    for (const id of BACKDROPS) {
      const { container, unmount } = render(
        <SceneBackdrop scene={id} showStage>
          <p>content</p>
        </SceneBackdrop>,
      );
      const root = container.querySelector('.scene-backdrop') as HTMLElement;
      expect(root.dataset.scene).toBe(id);
      const pc = (n: number) => `${Math.round(n * 100)}%`;
      expect(root.style.getPropertyValue('--scene-stage-top')).toBe(pc(SCENE_STAGE.top));
      expect(root.style.getPropertyValue('--scene-stage-bottom')).toBe(pc(SCENE_STAGE.bottom));
      expect(root.style.getPropertyValue('--scene-stage-inline')).toBe(pc(SCENE_STAGE.inline));
      expect(root.style.backgroundColor).not.toBe('');
      const art = root.querySelector('svg.scene-backdrop__art')!;
      expect(art.getAttribute('aria-hidden')).toBe('true');
      expect(art.querySelectorAll('path, rect, circle, ellipse').length, id).toBeGreaterThan(2);
      expectFlat(art, id);
      expect(root.querySelector('.scene-backdrop__stage p')!.textContent).toBe('content');
      expect(root.querySelector('.scene-backdrop__outline')).not.toBeNull();
      unmount();
    }
  });

  it('keeps every art layer inside the top or bottom band (the stage stays empty)', () => {
    for (const id of BACKDROPS) {
      const { container, unmount } = render(<SceneBackdrop scene={id} />);
      const art = container.querySelector('svg.scene-backdrop__art')!;
      // direct layers: nested <svg> (bands / corners) and full-width rects
      for (const layer of Array.from(art.children)) {
        const y = parseFloat(layer.getAttribute('y') ?? '0');
        const h = parseFloat(layer.getAttribute('height') ?? '0');
        const inTop = y + h <= SCENE_STAGE.top * 100 + 0.01;
        const inBottom = y >= (1 - SCENE_STAGE.bottom) * 100 - 0.01;
        expect(inTop || inBottom, `${id}: layer y=${y}% h=${h}%`).toBe(true);
      }
      unmount();
    }
  });
});

describe('WorldMap', () => {
  it('renders flat, decorative by default, with a spot for every place', () => {
    const { container } = render(<WorldMap width={300} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 400 260');
    expect(svg.getAttribute('height')).toBe('195');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expectFlat(svg, 'map');
    for (const p of PLACES) {
      const s = WORLD_MAP_SPOTS[p.id];
      expect(s.x).toBeGreaterThan(0);
      expect(s.x).toBeLessThan(100);
      expect(s.below).toBeGreaterThan(s.y);
      expect(s.below).toBeLessThan(100);
    }
    // 數鞋步道 is one straight row, left -> right, ending at the bright pad
    const stones = Array.from(svg.querySelectorAll(`rect[fill="${SCENE.path}"]`)).filter((r) => r.getAttribute('height') === '12');
    expect(stones.length).toBeGreaterThanOrEqual(5);
    expect(new Set(stones.map((r) => r.getAttribute('y'))).size).toBe(1);
    const pad = svg.querySelector(`path[fill="${FROG.body}"]`)!;
    const padX = parseFloat(pad.getAttribute('d')!.slice(1));
    for (const st of stones) expect(parseFloat(st.getAttribute('x')!)).toBeLessThan(padX);
  });
});
