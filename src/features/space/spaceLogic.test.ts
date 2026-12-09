import { describe, expect, it } from 'vitest';
import { PLANETS, engineLabel, flightExpression, flightHint, flightResult, fuelHint, fuelPrompt, fuelResult, fuelStatus, litPlanets, newFlight, newFuel, nextPlanet, planJumps, staysOnMap } from './spaceLogic';

function seq(seed: number) {
  let x = seed;
  return () => ((x = (x * 9301 + 49297) % 233280) / 233280);
}

describe('planets', () => {
  it('lights planets one by one and starts over after the last', () => {
    expect([0, 1, 2, 6, 7].map(litPlanets)).toEqual([0, 1, 2, 6, 1]);
    expect(nextPlanet(0)).toBe('月球');
    expect(nextPlanet(PLANETS.length)).toBe('月球');
  });
});

describe('fuel (make ten)', () => {
  it('starts with 1–9 in the tank', () => {
    const r = seq(5);
    for (let i = 0; i < 200; i++) {
      const n = newFuel(r);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(9);
    }
  });
  it('checks exactly ten and explains short and over', () => {
    expect(fuelStatus(7, 3)).toBe('exact');
    expect(fuelResult(7, 3, '火星')).toContain('7＋3＝10');
    expect(fuelResult(7, 2, '火星')).toContain('9 格，還不到 10 格');
    expect(fuelResult(7, 4, '火星')).toContain('11 格，比 10 格多');
  });
  it('prompts and hints never give the missing amount', () => {
    for (let have = 1; have <= 9; have++) {
      if (have === 5) continue; // 5 in the tank = 5 missing: that number can't be avoided
      for (const mode of ['see', 'think'] as const) {
        const numbers = (fuelPrompt(have, mode) + fuelHint(mode)).match(/\d+/g)!.map(Number);
        expect(numbers).not.toContain(10 - have);
      }
    }
  });
});

describe('flight (vertical number line)', () => {
  it('tens trips use whole tens; any trips need tens and ones', () => {
    const r = seq(9);
    for (let i = 0; i < 300; i++) {
      const t = newFlight('tens', r);
      expect(t.start % 10).toBe(0);
      expect(t.target % 10).toBe(0);
      expect(t.start).not.toBe(t.target);
      const a = newFlight('any', r);
      const d = Math.abs(a.target - a.start);
      expect(d).toBeGreaterThanOrEqual(12);
      expect(d % 10).not.toBe(0);
      for (const n of [t.start, t.target, a.start, a.target]) {
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(100);
      }
    }
  });
  it('turns the engines into jumps and an expression', () => {
    expect(planJumps(3, 4)).toEqual([30, 4]);
    expect(planJumps(-2, 0)).toEqual([-20]);
    expect(flightExpression(23, [30, 4])).toBe('23＋30＋4＝57');
    expect(engineLabel(-2, 10)).toBe('往下 20');
    expect(engineLabel(0, 1)).toBe('不動');
  });
  it('keeps the rocket on the map', () => {
    expect(staysOnMap(95, [10])).toBe(false);
    expect(staysOnMap(5, [-10])).toBe(false);
    expect(staysOnMap(50, [40, 5])).toBe(true);
  });
  it('after a miss says which side the planet is on, not how far', () => {
    const f = { start: 23, target: 57 };
    expect(flightResult(f, [30, 4], '木星')).toBe('剛好到木星！23＋30＋4＝57');
    const miss = flightResult(f, [30], '木星');
    expect(miss).toContain('火箭停在 53');
    expect(miss).toContain('在火箭的上面');
    expect(miss).not.toMatch(/還差|(^|\D)4(\D|$)/);
    expect(flightHint(57, 23)).not.toMatch(/34/);
  });
});
