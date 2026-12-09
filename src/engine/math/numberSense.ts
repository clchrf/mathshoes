// Pure helpers for the P2 number-sense modules (dot cards, comparison,
// conservation, number line). No UI code — everything here is unit tested.
import { compareQuantities, type CompareResult } from './numbers';

/* ------------------------------------------------------------------ */
/* Dot cards (conceptual subitizing)                                    */
/* ------------------------------------------------------------------ */

export type DotArrangement = 'dice' | 'frame' | 'line' | 'scatter' | 'pairs';

/** Split n into fives plus the rest: 7 → [5, 2], 10 → [5, 5], 3 → [3], 0 → []. */
export function splitByFive(n: number): number[] {
  if (!Number.isInteger(n) || n < 0) throw new Error(`splitByFive expects a non-negative integer, got ${n}`);
  const out: number[] = [];
  let rest = n;
  while (rest > 5) {
    out.push(5);
    rest -= 5;
  }
  if (rest > 0) out.push(rest);
  return out;
}

/**
 * The small groups a dot card shows, which is what lets a child "see" the
 * total without counting one by one (conceptual subitizing):
 * - dice:   up to 6 is one face; 7–10 is a five face plus the rest (5 as anchor)
 * - frame:  ten-frame rows of five
 * - pairs:  groups of two
 * - line:   one row, or rows of five when `grouped`
 * - scatter: no structure (the contrast case)
 */
export function dotGroups(n: number, arrangement: DotArrangement, grouped = false): number[] {
  if (!Number.isInteger(n) || n < 0) throw new Error(`dotGroups expects a non-negative integer, got ${n}`);
  if (n === 0) return [];
  switch (arrangement) {
    case 'dice':
      return n <= 6 ? [n] : splitByFive(n);
    case 'frame':
      return splitByFive(n);
    case 'pairs': {
      const out = Array.from({ length: Math.floor(n / 2) }, () => 2);
      if (n % 2) out.push(1);
      return out;
    }
    case 'line':
      return grouped ? splitByFive(n) : [n];
    case 'scatter':
      return [n];
  }
}

/** "5＋2" (parts only) or "7＝5＋2" (with total). Single part → just the number. */
export function partsExpression(parts: number[], withTotal = false): string {
  const sum = parts.reduce((a, b) => a + b, 0);
  const body = parts.length ? parts.join('＋') : '0';
  if (!withTotal) return body;
  return parts.length < 2 ? String(sum) : `${sum}＝${body}`;
}

/* ------------------------------------------------------------------ */
/* Comparison (one-to-one correspondence)                               */
/* ------------------------------------------------------------------ */

export interface Pairing {
  /** how many complete pairs can be made */
  pairs: number;
  /** items left without a partner */
  extra: number;
  /** which side has the leftover items (matches 左邊｜一樣多｜右邊) */
  more: CompareResult;
}

/** Pair the two sets up one-to-one. */
export function pairUp(left: number, right: number): Pairing {
  if (left < 0 || right < 0) throw new Error('pairUp expects non-negative counts');
  return { pairs: Math.min(left, right), extra: Math.abs(left - right), more: compareQuantities(left, right) };
}

/** How many more the larger set has. */
export function difference(a: number, b: number): number {
  return Math.abs(a - b);
}

/* ------------------------------------------------------------------ */
/* Conservation of number: row geometry                                 */
/* ------------------------------------------------------------------ */

export type RowArrangement = 'line' | 'scatter' | 'pairs' | 'circle';

export interface RowStyle {
  arrangement: RowArrangement;
  /** 1 (close together) … 4 (far apart) */
  spacing: number;
  /** 1 (small) … 3 (large) */
  size: number;
}

export interface RowLayout {
  points: Array<{ x: number; y: number }>;
  radius: number;
  width: number;
  height: number;
}

export const SPACING_LEVELS = 4;
export const SIZE_LEVELS = 3;
const RADII = [12, 18, 25];
const GAPS = [4, 18, 40, 70];

/** Deterministic jitter so scattered rows look the same after reload. */
function jitter(i: number, seed: number): number {
  const s = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return s - Math.floor(s); // 0..1
}

/**
 * Positions (SVG user units, origin top-left) for one row of `count` balls.
 * Rows always start at the same left edge so lengths can be compared — the
 * point of the task is that a longer row is NOT necessarily more.
 */
export function rowLayout(count: number, style: RowStyle, seed = 1): RowLayout {
  const level = (v: number, max: number) => Math.min(max, Math.max(1, Math.round(v)));
  const r = RADII[level(style.size, SIZE_LEVELS) - 1];
  const gap = GAPS[level(style.spacing, SPACING_LEVELS) - 1];
  const d = r * 2;
  const pad = 4;
  if (count <= 0) return { points: [], radius: r, width: 0, height: d + pad * 2 };

  switch (style.arrangement) {
    case 'line': {
      const points = Array.from({ length: count }, (_, i) => ({ x: pad + r + i * (d + gap), y: pad + r }));
      return { points, radius: r, width: pad * 2 + count * d + (count - 1) * gap, height: d + pad * 2 };
    }
    case 'scatter': {
      // like a line, but each ball is nudged up/down and sideways
      const band = d * 1.6;
      const points = Array.from({ length: count }, (_, i) => ({
        x: pad + r + i * (d + gap) + jitter(i, seed) * gap * 0.6,
        y: pad + r + jitter(i + 31, seed) * band,
      }));
      const width = Math.max(...points.map((p) => p.x)) + r + pad;
      return { points, radius: r, width, height: band + d + pad * 2 };
    }
    case 'pairs': {
      const cols = Math.ceil(count / 2);
      const vgap = Math.max(4, gap / 3);
      const points = Array.from({ length: count }, (_, i) => ({
        x: pad + r + Math.floor(i / 2) * (d + gap),
        y: pad + r + (i % 2) * (d + vgap),
      }));
      return { points, radius: r, width: pad * 2 + cols * d + (cols - 1) * gap, height: pad * 2 + d * 2 + vgap };
    }
    case 'circle': {
      if (count === 1) return { points: [{ x: pad + r, y: pad + r }], radius: r, width: d + pad * 2, height: d + pad * 2 };
      // chord between neighbours = d + gap
      const R = (d + gap) / (2 * Math.sin(Math.PI / count));
      const c = pad + R + r;
      const points = Array.from({ length: count }, (_, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / count;
        return { x: c + R * Math.cos(a), y: c + R * Math.sin(a) };
      });
      const size = 2 * (R + r + pad);
      return { points, radius: r, width: size, height: size };
    }
  }
}

/** Horizontal extent a row occupies (what a child might wrongly judge by). */
export function rowExtent(layout: RowLayout): number {
  if (!layout.points.length) return 0;
  const xs = layout.points.map((p) => p.x);
  return Math.max(...xs) - Math.min(...xs) + layout.radius * 2;
}

export type RowRelation = 'top' | 'same' | 'bottom';

/** Which row has more (matches 上面比較多｜一樣多｜下面比較多). */
export function rowRelation(top: number, bottom: number): RowRelation {
  if (top === bottom) return 'same';
  return top > bottom ? 'top' : 'bottom';
}

/* ------------------------------------------------------------------ */
/* Number line jumps                                                    */
/* ------------------------------------------------------------------ */

export interface LineJump {
  from: number;
  to: number;
}

/** Jump `steps` (negative = back) if the frog stays on the line; otherwise null. */
export function jumpFrog(position: number, steps: number, min: number, max: number): number | null {
  const to = position + steps;
  if (to < min || to > max) return null;
  return to;
}

/** Signed number of steps from one position to another (+ = forward / right). */
export function stepsBetween(from: number, to: number): number {
  return to - from;
}

/**
 * Write a sequence of jumps as an expression. Consecutive jumps in the same
 * direction are combined, so four single hops forward from 3 → "3＋4＝7";
 * two hops back from 9 → "9−2＝7"; mixed → "3＋4−2＝5". No jumps → "3".
 */
export function jumpsExpression(start: number, jumps: LineJump[]): string {
  const terms: number[] = [];
  for (const j of jumps) {
    const d = j.to - j.from;
    if (d === 0) continue;
    const last = terms[terms.length - 1];
    if (last !== undefined && Math.sign(last) === Math.sign(d)) terms[terms.length - 1] = last + d;
    else terms.push(d);
  }
  if (!terms.length) return String(start);
  const end = terms.reduce((a, b) => a + b, start);
  const body = terms.map((t) => (t > 0 ? `＋${t}` : `−${-t}`)).join('');
  return `${start}${body}＝${end}`;
}

/** The numbers the frog lands on when hopping one step at a time from → to. */
export function hopPath(from: number, to: number): number[] {
  const dir = Math.sign(to - from);
  const out: number[] = [];
  for (let v = from + dir; dir !== 0 && v !== to + dir; v += dir) out.push(v);
  return out;
}
