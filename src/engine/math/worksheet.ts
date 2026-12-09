// Printable column-arithmetic worksheets: pure, deterministic generation.
// The same seed and options always give the same problems (so a printed
// sheet can be reproduced), and results are never negative.
import { columnAddition, columnSubtraction } from './operations';

export type WorksheetOp = '+' | '-';
/** with = every problem needs carrying/borrowing; without = none; mixed = some of each */
export type RegroupMode = 'with' | 'without' | 'mixed';

export interface WorksheetOptions {
  op: WorksheetOp;
  regroup: RegroupMode;
  count: number;
  seed: number;
}

export interface WorksheetProblem {
  a: number;
  b: number;
  op: WorksheetOp;
  answer: number;
  /** does it need 進位 (addition) / 退位 (subtraction)? */
  regroup: boolean;
  /** carry into tens (addition) — for the answer key */
  carry: number;
  /** tens digit after lending (subtraction) — for the answer key, null when no borrow */
  borrowedTens: number | null;
  /** ones value after borrowing, e.g. 12 */
  borrowedOnes: number | null;
}

/** Small, fast, deterministic PRNG (mulberry32). Returns floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function intBetween(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

export function needsRegroup(a: number, b: number, op: WorksheetOp): boolean {
  return op === '+' ? columnAddition(a, b).hasCarry : columnSubtraction(a, b).hasBorrow;
}

/** Build the full problem record (answer + records for the answer key). */
export function makeProblem(a: number, b: number, op: WorksheetOp): WorksheetProblem {
  if (op === '+') {
    const r = columnAddition(a, b);
    return { a, b, op, answer: r.result, regroup: r.hasCarry, carry: r.columns[0].carryOut, borrowedTens: null, borrowedOnes: null };
  }
  const r = columnSubtraction(a, b);
  const ones = r.columns[0];
  const tens = r.columns[1];
  return {
    a,
    b,
    op,
    answer: r.result,
    regroup: r.hasBorrow,
    carry: 0,
    borrowedTens: ones.borrowed && tens ? tens.workingTop : null,
    borrowedOnes: ones.borrowed ? ones.workingTop : null,
  };
}

/**
 * One two-digit problem (both numbers 10–99, results 0–99 so the sheet keeps
 * the same 十位｜個位 layout as the website).
 */
function oneProblem(rand: () => number, op: WorksheetOp, regroup: boolean): WorksheetProblem {
  for (let tries = 0; tries < 500; tries++) {
    if (op === '+') {
      const ta = intBetween(rand, 1, 8);
      const tb = intBetween(rand, 1, 9 - ta - (regroup ? 1 : 0));
      if (tb < 1) continue;
      const oa = regroup ? intBetween(rand, 1, 9) : intBetween(rand, 0, 9);
      const ob = regroup ? intBetween(rand, 10 - oa, 9) : intBetween(rand, 0, 9 - oa);
      const a = ta * 10 + oa;
      const b = tb * 10 + ob;
      if (a + b > 99 || needsRegroup(a, b, '+') !== regroup) continue;
      return makeProblem(a, b, '+');
    }
    const ta = intBetween(rand, regroup ? 2 : 1, 9);
    const tb = intBetween(rand, 1, regroup ? ta - 1 : ta);
    const oa = regroup ? intBetween(rand, 0, 8) : intBetween(rand, 0, 9);
    const ob = regroup ? intBetween(rand, oa + 1, 9) : intBetween(rand, 0, oa);
    const a = ta * 10 + oa;
    const b = tb * 10 + ob;
    if (b >= a || needsRegroup(a, b, '-') !== regroup) continue;
    return makeProblem(a, b, '-');
  }
  throw new Error('could not generate a problem'); // unreachable with the ranges above
}

export const WORKSHEET_COUNTS = [4, 6, 8, 10, 12] as const;

export function generateWorksheet(opts: WorksheetOptions): WorksheetProblem[] {
  const count = Math.max(1, Math.min(20, Math.floor(opts.count)));
  const rand = mulberry32(opts.seed);
  // mixed: half with, half without, in a seeded order
  const plan: boolean[] = Array.from({ length: count }, (_, i) => (opts.regroup === 'mixed' ? i % 2 === 0 : opts.regroup === 'with'));
  if (opts.regroup === 'mixed') {
    for (let i = plan.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [plan[i], plan[j]] = [plan[j], plan[i]];
    }
  }
  const out: WorksheetProblem[] = [];
  const seen = new Set<string>();
  for (const regroup of plan) {
    let p = oneProblem(rand, opts.op, regroup);
    for (let k = 0; k < 30 && seen.has(`${p.a}${p.op}${p.b}`); k++) p = oneProblem(rand, opts.op, regroup);
    seen.add(`${p.a}${p.op}${p.b}`);
    out.push(p);
  }
  return out;
}

/** A fresh seed for 換一組題目 (kept small so it can be shown/printed). */
export function nextSeed(seed: number): number {
  return (Math.imul(seed ^ 0x5bd1e995, 2654435761) >>> 0) % 1000000;
}
