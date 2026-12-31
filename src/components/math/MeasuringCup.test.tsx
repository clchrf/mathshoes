import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { SettingsProvider } from '../../features/settings/SettingsContext';
import { MeasuringCup } from './MeasuringCup';

const draw = (props: Parameters<typeof MeasuringCup>[0]) =>
  render(
    <SettingsProvider>
      <MeasuringCup {...props} />
    </SettingsProvider>,
  ).container;
const numbers = (c: HTMLElement) => [...c.querySelectorAll('.mcup__number')].map((t) => t.textContent);
const lines = (c: HTMLElement) => [...c.querySelectorAll('.mcup__line')].map((g) => Number(g.getAttribute('data-line')));

afterEach(cleanup);

describe('MeasuringCup', () => {
  it('a 1 公升 cup: a line every 50 毫升, numbers every 100 (digits only; the unit 毫升 is text above)', () => {
    const c = draw({ capacity: 1000, amount: 400 });
    expect(lines(c)).toEqual(Array.from({ length: 20 }, (_, i) => (i + 1) * 50));
    expect(numbers(c)).toEqual(['100', '200', '300', '400', '500', '600', '700', '800', '900', '1000']);
    expect(c.querySelector('.mcup__unit')?.textContent).toMatch(/毫升/);
    expect(c.querySelector('.mcup')!.getAttribute('aria-hidden')).toBe('true');
    expect(c.querySelector('.mcup')!.getAttribute('data-amount')).toBe('400');
  });

  it('a 3 公升 cup: a line every 100 毫升, a longer one at each 500, numbers at each 公升', () => {
    const c = draw({ capacity: 3000, amount: 1200 });
    expect(lines(c)).toHaveLength(30);
    expect(numbers(c)).toEqual(['1', '2', '3']);
    expect(c.querySelector('.mcup__unit')?.textContent).toMatch(/公升/);
    const len = (at: number) => Number(c.querySelector(`[data-line="${at}"] line`)!.getAttribute('x2')) - Number(c.querySelector(`[data-line="${at}"] line`)!.getAttribute('x1'));
    expect(len(1000)).toBeGreaterThan(len(1500));
    expect(len(1500)).toBeGreaterThan(len(1200));
  });

  it('the water is one block moved by a transform, so the box never changes size; full and empty', () => {
    const level = (c: HTMLElement) => (c.querySelector('.mcup__level') as SVGGElement).style.transform;
    const half = draw({ capacity: 1000, amount: 500 });
    expect(level(half)).toBe('translateY(69px)');
    cleanup();
    expect(level(draw({ capacity: 1000, amount: 1000 }))).toBe('translateY(0px)');
    cleanup();
    const empty = draw({ capacity: 1000, amount: 0 });
    expect(empty.querySelector('.mcup__water')!.getAttribute('data-empty')).toBe('true');
  });

  it('放大看 shows the scale around the water closer, in the same box; every number then', () => {
    const near = draw({ capacity: 1000, amount: 400, zoom: true, labels: 'sparse' });
    const [, y, w, h] = near.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number);
    expect(w).toBeLessThan(60);
    expect(h).toBeLessThan(90);
    // the water's top (y 112.8 for 400 of 1000) is inside the view
    expect(y).toBeLessThan(112.8);
    expect(y + h).toBeGreaterThan(112.8);
    expect(numbers(near)).toHaveLength(10);
    expect(near.querySelector('.mcup')!.classList.contains('mcup--zoom')).toBe(true);
  });

  it('a hint mark: a dashed line and a frame round its number; it moves only when asked to', () => {
    const c = draw({ capacity: 1000, amount: 400, mark: 300 });
    expect(c.querySelector('.mcup__mark')?.getAttribute('data-mark')).toBe('300');
    expect(c.querySelector('.mcup__mark rect')).not.toBeNull();
    expect(c.querySelector('.mcup--animate')).toBeNull();
    cleanup();
    expect(draw({ capacity: 1000, amount: 400, animate: true }).querySelector('.mcup--animate')).not.toBeNull();
  });
});
