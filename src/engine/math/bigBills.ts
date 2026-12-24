// Pure logic for 皮夾 (big-bills): money with play bills of 100, 500 and
// 1000 元 and the coins met in 零錢包 (1, 5, 10, 50 元), within 1000 元.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md):
//   N-2-5  「解題：100 元、500 元、1000元。以操作活動為主兼及計算。容許多元策略，
//          協助建立數感。包含已學習之更小幣值。」 學習表現 n-I-3.
//   N-2-1  (in part) 位值單位「百」: a 100 元 bill is one hundred, ten of them
//          are 1000; the hint pictures draw a 100 元 as a hundred-square, a
//          10 元 as a ten-bar, a 1 元 as a unit (the site's place-value pieces).
// Rungs (BILL_LEVELS), each a short piece of BILL_PIECE tasks:
//   0  數大錢  how much is in the wallet: 100 元 bills (later one 500 元) and
//              10, 50, 1 元 coins. Count the bills first (一百、兩百、三百……),
//              then the coins. The options are the slips to meet: the number
//              of bills and coins, each 100 counted as 10, each coin counted as 1
//   1  換錢    how many 100 元 make a 500 元, 10 元 a 100 元, 500 元 or 100 元
//              a 1000 元; then two wallets: 左邊｜一樣多｜右邊, with 換一換
//              (five 100 元 → one 500 元, two 500 元 → one 1000 元)
//   2  付錢    lay bills and coins (10, 50, 100, 500, 1000 元) for a price up
//              to 1000 元; ANY money with the right total is right
//   3  找錢    a customer pays with 500 or 1000 元; lay the change, counting up
//              from the price: to the next hundred, then hundreds (and a 500)
// Prices are whole tens, so paying and change stay number sense, not column
// subtraction. No timers, nothing counts right answers. Number options:
// small → large, left → right; 左邊｜一樣多｜右邊 fixed (CLAUDE.md §5). Hints
// 1–4, the picture's name, the tray's status line and the retry lines never
// name the answer; only hint 5 and the lines said after a confirm do. Money
// is listed by kind (兩張一百元、三個十元), never summed. Numbers are digits
// with spaces; the speech manager reads them (200 元 → 兩百元).
import { countWord, joinList, runningTotals, sortDown, sortUp, total } from './coinPurse';
import { numberToChinese } from './numbers';

/* ------------------------------------------------------------------ types */

export type Money = 1 | 5 | 10 | 50 | 100 | 500 | 1000;
export type Bill = 100 | 500 | 1000;
export type Side = 'left' | 'same' | 'right';
export type ItemId = 'book' | 'bottle' | 'umbrella' | 'car' | 'bag' | 'shoes';

export interface CountTask {
  kind: 'count';
  /** in the order they lie in the wallet */
  money: Money[];
  answer: number;
  options: number[];
}
export interface TradeTask {
  kind: 'trade';
  /** one bill of this … */
  from: Bill;
  /** … is how many of this */
  to: 10 | 100 | 500;
  answer: number;
  options: number[];
}
export interface PursesTask {
  kind: 'purses';
  left: Money[];
  right: Money[];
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
  /** what the customer hands over: a 500 元 or a 1000 元 bill */
  paid: 500 | 1000;
  /** the change */
  answer: number;
}

export type BillTask = CountTask | TradeTask | PursesTask | PayTask | ChangeTask;
export type BillKind = BillTask['kind'];
export const BILL_KINDS: BillKind[] = ['count', 'trade', 'purses', 'pay', 'change'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const BILL_LEVELS = [
  '數大錢（1000 元以內，先數紙鈔，再數錢幣）',
  '換錢（五百元換一百元、一千元換五百元）、比一比哪邊的錢多',
  '付錢（1000 元以內，用一千元、五百元、一百元、五十元、十元）',
  '找錢（付五百元或一千元，從價錢往上數）',
];
/** Tasks in one short piece. */
export const BILL_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const BILL_SKILLS: string[][] = [['C10'], ['C11'], ['C12'], ['C12']];
/** The money the child can lay, small → large (the buttons' order). */
export const PAY_KINDS: Money[] = [10, 50, 100, 500, 1000];
/** Change from 500 or 1000 元 never needs a 1000 元 bill. */
export const CHANGE_KINDS: Money[] = [10, 50, 100, 500];
/** The most pieces on the tray (any way to pay up to 1000 元 in hundreds and tens fits). */
export const TRAY_MAX = 20;
/** Every kind, big → small. */
export const MONEY_KINDS: Money[] = [1000, 500, 100, 50, 10, 5, 1];

export const clampBillLevel = (level: number) => Math.max(0, Math.min(BILL_LEVELS.length - 1, Math.round(level) || 0));
export const isBill = (k: number): k is Bill => k === 100 || k === 500 || k === 1000;
const isMoney = (k: unknown): k is Money => MONEY_KINDS.includes(k as Money);
export const isMoneyList = (c: unknown, max: number): c is Money[] => Array.isArray(c) && c.length <= max && c.every(isMoney);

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
const steps = (lo: number, hi: number, step: number) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
const rep = (k: Money, n: number): Money[] => Array.from({ length: n }, () => k);
function shuffle<T>(rand: Rand, list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ----------------------------------------------------------- money math */

/** The fewest pieces for an amount, big → small. */
export function fewestMoney(amount: number): Money[] {
  const out: Money[] = [];
  let left = Math.max(0, Math.floor(amount));
  for (const k of MONEY_KINDS)
    while (left >= k) {
      out.push(k);
      left -= k;
    }
  return out;
}

/* ---------------------------------------------------------------- words */

const NAME: Record<Money, string> = { 1: '一元', 5: '五元', 10: '十元', 50: '五十元', 100: '一百元', 500: '五百元', 1000: '一千元' };
/** 一元 … 一千元 */
export const moneyName = (k: Money): string => NAME[k];
/** Bills are counted with 張, coins with 個. */
export const measureWord = (k: number): string => (isBill(k) ? '張' : '個');
/** 一張一百元 · 一個十元 */
export const oneOf = (k: Money): string => `一${measureWord(k)}${moneyName(k)}`;
/** Money by kind, big → small, never summed: 兩張一百元、一個五十元和三個十元. */
export function listMoney(money: readonly number[]): string {
  const kinds = MONEY_KINDS.filter((k) => money.includes(k));
  return joinList(kinds.map((k) => `${countWord(money.filter((c) => c === k).length)}${measureWord(k)}${moneyName(k)}`));
}

const ITEM_NAME: Record<ItemId, string> = { book: '故事書', bottle: '水壺', umbrella: '雨傘', car: '玩具車', bag: '書包', shoes: '球鞋' };
/** Prices an item may have (plain, everyday things; no brands, no ads). */
const ITEM_RANGE: Record<ItemId, [number, number]> = {
  book: [100, 400],
  bottle: [100, 500],
  umbrella: [100, 500],
  car: [200, 700],
  bag: [300, 1000],
  shoes: [400, 1000],
};
const ITEMS = Object.keys(ITEM_NAME) as ItemId[];
export const itemName = (id: ItemId): string => ITEM_NAME[id];
const itemFor = (rand: Rand, price: number): ItemId => pick(rand, ITEMS.filter((i) => price >= ITEM_RANGE[i][0] && price <= ITEM_RANGE[i][1]));

/* ------------------------------------------------- rung 0: counting money */

/** The slips the count options stand for (each wrong option is one of them). */
export function countSlips(money: readonly Money[]) {
  return {
    answer: total(money),
    /** how many bills and coins */
    items: money.length,
    /** every 100 元 counted as 10 (and 500 as 50) */
    asTen: total(money.map((k) => (isBill(k) ? k / 10 : k))),
    /** the bills by value, then every coin as 1 元 */
    coinsAsOnes: total(money.filter(isBill)) + money.filter((k) => !isBill(k)).length,
  };
}

/** Four number options: the answer and the slips (filled with a neighbour hundred); ascending. */
export function countOptions(money: readonly Money[]): number[] {
  const s = countSlips(money);
  const set = new Set<number>([s.answer, s.items, s.asTen, s.coinsAsOnes]);
  for (const d of [100, -100, 10, -10]) {
    const v = s.answer + d;
    if (set.size < 4 && v > 0 && v <= 1000) set.add(v);
  }
  return [...set].sort((a, b) => a - b);
}

/** Slot 0: 100 元 bills only; 1: bills and 10 元; 2: bills, a 50 元 and 10 元; 3: a 500 元, bills and coins, mixed up. */
function countTask(rand: Rand, slot: number): CountTask {
  let money: Money[];
  if (slot === 0) money = rep(100, between(rand, 3, 8));
  else if (slot === 1) money = [...rep(100, between(rand, 2, 5)), ...rep(10, between(rand, 1, 4))];
  else if (slot === 2) money = [...rep(100, between(rand, 2, 5)), 50, ...rep(10, between(rand, 1, 3))];
  else {
    money = [500, ...rep(100, between(rand, 1, 3)), ...rep(10, between(rand, 1, 3)), ...rep(1, between(rand, 0, 3))];
    // mixed up, but never already big → small
    for (let k = 0; k < 8; k++) {
      const mixed = shuffle(rand, money);
      if (mixed.join() !== sortDown(money).join()) {
        money = mixed;
        break;
      }
    }
  }
  return { kind: 'count', money, answer: total(money), options: countOptions(money) };
}

/* ------------------------------------------------ rung 1: exchanging money */

/** Exchanges: one `from` is how many `to`, with three options (small → large, all within 1000 元). */
export const TRADES: Array<{ from: Bill; to: 10 | 100 | 500; options: number[] }> = [
  { from: 500, to: 100, options: [4, 5, 6] },
  { from: 100, to: 10, options: [9, 10, 11] },
  { from: 1000, to: 500, options: [1, 2, 10] },
  { from: 1000, to: 100, options: [2, 9, 10] },
];
function tradeTask(rand: Rand, slot: number): TradeTask {
  const tr = slot === 0 ? pick(rand, TRADES.slice(0, 2)) : pick(rand, TRADES.slice(2));
  return { kind: 'trade', from: tr.from, to: tr.to, answer: tr.from / tr.to, options: [...tr.options] };
}

/** Two wallets (left, right) before a random flip. Slot 2: the same money or close. */
export const WALLET_PAIRS: Array<[Money[], Money[]]> = [
  [[500], rep(100, 5)],
  [[1000], [500, 500]],
  [[1000], [500, ...rep(100, 5)]],
  [[500, 100], rep(100, 5)],
  [[100, 50, 50], [100, 100]],
  [[500, 500], [500, ...rep(100, 4)]],
];
/** Slot 3: more bills, less money. */
export const TRICK_WALLETS: Array<[Money[], Money[]]> = [
  [rep(100, 6), [1000]],
  [rep(100, 4), [500]],
  [[500, ...rep(100, 4)], [1000]],
  [rep(100, 7), [500, 500]],
  [rep(50, 6), [500]],
];
export const sideOf = (left: number, right: number): Side => (left === right ? 'same' : left > right ? 'left' : 'right');
function pursesTask(rand: Rand, slot: number): PursesTask {
  const [a, b] = pick(rand, slot === 2 ? WALLET_PAIRS : TRICK_WALLETS);
  const [left, right] = rand() < 0.5 ? [a, b] : [b, a];
  return { kind: 'purses', left: sortDown(left), right: sortDown(right), answer: sideOf(total(left), total(right)) };
}

/** One exchange inside a wallet: five 10 → one 50, two 50 → one 100, five 100 → one 500, two 500 → one 1000. */
export function exchangeOnce(money: readonly Money[]): { money: Money[]; from: Money; n: number; to: Money } | null {
  const rules: Array<[Money, number, Money]> = [
    [10, 5, 50],
    [50, 2, 100],
    [100, 5, 500],
    [500, 2, 1000],
  ];
  for (const [from, n, to] of rules) {
    if (money.filter((c) => c === from).length < n) continue;
    const out = [...money];
    for (let k = 0; k < n; k++) out.splice(out.indexOf(from), 1);
    return { money: sortDown([...out, to]), from, n, to };
  }
  return null;
}

export interface Exchanged {
  left: Money[];
  right: Money[];
  /** the last exchange, for the status line */
  last: { side: 'left' | 'right'; from: Money; n: number; to: Money } | null;
  /** the piece that just came in: its side and index (for the one quiet animation) */
  fresh: { side: 'left' | 'right'; index: number } | null;
  /** another exchange is possible */
  more: boolean;
}
/** The wallets after `swaps` presses of 換一換 (the left wallet first, then the right). */
export function exchanged(t: PursesTask, swaps: number): Exchanged {
  let left = [...t.left];
  let right = [...t.right];
  let last: Exchanged['last'] = null;
  let fresh: Exchanged['fresh'] = null;
  for (let k = 0; k < swaps; k++) {
    const l = exchangeOnce(left);
    if (l) {
      left = l.money;
      last = { side: 'left', from: l.from, n: l.n, to: l.to };
      fresh = { side: 'left', index: left.indexOf(l.to) };
      continue;
    }
    const r = exchangeOnce(right);
    if (!r) break;
    right = r.money;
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
/** 右邊：五張一百元換成一張五百元。 */
export function exchangeLine(e: Exchanged['last']): string {
  if (!e) return '';
  return `${e.side === 'left' ? '左邊' : '右邊'}：${countWord(e.n)}${measureWord(e.from)}${moneyName(e.from)}換成${oneOf(e.to)}。`;
}

/* ---------------------------------------------------------- rung 2: paying */

const notHundred = (n: number) => n % 100 !== 0;
/** Slot 0: whole hundreds; 1: under 500 with tens; 2: over 500 with tens; 3: with a 50, or 1000. */
export const PAY_PRICES: number[][] = [
  steps(200, 900, 100),
  steps(110, 490, 10).filter(notHundred),
  steps(510, 990, 10).filter(notHundred),
  [...steps(150, 950, 100), 1000],
];
function payTask(rand: Rand, slot: number): PayTask {
  const price = pick(rand, PAY_PRICES[slot]);
  return { kind: 'pay', item: itemFor(rand, price), price };
}

/* --------------------------------------------------------- rung 3: change */

/** Count up from the price to what was paid: the next hundred, 500 (from 1000), then what was paid. */
export function countUpPath(price: number, paid: number): number[] {
  const out = [price];
  let at = price;
  if (at % 100 !== 0) out.push((at = Math.ceil(at / 100) * 100));
  if (paid === 1000 && at < 500) out.push((at = 500));
  if (at < paid) out.push(paid);
  return out;
}
/** The money for one step up: tens to a fifty or a hundred, a fifty, hundreds, or a 500 (small → large). */
function stepMoney(from: number, to: number): Money[] {
  const d = to - from;
  if (from % 100 !== 0) return sortUp(fewestMoney(d));
  if (from === 500 && to === 1000) return [500];
  return rep(100, d / 100);
}
/** The change counted up along the path. */
export function changeMoney(t: ChangeTask): Money[] {
  const path = countUpPath(t.price, t.paid);
  const out: Money[] = [];
  for (let i = 1; i < path.length; i++) out.push(...stepMoney(path[i - 1], path[i]));
  return out;
}

/** Candidate prices per slot (before the no-leak filter): [paid, prices]. */
const CHANGE_CANDIDATES: Array<[500 | 1000, number[]]> = [
  [500, steps(100, 450, 50)],
  [1000, steps(100, 900, 100)],
  [500, steps(110, 490, 10).filter(notHundred)],
  [1000, steps(110, 890, 10).filter(notHundred)],
];
const changeOf = (paid: 500 | 1000, price: number): ChangeTask => ({ kind: 'change', item: 'bag', price, paid, answer: paid - price });
function changeTask(rand: Rand, slot: number): ChangeTask {
  const [paid, prices] = CHANGE_PRICES[slot];
  const price = pick(rand, prices);
  return { kind: 'change', item: itemFor(rand, price), price, paid, answer: paid - price };
}

/* ------------------------------------------------------------ the tasks */

/** A short key: two tasks with the same key look the same to the child. */
export function taskKey(t: BillTask): string {
  switch (t.kind) {
    case 'count':
      return `c:${t.money.join(',')}`;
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

/** The task for one slot (0 … BILL_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function billTask(level: number, seed: number, slot: number, prev?: BillTask): BillTask {
  const rung = clampBillLevel(level);
  const i = Math.max(0, Math.min(BILL_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed);
  const make = (): BillTask => {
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
const ascending = (o: unknown, n: number): o is number[] => Array.isArray(o) && o.length === n && o.every((k) => int(k, 0, 1000)) && o.every((k, i) => i === 0 || o[i - 1] < k);

/** A saved task we can show again (every derived number re-checked), or false. */
export function isBillTask(raw: unknown): raw is BillTask {
  const t = raw as BillTask | undefined;
  if (!t || typeof t !== 'object' || !BILL_KINDS.includes(t.kind)) return false;
  switch (t.kind) {
    case 'count':
      return isMoneyList(t.money, 12) && t.money.length >= 2 && t.answer === total(t.money) && t.answer <= 1000 && ascending(t.options, 4) && t.options.includes(t.answer);
    case 'trade':
      return TRADES.some((tr) => tr.from === t.from && tr.to === t.to) && t.answer === t.from / t.to && ascending(t.options, 3) && t.options.includes(t.answer);
    case 'purses':
      return isMoneyList(t.left, 10) && isMoneyList(t.right, 10) && t.left.length > 0 && t.right.length > 0 && t.answer === sideOf(total(t.left), total(t.right));
    case 'pay':
      return ITEMS.includes(t.item) && int(t.price, 10, 1000) && t.price % 10 === 0;
    case 'change':
      return ITEMS.includes(t.item) && (t.paid === 500 || t.paid === 1000) && int(t.price, 10, t.paid - 10) && t.price % 10 === 0 && t.answer === t.paid - t.price;
  }
}

/** For grown-ups and tests: the answer as the option value the child picks (pay/change: the amount to lay). */
export function answerValue(t: BillTask): string {
  if (t.kind === 'purses') return t.answer;
  if (t.kind === 'pay') return String(t.price);
  return String(t.answer);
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
/** The kinds of money the buttons lay on this task. */
export const layKinds = (t: PayTask | ChangeTask): Money[] => (t.kind === 'pay' ? PAY_KINDS : CHANGE_KINDS);

/**
 * Hint 4 (示範一部分) lays these. Pay: the bills when coins are still to come,
 * else one bill (or a smaller one); change: the first step up. Never all of it.
 */
export function demoMoney(t: PayTask | ChangeTask): Money[] {
  if (t.kind === 'pay') {
    const way = fewestMoney(t.price);
    const bills = way.filter(isBill);
    if (bills.length && bills.length < way.length) return bills;
    if (way.length > 1) return [way[0]];
    return way[0] === 1000 ? [500] : [100];
  }
  const path = countUpPath(t.price, t.paid);
  const first = stepMoney(path[0], path[1]);
  return path.length > 2 ? first : [first[0]];
}

/* ----------------------------------------------------------- the words */

/** The options as the child sees them. */
export const SIDE_OPTIONS = [
  { value: 'left', label: '左邊' },
  { value: 'same', label: '一樣多' },
  { value: 'right', label: '右邊' },
];
const sideWord = (s: Side) => SIDE_OPTIONS.find((o) => o.value === s)?.label ?? s;
const paidWord = (paid: 500 | 1000) => oneOf(paid);
const hasBillsOnly = (money: readonly Money[]) => money.every(isBill);

/** A short line over the question: what is already known (no answer in it). */
export function givenText(t: BillTask): string | null {
  switch (t.kind) {
    case 'pay':
      return `${itemName(t.item)}要 ${t.price} 元。`;
    case 'change':
      return `客人買${itemName(t.item)}，${t.price} 元，給你${paidWord(t.paid)}。`;
    default:
      return null;
  }
}

/** The question. */
export function askText(t: BillTask): string {
  switch (t.kind) {
    case 'count':
      return '皮夾裡一共有幾元？';
    case 'trade':
      return `${oneOf(t.from)}可以換幾${measureWord(t.to)}${moneyName(t.to)}？`;
    case 'purses':
      return '左邊和右邊，哪一邊的錢比較多？';
    case 'pay':
      return `放錢到盤子裡，剛好付 ${t.price} 元。`;
    case 'change':
      return '要找給客人幾元？放進盤子裡。';
  }
}

/** Said when the task appears. */
export function lookLine(t: BillTask): string {
  if (t.kind === 'count') return `看看紙鈔和錢幣上的數字。${askText(t)}`;
  return `${givenText(t) ?? ''}${askText(t)}`;
}

/** Accessible name of the picture: what is there, by kind, never a total. */
export function boardLabel(t: BillTask, state: { swaps?: number; tray?: readonly number[] } = {}): string {
  const tray = state.tray ?? [];
  const inTray = (empty: string) => (tray.length ? `有${listMoney(tray)}` : empty);
  switch (t.kind) {
    case 'count':
      return `皮夾裡有${listMoney(t.money)}。`;
    case 'trade':
      return `${oneOf(t.from)}。旁邊的盤子裡${inTray('還是空的')}。`;
    case 'purses': {
      const e = exchanged(t, state.swaps ?? 0);
      return `左邊的皮夾：${listMoney(e.left)}。右邊的皮夾：${listMoney(e.right)}。`;
    }
    case 'pay':
      return `${itemName(t.item)}，${t.price} 元。盤子裡${inTray('還沒有錢')}。`;
    case 'change':
      return `${itemName(t.item)}，${t.price} 元。客人給的是${paidWord(t.paid)}。找錢的盤子裡${inTray('還沒有錢')}。`;
  }
}

/** 3 個百和 8 個十 (a price as hundreds and tens). */
const placeWords = (n: number) => {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  return t ? `${h} 個百和 ${t} 個十` : `${h} 個百`;
};

/** Hint 4 of 數大錢 counts a part (big → small): all the bills when coins follow, else about half of them. */
export function countPart(money: readonly Money[]): number {
  const nBills = money.filter(isBill).length;
  return nBills < money.length ? nBills : Math.max(1, Math.min(nBills - 1, Math.ceil(nBills / 2)));
}

/** Hint 2 of 找錢: the way up from the price, in words (the steps, never the change). */
function changeWay(price: number, paid: 500 | 1000): string {
  const hundred = Math.ceil(price / 100) * 100;
  const tens = price % 100 !== 0;
  if (tens && hundred === paid) return `從 ${price} 往上數：用十元或五十元，數到 ${paid}。`;
  const start = tens ? `從 ${price} 往上數：先用十元或五十元數到整百，` : `從 ${price} 開始，`;
  if (paid === 1000 && hundred < 500) return `${start}${tens ? '再' : ''}一百一百往上數到 500，最後放一張五百元就到 1000。`;
  if (paid === 1000 && hundred === 500) return `${start}再放一張五百元就到 1000。`;
  return `${start}${tens ? '再' : ''}一百一百往上數到 ${paid}。`;
}

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function billHints(t: BillTask): string[] {
  switch (t.kind) {
    case 'count': {
      const sorted = sortDown(t.money);
      const run = runningTotals(sorted);
      const nBills = sorted.filter(isBill).length;
      const upTo = countPart(t.money);
      const has500 = t.money.includes(500);
      return [
        '看看每張紙鈔和每個錢幣上的數字：一張紙鈔不是 1 元。',
        has500
          ? '從最大的開始數：先數五百元，再一百一百往上數，最後數錢幣。'
          : hasBillsOnly(t.money)
            ? '一張一張數，看紙鈔上的數字：一百、兩百……往上數。'
            : '從最大的開始數：先數紙鈔，一百、兩百……，再接著數錢幣。',
        hasBillsOnly(t.money)
          ? '每張紙鈔下面畫了方塊：一個方塊是一百。'
          : `我把錢從大排到小。紙鈔下面的方塊是一百；錢幣下面的長條是十${t.money.some((k) => k < 10) ? '，圓點是一' : ''}。`,
        `我先數${nBills < sorted.length ? '紙鈔' : ''}：${run.slice(0, upTo).join('、')}。接著往上數。`,
        `${run.join('、')}：皮夾裡一共有 ${t.answer} 元。`,
      ];
    }
    case 'trade': {
      const [from, to] = [moneyName(t.from), moneyName(t.to)];
      const m = measureWord(t.to);
      const step = t.to === 500 ? '五百五百' : t.to === 100 ? '一百一百' : '十元十元';
      return [
        `看看上面的數字：要用幾${m}${to}，才和${oneOf(t.from)}一樣多？`,
        // 十元: no 10、20 here, the 10 would sound like the answer (10 個)
        t.to === 100 ? `${step}往上數：${t.to}、${t.to * 2}……，數到 ${t.from}，再數一數用了幾${m}。` : `${step}往上數，數到 ${t.from}，再數一數用了幾${m}。`,
        t.from === 100 ? `看${from}下面的方塊：一個方塊是一百，裡面有一條一條的長條，一條和一個十元一樣多。` : `看${from}下面的方塊：一個方塊是一百${t.to === 500 ? '，五個方塊是五百' : ''}。`,
        `我先放${oneOf(t.to)}${t.to === 10 ? '' : `：${t.to}`}。接著往上數，數到 ${t.from}。`,
        `${oneOf(t.from)}可以換 ${t.answer} ${m}${to}：${runningTotals(rep(t.to, t.answer)).join('、')}，${t.answer} ${m}${to}是 ${t.from} 元。`,
      ];
    }
    case 'purses': {
      const [l, r] = [total(t.left), total(t.right)];
      const ex = maxSwaps(t) > 0 ? '也可以先按「換一換」。' : '';
      return [
        '看看兩個皮夾裡，紙鈔和錢幣上的數字：紙鈔比較多，錢不一定比較多。',
        `先數左邊的皮夾有幾元，再數右邊的，最後比一比。${ex}`,
        '看紙鈔下面的方塊：一個方塊是一百。兩邊的方塊，可以一個對一個比。',
        `我先數左邊：${runningTotals(t.left).join('、')}，左邊有 ${l} 元。右邊你來數。`,
        t.answer === 'same' ? `左邊 ${l} 元，右邊也是 ${r} 元：兩邊一樣多。` : `左邊 ${l} 元，右邊 ${r} 元：${sideWord(t.answer)}的錢比較多。`,
      ];
    }
    case 'pay': {
      const price = t.price;
      const demo = demoMoney(t);
      const way = fewestMoney(price);
      return [
        `看看要付幾元：${price} 元。盤子裡的錢，要剛好 ${price} 元。`,
        price === 1000
          ? '一千元可以用一張一千元付，也可以用五百元和一百元湊出來。'
          : `${price >= 500 ? '可以先放一張五百元，再' : '先放一百元，'}一百一百往上數${price % 100 ? '；快到的時候，再放五十元和十元' : ''}。`,
        `看下面的圖：${price} 是 ${placeWords(price)}。一個百，可以用一張一百元付；五個百，可以用一張五百元付。`,
        `我先放${listMoney(demo)}：${runningTotals(demo).join('、')}。接著放，放到剛好 ${price} 元。`,
        `可以這樣付：${runningTotals(way).join('、')}，${listMoney(way)}，剛好 ${price} 元。用別的錢也可以，只要合起來剛好 ${price} 元。`,
      ];
    }
    case 'change': {
      const path = countUpPath(t.price, t.paid);
      const demo = demoMoney(t);
      const money = changeMoney(t);
      const up = path.slice(1);
      return [
        `${t.price} 元加上找的錢，要剛好 ${t.paid} 元。`,
        changeWay(t.price, t.paid),
        `看下面：從 ${t.price} 往上，${up.length > 1 ? `先到 ${up[0]}，再到 ${up.slice(1).join('，再到 ')}` : `到 ${up[0]}`}。每一段要放什麼錢？`,
        `我先放${listMoney(demo)}：${[t.price, ...runningTotals(demo, t.price)].join('、')}。接著往上數到 ${t.paid}。`,
        `從 ${t.price} 往上數：${runningTotals(money, t.price).join('、')}。放${listMoney(money)}，找回 ${t.answer} 元。`,
      ];
    }
  }
}

/**
 * After a confirmed answer that does not match: what the chosen number is,
 * or what to look at again; never the answer, never a guess at why.
 * Pay/change: `tray` is what lies on the tray now.
 */
export function retryLine(t: BillTask, chosen: string, tray: readonly number[] = []): string {
  switch (t.kind) {
    case 'count': {
      const v = Number(chosen);
      const s = countSlips(t.money);
      if (v === s.items)
        return hasBillsOnly(t.money)
          ? `你選了 ${v}。${v} 是皮夾裡有幾張紙鈔。一張紙鈔不是 1 元：要看紙鈔上的數字，一百、兩百……往上數。`
          : `你選了 ${v}。${v} 是紙鈔和錢幣一共有幾張、幾個。一張紙鈔不是 1 元：要看上面的數字。`;
      if (v === s.asTen)
        return t.money.includes(500)
          ? `你選了 ${v}。如果一張五百元只算 50 元、一張一百元只算 10 元，才是 ${v} 元。紙鈔上寫著 500 和 100。`
          : `你選了 ${v}。如果每張一百元都只算 10 元，才是 ${v} 元。紙鈔上寫著 100：一張是一百元。`;
      if (v === s.coinsAsOnes) return `你選了 ${v}。如果每個錢幣都只算 1 元，才是 ${v} 元。錢幣也要看上面的數字：一個十元是 10 元。`;
      return `你選了 ${v}。再數一次：先數紙鈔，再接著數錢幣，每一張、每一個都要數到。`;
    }
    case 'trade': {
      const v = Number(chosen);
      const m = measureWord(t.to);
      // the 500s in a 1000, picked when the 100s were asked (or the other way round)
      if (t.from === 1000 && v === 1000 / (t.to === 100 ? 500 : 100)) {
        const other: Money = t.to === 100 ? 500 : 100;
        return `你選了 ${v}。${countWord(v)}張${moneyName(other)}是一千元；這裡要換的是${moneyName(t.to)}。`;
      }
      const amount = v * t.to;
      return amount < t.from
        ? `你選了 ${v}。${v} ${m}${moneyName(t.to)}是 ${amount} 元，還不到${moneyName(t.from)}。`
        : `你選了 ${v}。${v} ${m}${moneyName(t.to)}是 ${amount} 元，比${moneyName(t.from)}多了。`;
    }
    case 'purses': {
      const side = chosen as Side;
      const more = sideOf(t.left.length, t.right.length);
      if (side !== 'same' && more === side) return `你選了「${sideWord(side)}」。${sideWord(side)}的紙鈔和錢幣比較多；可是錢有幾元，要看上面的數字。數一數兩邊各有幾元。`;
      return `你選了「${sideWord(side)}」。再數一數兩邊各有幾元：從大的紙鈔開始，往上數。`;
    }
    case 'pay': {
      const s = trayStatus(t, tray);
      if (s === 'short') return `盤子裡的錢還不夠 ${t.price} 元。再放錢，放到剛好。`;
      if (s === 'over') return `盤子裡的錢超過 ${t.price} 元了。拿回來一些，再數一數。`;
      return `從大的紙鈔開始，數一數盤子裡的錢：要剛好 ${t.price} 元。`;
    }
    case 'change': {
      const s = trayStatus(t, tray);
      if (s === 'short') return `${t.price} 元加上找的錢，還不到 ${t.paid} 元。從 ${t.price} 再往上數。`;
      if (s === 'over') return `${t.price} 元加上找的錢，超過 ${t.paid} 元了。拿回來一些，再從 ${t.price} 往上數一次。`;
      return `從 ${t.price} 往上數，數到 ${t.paid}。`;
    }
  }
}

/** Another good way to pay the same price (several strategies are good math). */
export function otherWay(price: number, tray: readonly Money[]): Money[] {
  const fewest = fewestMoney(price);
  if (sortDown(tray).join() !== fewest.join()) return fewest;
  // the child used the fewest pieces: break the biggest one
  const big = fewest[0];
  const split: Partial<Record<Money, Money[]>> = { 1000: [500, 500], 500: rep(100, 5), 100: [50, 50], 50: rep(10, 5), 10: [5, 5] };
  const out = [...fewest];
  out.splice(0, 1, ...(split[big] ?? [big]));
  return sortDown(out);
}

/** Said (and shown) after the answer is found: the math, not praise. `tray` is the child's money (pay/change). */
export function foundLine(t: BillTask, tray: readonly Money[] = []): string {
  switch (t.kind) {
    case 'count':
      return `${runningTotals(sortDown(t.money)).join('、')}：皮夾裡一共有 ${t.answer} 元。`;
    case 'trade':
      return billHints(t)[4];
    case 'purses': {
      const [l, r] = [total(t.left), total(t.right)];
      if (t.answer === 'same') return `左邊 ${l} 元，右邊也是 ${r} 元：兩邊一樣多。`;
      const core = `左邊 ${l} 元，右邊 ${r} 元：${sideWord(t.answer)}的錢比較多。`;
      const fooled = sideOf(t.left.length, t.right.length);
      return fooled !== 'same' && fooled !== t.answer ? `${core}紙鈔比較多，錢不一定比較多。` : core;
    }
    case 'pay': {
      const mine = sortDown(tray);
      return `${runningTotals(mine).join('、')}：剛好 ${t.price} 元。也可以這樣付：${listMoney(otherWay(t.price, tray))}。`;
    }
    case 'change': {
      const mine = sortUp(tray);
      return `從 ${t.price} 往上數：${runningTotals(mine, t.price).join('、')}。找回 ${t.answer} 元。`;
    }
  }
}

/** The equation under the found line (none for the wallets). Count: one part per kind (500＋300＋30＋3＝833). */
export function foundEquation(t: BillTask): string | null {
  switch (t.kind) {
    case 'count': {
      const kinds = MONEY_KINDS.filter((k) => t.money.includes(k));
      const parts = kinds.length === 1 ? sortDown(t.money) : kinds.map((k) => k * t.money.filter((c) => c === k).length);
      return `${parts.join('＋')}＝${t.answer}`;
    }
    case 'trade':
      return t.answer <= 5 ? `${rep(t.to, t.answer).join('＋')}＝${t.from}` : null;
    case 'change':
      return `${t.price}＋${t.answer}＝${t.paid}`;
    default:
      return null;
  }
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampBillLevel(level)) {
    case 0:
      return '數大錢，先數紙鈔：一百、兩百、三百……，再接著數錢幣。';
    case 1:
      return '五張一百元和一張五百元一樣多，十張一百元是一千元；紙鈔比較多，錢不一定比較多。';
    case 2:
      return '同樣的錢，可以用不同的紙鈔和錢幣付，只要合起來剛好。';
    default:
      return '找錢可以從價錢往上數：先數到整百，再一百一百數到客人給的錢。';
  }
}

/* ------------------------------------------------- answer-leak self-check */

/** Money names (十元, 一百元 …) are names, not counts: the word check skips them. */
const MONEY_WORDS = /五十元|一百元|五百元|一千元|一元|五元|十元/g;

/** Some text names `n` as a number (digits, or the Chinese words for it). */
export function namesNumber(parts: readonly string[], n: number): boolean {
  const digits = new RegExp(`(?<!\\d)${n}(?!\\d)`);
  const zh = numberToChinese(n);
  const words = [zh, zh.replace(/^二(?=[百千])/, '兩'), ...(n === 2 ? ['兩'] : [])];
  const word = new RegExp(`(?<![一二三四五六七八九十百千兩零])(?:${words.join('|')})(?![一二三四五六七八九十百千零])`);
  return parts.some((p) => digits.test(p) || word.test(p.replace(MONEY_WORDS, ' ')));
}

/** Every line the child can see or hear before a change task is answered (hints 1–4 included). */
function quietLines(t: ChangeTask): string[] {
  const hints = billHints(t).slice(0, 4);
  // hint 3 draws the steps up as numbers
  return [givenText(t) ?? '', askText(t), lookLine(t), boardLabel(t), boardLabel(t, { tray: demoMoney(t) }), ...hints, countUpPath(t.price, t.paid).join(' ')];
}

/**
 * Rung 3, slot by slot: slot 0 from 500 (hundreds and fifties), 1 from 1000 in hundreds,
 * 2 and 3 to the next hundred first. A price is left out when the words
 * before the answer (the given line, hints 1–4, the steps of hint 3) would
 * name the change (250 from 500: the price is the change; 200 from 500: hint
 * 4 says 300), or when the change is one piece (hint 4 lays a part of it).
 */
export const CHANGE_PRICES: Array<[500 | 1000, number[]]> = CHANGE_CANDIDATES.map(([paid, prices]) => [
  paid,
  prices.filter((p) => {
    const t = changeOf(paid, p);
    return changeMoney(t).length > 1 && !namesNumber(quietLines(t), t.answer);
  }),
]);
