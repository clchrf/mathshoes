// 數鞋小鎮 pure logic: town growth, breakfast-shop orders, shoe-cabinet rounds.
// Growth counts PARTICIPATION (customers helped, cabinets tidied), never
// correctness or speed, and is never shown as a score.
import { describePayment, paymentStatus, type PayStatus, type Rand } from '../playground/games/logic';

// ── town growth ─────────────────────────────────────────────
/** helps needed for each light level (0 = 還沒開門 … 4 = 大家都喜歡來) */
export const LIGHT_STEPS = [1, 3, 6, 10] as const;
export const LIGHT_LABELS = ['還沒開門', '開門了', '有客人了', '好熱鬧', '大家都喜歡來'] as const;

export function lightLevel(helps: number): number {
  return LIGHT_STEPS.filter((n) => helps >= n).length;
}

// ── breakfast shop ──────────────────────────────────────────
export interface MenuItem {
  name: string;
  price: number;
}
export const MENU: MenuItem[] = [
  { name: '紅茶', price: 15 },
  { name: '豆漿', price: 18 },
  { name: '薯餅', price: 16 },
  { name: '吐司', price: 20 },
  { name: '奶茶', price: 22 },
  { name: '蛋餅', price: 25 },
  { name: '蘿蔔糕', price: 30 },
  { name: '飯糰', price: 35 },
  { name: '漢堡', price: 42 },
  { name: '鐵板麵', price: 45 },
];

export type BreakfastLevel = 'one' | 'two' | 'change';
export interface Order {
  level: BreakfastLevel;
  /** indices into MENU */
  items: number[];
  /** the money the customer hands over ('change' level only) */
  paidWith?: 50 | 100;
}

const pick = (rand: Rand, n: number) => Math.floor(rand() * n);

export function newOrder(level: BreakfastLevel, rand: Rand = Math.random): Order {
  if (level === 'two') {
    // two different items, total under 100
    for (;;) {
      const a = pick(rand, MENU.length);
      const b = pick(rand, MENU.length);
      if (a !== b && MENU[a].price + MENU[b].price < 100) return { level, items: [a, b] };
    }
  }
  const i = pick(rand, MENU.length);
  if (level === 'change') return { level, items: [i], paidWith: rand() < 0.65 ? 50 : 100 };
  return { level, items: [i] };
}

export function orderPrice(o: Order): number {
  return o.items.reduce((sum, i) => sum + MENU[i].price, 0);
}

/** What the child must put in the tray: the price, or the change to give back. */
export function orderTarget(o: Order): number {
  return o.level === 'change' ? (o.paidWith ?? 50) - orderPrice(o) : orderPrice(o);
}

export function orderNames(o: Order): string {
  return o.items.map((i) => MENU[i].name).join('和');
}

/** The customer's line, read aloud and shown in the speech bubble. */
export function customerLine(o: Order): string {
  if (o.level === 'change') return `我要${orderNames(o)}，給你 ${o.paidWith} 元。`;
  return `我要${orderNames(o)}。`;
}

/** Calm feedback that names what is in the tray; it never states the answer early. */
export function breakfastMessage(o: Order, tens: number, ones: number): { text: string; status: PayStatus | 'empty' } {
  const target = orderTarget(o);
  const price = orderPrice(o);
  const given = tens * 10 + ones;
  if (given === 0) {
    if (o.level === 'one') return { status: 'empty', text: `${orderNames(o)}要 ${price} 元。用十元和一元，剛好付 ${price} 元。` };
    if (o.level === 'two') return { status: 'empty', text: `${o.items.map((i) => `${MENU[i].name} ${MENU[i].price} 元`).join('，')}。一共要付多少錢呢？` };
    return { status: 'empty', text: `${orderNames(o)}是 ${price} 元，客人給你 ${o.paidWith} 元。要找回多少錢呢？` };
  }
  const status = paymentStatus(target, tens, ones);
  const paid = describePayment(tens, ones);
  if (o.level === 'change') {
    const sum = price + given;
    if (status === 'exact') return { status, text: `${price} 元再加上你找的 ${given} 元，剛好 ${o.paidWith} 元。找錢找對了！` };
    if (status === 'short') return { status, text: `${price} 元加上 ${given} 元是 ${sum} 元，還不到 ${o.paidWith} 元。` };
    return { status, text: `${price} 元加上 ${given} 元是 ${sum} 元，超過 ${o.paidWith} 元了。` };
  }
  if (status === 'exact') return { status, text: `${paid}。剛好 ${target} 元，謝謝你！` };
  if (status === 'short') return { status, text: `${paid}。還不夠喔。` };
  return { status, text: `${paid}。比要付的錢多了。` };
}

/** A strategy hint (提示策略): structure, not the answer. */
export function breakfastHint(o: Order): string {
  const price = orderPrice(o);
  if (o.level === 'one') return `先看十位：${price} 有幾個十？再看個位：還有幾個一？`;
  if (o.level === 'two') {
    const [a, b] = o.items.map((i) => MENU[i].price);
    return `把兩樣合起來：${a}＋${b}。先把十元合起來，再把一元合起來，一元滿十個就換成一個十元。`;
  }
  const next10 = Math.ceil(price / 10) * 10;
  return next10 === price
    ? `從 ${price} 往上數，十元十元數到 ${o.paidWith}。`
    : `從 ${price} 往上數：先數到 ${next10}，再十元十元數到 ${o.paidWith}。`;
}

// ── shoe cabinet ────────────────────────────────────────────
export type ShoeSize = 'small' | 'big';
/** one shelf holds 5 pairs = 10 shoes (the ten structure again) */
export const PAIRS_PER_SHELF = 5;

export function shelvesFor(size: ShoeSize): number {
  return size === 'small' ? 1 : 2;
}

export function newShoeCount(size: ShoeSize, rand: Rand = Math.random): number {
  return size === 'small' ? 4 + pick(rand, 7) /* 4–10 */ : 11 + pick(rand, 10) /* 11–20 */;
}

export function pairsIn(shoes: number): number {
  return Math.floor(shoes / 2);
}

export function isEven(n: number): boolean {
  return n % 2 === 0;
}

/** 2, 4, 6 … for the placed pairs (shown only as a hint or after answering). */
export function skipCounts(pairs: number): number[] {
  return Array.from({ length: pairs }, (_, i) => (i + 1) * 2);
}

/**
 * Three answer options, smallest first: the total, the number of pairs
 * (counting pairs instead of shoes) and an off-by-one (forgetting or adding
 * the lonely shoe).
 */
export function shoeOptions(shoes: number): number[] {
  const near = isEven(shoes) ? shoes + 1 : shoes - 1;
  return [...new Set([pairsIn(shoes), shoes, near])].filter((n) => n > 0).sort((a, b) => a - b);
}

export function describeShoes(shoes: number): string {
  const pairs = pairsIn(shoes);
  const counted = skipCounts(pairs).join('、');
  if (isEven(shoes)) return `兩隻兩隻數：${counted}。${pairs} 雙是 ${shoes} 隻，每一隻都有伴，${shoes} 是雙數。`;
  return `兩隻兩隻數：${counted}，再加 1 隻，一共 ${shoes} 隻。最後一隻沒有伴，${shoes} 是單數。`;
}
