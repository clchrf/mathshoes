// 數鞋小鎮 › 電梯: pure logic. The building's floors are a VERTICAL number line
// (1 樓 at the bottom, 20 樓 at the top): going up is adding, going down is
// subtracting, and the number of floors between two floors is their distance.
// Two ways to help: 開電梯 (move the lift floor by floor and see the
// expression grow) and 想一想 (where will the lift stop? think first).
// No DOM; unit tested.
import type { Rand } from '../playground/games/logic';

export const TOP_FLOOR = 20;
export const GROUND = 1;
export type LiftLevel = 'drive' | 'think';

export interface Ride {
  from: number;
  /** floors to go: positive = up, negative = down; never 0 */
  by: number;
}

const pick = (rand: Rand, n: number) => Math.floor(rand() * n);

/** A ride of 1–9 floors up or down that stays inside 1–20. */
export function newRide(rand: Rand = Math.random): Ride {
  for (;;) {
    const from = GROUND + pick(rand, TOP_FLOOR);
    const size = 1 + pick(rand, 9);
    const by = rand() < 0.5 ? size : -size;
    const to = from + by;
    if (to >= GROUND && to <= TOP_FLOOR) return { from, by };
  }
}

export function rideEnd(r: Ride): number {
  return r.from + r.by;
}

/** "你在 7 樓，要往上 5 層。" — the ride, never where it ends. */
export function rideLine(r: Ride): string {
  return `你在 ${r.from} 樓，要往${r.by > 0 ? '上' : '下'} ${Math.abs(r.by)} 層。`;
}

export function rideExpression(r: Ride): string {
  return `${r.from}${r.by > 0 ? '＋' : '－'}${Math.abs(r.by)}＝${rideEnd(r)}`;
}

/** One floor up or down from `at`, or null at the top / bottom. */
export function moveLift(at: number, d: 1 | -1): number | null {
  const to = at + d;
  return to < GROUND || to > TOP_FLOOR ? null : to;
}

/**
 * Three options smallest first. The answer's place (first / middle / last) is
 * picked at random for EACH direction, so "going up → the biggest" never works.
 * When it fits, one option is the floor you'd reach going the other way (a
 * mix-up worth talking about); the rest are next to the answer. All in 1–20.
 */
export function rideOptions(r: Ride, rand: Rand = Math.random): number[] {
  const end = rideEnd(r);
  const other = r.from - r.by;
  const otherOk = other >= GROUND && other <= TOP_FLOOR;
  const below = r.by > 0; // the other-way floor is below the answer when going up
  const byPlace: number[][] = [
    // answer first
    below || !otherOk ? [end, end + 1, end + 2] : [end, end + 1, other],
    // answer middle
    otherOk ? (below ? [other, end, end + 1] : [end - 1, end, other]) : [end - 1, end, end + 1],
    // answer last
    !below || !otherOk ? [end - 2, end - 1, end] : [other, end - 1, end],
  ];
  const valid = byPlace.filter((o) => new Set(o).size === 3 && o.every((n) => n >= GROUND && n <= TOP_FLOOR));
  const start = pick(rand, 3);
  for (let k = 0; k < 3; k++) {
    const o = byPlace[(start + k) % 3];
    if (valid.includes(o)) return [...o].sort((a, b) => a - b);
  }
  return [end]; // unreachable for rides inside 1–20 (a 3-floor window always fits)
}

/** Feedback after confirming: right → the expression; the other-way floor → ask about up/down; else count again. */
export function rideFeedback(r: Ride, chosen: number): { right: boolean; text: string } {
  const end = rideEnd(r);
  if (chosen === end) return { right: true, text: `${rideExpression(r)}。電梯停在 ${end} 樓。往${r.by > 0 ? '上是加' : '下是減'}。` };
  if (chosen === r.from - r.by) return { right: false, text: `再想想：往${r.by > 0 ? '上' : '下'}，樓層的數字會變大還是變小？` };
  return { right: false, text: `再數一次：從 ${r.from} 樓開始，一層一層往${r.by > 0 ? '上' : '下'}數 ${Math.abs(r.by)} 層。` };
}

/** Five-level hints. Level 3 marks the floors on the way; level 4 moves one floor. */
export function liftHintAt(r: Ride, level: number): string {
  const up = r.by > 0;
  switch (Math.max(1, Math.min(5, level))) {
    case 1:
      return '找到虛線框，那是出發的樓層。要往上，還是往下？';
    case 2:
      return up ? '往上，樓層的數字會變大：一層一層往上數。' : '往下，樓層的數字會變小：一層一層往下數。';
    case 3:
      return '看樓層表：要經過的樓層有記號。';
    case 4:
      return `先走一層：${r.from} 樓往${up ? '上' : '下'}一層是 ${r.from + (up ? 1 : -1)} 樓。`;
    default:
      return `${rideExpression(r)}：從 ${r.from} 樓往${up ? '上' : '下'} ${Math.abs(r.by)} 層，停在 ${rideEnd(r)} 樓。`;
  }
}

/** The floors passed on the way, not counting the start and NOT the last one (level-3 help leaves the stop to the child). */
export function floorsOnTheWay(r: Ride): number[] {
  const step = r.by > 0 ? 1 : -1;
  return Array.from({ length: Math.abs(r.by) - 1 }, (_, i) => r.from + step * (i + 1));
}
