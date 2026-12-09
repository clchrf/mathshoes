// Pure helpers for the 百數表 (hundred chart, 1–100). Rows of ten: moving one
// row DOWN is +10, one row UP is −10; moving RIGHT is +1, LEFT is −1.
// No UI code — everything here is unit tested.

export const CHART_MIN = 1;
export const CHART_MAX = 100;

/** The four moves a child can make. Only these exist, so every path is made of tens and ones. */
export type ChartMove = 10 | 1 | -1 | -10;
export const CHART_MOVES: readonly ChartMove[] = [-10, -1, 1, 10];

function assertCell(n: number) {
  if (!Number.isInteger(n) || n < CHART_MIN || n > CHART_MAX) throw new Error(`hundred chart cell must be an integer 1–100, got ${n}`);
}

/** Row (0 = top, 1…10) and column (0 = left) of a number: 43 → row 4, col 2. */
export function cellPosition(n: number): { row: number; col: number } {
  assertCell(n);
  return { row: Math.floor((n - 1) / 10), col: (n - 1) % 10 };
}

/** Where a move lands, or null if it would leave 1–100. */
export function moveOnChart(at: number, move: ChartMove): number | null {
  assertCell(at);
  const to = at + move;
  return to < CHART_MIN || to > CHART_MAX ? null : to;
}

/** Every cell the piece stands on along a path (start included): 28, [10, 1, 1] → [28, 38, 39, 40]. */
export function chartPath(start: number, moves: readonly ChartMove[]): number[] {
  const out = [start];
  let at = start;
  for (const m of moves) {
    const to = moveOnChart(at, m);
    if (to === null) throw new Error(`move ${m} from ${at} leaves the chart`);
    at = to;
    out.push(at);
  }
  return out;
}

/** Where a path ends. */
export function chartEnd(start: number, moves: readonly ChartMove[]): number {
  return start + moves.reduce<number>((a, b) => a + b, 0);
}

/**
 * The path written as an expression, joining runs of the same move:
 * 28, [10, 1, 1, 1, 1, 1] → "28＋10＋5＝43"; 43, [-10, -1, -1] → "43－10－2＝31".
 * A run of tens is written once: [10, 10] → "＋20". No moves → "28".
 */
export function chartExpression(start: number, moves: readonly ChartMove[]): string {
  if (moves.length === 0) return String(start);
  const parts: number[] = [];
  let prev: ChartMove | null = null;
  for (const m of moves) {
    if (m === prev) parts[parts.length - 1] += m;
    else parts.push(m);
    prev = m;
  }
  const body = parts.map((p) => (p >= 0 ? `＋${p}` : `－${-p}`)).join('');
  return `${start}${body}＝${chartEnd(start, moves)}`;
}

/**
 * A friendly plan from one number to another: tens first, then ones
 * (28 → 43: [10, 1, 1, 1, 1, 1], "跳 10 再跳 5"). Used for hints, never to
 * finish the task for the child.
 */
export function chartPlan(from: number, to: number): ChartMove[] {
  assertCell(from);
  assertCell(to);
  const d = to - from;
  const sign = d < 0 ? -1 : 1;
  const tens = Math.floor(Math.abs(d) / 10);
  const ones = Math.abs(d) % 10;
  return [
    ...Array.from({ length: tens }, () => (10 * sign) as ChartMove),
    ...Array.from({ length: ones }, () => sign as ChartMove),
  ];
}

/** How many tens and ones the path moved, counting direction: [10, 1, 1, -1] → { tens: 1, ones: 1 }. */
export function chartMoveSummary(moves: readonly ChartMove[]): { tens: number; ones: number } {
  let tens = 0;
  let ones = 0;
  for (const m of moves) {
    if (Math.abs(m) === 10) tens += Math.sign(m);
    else ones += m;
  }
  return { tens, ones };
}

/** "一共往前 1 個十，再往前 5 個一" — what the path did, in tens and ones. */
export function chartSummaryText(tens: number, ones: number): string {
  const part = (n: number, unit: string) => `${Math.abs(n)} 個${unit}`;
  const bits: string[] = [];
  if (tens !== 0) bits.push(`${tens > 0 ? '往前' : '往回'} ${part(tens, '十')}`);
  if (ones !== 0) bits.push(`${ones > 0 ? '往前' : '往回'} ${part(ones, '一')}`);
  return `一共${bits.join('，再')}`;
}

/** Keep only the moves that stay on the chart (drops damaged saved data). */
export function chartValidMoves(start: number, moves: unknown[]): ChartMove[] {
  const out: ChartMove[] = [];
  let at = start;
  for (const m of moves) {
    if (m !== 1 && m !== -1 && m !== 10 && m !== -10) break;
    const to = moveOnChart(at, m);
    if (to === null) break;
    out.push(m);
    at = to;
  }
  return out;
}

/**
 * Level-3 picture help: frame only the NEXT part of the way — the next ten if
 * tens are left, otherwise the ones still to go — and never the cell that is
 * the answer itself.
 */
export function chartHintCells(at: number, plan: ChartMove[]): number[] {
  if (plan.length === 0) return [];
  const goal = chartEnd(at, plan);
  const firstTen = plan.findIndex((m) => Math.abs(m) === 10);
  const part = firstTen === 0 ? [plan[0]] : plan.filter((m) => Math.abs(m) === 1);
  return chartPath(at, part)
    .slice(1)
    .filter((n) => n !== goal);
}
