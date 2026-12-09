import { describe, expect, it } from 'vitest';
import { floorsOnTheWay, liftHintAt, moveLift, newRide, rideEnd, rideExpression, rideFeedback, rideLine, rideOptions } from './elevatorLogic';

describe('elevator', () => {
  it('makes rides of 1–9 floors inside 1–20', () => {
    for (let i = 0; i < 500; i++) {
      const r = newRide();
      expect(r.by).not.toBe(0);
      expect(Math.abs(r.by)).toBeLessThanOrEqual(9);
      expect(rideEnd(r)).toBeGreaterThanOrEqual(1);
      expect(rideEnd(r)).toBeLessThanOrEqual(20);
    }
  });

  it('says the ride without where it ends, and writes it as + or −', () => {
    expect(rideLine({ from: 7, by: 5 })).toBe('你在 7 樓，要往上 5 層。');
    expect(rideLine({ from: 7, by: 5 })).not.toContain('12');
    expect(rideExpression({ from: 7, by: 5 })).toBe('7＋5＝12');
    expect(rideExpression({ from: 9, by: -4 })).toBe('9－4＝5');
  });

  it('moves one floor and stops at the top and bottom', () => {
    expect(moveLift(1, -1)).toBeNull();
    expect(moveLift(20, 1)).toBeNull();
    expect(moveLift(5, 1)).toBe(6);
  });

  it('options: smallest first, include the answer, and its place varies', () => {
    expect(rideOptions({ from: 7, by: 5 }, () => 0)).toEqual([12, 13, 14]);
    expect(rideOptions({ from: 7, by: 5 }, () => 0.5)).toEqual([2, 12, 13]);
    expect(rideOptions({ from: 7, by: 5 }, () => 0.9)).toEqual([2, 11, 12]);
    expect(rideOptions({ from: 18, by: 2 }, () => 0)).toEqual([16, 19, 20]); // 21 does not exist: falls to the next place
    const places = new Set<number>();
    const upPlaces = new Set<number>();
    const downPlaces = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const r = newRide();
      const o = rideOptions(r);
      expect(o).toHaveLength(3);
      expect(o).toContain(rideEnd(r));
      expect([...o].sort((a, b) => a - b)).toEqual(o);
      for (const n of o) expect(n >= 1 && n <= 20).toBe(true);
      places.add(o.indexOf(rideEnd(r)));
      (r.by > 0 ? upPlaces : downPlaces).add(o.indexOf(rideEnd(r)));
    }
    expect([...places].sort()).toEqual([0, 1, 2]);
    // the direction does not give the answer's place away
    expect(upPlaces.size).toBe(3);
    expect(downPlaces.size).toBe(3);
  });

  it('feedback names the math or nudges without guessing', () => {
    expect(rideFeedback({ from: 7, by: 5 }, 12)).toEqual({ right: true, text: '7＋5＝12。電梯停在 12 樓。往上是加。' });
    expect(rideFeedback({ from: 7, by: 5 }, 2).text).toContain('變大還是變小');
    expect(rideFeedback({ from: 7, by: 5 }, 13).text).toBe('再數一次：從 7 樓開始，一層一層往上數 5 層。');
  });

  it('hints never give the stop before level 5', () => {
    for (let l = 1; l <= 4; l++) expect(liftHintAt({ from: 7, by: 5 }, l)).not.toContain('12');
    expect(liftHintAt({ from: 7, by: 5 }, 5)).toContain('12 樓');
    expect(floorsOnTheWay({ from: 7, by: 5 })).toEqual([8, 9, 10, 11]);
    expect(floorsOnTheWay({ from: 9, by: -3 })).toEqual([8, 7]);
    expect(floorsOnTheWay({ from: 9, by: -1 })).toEqual([]);
  });
});
