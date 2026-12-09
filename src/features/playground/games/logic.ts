// Pure game logic for the playground. No UI code — every rule here is unit
// tested in logic.test.ts. Randomness is always injected (rand: () => number)
// so rounds are reproducible in tests.
import { fairShare, packTens } from '../../../engine/math/operations';

export type Rand = () => number;

function randInt(rand: Rand, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

/* ------------------------------------------------------------------ */
/* 青蛙跳格子: jumps on a 0–20 number line                              */
/* ------------------------------------------------------------------ */
export const JUMP_MIN = 0;
export const JUMP_MAX = 20;
/** Back jumps are listed first (shown on the LEFT), forward jumps after (RIGHT). */
export const JUMP_STEPS = [-1, 1, 2, 5] as const;

export interface JumpRound {
  start: number;
  target: number;
}

/** Position after a sequence of jumps. */
export function positionAfter(start: number, jumps: number[]): number {
  return jumps.reduce((p, j) => p + j, start);
}

/** A jump is allowed only when the frog stays on the line. */
export function canJump(position: number, delta: number, min = JUMP_MIN, max = JUMP_MAX): boolean {
  const next = position + delta;
  return next >= min && next <= max;
}

/** Arcs to draw: each jump from → to. */
export function jumpPath(start: number, jumps: number[]): Array<{ from: number; to: number }> {
  const out: Array<{ from: number; to: number }> = [];
  let p = start;
  for (const j of jumps) {
    out.push({ from: p, to: p + j });
    p += j;
  }
  return out;
}

/** The path as an expression: 3＋5＋2＝10, 12－1＝11. Just "3" before any jump. */
export function jumpExpression(start: number, jumps: number[]): string {
  if (jumps.length === 0) return String(start);
  const body = jumps.map((j) => (j < 0 ? `－${-j}` : `＋${j}`)).join('');
  return `${start}${body}＝${positionAfter(start, jumps)}`;
}

/** New round: start 0–8, target 3–12 further on, never past the end. */
export function newJumpRound(rand: Rand = Math.random): JumpRound {
  const start = randInt(rand, 0, 8);
  const target = Math.min(JUMP_MAX, start + randInt(rand, 3, 12));
  return { start, target };
}

/* ------------------------------------------------------------------ */
/* 蘋果裝箱: pack loose apples ten at a time                            */
/* ------------------------------------------------------------------ */
export interface PackState {
  boxes: number;
  loose: number;
}

export function packOneBox(s: PackState): PackState {
  if (s.loose < 10) return s;
  return { boxes: s.boxes + 1, loose: s.loose - 10 };
}

export function unpackOneBox(s: PackState): PackState {
  if (s.boxes < 1) return s;
  return { boxes: s.boxes - 1, loose: s.loose + 10 };
}

/** Packing done when no full box can be made any more. */
export function packingDone(s: PackState): boolean {
  return s.loose < 10;
}

/** Is the child's answer (boxes, loose apples) the packed result of total? */
export function checkPacking(total: number, boxes: number, loose: number): boolean {
  const p = packTens(total);
  return p.tens === boxes && p.ones === loose;
}

/** "34 是 3 個十和 4 個一" */
export function describeTensOnes(n: number): string {
  const p = packTens(n);
  return `${n} 是 ${p.tens} 個十和 ${p.ones} 個一`;
}

/**
 * 蘋果裝箱 five-level hints (after packing, before answering). Levels 1–4
 * never give both numbers: 3 shows each box's 10 (not the total), 4 fills in
 * the boxes only (the loose apples stay the child's); 5 explains it all.
 */
export function appleHintAt(total: number, level: number): string {
  const p = packTens(total);
  switch (Math.max(1, Math.min(5, level))) {
    case 1:
      return '先看箱子，再看沒裝箱的蘋果。';
    case 2:
      return '一箱是 10 顆，就是一個十；沒裝箱的一顆就是一個一。數一數有幾箱，再數一數有幾顆沒裝箱。';
    case 3:
      return p.tens <= 1 ? '一箱就是 10 顆，也就是一個十。只有這一箱嗎？再看一次。' : '一箱一箱數：10、20……箱子下面寫了數到哪裡；最後一箱，你接著數。';
    case 4:
      // with no loose apples, filling in the boxes would complete the answer: only show the first step
      return p.ones === 0 ? '第一箱是 10，第二箱是 20……一箱一箱數到最後，是幾個十？沒裝箱的有幾顆？' : '小青蛙幫你填好「幾箱」了。沒裝箱的蘋果有幾顆？換你填。';
    default:
      return `${p.tens} 箱是 ${p.tens * 10} 顆，再加上 ${p.ones} 顆沒裝箱的：${describeTensOnes(total)}。`;
  }
}

export function newAppleCount(rand: Rand = Math.random): number {
  return randInt(rand, 12, 59);
}

/* ------------------------------------------------------------------ */
/* 小小商店: pay with 10-元 and 1-元 coins                              */
/* ------------------------------------------------------------------ */
export type PayStatus = 'short' | 'exact' | 'over';

export function coinTotal(tens: number, ones: number): number {
  return tens * 10 + ones;
}

export function paymentStatus(price: number, tens: number, ones: number): PayStatus {
  const t = coinTotal(tens, ones);
  if (t === price) return 'exact';
  return t < price ? 'short' : 'over';
}

/** "2 個十元和 7 個一元，一共 27 元" */
export function describePayment(tens: number, ones: number): string {
  return `${tens} 個十元和 ${ones} 個一元，一共 ${coinTotal(tens, ones)} 元`;
}

/** The fewest coins for a price: 27 → 2 tens and 7 ones. */
export function fewestCoins(price: number): { tens: number; ones: number } {
  const p = packTens(price);
  return { tens: p.tens, ones: p.ones };
}

/* ------------------------------------------------------------------ */
/* 公平分配: share cookies among frogs one at a time                     */
/* ------------------------------------------------------------------ */
export interface ShareState {
  total: number;
  /** cookies each frog has received */
  given: number[];
}

export function remaining(s: ShareState): number {
  return s.total - s.given.reduce((a, b) => a + b, 0);
}

export function giveOne(s: ShareState, frog: number): ShareState {
  if (remaining(s) < 1) return s;
  return { ...s, given: s.given.map((g, i) => (i === frog ? g + 1 : g)) };
}

export function takeBackOne(s: ShareState, frog: number): ShareState {
  if (s.given[frog] < 1) return s;
  return { ...s, given: s.given.map((g, i) => (i === frog ? g - 1 : g)) };
}

/** Give every frog one cookie — only if there are enough for everyone. */
export function dealRound(s: ShareState): ShareState {
  if (remaining(s) < s.given.length) return s;
  return { ...s, given: s.given.map((g) => g + 1) };
}

export function isEqualShare(given: number[]): boolean {
  return given.every((g) => g === given[0]);
}

/** Finished fairly: everyone has the same and the rest can't go round again. */
export function shareFinished(s: ShareState): boolean {
  return isEqualShare(s.given) && remaining(s) < s.given.length;
}

export function describeShare(s: ShareState): string {
  const frogs = s.given.length;
  const expected = fairShare(s.total, frogs);
  const each = s.given[0];
  const left = remaining(s);
  if (expected.each !== each || expected.remainder !== left) return '';
  return left === 0 ? `剛好分完！每隻青蛙 ${each} 片。` : `每隻青蛙 ${each} 片，剩下 ${left} 片。剩下的不夠每隻再分一片。`;
}

export function newCookieCount(rand: Rand = Math.random): number {
  return randInt(rand, 6, 20);
}

/* ------------------------------------------------------------------ */
/* 數字拼圖（湊十配對）                                                  */
/* ------------------------------------------------------------------ */
/** Cards in fixed order (small → large, left → right). Two 5s so 5＋5 works. */
export const TEN_CARDS = [1, 2, 3, 4, 5, 5, 6, 7, 8, 9] as const;

export function makesTen(a: number, b: number): boolean {
  return a + b === 10;
}

/** All pairs of card indexes that make ten (each card used once). */
export function tenPairs(cards: readonly number[] = TEN_CARDS): Array<[number, number]> {
  const used = new Set<number>();
  const out: Array<[number, number]> = [];
  for (let i = 0; i < cards.length; i++) {
    if (used.has(i)) continue;
    for (let j = i + 1; j < cards.length; j++) {
      if (!used.has(j) && makesTen(cards[i], cards[j])) {
        out.push([i, j]);
        used.add(i);
        used.add(j);
        break;
      }
    }
  }
  return out;
}

export function pairExpression(a: number, b: number): string {
  return `${a}＋${b}＝${a + b}`;
}
