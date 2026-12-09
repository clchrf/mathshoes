// 數鞋小鎮 › 超市: pure logic. Eggs come in boxes of 10 (2×5, a ten-frame), so a
// two-digit number is "boxes and loose eggs" — tens and ones. Price tags are
// compared by looking at the tens first. No DOM; unit tested.
import type { Rand } from '../playground/games/logic';

export const EGGS_PER_BOX = 10;
export type MarketLevel = 'eggs' | 'compare';

const pick = (rand: Rand, n: number) => Math.floor(rand() * n);

/** How many eggs a customer asks for: 11–59 (at most 5 boxes and 9 more). */
export function newEggOrder(rand: Rand = Math.random): number {
  return 11 + pick(rand, 49);
}

export function eggCount(boxes: number, loose: number): number {
  return boxes * EGGS_PER_BOX + loose;
}

/** "2 盒和 3 顆" — what is in the basket, WITHOUT the total (safe before answering). */
export function basketWords(boxes: number, loose: number): string {
  if (boxes === 0 && loose === 0) return '籃子裡還沒有雞蛋';
  if (boxes === 0) return `${loose} 顆`;
  if (loose === 0) return `${boxes} 盒`;
  return `${boxes} 盒和 ${loose} 顆`;
}

export type EggStatus = 'short' | 'exact' | 'over';

/**
 * Feedback after 交給客人 (only then): names the basket, the total it makes,
 * and how it compares to the order. Never guesses why; a loose dozen is fine
 * and is shown as "could be one more box".
 */
export function eggFeedback(want: number, boxes: number, loose: number): { status: EggStatus; text: string } {
  const have = eggCount(boxes, loose);
  const basket = basketWords(boxes, loose);
  const status: EggStatus = have === want ? 'exact' : have < want ? 'short' : 'over';
  if (status === 'exact') {
    const regroup = loose >= EGGS_PER_BOX ? `${loose} 顆裡面有 10 顆，也可以裝成一盒。` : '';
    const parts = boxes === 0 ? '' : loose === 0 ? `${boxes} 盒是 ${boxes * EGGS_PER_BOX} 顆。` : `${boxes} 盒是 ${boxes * EGGS_PER_BOX} 顆，再 ${loose} 顆。`;
    return { status, text: `${basket}，剛好 ${want} 顆！${parts}${regroup}` };
  }
  if (status === 'short') return { status, text: `${basket}是 ${have} 顆，還不到 ${want} 顆。` };
  return { status, text: `${basket}是 ${have} 顆，比 ${want} 顆多了。` };
}

/**
 * Five-level hints for 拿雞蛋 (PEDAGOGY 五級提示). Level 3 is also shown as a
 * 十位｜個位 picture and level 4 lets the frog put in one box (the widget does that).
 */
export function eggHintAt(want: number, level: number): string {
  const t = Math.floor(want / 10);
  const o = want % 10;
  switch (Math.max(1, Math.min(5, level))) {
    case 1:
      return `再看一次：客人要 ${want} 顆。`;
    case 2:
      return `${want} 有幾個十？一個十就是一盒。再看個位：還要幾顆？`;
    case 3:
      return `看下面的十位和個位：十位是幾，就拿幾盒；個位是幾，就拿幾顆。`;
    case 4:
      return '小青蛙先幫你放一盒，剩下的你來。';
    default:
      return `${want} 是 ${t} 個十和 ${o} 個一，所以拿 ${t} 盒${o ? `和 ${o} 顆` : ''}。`;
  }
}

// ── compare two price tags ───────────────────────────────────
export interface PriceGoods {
  name: string;
}
export const GOODS: PriceGoods[] = [{ name: '草莓' }, { name: '葡萄' }, { name: '蘋果' }, { name: '香蕉' }, { name: '番茄' }, { name: '玉米' }];

export interface PricePair {
  left: { goods: number; price: number };
  right: { goods: number; price: number };
}

/** Two different goods with two-digit prices (10–99); about 1 in 5 cost the same, and swapped digits (38/83) and same-tens pairs (46/43) appear on purpose. */
export function newPricePair(rand: Rand = Math.random): PricePair {
  const a = pick(rand, GOODS.length);
  let b = pick(rand, GOODS.length - 1);
  if (b >= a) b++;
  const p = 12 + pick(rand, 87); // 12–98
  const r = rand();
  let q: number;
  if (r < 0.2) q = p;
  else if (r < 0.4 && p % 10 !== 0 && Math.floor(p / 10) !== p % 10) q = (p % 10) * 10 + Math.floor(p / 10); // swapped digits
  else if (r < 0.6) {
    // same tens, different ones: practise "then compare the ones"
    const tens = Math.floor(p / 10) * 10;
    q = tens + ((p % 10) + 1 + pick(rand, 9)) % 10;
    if (q === p) q = tens + ((p % 10) + 5) % 10;
  } else q = 12 + pick(rand, 87);
  if (q < 10) q = p; // e.g. 30 → 03: use the same price instead
  return { left: { goods: a, price: p }, right: { goods: b, price: q } };
}

export type Side = 'left' | 'same' | 'right';

/** Which side is cheaper (or 'same'). */
export function cheaperSide(pair: PricePair): Side {
  const { left, right } = pair;
  return left.price === right.price ? 'same' : left.price < right.price ? 'left' : 'right';
}

/** A nudge after a wrong choice, fitting the pair: tens differ, tens equal, or prices equal. */
export function compareRetryHint(pair: PricePair): string {
  const p = pair.left.price;
  const q = pair.right.price;
  if (p === q) return '再看一次：兩個價錢的十位一樣嗎？個位一樣嗎？';
  if (Math.floor(p / 10) !== Math.floor(q / 10)) return '再看一次：先看十位，哪一邊的十比較少？';
  return '再看一次：十位一樣多，那就比個位。';
}

/** Five-level hints for 比價錢. Level 3 is also shown as a 十位｜個位 table. */
export function compareHintAt(pair: PricePair, level: number): string {
  const p = pair.left.price;
  const q = pair.right.price;
  switch (Math.max(1, Math.min(5, level))) {
    case 1:
      return '比較便宜，就是比較少錢。';
    case 2:
      return '先比十位：十比較少的，就比較便宜。十位一樣，再比個位。';
    case 3:
      return '看下面的表：兩個價錢的十位和個位。';
    case 4:
      return `左邊有 ${Math.floor(p / 10)} 個十，右邊有 ${Math.floor(q / 10)} 個十。`;
    default:
      return compareReason(pair);
  }
}

/** Why, in tens and ones: "48 有 4 個十，52 有 5 個十，所以 48 元比較便宜。" */
export function compareReason(pair: PricePair): string {
  const p = pair.left.price;
  const q = pair.right.price;
  const tp = Math.floor(p / 10);
  const tq = Math.floor(q / 10);
  if (p === q) return `兩邊都是 ${p} 元，一樣貴。`;
  const cheap = Math.min(p, q);
  if (tp !== tq) return `${p} 有 ${tp} 個十，${q} 有 ${tq} 個十。先比十位，所以 ${cheap} 元比較便宜。`;
  return `${p} 和 ${q} 都有 ${tp} 個十，再比個位：${p % 10} 和 ${q % 10}。所以 ${cheap} 元比較便宜。`;
}
