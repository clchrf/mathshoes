import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { CAST, NEUTRAL, PALETTE } from '../../design/palette';
import { BlueMagpie, MAGPIE_BODY_BOX, MAGPIE_FACE, MAGPIE_HEAD_BOX } from './BlueMagpie';
import { CAST_MEMBERS, FrogCharacter } from './cast';
import { BEAR_BODY_BOX, BEAR_HEAD_BOX, FormosanBear } from './FormosanBear';
import { LEOPARD_CAT_BODY_BOX, LEOPARD_CAT_HEAD_BOX, LeopardCat } from './LeopardCat';
import { PANGOLIN_BODY_BOX, PANGOLIN_HEAD_BOX, Pangolin } from './Pangolin';
import { CHARACTER_MOODS, CHARACTER_POSES, type CharacterProps } from './types';
import type { ComponentType } from 'react';
import { annotate } from '../zhuyin/annotate';

type Box = readonly [number, number, number, number];
const COMPANIONS: { name: string; C: ComponentType<CharacterProps>; head: Box; body: Box }[] = [
  { name: 'leopard-cat', C: LeopardCat, head: LEOPARD_CAT_HEAD_BOX, body: LEOPARD_CAT_BODY_BOX },
  { name: 'formosan-bear', C: FormosanBear, head: BEAR_HEAD_BOX, body: BEAR_BODY_BOX },
  { name: 'pangolin', C: Pangolin, head: PANGOLIN_HEAD_BOX, body: PANGOLIN_BODY_BOX },
  { name: 'blue-magpie', C: BlueMagpie, head: MAGPIE_HEAD_BOX, body: MAGPIE_BODY_BOX },
];

/** every color in palette.ts (characters may use nothing else) */
const colorsIn = (v: unknown): string[] => (typeof v === 'string' ? [v.toUpperCase()] : Object.values(v as object).flatMap(colorsIn));
// plus the one documented local tint: the magpie's pale cobalt face disc
const ALLOWED = new Set([...colorsIn(PALETTE), MAGPIE_FACE.toUpperCase()]);

function paints(root: Element): string[] {
  const out: string[] = [];
  root.querySelectorAll('[fill], [stroke]').forEach((el) => {
    for (const attr of ['fill', 'stroke']) {
      const v = el.getAttribute(attr);
      if (v && v !== 'none' && !v.startsWith('url(')) out.push(v.toUpperCase());
    }
  });
  return out;
}

function checkFlatArt(svg: SVGSVGElement) {
  // flat style: no gradients, filters, masks, bitmaps or text inside the art
  expect(svg.querySelector('linearGradient, radialGradient, filter, mask, image, text, pattern')).toBeNull();
  for (const c of paints(svg)) expect(ALLOWED.has(c), `color ${c} is not in palette.ts`).toBe(true);
}

describe('companion characters', () => {
  for (const { name, C, head, body } of COMPANIONS) {
    describe(name, () => {
      it('draws the head only by default, decorative', () => {
        const { container } = render(<C />);
        const svg = container.querySelector('svg')!;
        expect(svg.getAttribute('viewBox')).toBe(head.join(' '));
        expect(svg.getAttribute('data-pose')).toBeNull();
        expect(svg.getAttribute('data-mood')).toBe('default');
        expect(svg.getAttribute('aria-hidden')).toBe('true');
        expect(svg.getAttribute('role')).toBeNull();
        expect(svg.getAttribute('width')).toBe('96');
      });

      it('is an image with a name when titled', () => {
        const { container } = render(<C pose="wave" title="在揮手" />);
        const svg = container.querySelector('svg')!;
        expect(svg.getAttribute('role')).toBe('img');
        expect(svg.getAttribute('aria-label')).toBe('在揮手');
        expect(svg.getAttribute('aria-hidden')).toBeNull();
      });

      it('renders every mood as a head and in every pose, flat and in palette colors', () => {
        for (const mood of CHARACTER_MOODS) {
          for (const pose of [undefined, ...CHARACTER_POSES]) {
            const { container, unmount } = render(<C mood={mood} pose={pose} size={240} />);
            const svg = container.querySelector('svg')!;
            expect(svg.getAttribute('data-mood')).toBe(mood);
            expect(svg.getAttribute('data-pose')).toBe(pose ?? null);
            expect(svg.getAttribute('viewBox')).toBe((pose ? body : head).join(' '));
            checkFlatArt(svg);
            // the face is always drawn in ink
            expect(svg.querySelector(`[fill="${NEUTRAL.ink}"], [stroke="${NEUTRAL.ink}"]`)).not.toBeNull();
            // listening always shows the three sound arcs
            expect(svg.querySelectorAll('[data-part="sound"] path')).toHaveLength(mood === 'listening' ? 3 : 0);
            unmount();
          }
        }
      });

      it('stands on a flat ground shadow that shrinks when jumping', () => {
        const rx = (pose: 'stand' | 'jump') => {
          const { container, unmount } = render(<C pose={pose} />);
          const ground = container.querySelector('[data-part="ground"]')!;
          expect(ground.getAttribute('fill')).toBe(NEUTRAL.shadow);
          const v = Number(ground.getAttribute('rx'));
          unmount();
          return v;
        };
        expect(rx('jump')).toBeLessThan(rx('stand'));
        const { container } = render(<C />);
        expect(container.querySelector('[data-part="ground"]')).toBeNull();
      });

      it('never draws an outline around the character shapes', () => {
        const { container } = render(<C pose="stand" />);
        // only lines (limbs, tails, mouths, unit-dot rims) carry a stroke; filled body shapes do not
        container.querySelectorAll('ellipse[fill], circle[fill], rect[fill], path[fill]').forEach((el) => {
          const fill = el.getAttribute('fill');
          const stroke = el.getAttribute('stroke');
          if (fill === 'none' || !stroke) return;
          // allowed: the happy mouth (ink on ink) and the green counting balls with their rim
          expect([`${NEUTRAL.ink}`, PALETTE.FROG.rim]).toContain(stroke);
        });
      });
    });
  }
});

describe('math in the bodies', () => {
  it('點點 has ten spots in two rows of five (a ten-frame), standing and sitting', () => {
    for (const pose of ['stand', 'sit'] as const) {
      const { container, unmount } = render(<LeopardCat pose={pose} />);
      const spots = [...container.querySelectorAll('[data-part="ten-frame-spots"] circle')];
      expect(spots).toHaveLength(10);
      const rows = new Set(spots.map((s) => s.getAttribute('cy')));
      expect(rows.size).toBe(2);
      unmount();
    }
  });

  it('點點 has the white spot behind each ear (and the dark ear backs)', () => {
    const { container } = render(<LeopardCat />);
    expect(container.querySelectorAll(`path[fill="${CAST.leopardCat.earBack}"]`)).toHaveLength(2);
    expect(container.querySelectorAll(`ellipse[fill="${CAST.leopardCat.cream}"][transform]`)).toHaveLength(2);
  });

  it('包包 has the cream chest V and a bag of ten unit dots in every pose', () => {
    for (const pose of CHARACTER_POSES) {
      const { container, unmount } = render(<FormosanBear pose={pose} />);
      expect(container.querySelector(`path[stroke="${CAST.bear.chestV}"]`)).not.toBeNull();
      expect(container.querySelectorAll('[data-part="ten-bag"] circle')).toHaveLength(10);
      unmount();
    }
  });

  it('排排 alternates light and dark scales (A-B) on its body and tail, and can curl up', () => {
    const { container, rerender } = render(<Pangolin pose="stand" />);
    const tailFills = [...container.querySelectorAll('[data-part="tail"] path[fill]')].map((p) => p.getAttribute('fill'));
    expect(new Set(tailFills)).toEqual(new Set([CAST.pangolin.scale, CAST.pangolin.scaleDark]));
    rerender(<Pangolin curled mood="breathe" />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('data-curled')).toBe('true');
    expect(svg.getAttribute('viewBox')).toBe(PANGOLIN_BODY_BOX.join(' '));
    const curledTail = [...container.querySelectorAll('[data-part="tail"] path[fill]')].map((p) => p.getAttribute('fill'));
    // A-B-A-B…: neighbours always differ
    curledTail.slice(1).forEach((f, i) => expect(f).not.toBe(curledTail[i]));
    checkFlatArt(svg);
  });

  it('two pangolins on one page do not share clip-path ids', () => {
    const { container } = render(
      <>
        <Pangolin pose="stand" />
        <Pangolin pose="stand" />
      </>,
    );
    const ids = [...container.querySelectorAll('clipPath')].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('查查 keeps a black crown with a pale face disc, plain ink eyes and a beak that pokes past the head', () => {
    const { container } = render(<BlueMagpie />);
    const head = container.querySelector(`ellipse[fill="${CAST.magpie.head}"]`)!;
    expect(head).not.toBeNull();
    expect(container.querySelector(`[fill="${MAGPIE_FACE}"] ellipse`)).not.toBeNull();
    // the old yellow eye ring is gone for good (it read as goggles)
    expect(container.querySelector('[fill="#F2C230"], [stroke="#F2C230"]')).toBeNull();
    expect(container.querySelectorAll(`ellipse[fill="${NEUTRAL.ink}"]`)).toHaveLength(2);
    // the beak paths use absolute x y pairs only, so every even number is an x
    const beakXs = [...container.querySelectorAll(`path[fill="${CAST.magpie.beak}"]`)].flatMap((p) =>
      (p.getAttribute('d')!.match(/-?\d+(\.\d+)?/g) ?? []).map(Number).filter((_, i) => i % 2 === 0),
    );
    const headRight = Number(head.getAttribute('cx')) + Number(head.getAttribute('rx'));
    expect(Math.max(...beakXs)).toBeGreaterThan(headRight + 8);
  });

  it('查查 has a tail of five segments, numbered in order, each ending in white', () => {
    const { container } = render(<BlueMagpie pose="stand" />);
    const segs = [...container.querySelectorAll('[data-part="tail-segment"]')];
    expect(segs.map((s) => s.getAttribute('data-order'))).toEqual(['1', '2', '3', '4', '5']);
    segs.forEach((s) => expect(s.querySelector(`[fill="${CAST.magpie.tailTip}"]`)).not.toBeNull());
  });
});

describe('cast', () => {
  it('lists the frog and the four companions with all their text', () => {
    expect(CAST_MEMBERS.map((c) => c.id)).toEqual(['frog', 'leopardCat', 'bear', 'pangolin', 'magpie']);
    for (const c of CAST_MEMBERS) {
      for (const field of [c.name, c.species, c.mantra, c.personality, c.growth, c.home]) expect(field.length).toBeGreaterThan(0);
      expect(c.bodyBox[1] + c.bodyBox[3]).toBe(160); // every full body shares the ground line
    }
  });

  it('measures heights against the frog; the bear is the tallest', () => {
    const frog = CAST_MEMBERS.find((c) => c.id === 'frog')!;
    const bear = CAST_MEMBERS.find((c) => c.id === 'bear')!;
    expect(frog.heightRatio).toBe(1);
    expect(Math.max(...CAST_MEMBERS.map((c) => c.heightRatio))).toBe(bear.heightRatio);
    expect(bear.heightRatio).toBeGreaterThan(1.3);
  });

  it('every member renders every mood and pose through the shared API', () => {
    for (const c of CAST_MEMBERS)
      for (const pose of [undefined, ...CHARACTER_POSES]) {
        const { container, unmount } = render(<c.Component pose={pose} mood="breathe" />);
        expect(container.querySelector('svg')).not.toBeNull();
        unmount();
      }
  });

  it('the frog adapter falls back to the nearest pose it can draw', () => {
    const { container, rerender } = render(<FrogCharacter pose="point" />);
    expect(container.querySelector('svg')!.getAttribute('data-pose')).toBe('wave');
    rerender(<FrogCharacter pose="sit" />);
    expect(container.querySelector('svg')!.getAttribute('data-pose')).toBe('stand');
  });
});

describe('cast text zhuyin', () => {
  const readings = (text: string) => annotate(text).flatMap((t) => (t.kind === 'han' ? [t.reading] : []));
  it('every hanzi in the cast sheet has a reading', () => {
    for (const c of CAST_MEMBERS)
      for (const text of [c.name, c.species, c.mantra, c.personality, c.growth, c.home]) readings(text).forEach((r) => expect(r, text).toBeTruthy());
  });
  it('polyphones read by context', () => {
    expect(readings('角色')).toEqual(['ㄐㄩㄝˊ', 'ㄙㄜˋ']);
    expect(readings('力氣大')).toEqual(['ㄌㄧˋ', 'ㄑㄧˋ', 'ㄉㄚˋ']); // 國語辭典簡編本: 力氣 is not neutral
    expect(readings('好奇')[0]).toBe('ㄏㄠˋ');
    expect(readings('成長點')[1]).toBe('ㄓㄤˇ');
    expect(readings('重複')[0]).toBe('ㄔㄨㄥˊ');
  });
});
