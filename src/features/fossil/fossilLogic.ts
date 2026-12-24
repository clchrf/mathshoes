// 恐龍化石挖掘 pure logic: brush the dirt away, pack bones ten to a box,
// then say how many bones were found. Each finished dig puts one dinosaur
// in the museum (participation only; retries are unlimited).
import type { Rand } from '../playground/games/logic';

export const DINOS = ['暴龍', '長頸龍', '三角龍', '劍龍'] as const;
export const BOX = 10;
export const DIRT_PATCHES = 3;
export type DigLevel = 'one' | 'two';

const pick = (rand: Rand, n: number) => Math.floor(rand() * n);

/** one box: 5–10 bones; two boxes: 11–20 bones */
export function newBoneCount(level: DigLevel, rand: Rand = Math.random): number {
  return level === 'one' ? 5 + pick(rand, 6) : 11 + pick(rand, 10);
}

export function boxesFor(level: DigLevel): number {
  return level === 'one' ? 1 : 2;
}

/** Dinosaur shown for the n-th finished dig (1–4 in turn). */
export function dinoFor(found: number): number {
  return found % DINOS.length;
}

/** How many dinosaurs are in the museum strip (1–4 once anything is found). */
export function museumLit(found: number): number {
  return found === 0 ? 0 : ((found - 1) % DINOS.length) + 1;
}

/**
 * Where the loose bones lie on the dig site, as % positions. Deterministic
 * per seed (a refresh shows the same site); slots on a jittered 6×4 grid so
 * bones never pile on top of each other.
 */
export function boneLayout(seed: number, n: number): Array<{ x: number; y: number; rot: number }> {
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  const slots = Array.from({ length: 24 }, (_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots.slice(0, n).map((k) => {
    let x = 12 + (k % 6) * 15.2 + (rnd() - 0.5) * 5;
    let y = 18 + Math.floor(k / 6) * 21.3 + (rnd() - 0.5) * 6;
    // The site is an oval: pull corner bones inside it so none is cut off.
    const d = Math.hypot((x - 50) / 40, (y - 50) / 36);
    if (d > 1) {
      x = 50 + (x - 50) / d;
      y = 50 + (y - 50) / d;
    }
    return { x, y, rot: Math.round((rnd() - 0.5) * 140) };
  });
}

/** Which dirt patch (0–2, left to right) covers a bone at x%. */
export function patchOf(x: number): number {
  return Math.min(DIRT_PATCHES - 1, Math.floor(x / (100 / DIRT_PATCHES)));
}

/**
 * Answer options, small to large: the total, one off, and (two boxes) the
 * "count each box as one" mix-up: 1 box + 8 bones → 9.
 */
export function boneOptions(n: number, level: DigLevel): number[] {
  const opts = level === 'two' ? [1 + (n - BOX), n, n + 1] : [n - 1, n, n + 1];
  return [...new Set(opts)].filter((v) => v > 0).sort((a, b) => a - b);
}

/** Explanation after a correct answer, using the box structure. */
export function describeBones(n: number): string {
  if (n === BOX) return `剛好裝滿一箱，一共 ${BOX} 根。`;
  if (n === BOX * 2) return `裝滿兩箱，10 根和 10 根，一共 20 根。`;
  if (n < BOX) return `一箱有 ${BOX} 格，有 ${BOX - n} 個空格，所以是 ${n} 根。`;
  return `滿滿一箱是 ${BOX} 根，再加 ${n - BOX} 根，一共 ${n} 根。${BOX}＋${n - BOX}＝${n}。`;
}

export function digHint(level: DigLevel): string {
  return level === 'one'
    ? '看化石箱：上面一排 5 格，下面一排 5 格。可以先看空了幾格。'
    : '滿滿一箱就是 10 根。先看滿的箱子，再數另一箱有幾根。';
}
