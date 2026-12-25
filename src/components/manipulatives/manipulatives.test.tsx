import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { SettingsProvider } from '../../features/settings/SettingsContext';
import { MATH, NEUTRAL, FROG, SCENE } from '../../design/palette';
import { COIN, FIREFLY, LEAF, STEAMER } from './colors';
import { ClockFace } from './ClockFace';
import { Coin, COIN_VALUES, coinDiameter } from './Coin';
import { PlayBill, billWidth } from './PlayBill';
import { Dice } from './Dice';
import { DotGroup, type DotLayout } from './DotGroup';
import { FireflyGroup, Firefly } from './Firefly';
import { DICE_PIPS, DEFAULT_UNIT, fivePosition, pitchOf, scatterPositions } from './geometry';
import { HundredSquare } from './HundredSquare';
import { ThousandCube } from './ThousandCube';
import { LilyPad } from './LilyPad';
import { BaseTenNumber, PlaceValueMat, splitValue } from './PlaceValueMat';
import { SteamerBasket, SteamerStack } from './SteamerBasket';
import { TenBar } from './TenBar';
import { TenFrame } from './TenFrame';
import { UnitDot } from './UnitDot';

const mount = (el: ReactElement) => render(<SettingsProvider>{el}</SettingsProvider>);

/** Centre of the first circle inside each unit group, in fill order. */
function unitCentres(container: HTMLElement, variant?: string) {
  const sel = variant ? `[data-unit="${variant}"]` : '[data-unit]';
  return Array.from(container.querySelectorAll(sel))
    .sort((a, b) => Number(a.getAttribute('data-index')) - Number(b.getAttribute('data-index')))
    .map((g) => {
      const c = g.querySelector('circle')!;
      return { x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')) };
    });
}

describe('UnitDot', () => {
  it('solid is one filled disc; ring is a hollow ring plus a centre dot (shape, not only color)', () => {
    const solid = render(<UnitDot />).container;
    expect(solid.querySelectorAll('circle')).toHaveLength(1);
    const ring = render(<UnitDot variant="ring" />).container;
    const circles = ring.querySelectorAll('circle');
    expect(circles).toHaveLength(2);
    expect(circles[1].getAttribute('fill')).toBe(circles[0].getAttribute('stroke'));
  });
  it('one meaning per colour: a counting ball is brand green; a "one" of place value is yellow', () => {
    // counting (the default): FROG green, the second group a white ring + dot in deep green
    const ball = render(<UnitDot />).container.querySelector('circle')!;
    expect([ball.getAttribute('fill'), ball.getAttribute('stroke')]).toEqual([FROG.body, FROG.rim]);
    const ring = render(<UnitDot variant="ring" />).container.querySelectorAll('circle');
    expect([ring[0].getAttribute('fill'), ring[0].getAttribute('stroke'), ring[1].getAttribute('fill')]).toEqual([NEUTRAL.surface, FROG.deep, FROG.deep]);
    // place value: MATH.one yellow
    const one = render(<UnitDot tone="place" />).container.querySelector('circle')!;
    expect([one.getAttribute('fill'), one.getAttribute('stroke')]).toEqual([MATH.one, MATH.oneRim]);
    const oneRing = render(<UnitDot tone="place" variant="ring" />).container.querySelectorAll('circle');
    expect([oneRing[0].getAttribute('fill'), oneRing[1].getAttribute('fill')]).toEqual([MATH.oneSoft, MATH.oneRim]);
    // ten-frames and dot groups count; a place-value mat's ones are place value
    expect(render(<TenFrame a={3} />).container.querySelector('[data-unit="solid"] circle')!.getAttribute('fill')).toBe(FROG.body);
    expect(render(<DotGroup a={3} />).container.querySelector('[data-unit="solid"] circle')!.getAttribute('fill')).toBe(FROG.body);
    expect(render(<BaseTenNumber value={23} />).container.querySelector('[data-place="ones"] circle')!.getAttribute('fill')).toBe(MATH.one);
  });
  it('ghost is a dashed outline (not just faded); counted adds a tick; crossed adds a slash', () => {
    const ghost = render(<UnitDot ghost />).container.querySelector('circle')!;
    expect(ghost.getAttribute('fill')).toBe('none');
    expect(ghost.getAttribute('stroke-dasharray')).toBeTruthy();
    expect(ghost.getAttribute('opacity')).toBeNull();
    expect(render(<UnitDot counted />).container.querySelectorAll('path')).toHaveLength(1);
    expect(render(<UnitDot crossed />).container.querySelectorAll('path')).toHaveLength(1);
    expect(render(<UnitDot counted crossed />).container.querySelectorAll('path')).toHaveLength(2);
  });
  it('defaults to a child-sized 28px unit', () => {
    expect(render(<UnitDot />).container.querySelector('svg')!.getAttribute('width')).toBe(String(DEFAULT_UNIT));
    expect(DEFAULT_UNIT).toBeGreaterThanOrEqual(24);
  });
});

describe('DotGroup counts are exact', () => {
  const layouts: DotLayout[] = ['five', 'line', 'scatter', 'dice'];
  it('n units → n unit groups, every layout, 0–20 (dice 0–10)', () => {
    for (const layout of layouts)
      for (let n = 0; n <= (layout === 'dice' ? 10 : 20); n++) {
        const { container, unmount } = render(<DotGroup a={n} layout={layout} />);
        expect(container.querySelectorAll('[data-unit="solid"]'), `${layout} ${n}`).toHaveLength(n);
        expect(container.querySelectorAll('circle'), `${layout} ${n}`).toHaveLength(n);
        unmount();
      }
  });
  it('two addends: a solid, then b ring', () => {
    const { container } = render(<DotGroup a={5} b={3} />);
    expect(container.querySelectorAll('[data-unit="solid"]')).toHaveLength(5);
    expect(container.querySelectorAll('[data-unit="ring"]')).toHaveLength(3);
    const order = Array.from(container.querySelectorAll('[data-unit]')).map((g) => g.getAttribute('data-unit'));
    expect(order).toEqual(['solid', 'solid', 'solid', 'solid', 'solid', 'ring', 'ring', 'ring']);
  });
  it('ghosts follow A and B and keep the shape of the original number', () => {
    const { container } = render(<DotGroup a={5} ghost={3} />);
    expect(container.querySelectorAll('[data-unit="ghost"]')).toHaveLength(3);
    const all = unitCentres(container);
    const frame = unitCentres(render(<TenFrame a={8} />).container);
    expect(all).toEqual(frame); // same places as 8 in a ten-frame
  });
  it('five layout: rows of five, top row first; 7 = 5 over 2', () => {
    const c = unitCentres(render(<DotGroup a={7} />).container);
    expect(new Set(c.slice(0, 5).map((q) => q.y)).size).toBe(1);
    expect(c[5].y).toBeGreaterThan(c[0].y);
    expect(c[5].x).toBe(c[0].x);
    expect(c[6].x).toBe(c[1].x);
  });
  it('dice layout: 7 = a five face and a two face, clearly apart', () => {
    const c = unitCentres(render(<DotGroup a={7} layout="dice" />).container);
    const xs = [...new Set(c.map((q) => q.x))].sort((a, b) => a - b);
    const gaps = xs.slice(1).map((x, i) => x - xs[i]);
    expect(Math.max(...gaps)).toBeGreaterThan(Math.min(...gaps) * 1.5);
  });
  it('line layout leaves extra air after five', () => {
    const c = unitCentres(render(<DotGroup a={7} layout="line" />).container);
    expect(c[5].x - c[4].x).toBeGreaterThan(c[1].x - c[0].x);
  });
  it('scatter: deterministic and never overlapping', () => {
    const p = pitchOf(DEFAULT_UNIT);
    for (let n = 1; n <= 20; n++)
      for (let seed = 1; seed <= 6; seed++) {
        const { points } = scatterPositions(n, seed, p, 0);
        expect(points).toHaveLength(n);
        expect(scatterPositions(n, seed, p, 0).points).toEqual(points);
        for (let i = 0; i < n; i++)
          for (let j = i + 1; j < n; j++) expect(Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y)).toBeGreaterThanOrEqual(DEFAULT_UNIT + 2);
      }
  });
});

describe('TenFrame', () => {
  it('fills the top row left→right first, then the bottom row from the left', () => {
    for (let n = 1; n <= 10; n++) {
      const c = unitCentres(render(<TenFrame a={n} />).container);
      expect(c).toHaveLength(n);
      for (let i = 0; i < n; i++) {
        expect(c[i].y, `${n}:${i}`).toBe(c[i % 5].y + (i >= 5 ? c[5]!.y - c[0].y : 0));
        if (i % 5 > 0) expect(c[i].x).toBeGreaterThan(c[i - 1].x);
        if (i >= 5) expect(c[i].x).toBe(c[i - 5].x);
      }
    }
  });
  it('shares its unit positions with DotGroup five (swap without anything moving)', () => {
    for (let n = 1; n <= 10; n++) expect(unitCentres(render(<TenFrame a={n} />).container)).toEqual(unitCentres(render(<DotGroup a={n} />).container));
  });
  it('the line between the two rows of five is the heaviest line', () => {
    const { container } = render(<TenFrame a={3} />);
    const five = container.querySelector('line[data-five]')!;
    expect(Number(five.getAttribute('y1'))).toBe(Number(five.getAttribute('y2'))); // horizontal
    const others = Array.from(container.querySelectorAll('line:not([data-five])')).map((l) => Number(l.getAttribute('stroke-width')));
    expect(others).toHaveLength(4);
    others.forEach((w) => expect(Number(five.getAttribute('stroke-width'))).toBeGreaterThan(w * 2));
    expect(five.getAttribute('stroke')).toBe(NEUTRAL.grid);
  });
  it('ten-strip is exactly as long as a ten-bar', () => {
    const strip = render(<TenFrame a={10} kind="strip" />).container.querySelector('svg')!;
    const bar = render(<TenBar />).container.querySelector('svg')!;
    expect(strip.getAttribute('width')).toBe(bar.getAttribute('width'));
  });
  it('double frame: a + b continues into the second frame (make ten) unless bOnSecond', () => {
    const cont = render(<TenFrame double a={8} b={5} />).container;
    const rings = unitCentres(cont, 'ring');
    const firstFrameEdge = unitCentres(cont)[4].x;
    expect(rings.filter((q) => q.x <= firstFrameEdge)).toHaveLength(2);
    expect(rings.filter((q) => q.x > firstFrameEdge)).toHaveLength(3);
    const split = render(<TenFrame double a={8} b={5} bOnSecond />).container;
    expect(unitCentres(split, 'ring').every((q) => q.x > firstFrameEdge)).toBe(true);
    expect(unitCentres(split, 'solid')).toHaveLength(8);
  });
  it('never draws more units than cells', () => {
    expect(render(<TenFrame a={14} />).container.querySelectorAll('[data-unit]')).toHaveLength(10);
  });
});

describe('TenBar and HundredSquare', () => {
  it('a ten shows ten cells with one heavy five line', () => {
    const { container } = render(<TenBar orientation="vertical" />);
    expect(container.querySelectorAll('line')).toHaveLength(9);
    expect(container.querySelectorAll('line[data-five]')).toHaveLength(1);
    expect(container.querySelector('rect')!.getAttribute('fill')).toBe(MATH.ten);
  });
  it('a hundred is 10 × 10 cells with the five lines through the middle', () => {
    const { container } = render(<HundredSquare />);
    expect(container.querySelectorAll('line')).toHaveLength(9 + 9);
    expect(container.querySelectorAll('line[data-five]')).toHaveLength(2);
    const rect = container.querySelector('rect')!;
    expect(Number(rect.getAttribute('width'))).toBeCloseTo(10 * pitchOf(DEFAULT_UNIT), 1);
  });
  it('a thousand is a cube: a hundred-square in front and ten layers on the lid and the side, in its own colour', () => {
    const { container } = render(<ThousandCube />);
    // nine lines between the ten layers, on the lid and on the side; the fifth is the heavy five line
    expect(container.querySelectorAll('line[data-layer]')).toHaveLength(9 * 2);
    const front = container.querySelectorAll('rect');
    expect(Number(front[0].getAttribute('width'))).toBeCloseTo(10 * pitchOf(DEFAULT_UNIT), 1);
    expect(front[0].getAttribute('fill')).toBe(MATH.thousand);
    // a different shape from the square: the lid and the side are polygons
    expect(container.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(2);
    expect([MATH.one, MATH.ten, MATH.hundred]).not.toContain(MATH.thousand);
  });
});

describe('place value', () => {
  const extent = (container: HTMLElement, place: string) => {
    const g = container.querySelector(`[data-place="${place}"]`)!;
    const xs = Array.from(g.querySelectorAll('rect, circle')).flatMap((el) =>
      el.tagName === 'circle'
        ? [Number(el.getAttribute('cx'))]
        : [Number(el.getAttribute('x')), Number(el.getAttribute('x')) + Number(el.getAttribute('width'))],
    );
    return { min: Math.min(...xs), max: Math.max(...xs) };
  };
  it('splits 0–100 exactly and draws that many pieces', () => {
    for (let v = 0; v <= 100; v++) {
      const { container, unmount } = render(<BaseTenNumber value={v} />);
      const s = splitValue(v);
      expect(container.querySelectorAll('[data-ten]'), `${v}`).toHaveLength(s.tens);
      expect(container.querySelectorAll('[data-hundred]'), `${v}`).toHaveLength(s.hundreds);
      expect(container.querySelectorAll('[data-place="ones"] [data-unit]'), `${v}`).toHaveLength(s.ones);
      unmount();
    }
  });
  it('tens are always LEFT of ones, hundreds LEFT of tens', () => {
    for (const v of [11, 37, 59, 60, 99]) {
      const { container, unmount } = render(<BaseTenNumber value={v} />);
      expect(extent(container, 'tens').max).toBeLessThan(extent(container, 'ones').min);
      unmount();
    }
    const { container } = render(<BaseTenNumber hundreds={1} tens={2} ones={3} />);
    expect(extent(container, 'hundreds').max).toBeLessThan(extent(container, 'tens').min);
  });
  it('37 = 3 standing ten-bars + 7 units as 5 over 2', () => {
    const { container } = render(<BaseTenNumber value={37} />);
    expect(container.querySelectorAll('[data-ten][data-orientation="vertical"]')).toHaveLength(3);
    const ones = unitCentres(container.querySelector('[data-place="ones"]') as HTMLElement);
    expect(new Set(ones.slice(0, 5).map((q) => q.y)).size).toBe(1);
    expect(ones[5].x).toBe(ones[0].x);
  });
  it('the mat labels columns in HTML (zhuyin), not inside the SVG, and hides digits by default', () => {
    const { container, rerender } = mount(<PlaceValueMat value={37} />);
    expect(container.querySelector('svg text')).toBeNull();
    expect(container.textContent).toContain('十位');
    expect(container.textContent).toContain('個位');
    expect(container.querySelector('[data-digit]')).toBeNull();
    rerender(
      <SettingsProvider>
        <PlaceValueMat value={37} digits />
      </SettingsProvider>,
    );
    expect(container.querySelector('[data-digit="tens"]')!.textContent).toBe('3');
    expect(container.querySelector('[data-digit="ones"]')!.textContent).toBe('7');
  });
});

describe('Dice', () => {
  it('shows the right number of pips, 1–6', () => {
    for (let v = 1; v <= 6; v++) expect(render(<Dice value={v} />).container.querySelectorAll('[data-pip]')).toHaveLength(v);
  });
  it('faces are nested: 3 = 2 + centre, 5 = 4 + centre', () => {
    const key = (ps: ReadonlyArray<readonly [number, number]>) => ps.map(([c, r]) => `${c},${r}`).sort();
    expect(key(DICE_PIPS[3])).toEqual(key([...DICE_PIPS[2], [1, 1]]));
    expect(key(DICE_PIPS[5])).toEqual(key([...DICE_PIPS[4], [1, 1]]));
  });
});

describe('Coin', () => {
  it('sizes grow with value (1 smallest … 50 largest) and show their numeral', () => {
    const d = COIN_VALUES.map((v) => coinDiameter(v, 72));
    for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThan(d[i - 1]);
    for (const v of COIN_VALUES) expect(render(<Coin value={v} />).container.querySelector('text')!.textContent).toBe(String(v));
  });
});

describe('PlayBill', () => {
  it('100, 500 and 1000 元 differ by numeral and length, not by colour alone; 100 keeps its old size', () => {
    expect(billWidth(100, 48)).toBe(96);
    expect(billWidth(500, 48)).toBeGreaterThan(billWidth(100, 48));
    expect(billWidth(1000, 48)).toBeGreaterThan(billWidth(500, 48));
    for (const v of [100, 500, 1000] as const) {
      const svg = render(<PlayBill value={v} height={40} />).container.querySelector('svg')!;
      expect(svg.getAttribute('data-bill')).toBe(String(v));
      expect(svg.querySelector('text')!.textContent).toBe(String(v));
      expect(Number(svg.getAttribute('width'))).toBe(billWidth(v, 40));
    }
    expect(render(<PlayBill />).container.querySelector('svg')!.getAttribute('data-bill')).toBe('100');
  });
});

describe('SteamerBasket', () => {
  it('count dumplings over 10 always-visible places, in ten-frame order', () => {
    for (let n = 0; n <= 10; n++) {
      const { container, unmount } = render(<SteamerBasket count={n} />);
      expect(container.querySelectorAll('[data-dumpling]')).toHaveLength(n);
      expect(container.querySelectorAll('[data-liner]')).toHaveLength(10);
      unmount();
    }
    const dumplings = Array.from(render(<SteamerBasket count={7} />).container.querySelectorAll('[data-dumpling] > circle:first-child')).map((c) => ({
      x: Number(c.getAttribute('cx')),
      y: Number(c.getAttribute('cy')),
    }));
    expect(new Set(dumplings.slice(0, 5).map((q) => q.y)).size).toBe(1);
    expect(dumplings[5].y).toBeGreaterThan(dumplings[0].y);
    expect(dumplings[5].x).toBe(dumplings[0].x);
  });
  it('a stack shows one tier per ten', () => {
    expect(render(<SteamerStack stack={3} />).container.querySelectorAll('[data-tier]')).toHaveLength(3);
  });
});

describe('Firefly', () => {
  it('n of m lit, lights in rows of five', () => {
    for (let n = 0; n <= 10; n++) {
      const { container, unmount } = render(<FireflyGroup lit={n} total={10} />);
      expect(container.querySelectorAll('[data-light="on"]')).toHaveLength(n);
      expect(container.querySelectorAll('[data-light="off"]')).toHaveLength(10 - n);
      unmount();
    }
    const centres = Array.from(render(<FireflyGroup lit={7} />).container.querySelectorAll('[data-firefly]')).map((g) => g.getAttribute('transform'));
    const ys = centres.map((t) => Number(/translate\(\S+ (\S+)\)/.exec(t!)![1]));
    expect(new Set(ys.slice(0, 5)).size).toBe(1);
    expect(ys[5]).toBeGreaterThan(ys[0]);
  });
  it('lit and off differ in more than color (filled + halo vs outline)', () => {
    const on = render(<Firefly lit />).container;
    const off = render(<Firefly lit={false} />).container;
    expect(on.querySelector('[data-light="on"]')!.getAttribute('fill')).toBe(MATH.one);
    expect(off.querySelector('[data-light="off"]')!.getAttribute('stroke')).toBe(NEUTRAL.grid);
    expect(on.querySelectorAll('circle').length).toBe(off.querySelectorAll('circle').length + 1);
  });
});

describe('every manipulative', () => {
  const ALL: Array<[string, ReactElement]> = [
    ['UnitDot', <UnitDot variant="ring" counted />],
    ['DotGroup', <DotGroup a={6} b={3} ghost={1} counted={[0]} crossed={[1]} />],
    ['DotGroup scatter', <DotGroup a={9} layout="scatter" />],
    ['TenFrame', <TenFrame double a={8} b={5} highlightEmpty />],
    ['TenBar', <TenBar />],
    ['HundredSquare', <HundredSquare />],
    ['ThousandCube', <ThousandCube />],
    ['BaseTenNumber', <BaseTenNumber value={100} showHundreds separators />],
    ['Dice', <Dice value={5} />],
    ['Coin', <Coin value={50} />],
    ['SteamerBasket', <SteamerBasket count={7} />],
    ['SteamerStack', <SteamerStack stack={3} />],
    ['FireflyGroup', <FireflyGroup lit={4} night />],
    ['LilyPad', <LilyPad a={4} b={3} />],
    ['ClockFace', <ClockFace minutes={210} outer marks={{ sector: [3, 4], ghostHour: 3, jumps: [{ from: 3, label: 1 }, { from: 4, planned: true }] }} />],
  ];
  const ALLOWED = new Set<string>([
    'none',
    ...Object.values(MATH),
    ...Object.values(NEUTRAL),
    ...Object.values(FROG),
    ...Object.values(SCENE),
    ...Object.values(COIN),
    ...Object.values(STEAMER),
    ...Object.values(LEAF),
    ...Object.values(FIREFLY),
  ]);

  it('is flat: no gradients, filters, masks, patterns, clip paths or images', () => {
    for (const [name, el] of ALL) {
      const { container, unmount } = render(el);
      expect(container.querySelector('linearGradient, radialGradient, filter, mask, pattern, clipPath, image, foreignObject'), name).toBeNull();
      expect(container.querySelector('[filter], [mask], [clip-path], [opacity], [fill-opacity]'), name).toBeNull();
      unmount();
    }
  });
  it('uses only palette colors (or the commented local ones)', () => {
    for (const [name, el] of ALL) {
      const { container, unmount } = render(el);
      container.querySelectorAll('svg *').forEach((node) => {
        for (const attr of ['fill', 'stroke']) {
          const v = node.getAttribute(attr);
          if (v) expect(ALLOWED.has(v), `${name} ${node.tagName} ${attr}=${v}`).toBe(true);
        }
      });
      unmount();
    }
  });
  it('is decorative unless titled; with a title it is one labelled image', () => {
    for (const [name, el] of ALL) {
      const { container, unmount } = render(el);
      container.querySelectorAll('svg').forEach((svg) => expect(svg.getAttribute('aria-hidden'), name).toBe('true'));
      unmount();
    }
    const { container } = render(<TenFrame a={8} title="十格板，8 個" />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('十格板，8 個');
    expect(svg.getAttribute('aria-hidden')).toBeNull();
  });
  it('has no hanzi inside any SVG (text goes through <Zh>)', () => {
    for (const [name, el] of ALL) {
      const { container, unmount } = render(el);
      expect(/\p{Script=Han}/u.test(Array.from(container.querySelectorAll('svg')).map((s) => s.textContent).join('')), name).toBe(false);
      unmount();
    }
  });
  it('five layout positions match the frame cells exactly (one grid for everything)', () => {
    const p = pitchOf(DEFAULT_UNIT);
    expect(fivePosition(7, { pitch: p, pad: 0 })).toEqual({ x: 2.5 * p, y: 1.5 * p });
  });
});

describe('ClockFace (花園時鐘)', () => {
  /** The longest reach of a hand: the smallest y in its path (it points up before turning). */
  const reach = (svg: Element, hand: string) => Math.min(...(svg.querySelector(`[data-hand="${hand}"] path`)!.getAttribute('d')!.match(/-?\d+(\.\d+)?/g) ?? []).map(Number));
  const width = (svg: Element, hand: string) => Math.max(...(svg.querySelector(`[data-hand="${hand}"] path`)!.getAttribute('d')!.match(/-?\d+(\.\d+)?/g) ?? []).map(Number).filter((_, i) => i % 2 === 0));

  it('the short hand is short and thick, the long hand long and thin (not told apart by colour)', () => {
    const { container } = render(<ClockFace minutes={3 * 60} />);
    const svg = container.querySelector('svg')!;
    expect(reach(svg, 'hour')).toBeGreaterThan(reach(svg, 'minute') + 20);
    expect(width(svg, 'hour')).toBeGreaterThan(width(svg, 'minute') * 2);
    expect(svg.querySelector('[data-hand="hour"] path')!.getAttribute('fill')).toBe(svg.querySelector('[data-hand="minute"] path')!.getAttribute('fill'));
  });

  it('places the hands from the minutes: 3 點 → 90° and 0°, 3 點半 → 105° and 180°, 12 numerals, no second hand', () => {
    const at = (m: number) => {
      const svg = render(<ClockFace minutes={m} />).container.querySelector('svg')!;
      return [Number(svg.getAttribute('data-hour-angle')), Number(svg.getAttribute('data-minute-angle'))];
    };
    expect(at(180)).toEqual([90, 0]);
    expect(at(210)).toEqual([105, 180]);
    expect(at(14 * 60)).toEqual([60, 0]); // past 12 it goes round again
    const { container } = render(<ClockFace minutes={0} />);
    expect([...container.querySelectorAll('[data-numeral]')].map((n) => n.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    expect(container.querySelectorAll('[data-hand]')).toHaveLength(2);
  });

  it('turns the hands once when motion is allowed, and jumps when it is not', () => {
    const still = render(<ClockFace minutes={60} />).container;
    expect(still.querySelector<SVGGElement>('[data-hand="hour"]')!.style.transition).toBe('');
    const moving = render(<ClockFace minutes={60} animate />).container;
    expect(moving.querySelector<SVGGElement>('[data-hand="minute"]')!.style.transition).toMatch(/transform/);
    expect(moving.querySelector<SVGGElement>('[data-hand="minute"]')!.style.animation).toBe('');
  });

  it('is decorative unless it is given a name', () => {
    expect(render(<ClockFace minutes={0} />).container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    const named = render(<ClockFace minutes={0} title="時鐘" />).container.querySelector('svg')!;
    expect(named.getAttribute('role')).toBe('img');
    expect(named.getAttribute('aria-label')).toBe('時鐘');
  });
});
