// 跳到荷葉 — number-line estimation, as pure functions.
//
// Why: placing numbers on a bare line with only its two ends labelled
// (Siegler & Booth 2004; Siegler & Opfer 2003) shows, and practises, how a
// child maps numbers to space. Young children squeeze the big numbers
// together; with feedback about where the number really is, the mapping
// becomes more even (linear). So the task keeps a BARE line (end labels
// only), lets the child place the frog, then shows the true spot and the gap
// in steps — information, not judgement.
//
// Deterministic given an injected random source.
import type { ObservationResult, SkillStatus } from '../assessment/skillStatus';

/** A random source in [0, 1). Inject a fixed one in tests. */
export type Rng = () => number;

export type LilyLevel = 0 | 1 | 2;

export interface LilyLine {
  /** the right end (the left end is always 0) */
  max: number;
  /** button jumps, decrease left / increase right: [1] or [10, 1] */
  jumps: number[];
}

/** The ladder, for grown-ups (GameDef.levels). */
export const LILY_LEVELS = ['0～10', '0～20', '0～100'];

export const LILY_LINES: readonly LilyLine[] = [
  { max: 10, jumps: [1] },
  { max: 20, jumps: [1] },
  { max: 100, jumps: [10, 1] },
];

export function clampLilyLevel(level: number): LilyLevel {
  if (!Number.isFinite(level) || level <= 0) return 0;
  return level >= 2 ? 2 : 1;
}

export function lineFor(level: number): LilyLine {
  return LILY_LINES[clampLilyLevel(level)];
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/**
 * Targets per level, never the two labelled ends. 0–100 uses numbers spread
 * over the whole line, mostly not multiples of ten, so a target is a real
 * estimate and not a landmark.
 */
export const TARGET_POOLS: readonly number[][] = [range(1, 9), range(1, 19), [3, 4, 6, 8, 12, 17, 21, 23, 25, 29, 33, 38, 42, 47, 52, 57, 61, 64, 69, 72, 78, 81, 84, 89, 93, 96]];

/** Five equal stretches of the line; targets in a piece come from different ones. */
export const BINS = 5;
export function binOf(n: number, max: number, bins = BINS): number {
  return Math.max(0, Math.min(bins - 1, Math.floor((n / max) * bins)));
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pickOne = <T>(items: T[], rng: Rng): T => items[Math.min(items.length - 1, Math.floor(rng() * items.length))];

/**
 * `count` targets spread across the line: each from a different fifth of it
 * (in a random order), never the same number twice in a row — including the
 * last target of the previous piece (`last`), whose fifth is not used first.
 */
export function pickTargets(level: number, count: number, rng: Rng, last: number | null = null): number[] {
  const { max } = lineFor(level);
  const pool = TARGET_POOLS[clampLilyLevel(level)];
  const order = shuffle(range(0, BINS - 1), rng);
  if (last !== null && order[0] === binOf(last, max)) [order[0], order[1]] = [order[1], order[0]];
  const out: number[] = [];
  let prev = last;
  for (let i = 0; i < count; i++) {
    const bin = order[i % BINS];
    let cands = pool.filter((n) => binOf(n, max) === bin && n !== prev && !out.includes(n));
    if (cands.length === 0) cands = pool.filter((n) => n !== prev);
    const n = pickOne(cands, rng);
    out.push(n);
    prev = n;
  }
  return out;
}

/** How far the frog starts from the target (share of the line), so it is a real move. */
const START_AWAY = 0.3;

/**
 * Where the frog marker starts for a 'place' task: somewhere inside the line
 * (never on a labelled end, so the presses cannot simply be counted from a
 * known number) and at least 30% of the line away from the target.
 */
export function startFor(target: number, max: number, rng: Rng): number {
  const away = Math.ceil(max * START_AWAY);
  let cands = range(1, max - 1).filter((c) => Math.abs(c - target) >= away);
  if (cands.length === 0) cands = range(1, max - 1).filter((c) => c !== target);
  return pickOne(cands, rng);
}

/** Move the marker by `delta`, staying on the line. */
export function nudge(value: number, delta: number, max: number): number {
  return Math.max(0, Math.min(max, value + delta));
}

/** Gap in steps between the child's spot and the true spot. */
export function gapSteps(guess: number, target: number): number {
  return Math.abs(guess - target);
}

export type Closeness = 'close' | 'near' | 'far';

/**
 * Closeness bands, as a share of the whole line: ≤ 10% close, ≤ 25% near,
 * beyond that far. On 0–10 that is 0–1 / 2 / 3+ steps; on 0–100, 0–10 /
 * 11–25 / 26+.
 */
export function closeness(guess: number, target: number, max: number): Closeness {
  const share = gapSteps(guess, target) / max;
  if (share <= 0.1 + 1e-9) return 'close';
  if (share <= 0.25 + 1e-9) return 'near';
  return 'far';
}

/**
 * What a placement tells us, honestly: close → done (independent, or
 * supported after a hint); far → incorrect; in between → not enough
 * information either way, so nothing is recorded.
 */
export function placeObservation(band: Closeness, hinted: boolean): ObservationResult | null {
  if (band === 'close') return hinted ? 'supported' : 'independent';
  if (band === 'far') return 'incorrect';
  return null;
}

/** Skills by task and level (activities.ts lists B5, B6, E6 for this game). */
export function lilySkills(kind: 'place' | 'read', level: number): string[] {
  const two = clampLilyLevel(level) === 2 ? ['E6'] : [];
  return kind === 'place' ? ['B5', ...two] : ['B5', 'B6', ...two];
}

/**
 * Options for 「這是幾？」: the true number and two others from different
 * parts of the line (at least a fifth of the line apart), small → large.
 * Where the answer sits (left, middle, right) comes from `rng`.
 */
export function readOptions(target: number, level: number, rng: Rng): number[] {
  const { max } = lineFor(level);
  const pool = TARGET_POOLS[clampLilyLevel(level)];
  const d = Math.max(2, Math.round(max * 0.2));
  const below = pool.filter((c) => c <= target - d);
  const above = pool.filter((c) => c >= target + d);
  /** two numbers from `set`, at least d apart, or null */
  const pair = (set: number[]): [number, number] | null => {
    const firsts = set.filter((a) => set.some((c) => Math.abs(c - a) >= d));
    if (firsts.length === 0) return null;
    const a = pickOne(firsts, rng);
    return [
      a,
      pickOne(
        set.filter((c) => Math.abs(c - a) >= d),
        rng,
      ),
    ];
  };
  const want = Math.min(2, Math.floor(rng() * 3));
  for (let k = 0; k < 3; k++) {
    const place = (want + k) % 3; // where the answer ends up: 0 left, 1 middle, 2 right
    const others = place === 0 ? pair(above) : place === 2 ? pair(below) : below.length && above.length ? [pickOne(below, rng), pickOne(above, rng)] : null;
    if (others) return [target, ...others].sort((x, y) => x - y);
  }
  const rest = pool.filter((c) => c !== target);
  const a = pickOne(rest, rng);
  return [
    target,
    a,
    pickOne(
      rest.filter((c) => c !== a),
      rng,
    ),
  ].sort((x, y) => x - y);
}

/**
 * One sentence about where a number sits, from the two nearest landmarks
 * (the ends and the middle): 7 on 0–10 → 「7 在 5 和 10 的中間，比較靠近 5。」
 * Always computed, so it is never wrong (7 is 2 from 5 and 3 from 10).
 */
export function describePosition(n: number, max: number): string {
  const mid = max / 2;
  if (n === mid) return `${n} 在 0 和 ${max} 的正中間。`;
  const [lo, hi] = n < mid ? [0, mid] : [mid, max];
  const dl = n - lo;
  const dh = hi - n;
  if (dl === dh) return `${n} 在 ${lo} 和 ${hi} 的正中間。`;
  return `${n} 在 ${lo} 和 ${hi} 的中間，比較靠近 ${dl < dh ? lo : hi}。`;
}

const side = (n: number, mid: number) => (n > mid ? '右邊' : '左邊');

/**
 * Five levels of help (CLAUDE.md §7). The game also changes the stage:
 * level 3 adds the middle mark, level 4 moves the frog to the middle
 * ('place') and level 5 shows every step mark (every ten on 0–100).
 */
export function placeHints(target: number, max: number): string[] {
  const mid = max / 2;
  return [
    `左邊是 0，右邊是 ${max}。`,
    `先想一想：${target} 比較靠近 0，還是比較靠近 ${max}？`,
    `看，正中間是 ${mid}。`,
    target === mid ? `青蛙先跳到正中間，${target} 就在這裡。` : `青蛙先跳到正中間 ${mid}，${target} 在 ${mid} 的${side(target, mid)}。`,
    describePosition(target, max),
  ];
}

export function readHints(target: number, max: number): string[] {
  const mid = max / 2;
  return [
    `看看兩頭：左邊是 0，右邊是 ${max}。`,
    `荷葉比較靠近 0，還是比較靠近 ${max}？`,
    `看，正中間是 ${mid}。`,
    target === mid ? '荷葉就在正中間。' : `荷葉在 ${mid} 的${side(target, mid)}。`,
    `${describePosition(target, max)}這片荷葉在 ${target}。`,
  ];
}

export type LilyTask = { kind: 'place'; n: number; start: number } | { kind: 'read'; n: number; options: number[] };

/** Tasks in one short piece. */
export const PIECE_SIZE = 5;

/**
 * One piece: 5 targets spread over the line. From level 1 on, two of them
 * are the reverse task (a lily pad is already there: 「這是幾？」).
 */
export function buildPiece(level: number, rng: Rng, last: number | null = null): LilyTask[] {
  const { max } = lineFor(level);
  const kinds: Array<'place' | 'read'> = clampLilyLevel(level) === 0 ? ['place', 'place', 'place', 'place', 'place'] : ['place', 'place', 'read', 'place', 'read'];
  return pickTargets(level, PIECE_SIZE, rng, last).map((n, i) =>
    kinds[i] === 'place' ? { kind: 'place', n, start: startFor(n, max, rng) } : { kind: 'read', n, options: readOptions(n, level, rng) },
  );
}

/**
 * Starting rung from the child's records. 0–20 once placing numbers is
 * independent; 0–100 also needs two-digit numbers (E4 or E6) independent.
 */
export function pickLilyLevel(statusOf: (skillId: string) => SkillStatus): LilyLevel {
  if (statusOf('B5') !== 'independent') return 0;
  if (statusOf('E4') === 'independent' || statusOf('E6') === 'independent') return 2;
  return 1;
}
