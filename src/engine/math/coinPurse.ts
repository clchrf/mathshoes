// Pure logic for 零錢包 (coin-purse): money with play coins of 1, 5, 10 and
// 50 元 and a play 100 元 bill, within 100 元.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md §4):
//   N-1-4  「解題：1 元、5 元、10 元、50 元、100 元。以操作活動為主。數錢、換錢、找錢。」
//          學習表現 n-I-3「應用加法和減法的計算或估算於日常應用解題。」
// Covered here: counting money by the value of each coin (not by how many
// coins), exchanging (five 1 元 = one 5 元, two 5 元 = one 10 元), comparing
// two purses, paying an exact price in any combination, and giving change by
// counting up from the price. Not covered: 500 元 and 1000 元 (N-2-5, grade 2).
//
// Rungs (PURSE_LEVELS), each a short piece of PURSE_PIECE tasks:
//   0  數錢    how much is in the purse (1, 5, 10 元; within 20 元). The
//              misconception to meet: counting coins instead of value (three
//              coins are not 3 元), so the number of coins is one of the options
//   1  換錢    how many 1 元 make one 5 元, how many 5 元 make one 10 元; then
//              two purses: 左邊｜一樣多｜右邊, with 換一換 (five 1 元 → one 5 元)
//   2  付錢    lay coins (1, 5, 10, 50 元) for a price under 100 元; ANY
//              combination with the right total is right
//   3  找錢    a customer pays with 50 元 or a 100 元 bill; lay the change,
//              counting up from the price (1s to a five, a five to a ten, tens)
//
// No timers, nothing counts right answers. Number options: small → large,
// left → right (CLAUDE.md §5); 左邊｜一樣多｜右邊 in a fixed order. Hints 1–4,
// the picture's name, the tray's status line and the retry lines never name
// the answer (a total, the change, which purse has more); only hint 5 and the
// lines said after a confirm do. Coins are listed by kind (兩個五元、三個一元),
// never summed. Numbers are digits with spaces (有 17 元): the speech manager
// reads them (2 元 → 兩元).
import { numberToChinese } from './numbers';

/* ------------------------------------------------------------------ types */

/** A play coin (the 100 元 bill is never laid by the child). */
export type CoinKind = 1 | 5 | 10 | 50;
export type Side = 'left' | 'same' | 'right';
export type ItemId = 'sticker' | 'eraser' | 'pencil' | 'bun' | 'notebook' | 'rope' | 'markers' | 'puzzle';

export interface CountTask {
  kind: 'count';
  /** in the order they lie in the purse */
  coins: CoinKind[];
  answer: number;
  options: number[];
}
export interface TradeTask {
  kind: 'trade';
  /** one coin of this … */
  from: 5 | 10;
  /** … is how many of this */
  to: 1 | 5;
  answer: number;
  options: number[];
}
export interface PursesTask {
  kind: 'purses';
  left: CoinKind[];
  right: CoinKind[];
  answer: Side;
}
export interface PayTask {
  kind: 'pay';
  item: ItemId;
  price: number;
}
export interface ChangeTask {
  kind: 'change';
  item: ItemId;
  price: number;
  /** what the customer hands over: a 50 元 coin or a 100 元 bill */
  paid: 50 | 100;
  /** the change */
  answer: number;
}

export type PurseTask = CountTask | TradeTask | PursesTask | PayTask | ChangeTask;
export type PurseKind = PurseTask['kind'];
export const PURSE_KINDS: PurseKind[] = ['count', 'trade', 'purses', 'pay', 'change'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const PURSE_LEVELS = ['數錢（20 元以內，1、5、10 元）', '換錢、比一比哪邊的錢多', '付錢（100 元以內，1、5、10、50 元）', '找錢（付 50 元或 100 元，從價錢往上數）'];
/** Tasks in one short piece. */
export const PURSE_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const PURSE_SKILLS: string[][] = [['C7'], ['C8'], ['C9'], ['C9']];
/** The coins the child can lay, small → large (the buttons' order). */
export const COIN_KINDS: CoinKind[] = [1, 5, 10, 50];
/** The most coins on the tray (any way to pay under 100 元 fits). */
export const TRAY_MAX = 16;

export const clampPurseLevel = (level: number) => Math.max(0, Math.min(PURSE_LEVELS.length - 1, Math.round(level) || 0));

/* ---------------------------------------------------------------- random */

/** Small deterministic PRNG (mulberry32): the same seed gives the same task. */
function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const pick = <T>(rand: Rand, list: T[]): T => list[Math.floor(rand() * list.length)] ?? list[0];
const between = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/* ------------------------------------------------------------ coin math */

export const total = (coins: readonly number[]) => coins.reduce((a, b) => a + b, 0);
/** Big → small (how money is counted most easily). */
export const sortDown = <T extends number>(coins: readonly T[]): T[] => [...coins].sort((a, b) => b - a);
/** Small → large (counting up to a round number when giving change). */
export const sortUp = <T extends number>(coins: readonly T[]): T[] => [...coins].sort((a, b) => a - b);
/** The fewest coins for an amount, big → small. */
export function fewestCoins(amount: number): CoinKind[] {
  const out: CoinKind[] = [];
  let left = Math.max(0, Math.floor(amount));
  for (const k of [50, 10, 5, 1] as const) while (left >= k) {
    out.push(k);
    left -= k;
  }
  return out;
}
/** Totals after each coin: [10, 5, 1, 1] → [10, 15, 16, 17]. */
export function runningTotals(coins: readonly number[], from = 0): number[] {
  let at = from;
  return coins.map((c) => (at += c));
}

/* ---------------------------------------------------------------- words */

const COIN_NAME: Record<number, string> = { 1: '一元', 5: '五元', 10: '十元', 50: '五十元', 100: '一百元' };
/** 一元 · 五元 · 十元 · 五十元 · 一百元 */
export const coinName = (k: number): string => COIN_NAME[k] ?? `${k} 元`;
/** A count before a measure word: 1 一, 2 兩, 3 三 … */
export const countWord = (n: number): string => (n === 2 ? '兩' : numberToChinese(n));

/** 一、二和三 */
export function joinList(parts: string[]): string {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join('、')}和${parts[parts.length - 1]}`;
}
/** Coins by kind, big → small, never summed: 兩個十元、一個五元和三個一元. */
export function listCoins(coins: readonly number[]): string {
  const kinds = [100, 50, 10, 5, 1].filter((k) => coins.includes(k));
  return joinList(kinds.map((k) => `${countWord(coins.filter((c) => c === k).length)}${k === 100 ? '張' : '個'}${coinName(k)}`));
}

const ITEM_NAME: Record<ItemId, string> = { sticker: '貼紙', eraser: '橡皮擦', pencil: '鉛筆', bun: '包子', notebook: '筆記本', rope: '跳繩', markers: '彩色筆', puzzle: '拼圖' };
/** Prices an item may have (plain, everyday things; no brands, no ads). */
const ITEM_RANGE: Record<ItemId, [number, number]> = {
  sticker: [6, 25],
  eraser: [6, 25],
  pencil: [6, 30],
  bun: [11, 40],
  notebook: [21, 60],
  rope: [31, 99],
  markers: [41, 99],
  puzzle: [51, 99],
};
const ITEMS = Object.keys(ITEM_NAME) as ItemId[];
export const itemName = (id: ItemId): string => ITEM_NAME[id];
const itemFor = (rand: Rand, price: number): ItemId => pick(rand, ITEMS.filter((i) => price >= ITEM_RANGE[i][0] && price <= ITEM_RANGE[i][1]));

/* ------------------------------------------------------------ the tasks */

/** Number options for counting: the answer, the number of coins (the misconception) and a neighbour; ascending. */
export function countOptions(coins: readonly number[], near: number): number[] {
  const answer = total(coins);
  const set = new Set<number>([answer, coins.length]);
  const step = near < 0.5 ? -1 : 1;
  const next = answer + step === coins.length ? answer - step : answer + step;
  set.add(next);
  return [...set].sort((a, b) => a - b);
}

function shuffle<T>(rand: Rand, list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const ones = (n: number): CoinKind[] => Array.from({ length: n }, () => 1 as const);

/** Rung 0. Slot 0: a five and ones; 1: a ten and ones; 2: ten and five (or two fives) and ones; 3: the same, mixed up. */
function countTask(rand: Rand, slot: number): CountTask {
  let coins: CoinKind[];
  if (slot === 0) coins = [5, ...ones(between(rand, 2, 4))];
  else if (slot === 1) coins = [10, ...ones(between(rand, 1, 4))];
  else {
    const big: CoinKind[] = pick(rand, [[10, 5], [5, 5], [10, 5], [10, 5, 5]] as CoinKind[][]);
    const room = 20 - total(big);
    coins = [...big, ...ones(between(rand, big.length > 2 ? 0 : 1, Math.min(4, room)))];
    if (slot === 3) {
      // mixed up, but never already big → small
      for (let k = 0; k < 6; k++) {
        const mixed = shuffle(rand, coins);
        if (mixed.join() !== sortDown(coins).join()) {
          coins = mixed;
          break;
        }
      }
    }
  }
  return { kind: 'count', coins, answer: total(coins), options: countOptions(coins, rand()) };
}

/** Exchanges: one `from` is how many `to`. */
export const TRADES: Array<[5 | 10, 1 | 5]> = [
  [5, 1],
  [10, 5],
  [10, 1],
];
function tradeTask(rand: Rand, slot: number): TradeTask {
  const [from, to] = slot === 0 ? pick(rand, TRADES.slice(0, 2)) : pick(rand, TRADES);
  const answer = from / to;
  return { kind: 'trade', from, to, answer, options: [answer - 1, answer, answer + 1] };
}

/** Two purses (left, right) before a random flip. Slot 2: equal amounts or close; slot 3: more coins, less money. */
export const PURSE_PAIRS: Array<[CoinKind[], CoinKind[]]> = [
  [[5], ones(5)],
  [[10], [5, 5]],
  [[5, 5, 1], [10, 1]],
  [ones(7), [5, 1, 1]],
  [[5, 1, 1], ones(6)],
  [[5, 1], ones(5)],
];
export const TRICK_PAIRS: Array<[CoinKind[], CoinKind[]]> = [
  [[10], ones(6)],
  [ones(6), [5, 5]],
  [[10], [5, 1, 1, 1, 1]],
  [[5, 5, 1], ones(7)],
];
export const sideOf = (left: number, right: number): Side => (left === right ? 'same' : left > right ? 'left' : 'right');
function pursesTask(rand: Rand, slot: number): PursesTask {
  const [a, b] = pick(rand, slot === 2 ? PURSE_PAIRS : TRICK_PAIRS);
  const [left, right] = rand() < 0.5 ? [a, b] : [b, a];
  return { kind: 'purses', left: sortDown(left), right: sortDown(right), answer: sideOf(total(left), total(right)) };
}

const notTen = (n: number) => n % 10 !== 0;
/** Rung 2. Never a whole ten, so the last coins are always the child's (hint 4 lays only the big ones). */
export const PAY_PRICES: number[][] = [
  [7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19],
  range(21, 49).filter(notTen),
  range(51, 99).filter(notTen),
  range(21, 99).filter(notTen),
];
function payTask(rand: Rand, slot: number): PayTask {
  const price = pick(rand, PAY_PRICES[slot]);
  return { kind: 'pay', item: itemFor(rand, price), price };
}

/** Rung 3: [paid, prices]. Slot 0: to a five, then tens; 1: tens only; 2: ones first; 3: from a 100 元 bill. */
export const CHANGE_PRICES: Array<[50 | 100, number[]]> = [
  [50, [15, 35]],
  // not 20: its first step up (20、30) would say 30, which is the change
  [50, [10, 30]],
  [50, range(21, 39).filter((n) => n % 5 !== 0)],
  [100, [20, 30, 35, 40, 45, 55, 60, 65, 70, 75, 85]],
];
function changeTask(rand: Rand, slot: number): ChangeTask {
  const [paid, prices] = CHANGE_PRICES[slot];
  const price = pick(rand, prices);
  return { kind: 'change', item: itemFor(rand, price), price, paid, answer: paid - price };
}

/** A short key: two tasks with the same key look the same to the child. */
export function taskKey(t: PurseTask): string {
  switch (t.kind) {
    case 'count':
      return `c:${t.coins.join(',')}`;
    case 'trade':
      return `t:${t.from}>${t.to}`;
    case 'purses':
      return `p:${t.left.join(',')}|${t.right.join(',')}`;
    case 'pay':
      return `y:${t.price}`;
    case 'change':
      return `g:${t.price}/${t.paid}`;
  }
}

/** The task for one slot (0 … PURSE_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function purseTask(level: number, seed: number, slot: number, prev?: PurseTask): PurseTask {
  const rung = clampPurseLevel(level);
  const i = Math.max(0, Math.min(PURSE_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed);
  const make = (): PurseTask => {
    if (rung === 0) return countTask(rand, i);
    if (rung === 1) return i < 2 ? tradeTask(rand, i) : pursesTask(rand, i);
    if (rung === 2) return payTask(rand, i);
    return changeTask(rand, i);
  };
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const isCoin = (k: unknown): k is CoinKind => k === 1 || k === 5 || k === 10 || k === 50;
export const isCoinList = (c: unknown, max: number): c is CoinKind[] => Array.isArray(c) && c.length <= max && c.every(isCoin);
const ascending = (o: unknown): o is number[] => Array.isArray(o) && o.length === 3 && o.every((k) => int(k, 0, 99)) && o[0] < o[1] && o[1] < o[2];

/** A saved task we can show again (every derived number re-checked), or false. */
export function isPurseTask(raw: unknown): raw is PurseTask {
  const t = raw as PurseTask | undefined;
  if (!t || typeof t !== 'object' || !PURSE_KINDS.includes(t.kind)) return false;
  switch (t.kind) {
    case 'count':
      return isCoinList(t.coins, 8) && t.coins.length >= 2 && t.answer === total(t.coins) && t.answer <= 20 && ascending(t.options) && t.options.includes(t.answer);
    case 'trade':
      return TRADES.some(([f, to]) => f === t.from && to === t.to) && t.answer === t.from / t.to && ascending(t.options) && t.options.includes(t.answer);
    case 'purses':
      return isCoinList(t.left, 8) && isCoinList(t.right, 8) && t.left.length > 0 && t.right.length > 0 && t.answer === sideOf(total(t.left), total(t.right));
    case 'pay':
      return ITEMS.includes(t.item) && int(t.price, 1, 99);
    case 'change':
      return ITEMS.includes(t.item) && (t.paid === 50 || t.paid === 100) && int(t.price, 1, t.paid - 1) && t.answer === t.paid - t.price;
  }
}

/** For grown-ups and tests: the answer as the option value the child picks (pay/change: the amount to lay). */
export function answerValue(t: PurseTask): string {
  if (t.kind === 'purses') return t.answer;
  if (t.kind === 'pay') return String(t.price);
  return String(t.answer);
}

/* ------------------------------------------------------------ exchanges */

/** One exchange inside a purse: five 1 元 → one 5 元, two 5 元 → one 10 元, five 10 元 → one 50 元. */
export function exchangeOnce(coins: readonly CoinKind[]): { coins: CoinKind[]; from: CoinKind; n: number; to: CoinKind } | null {
  const rules: Array<[CoinKind, number, CoinKind]> = [
    [1, 5, 5],
    [5, 2, 10],
    [10, 5, 50],
  ];
  for (const [from, n, to] of rules) {
    if (coins.filter((c) => c === from).length < n) continue;
    const out = [...coins];
    for (let k = 0; k < n; k++) out.splice(out.indexOf(from), 1);
    return { coins: sortDown([...out, to]), from, n, to };
  }
  return null;
}

export interface Exchanged {
  left: CoinKind[];
  right: CoinKind[];
  /** the last exchange, for the status line */
  last: { side: 'left' | 'right'; from: CoinKind; n: number; to: CoinKind } | null;
  /** the coin that just came in: its side and index (for the one quiet animation) */
  fresh: { side: 'left' | 'right'; index: number } | null;
  /** another exchange is possible */
  more: boolean;
}
/** The purses after `swaps` presses of 換一換 (the left purse first, then the right). */
export function exchanged(t: PursesTask, swaps: number): Exchanged {
  let left = [...t.left];
  let right = [...t.right];
  let last: Exchanged['last'] = null;
  let fresh: Exchanged['fresh'] = null;
  for (let k = 0; k < swaps; k++) {
    const l = exchangeOnce(left);
    if (l) {
      left = l.coins;
      last = { side: 'left', from: l.from, n: l.n, to: l.to };
      fresh = { side: 'left', index: left.indexOf(l.to) };
      continue;
    }
    const r = exchangeOnce(right);
    if (!r) break;
    right = r.coins;
    last = { side: 'right', from: r.from, n: r.n, to: r.to };
    fresh = { side: 'right', index: right.indexOf(r.to) };
  }
  return { left, right, last, fresh, more: !!(exchangeOnce(left) || exchangeOnce(right)) };
}
/** How many presses of 換一換 change something. */
export function maxSwaps(t: PursesTask): number {
  let n = 0;
  while (n < 12 && exchanged(t, n).more) n++;
  return n;
}
/** 右邊：五個一元換成一個五元。 */
export function exchangeLine(e: Exchanged['last']): string {
  if (!e) return '';
  return `${e.side === 'left' ? '左邊' : '右邊'}：${countWord(e.n)}個${coinName(e.from)}換成一個${coinName(e.to)}。`;
}

/* ------------------------------------------------------------ the tray */

export type TrayStatus = 'empty' | 'short' | 'exact' | 'over';
/** What the tray must add up to: the price (pay) or the change (change). */
export const trayTarget = (t: PayTask | ChangeTask): number => (t.kind === 'pay' ? t.price : t.answer);
export function trayStatus(t: PayTask | ChangeTask, tray: readonly number[]): TrayStatus {
  if (tray.length === 0) return 'empty';
  const sum = total(tray);
  const target = trayTarget(t);
  return sum === target ? 'exact' : sum < target ? 'short' : 'over';
}
/** The tray's state in words (shown and read; never a total). */
export function trayText(t: PayTask | ChangeTask, status: TrayStatus): string {
  if (t.kind === 'pay') {
    if (status === 'empty') return '盤子裡還沒有錢。';
    if (status === 'short') return '盤子裡的錢還不夠。';
    if (status === 'exact') return '盤子裡的錢剛好！';
    return '盤子裡的錢超過了。';
  }
  if (status === 'empty') return '還沒有找錢。';
  if (status === 'short') return '找的錢還不夠。';
  if (status === 'exact') return '找的錢剛好！';
  return '找的錢超過了。';
}

/** Count up from the price to what was paid: price, the next five, the next ten, then what was paid. */
export function countUpPath(price: number, paid: number): number[] {
  const out = [price];
  let at = price;
  if (at % 5 !== 0) out.push((at = Math.ceil(at / 5) * 5));
  if (at % 10 !== 0 && at < paid) out.push((at += 5));
  if (at < paid) out.push(paid);
  return out;
}

/** Hint 4 (示範一部分) lays these: pay — the big coins (50, 10); change — the first step up. Never all of it. */
export function demoCoins(t: PayTask | ChangeTask): CoinKind[] {
  if (t.kind === 'pay') {
    const big = fewestCoins(t.price).filter((k) => k >= 10);
    return big.length ? big : [5];
  }
  const path = countUpPath(t.price, t.paid);
  return path.length > 2 ? fewestCoins(path[1] - path[0]).reverse() : [10];
}

/* ----------------------------------------------------------- the words */

/** The options as the child sees them. */
export const SIDE_OPTIONS = [
  { value: 'left', label: '左邊' },
  { value: 'same', label: '一樣多' },
  { value: 'right', label: '右邊' },
];
const sideWord = (s: Side) => SIDE_OPTIONS.find((o) => o.value === s)?.label ?? s;

/** A short line over the question: what is already known (no answer in it). */
export function givenText(t: PurseTask): string | null {
  switch (t.kind) {
    case 'pay':
      return `${itemName(t.item)}要 ${t.price} 元。`;
    case 'change':
      return `客人買${itemName(t.item)}，${t.price} 元，給你${t.paid === 100 ? '一張一百元' : '一個五十元'}。`;
    default:
      return null;
  }
}

/** The question. */
export function askText(t: PurseTask): string {
  switch (t.kind) {
    case 'count':
      return '錢包裡一共有幾元？';
    case 'trade':
      return `一個${coinName(t.from)}可以換幾個${coinName(t.to)}？`;
    case 'purses':
      return '左邊和右邊，哪一邊的錢比較多？';
    case 'pay':
      return `放錢幣到盤子裡，剛好付 ${t.price} 元。`;
    case 'change':
      return '要找給客人幾元？放進盤子裡。';
  }
}

/** Said when the task appears. */
export function lookLine(t: PurseTask): string {
  if (t.kind === 'count') return `看看錢幣上的數字。${askText(t)}`;
  return `${givenText(t) ?? ''}${askText(t)}`;
}

/** Accessible name of the picture: what is there, by kind, never a total. */
export function boardLabel(t: PurseTask, state: { swaps?: number; tray?: readonly number[] } = {}): string {
  const tray = state.tray ?? [];
  const inTray = (empty: string) => (tray.length ? `有${listCoins(tray)}` : empty);
  switch (t.kind) {
    case 'count':
      return `錢包裡有${listCoins(t.coins)}。`;
    case 'trade':
      return `一個${coinName(t.from)}。旁邊的盤子裡${inTray('還是空的')}。`;
    case 'purses': {
      const e = exchanged(t, state.swaps ?? 0);
      return `左邊的錢包：${listCoins(e.left)}。右邊的錢包：${listCoins(e.right)}。`;
    }
    case 'pay':
      return `${itemName(t.item)}，${t.price} 元。盤子裡${inTray('還沒有錢')}。`;
    case 'change':
      return `${itemName(t.item)}，${t.price} 元。客人給的是${t.paid === 100 ? '一張一百元' : '一個五十元'}。找錢的盤子裡${inTray('還沒有錢')}。`;
  }
}

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function purseHints(t: PurseTask): string[] {
  switch (t.kind) {
    case 'count': {
      const run = runningTotals(sortDown(t.coins));
      const part = run.slice(0, Math.max(1, Math.min(run.length - 1, Math.ceil(run.length / 2))));
      return [
        '看看每個錢幣上的數字：一個錢幣不一定是 1 元。',
        '從最大的錢幣開始數：先數十元，再數五元，最後一元一元往上數。',
        '我把錢幣從大排到小。每個錢幣下面的點點，一個點是 1 元。',
        `我先數：${part.join('、')}。接著往上數。`,
        `${run.join('、')}：錢包裡一共有 ${t.answer} 元。`,
      ];
    }
    case 'trade': {
      const [from, to] = [coinName(t.from), coinName(t.to)];
      return [
        `看看錢幣上的數字：一個${to}是 ${t.to} 元。`,
        `${to}${to}往上數，數到和一個${from}一樣多。`,
        t.to === 5 ? `看${from}下面的點點：一排 5 個點，就是一個五元。` : `看${from}下面的點點：一個點就是一個一元。`,
        `我先放一個${to}：${t.to} 元。接著往上數。`,
        `一個${from}可以換 ${t.answer} 個${to}：${runningTotals(Array.from({ length: t.answer }, () => t.to)).join('、')}，${t.answer} 個${to}是 ${t.from} 元。`,
      ];
    }
    case 'purses': {
      const [l, r] = [total(t.left), total(t.right)];
      const ex = maxSwaps(t) > 0 ? '也可以先按「換一換」。' : '';
      return [
        '看看兩個錢包裡，每個錢幣上的數字：一個錢幣不一定是 1 元。',
        `先數左邊的錢包有幾元，再數右邊的，最後比一比。${ex}`,
        '看錢幣下面的點點：一個點是 1 元。兩邊的點點，可以一個對一個比。',
        `我先數左邊：${runningTotals(t.left).join('、')}，左邊有 ${l} 元。右邊你來數。`,
        t.answer === 'same' ? `左邊 ${l} 元，右邊也是 ${r} 元：兩邊一樣多。` : `左邊 ${l} 元，右邊 ${r} 元：${sideWord(t.answer)}的錢比較多。`,
      ];
    }
    case 'pay': {
      const price = t.price;
      const demo = demoCoins(t);
      const way = fewestCoins(price);
      return [
        `看看要付幾元：${price} 元。盤子裡的錢，要剛好 ${price} 元。`,
        price >= 10 ? '先放大的錢幣，十元十元往上數；快到的時候，再放五元和一元。' : '先放一個五元，再一元一元往上數。',
        price >= 10 ? `看下面的圖：${price} 是 ${Math.floor(price / 10)} 個十和 ${price % 10} 個一。一個十，可以用一個十元付。` : `看下面的圖：${price} 是 5 和 ${price - 5}。5 可以用一個五元付。`,
        `我先放${listCoins(demo)}：${runningTotals(demo).join('、')}。接著放小一點的錢幣，放到剛好 ${price} 元。`,
        `可以這樣付：${runningTotals(way).join('、')}，${listCoins(way)}，剛好 ${price} 元。用別的錢幣也可以，只要合起來剛好 ${price} 元。`,
      ];
    }
    case 'change': {
      const path = countUpPath(t.price, t.paid);
      const demo = demoCoins(t);
      const coins = changeCoins(t);
      const steps = path.slice(1);
      return [
        `${t.price} 元加上找的錢，要剛好 ${t.paid} 元。`,
        t.price % 10 === 0 ? `從 ${t.price} 開始，十元十元往上數到 ${t.paid}。` : `從 ${t.price} 往上數：先用一元或五元數到整十，再十元十元數到 ${t.paid}。`,
        `看下面：從 ${t.price} 往上，${steps.length > 1 ? `先到 ${steps[0]}，再到 ${steps.slice(1).join('，再到 ')}` : `到 ${steps[0]}`}。每一段要放什麼錢幣？`,
        `我先放${listCoins(demo)}：${[t.price, ...runningTotals(demo, t.price)].join('、')}。接著往上數到 ${t.paid}。`,
        `從 ${t.price} 往上數：${runningTotals(coins, t.price).join('、')}。放${listCoins(coins)}，找回 ${t.answer} 元。`,
      ];
    }
  }
}

/** The change counted up by the path: small coins to a five or a ten, then tens (or a fifty). */
export function changeCoins(t: ChangeTask): CoinKind[] {
  const path = countUpPath(t.price, t.paid);
  const out: CoinKind[] = [];
  for (let i = 1; i < path.length; i++) out.push(...fewestCoins(path[i] - path[i - 1]).reverse());
  return out;
}

/**
 * After a confirmed answer that does not match: what to look at again, never
 * the answer. Pay/change: `tray` is what lies on the tray now.
 */
export function retryLine(t: PurseTask, chosen: string, tray: readonly number[] = []): string {
  switch (t.kind) {
    case 'count': {
      if (Number(chosen) === t.coins.length) return `${chosen} 是錢包裡錢幣的個數。可是每個錢幣不一定是 1 元：要看錢幣上的數字，從大的錢幣開始往上數。`;
      return '再數一次：從最大的錢幣開始，先數十元，再數五元，最後一元一元往上數。';
    }
    case 'trade':
      return `一個${coinName(t.to)}是 ${t.to} 元。${coinName(t.to)}${coinName(t.to)}往上數，數到和一個${coinName(t.from)}一樣多，再數一數用了幾個。`;
    case 'purses': {
      const side = chosen as Side;
      const more = sideOf(t.left.length, t.right.length);
      if (side !== 'same' && more === side) return `你選了「${sideWord(side)}」。${sideWord(side)}的錢幣個數比較多；可是錢有幾元，要看錢幣上的數字。數一數兩邊各有幾元。`;
      return `你選了「${sideWord(side)}」。再數一數兩邊各有幾元：從大的錢幣開始，往上數。`;
    }
    case 'pay': {
      const s = trayStatus(t, tray);
      if (s === 'short') return `盤子裡的錢還不夠 ${t.price} 元。再放錢幣，放到剛好。`;
      if (s === 'over') return `盤子裡的錢超過 ${t.price} 元了。拿走一個，再數一數。`;
      return `從大的錢幣開始，數一數盤子裡的錢：要剛好 ${t.price} 元。`;
    }
    case 'change': {
      const s = trayStatus(t, tray);
      if (s === 'short') return `${t.price} 元加上找的錢，還不到 ${t.paid} 元。從 ${t.price} 再往上數。`;
      if (s === 'over') return `${t.price} 元加上找的錢，超過 ${t.paid} 元了。拿走一個，再從 ${t.price} 往上數一次。`;
      return `從 ${t.price} 往上數，數到 ${t.paid}。`;
    }
  }
}

/** Another good way to pay the same price (several strategies are good math). */
export function otherWay(price: number, tray: readonly CoinKind[]): CoinKind[] {
  const fewest = fewestCoins(price);
  if (sortDown(tray).join() !== fewest.join()) return fewest;
  // the child used the fewest coins: break the biggest coin that can be broken
  const big = fewest.find((k) => k > 1) ?? 1;
  const split: Record<number, CoinKind[]> = { 50: [10, 10, 10, 10, 10], 10: [5, 5], 5: ones(5), 1: [1] };
  const out = [...fewest];
  out.splice(out.indexOf(big), 1, ...split[big]);
  return sortDown(out);
}

/** Said (and shown) after the answer is found: the math, not praise. `tray` is the child's coins (pay/change). */
export function foundLine(t: PurseTask, tray: readonly CoinKind[] = []): string {
  switch (t.kind) {
    case 'count':
      return `${runningTotals(sortDown(t.coins)).join('、')}：錢包裡一共有 ${t.answer} 元。`;
    case 'trade':
      return purseHints(t)[4];
    case 'purses': {
      const [l, r] = [total(t.left), total(t.right)];
      if (t.answer === 'same') return `左邊 ${l} 元，右邊也是 ${r} 元：兩邊一樣多。`;
      const core = `左邊 ${l} 元，右邊 ${r} 元：${sideWord(t.answer)}的錢比較多。`;
      const fooled = sideOf(t.left.length, t.right.length);
      return fooled !== 'same' && fooled !== t.answer ? `${core}錢幣比較多，錢不一定比較多。` : core;
    }
    case 'pay': {
      const mine = sortDown(tray);
      return `${runningTotals(mine).join('、')}：剛好 ${t.price} 元。也可以這樣付：${listCoins(otherWay(t.price, tray))}。`;
    }
    case 'change': {
      const mine = sortUp(tray);
      return `從 ${t.price} 往上數：${runningTotals(mine, t.price).join('、')}。找回 ${t.answer} 元。`;
    }
  }
}

/** The equation under the found line (none for the purses). */
export function foundEquation(t: PurseTask): string | null {
  switch (t.kind) {
    case 'count':
      return `${sortDown(t.coins).join('＋')}＝${t.answer}`;
    case 'trade':
      return t.answer <= 5 ? `${Array.from({ length: t.answer }, () => t.to).join('＋')}＝${t.from}` : null;
    case 'change':
      return `${t.price}＋${t.answer}＝${t.paid}`;
    default:
      return null;
  }
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampPurseLevel(level)) {
    case 0:
      return '數錢要看每個錢幣是幾元，不是數有幾個錢幣。';
    case 1:
      return '五個一元和一個五元一樣多，兩個五元和一個十元一樣多；錢幣比較多，錢不一定比較多。';
    case 2:
      return '同樣的錢，可以用不同的錢幣付，只要合起來剛好。';
    default:
      return '找錢可以從價錢往上數，一直數到客人給的錢。';
  }
}
