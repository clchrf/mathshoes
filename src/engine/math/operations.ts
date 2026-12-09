import { placeValue } from './numbers';

/** All ordered two-part decompositions: 7 → [0,7],[1,6],...,[7,0]. */
export function decompositions(total: number): Array<[number, number]> {
  if (!Number.isInteger(total) || total < 0) throw new Error('total must be a non-negative integer');
  const out: Array<[number, number]> = [];
  for (let a = 0; a <= total; a++) out.push([a, total - a]);
  return out;
}

export function complementTo(target: number, n: number): number {
  if (n > target) throw new Error(`${n} is larger than ${target}`);
  return target - n;
}

export interface MakeTenPlan {
  a: number;
  b: number;
  /** How many of b go to fill a up to 10. */
  fill: number;
  /** What remains of b after filling. */
  rest: number;
  sum: number;
  /** Display lines in order: 8＋5 → 8＋2＋3 → 10＋3 → 13 */
  lines: string[];
}

/** Make-ten strategy for a + b where a < 10, b < 10 and a + b > 10. */
export function makeTenPlan(a: number, b: number): MakeTenPlan {
  if (a >= 10 || b >= 10 || a < 1 || b < 1) throw new Error('makeTenPlan expects single-digit addends');
  if (a + b <= 10) throw new Error('makeTenPlan expects a sum greater than 10');
  const fill = 10 - a;
  const rest = b - fill;
  return {
    a,
    b,
    fill,
    rest,
    sum: a + b,
    lines: [`${a}＋${b}`, `${a}＋${fill}＋${rest}`, `10＋${rest}`, `${a + b}`],
  };
}

export interface FairShareResult {
  each: number;
  remainder: number;
}

export function fairShare(total: number, groups: number): FairShareResult {
  if (groups < 1) throw new Error('groups must be >= 1');
  return { each: Math.floor(total / groups), remainder: total % groups };
}

/** Exchange: n ones → boxes of ten + loose ones. */
export function packTens(ones: number): { tens: number; ones: number } {
  return { tens: Math.floor(ones / 10), ones: ones % 10 };
}

export type Place = 'hundreds' | 'tens' | 'ones';

export interface AdditionColumn {
  place: Place;
  a: number;
  b: number;
  carryIn: number;
  /** a + b + carryIn */
  total: number;
  digit: number;
  carryOut: number;
}

export interface ColumnAdditionResult {
  a: number;
  b: number;
  result: number;
  /** Ordered from ones (right) to the highest place (left). */
  columns: AdditionColumn[];
  hasCarry: boolean;
}

const PLACES: Place[] = ['ones', 'tens', 'hundreds'];

/** Column addition for 0 ≤ a, b ≤ 999 (result < 2000 handled via final carry). */
export function columnAddition(a: number, b: number): ColumnAdditionResult {
  if (a < 0 || b < 0 || a > 999 || b > 999) throw new Error('columnAddition supports 0–999');
  const pa = placeValue(a);
  const pb = placeValue(b);
  const da = [pa.ones, pa.tens, pa.hundreds];
  const db = [pb.ones, pb.tens, pb.hundreds];
  const width = Math.max(String(a).length, String(b).length);
  const columns: AdditionColumn[] = [];
  let carry = 0;
  for (let i = 0; i < width; i++) {
    const total = da[i] + db[i] + carry;
    columns.push({
      place: PLACES[i],
      a: da[i],
      b: db[i],
      carryIn: carry,
      total,
      digit: total % 10,
      carryOut: total >= 10 ? 1 : 0,
    });
    carry = total >= 10 ? 1 : 0;
  }
  return { a, b, result: a + b, columns, hasCarry: columns.some((c) => c.carryOut > 0) };
}

export interface SubtractionColumn {
  place: Place;
  /** Original top digit. */
  top: number;
  bottom: number;
  /** 1 if this column lent one to the column on its right. */
  lent: number;
  /** 1 if this column borrowed ten from the column on its left. */
  borrowed: number;
  /** Top digit after lending/borrowing: top - lent + 10 * borrowed. */
  workingTop: number;
  digit: number;
}

export interface ColumnSubtractionResult {
  a: number;
  b: number;
  result: number;
  columns: SubtractionColumn[];
  hasBorrow: boolean;
}

/** Column subtraction a − b for 0 ≤ b ≤ a ≤ 999. */
export function columnSubtraction(a: number, b: number): ColumnSubtractionResult {
  if (b > a) throw new Error('columnSubtraction expects a ≥ b (no negative results in v1)');
  if (a < 0 || b < 0 || a > 999) throw new Error('columnSubtraction supports 0–999');
  const pa = placeValue(a);
  const pb = placeValue(b);
  const da = [pa.ones, pa.tens, pa.hundreds];
  const db = [pb.ones, pb.tens, pb.hundreds];
  const width = String(a).length;
  const columns: SubtractionColumn[] = [];
  let lent = 0; // amount lent by the current column to the one on its right
  for (let i = 0; i < width; i++) {
    const available = da[i] - lent;
    const borrowed = available < db[i] ? 1 : 0;
    const workingTop = available + borrowed * 10;
    columns.push({
      place: PLACES[i],
      top: da[i],
      bottom: db[i],
      lent,
      borrowed,
      workingTop,
      digit: workingTop - db[i],
    });
    lent = borrowed;
  }
  return { a, b, result: a - b, columns, hasBorrow: columns.some((c) => c.borrowed > 0) };
}

/** Number line move bounded to [min, max]. */
export function moveOnLine(position: number, delta: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, position + delta));
}
