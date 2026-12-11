import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { NumberShoe, SHOE_H, STEP, dotCentersX, shoeLabel, stripePanels, toShoeMood } from './NumberShoe';
import { NumberPath } from './NumberPath';
import { ShoeTrain, trainOffsets } from './ShoeTrain';

const SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const num = (el: Element, a: string) => Number(el.getAttribute(a));

/** outer extent of the sole (outline included) */
function soleExtent(container: HTMLElement) {
  const sole = container.querySelector('[data-part="sole"]')!;
  const sw = num(sole, 'stroke-width');
  return [num(sole, 'x') - sw / 2, num(sole, 'x') + num(sole, 'width') + sw / 2];
}

describe('NumberShoe', () => {
  it('sole length is exactly n × STEP, starting at the heel (x = 0)', () => {
    for (const n of SIZES) {
      const { container, unmount } = render(<NumberShoe n={n} />);
      const [a, b] = soleExtent(container);
      expect(a).toBeCloseTo(0, 6);
      expect(b).toBeCloseTo(n * STEP, 6);
      expect(container.querySelector('[data-part="sole"]')!.getAttribute('data-length')).toBe(String(n * STEP));
      // the svg is exactly the footprint wide (no gutter), so stepPx px per step
      expect(container.querySelector('svg')!.getAttribute('viewBox')).toBe(`0 0 ${n * STEP} ${SHOE_H}`);
      unmount();
    }
  });

  it('stepPx sets CSS px per step', () => {
    const { container } = render(<NumberShoe n={3} stepPx={40} />);
    expect(container.querySelector('svg')!.getAttribute('width')).toBe('120');
    const { container: c2 } = render(<NumberShoe n={10} stepPx={56} packed />);
    expect(c2.querySelector('svg')!.getAttribute('width')).toBe('560');
  });

  it('has n unit dots, one centered on each step, all in one row', () => {
    for (const n of SIZES) {
      const { container, unmount } = render(<NumberShoe n={n} />);
      const dots = [...container.querySelectorAll('[data-part="dot"]')];
      expect(dots).toHaveLength(n);
      dots.forEach((d, i) => {
        expect(num(d, 'cx')).toBeCloseTo((i + 0.5) * STEP, 6);
        expect(d.getAttribute('fill')).toBe('#FFC23D');
      });
      expect(new Set(dots.map((d) => d.getAttribute('cy'))).size).toBe(1);
      unmount();
    }
    expect(dotCentersX(3)).toEqual([20, 60, 100]);
  });

  it('groups dots in fives: a stripe break (and stitch) between dot 5 and dot 6', () => {
    for (const n of SIZES) {
      const { container, unmount } = render(<NumberShoe n={n} />);
      const gaps = container.querySelectorAll('[data-part="five-gap"]');
      const panels = [...container.querySelectorAll('[data-part="stripe-panel"]')];
      expect(gaps).toHaveLength(n > 5 ? 1 : 0);
      expect(panels).toHaveLength(n > 5 ? 2 : 1);
      if (n > 5) {
        // the stitch sits exactly on the 5|6 step boundary and the panels leave a gap there
        expect(num(gaps[0], 'x1')).toBe(5 * STEP);
        const end1 = num(panels[0], 'x') + num(panels[0], 'width');
        const start2 = num(panels[1], 'x');
        expect(end1).toBeLessThan(5 * STEP);
        expect(start2).toBeGreaterThan(5 * STEP);
        // dot 5 belongs to the first panel, dot 6 to the second
        const dots = container.querySelectorAll('[data-part="dot"]');
        expect(num(dots[4], 'cx')).toBeLessThan(end1);
        expect(num(dots[5], 'cx')).toBeGreaterThan(start2);
      }
      unmount();
    }
    expect(stripePanels(10)).toEqual([
      [0, 200],
      [200, 400],
    ]);
  });

  it('one material for every size: numbers are not told apart by color', () => {
    const fills = SIZES.map((n) => {
      const { container, unmount } = render(<NumberShoe n={n} />);
      const f = container.querySelector('[data-part="upper"]')!.getAttribute('fill') + '|' + container.querySelector('[data-part="sole"]')!.getAttribute('fill');
      unmount();
      return f;
    });
    expect(new Set(fills).size).toBe(1);
  });

  it('shows the requested mood and falls back to default for moods a shoe does not have', () => {
    for (const m of ['default', 'happy', 'thinking', 'hint', 'stuck'] as const) {
      const { container, unmount } = render(<NumberShoe n={3} mood={m} />);
      expect(container.querySelector('[data-part="shoe"]')!.getAttribute('data-mood')).toBe(m);
      unmount();
    }
    expect(toShoeMood('listening')).toBe('default');
    expect(toShoeMood('breathe')).toBe('default');
  });

  it('packed ten: a blue ten-bar of 10 cells (5 + 5), same footprint, tied with the lace', () => {
    const { container } = render(<NumberShoe n={10} packed />);
    expect(container.querySelector('[data-part="packed-ten"]')).not.toBeNull();
    expect(container.querySelector('[data-part="shoe"]')).toBeNull();
    const cells = container.querySelectorAll('[data-part="cell"]');
    expect(cells).toHaveLength(10);
    cells.forEach((c) => expect(c.getAttribute('fill')).toBe('#3D9BE9'));
    const [a, b] = soleExtent(container);
    expect(a).toBeCloseTo(0, 6);
    expect(b).toBeCloseTo(10 * STEP, 6);
    const gap = container.querySelector('[data-part="five-gap"]')!;
    expect(num(gap, 'x') + num(gap, 'width') / 2).toBe(5 * STEP);
    expect(container.querySelector('[data-part="bow"]')).not.toBeNull();
    // packed only means something for the ten
    const { container: c3 } = render(<NumberShoe n={3} packed />);
    expect(c3.querySelector('[data-part="packed-ten"]')).toBeNull();
  });

  it('is decorative unless titled; the title is speakable', () => {
    const { container, rerender } = render(<NumberShoe n={3} />);
    expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    rerender(<NumberShoe n={3} title={shoeLabel(3)} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('三號鞋，三步長');
    expect(svg.getAttribute('data-speak')).toBe('三號鞋，三步長');
    expect(shoeLabel(2)).toBe('二號鞋，兩步長');
    expect(shoeLabel(10, true)).toBe('十號鞋包成一個十');
  });

  it('showNumber adds a numeral tag before the heel without moving the footprint', () => {
    const { container } = render(<NumberShoe n={4} showNumber />);
    const svg = container.querySelector('svg')!;
    const [minX, , w] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    expect(minX).toBeLessThan(0);
    expect(minX + w).toBe(4 * STEP);
    expect(container.querySelector('[data-part="tag"] text')!.textContent).toBe('4');
    const [a] = soleExtent(container);
    expect(a).toBeCloseTo(0, 6);
  });
});

describe('ShoeTrain', () => {
  it('places shoes heel-to-toe: 3 + 2 is exactly as long as 5', () => {
    expect(trainOffsets([3, 2])).toEqual([0, 3 * STEP]);
    const { container } = render(<ShoeTrain sizes={[3, 2]} stepPx={40} />);
    const { container: five } = render(<ShoeTrain sizes={[5]} stepPx={40} />);
    expect(container.querySelector('svg')!.getAttribute('width')).toBe(five.querySelector('svg')!.getAttribute('width'));
    const shoes = [...container.querySelectorAll('[data-part="shoe"]')].map((s) => s.getAttribute('data-n'));
    expect(shoes).toEqual(['3', '2']);
    // all dots of the train sit on step centers 0.5 … 4.5
    const xs = [...container.querySelectorAll('[data-part="dot"]')].map((d) => {
      const g = d.closest('[data-part="shoe"]')!.parentElement!;
      const tx = Number(/translate\(([\d.]+)/.exec(g.getAttribute('transform')!)![1]);
      return tx + num(d, 'cx');
    });
    expect(xs).toEqual([20, 60, 100, 140, 180]);
  });
});

describe('NumberPath', () => {
  const values = (c: HTMLElement) => [...c.querySelectorAll('[data-part="stone"]')].map((s) => Number(s.getAttribute('data-value')));
  // outer left edge of each stone (a rim is drawn inside the stone, so subtract half of it)
  const outerX = (r: Element) => num(r, 'x') - (Number(r.getAttribute('stroke-width')) || 0) / 2;
  const outerY = (r: Element) => num(r, 'y') - (Number(r.getAttribute('stroke-width')) || 0) / 2;
  const stoneX = (c: HTMLElement) => [...c.querySelectorAll('[data-part="stone"] rect:not([data-part="current-ring"])')].map(outerX);

  it('draws equal stones from small (left) to big (right), each one STEP wide', () => {
    const { container } = render(<NumberPath />);
    expect(values(container)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const xs = stoneX(container);
    xs.slice(1).forEach((x, i) => expect(x - xs[i]).toBeCloseTo(STEP, 6));
    expect(container.querySelector('svg')!.getAttribute('aria-label')).toBe('數鞋步道，從0到10');
  });

  it('works for 1–20 in one row', () => {
    const { container } = render(<NumberPath from={1} to={20} />);
    expect(values(container)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    const xs = stoneX(container);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
  });

  it('marks every 5th and 10th stone by edge weight, not only color', () => {
    const { container } = render(<NumberPath from={0} to={20} />);
    const mark = (v: number) => container.querySelector(`[data-value="${v}"]`)!.getAttribute('data-mark');
    expect(mark(5)).toBe('five');
    expect(mark(15)).toBe('five');
    expect(mark(10)).toBe('ten');
    expect(mark(20)).toBe('ten');
    expect(mark(7)).toBe('none');
    const rim = (v: number) => num(container.querySelector(`[data-value="${v}"] rect`)!, 'stroke-width');
    expect(rim(10)).toBeGreaterThan(rim(5));
    expect(container.querySelector(`[data-value="7"] rect`)!.getAttribute('stroke')).toBeNull();
  });

  it('a shoe on the path covers exactly its stones (3-shoe at 1 → stones 1, 2, 3)', () => {
    const { container } = render(<NumberPath trains={[{ start: 1, sizes: [3] }]} />);
    const g = container.querySelector('[data-part="train"]')!.parentElement!;
    const tx = Number(/translate\(([\d.]+)/.exec(g.getAttribute('transform')!)![1]);
    expect(tx).toBe(1 * STEP);
    expect(tx + 3 * STEP).toBe(4 * STEP); // the toe ends where stone 4 begins
  });

  it('hundred layout: ten rows of ten, left to right then the next row', () => {
    const { container } = render(<NumberPath layout="hundred" />);
    const stones = [...container.querySelectorAll('[data-part="stone"]')];
    expect(stones).toHaveLength(100);
    const pos = (v: number) => {
      const r = container.querySelector(`[data-value="${v}"] rect`)!;
      return [outerX(r), outerY(r)];
    };
    expect(pos(2)[0]).toBeGreaterThan(pos(1)[0]);
    expect(pos(1)[1]).toBe(pos(10)[1]);
    expect(pos(11)[1]).toBeGreaterThan(pos(10)[1]);
    expect(pos(11)[0]).toBe(pos(1)[0]);
    expect(pos(100)[0]).toBe(pos(10)[0]);
    // with 0, a round start stone comes before 1
    const { container: c0 } = render(<NumberPath layout="hundred" from={0} to={100} />);
    expect(c0.querySelectorAll('[data-part="stone"]')).toHaveLength(101);
    expect(c0.querySelector('[data-value="0"] circle')).not.toBeNull();
  });

  it('shows the frog, hop arcs, the current stone and footprints', () => {
    const { container } = render(<NumberPath frogAt={6} jumps={[{ from: 0, to: 2 }, { from: 2, to: 4 }, { from: 4, to: 6 }]} visited={[0, 2, 4]} current={6} />);
    expect(container.querySelectorAll('[data-part="arcs"] path')).toHaveLength(3);
    expect(container.querySelectorAll('[data-part="footprint"]')).toHaveLength(3);
    expect(container.querySelector('[data-value="6"]')!.getAttribute('data-current')).toBe('true');
    expect(container.querySelector('svg.frog')).not.toBeNull();
  });

  it('every stone is speakable', () => {
    const { container } = render(<NumberPath from={8} to={12} />);
    expect([...container.querySelectorAll('[data-part="stone"]')].map((s) => s.getAttribute('data-speak'))).toEqual(['八', '九', '十', '十一', '十二']);
  });
});

describe('art rules', () => {
  it('no gradients, filters, masks or raster images', () => {
    const { container } = render(
      <>
        {SIZES.map((n) => (
          <NumberShoe key={n} n={n} showNumber />
        ))}
        <NumberShoe n={10} packed />
        <ShoeTrain sizes={[1, 4]} />
        <NumberPath frogAt={2} jumps={[{ from: 0, to: 2 }]} visited={[0]} trains={[{ start: 1, sizes: [2] }]} />
        <NumberPath layout="hundred" from={0} />
      </>,
    );
    for (const sel of ['linearGradient', 'radialGradient', 'filter', 'mask', 'image', 'foreignObject']) expect(container.querySelector(sel)).toBeNull();
    container.querySelectorAll('[fill]').forEach((el) => expect(el.getAttribute('fill')).not.toMatch(/url\(/));
  });
});

describe('ShoeStairs', () => {
  it('stacks 1 … 10 heel-aligned in one svg, each row exactly n × STEP long', async () => {
    const { ShoeStairs } = await import('./ShoeStairs');
    const { container } = render(<ShoeStairs stepPx={40} />);
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    const rows = [...container.querySelectorAll('[data-row]')];
    expect(rows.map((r) => Number(r.getAttribute('data-row')))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    rows.forEach((r, i) => {
      const sole = r.querySelector('[data-part="sole"]')!;
      const sw = num(sole, 'stroke-width');
      expect(num(sole, 'x') - sw / 2).toBeCloseTo(0, 6);
      expect(num(sole, 'x') + num(sole, 'width') + sw / 2).toBeCloseTo((i + 1) * STEP, 6);
      expect(r.querySelectorAll('[data-part="dot"]')).toHaveLength(i + 1);
    });
  });
});
