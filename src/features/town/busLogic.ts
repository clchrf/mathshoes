// 數鞋小鎮 › 公車站: pure logic. The bus has 20 seats in two ten-frames (2×5 +
// 2×5), so riders are counted with 5 and 10 as anchors. At a stop some riders
// get on (加入) or off (拿走). Two ways to play: 看著數 (the seats are visible,
// the child moves riders with buttons) and 先想再看 (the windows are closed;
// think first, then open them to check) — concreteness fading. No DOM.
import type { Rand } from '../playground/games/logic';

export const SEATS = 20;
export type BusLevel = 'watch' | 'think';
export type BusChange = 'on' | 'off';

export interface BusTrip {
  /** riders on the bus when it arrives */
  start: number;
  change: BusChange;
  /** how many get on or off */
  amount: number;
}

const pick = (rand: Rand, n: number) => Math.floor(rand() * n);

/**
 * A stop with 1–9 riders getting on or off. Both the result AND the result
 * the other way round stay within 0–20, so the "on ↔ off" option always exists.
 */
export function newTrip(rand: Rand = Math.random): BusTrip {
  const change: BusChange = rand() < 0.5 ? 'on' : 'off';
  for (;;) {
    const start = 2 + pick(rand, 17); // 2–18
    const amount = 1 + pick(rand, 9); // 1–9
    if (start + amount <= SEATS && amount <= start) return { start, change, amount };
  }
}

export function tripResult(t: BusTrip): number {
  return t.change === 'on' ? t.start + t.amount : t.start - t.amount;
}

/** "車上有 8 位，這一站上來 5 位。" — the stop, never the answer. */
export function tripLine(t: BusTrip): string {
  return `車上有 ${t.start} 位，這一站${t.change === 'on' ? '上來' : '下去'} ${t.amount} 位。`;
}

export function tripExpression(t: BusTrip): string {
  return `${t.start}${t.change === 'on' ? '＋' : '－'}${t.amount}＝${tripResult(t)}`;
}

/**
 * Three options, smallest first: the result, the result if the riders went the
 * other way (on ↔ off, a common slip), and one off by one. Always 3 distinct
 * numbers within 0–20 when possible.
 */
export function otherWay(t: BusTrip): number {
  return t.change === 'on' ? t.start - t.amount : t.start + t.amount;
}

/**
 * Three options, smallest first: the result, the result the other way round
 * (on ↔ off, a common slip) and one more, picked at random next to either
 * of them — so the answer's place in the row does not give it away.
 */
export function tripOptions(t: BusTrip, rand: Rand = Math.random): number[] {
  const r = tripResult(t);
  const o = otherWay(t);
  const set = new Set<number>([r, o]);
  const near = [r + 1, r - 1, o + 1, o - 1];
  const first = Math.floor(rand() * near.length);
  for (const c of [...near.slice(first), ...near.slice(0, first), r + 2, r - 2]) {
    if (set.size >= 3) break;
    if (c >= 0 && c <= SEATS) set.add(c);
  }
  return [...set].sort((a, b) => a - b);
}

/** Feedback after confirming. Right: the expression and the seats in tens. Not yet: a nudge, no cause guessed. */
export function busFeedback(t: BusTrip, chosen: number): { right: boolean; text: string } {
  const r = tripResult(t);
  if (chosen === r) {
    const tens = r === 10 ? '剛好坐滿一邊。' : r === 20 ? '兩邊都坐滿了。' : r > 10 ? `坐滿一邊是 10 位，再 ${r - 10} 位。` : '';
    return { right: true, text: `${tripExpression(t)}。現在車上有 ${r} 位。${tens}` };
  }
  // Ask about the direction only when the other-way number was chosen; otherwise point back to the seats.
  if (chosen === otherWay(t)) return { right: false, text: t.change === 'on' ? '再想想：有人上車，車上的人會變多還是變少？' : '再想想：有人下車，車上的人會變多還是變少？' };
  return { right: false, text: `再數一次：從 ${t.start} 開始，${t.change === 'on' ? '往上' : '往回'}數 ${t.amount} 個。` };
}

/** Five-level hints (PEDAGOGY 五級提示). Level 3 opens the windows; level 4 moves one rider. */
export function busHintAt(t: BusTrip, level: number): string {
  switch (Math.max(1, Math.min(5, level))) {
    case 1:
      return `公車上原本有 ${t.start} 位。`;
    case 2:
      return t.change === 'on' ? `上車，人會變多：從 ${t.start} 往上數 ${t.amount} 個。` : `下車，人會變少：從 ${t.start} 往回數 ${t.amount} 個。`;
    case 3:
      return '窗戶打開了：看看座位，一排坐滿是 5 位，一邊坐滿是 10 位。';
    case 4:
      return t.change === 'on' ? '小青蛙先請一位上車，剩下的你來。' : '小青蛙先請一位下車，剩下的你來。';
    default:
      return `${tripExpression(t)}：${t.change === 'on' ? '上來' : '下去'} ${t.amount} 位以後，車上有 ${tripResult(t)} 位。`;
  }
}
