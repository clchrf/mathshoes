// 數鞋小鎮 › 生日派對: pure logic. Two ways to help:
// - 分糖果 (fair sharing): deal the candies one round at a time (one to each
//   friend), until a round can no longer go all the way around; how many does
//   each friend get, and how many are left?
// - 發氣球 (counting in twos/fives): every friend gets the same number of
//   balloons; count them by groups — 2、4、6…
// No DOM; unit tested.
import type { Rand } from '../playground/games/logic';

export type PartyLevel = 'share' | 'balloons';

const pick = (rand: Rand, n: number) => Math.floor(rand() * n);

// ── 分糖果 ───────────────────────────────────────────────────
export interface ShareTask {
  friends: number; // 2–4
  candies: number; // 4–20
}

/** 2–4 friends and 4–20 candies; about a third share out evenly with none left. */
export function newShare(rand: Rand = Math.random): ShareTask {
  for (;;) {
    const friends = 2 + pick(rand, 3);
    const each = 2 + pick(rand, 4); // 2–5
    const left = rand() < 0.35 ? 0 : 1 + pick(rand, friends - 1);
    if (friends * each + left <= 20) return { friends, candies: friends * each + left };
  }
}

export function shareEach(t: ShareTask): number {
  return Math.floor(t.candies / t.friends);
}
export function shareLeft(t: ShareTask): number {
  return t.candies % t.friends;
}

/** After `rounds` full rounds: how many each friend has, and how many are still in the bag. */
export function afterRounds(t: ShareTask, rounds: number): { each: number; bag: number } {
  const r = Math.max(0, Math.min(rounds, shareEach(t)));
  return { each: r, bag: t.candies - r * t.friends };
}

/** Can one more round go all the way around? */
export function canDeal(t: ShareTask, rounds: number): boolean {
  return afterRounds(t, rounds).bag >= t.friends;
}

/**
 * Three windows of consecutive numbers around the answer — [e-2..e], [e-1..e+1]
 * or [e..e+2] — picked at random, so the answer's place tells nothing. Numbers
 * stay ≥ 1. Smallest first.
 */
export function eachOptions(t: ShareTask, rand: Rand = Math.random): number[] {
  const e = shareEach(t);
  const lowest = Math.max(1, e - pick(rand, 3));
  return [lowest, lowest + 1, lowest + 2];
}

/** "3 個朋友，每人 4 顆，分掉 12 顆，還剩下 2 顆。" */
export function shareSentence(t: ShareTask): string {
  const e = shareEach(t);
  const left = shareLeft(t);
  const used = e * t.friends;
  return `${t.friends} 個朋友，每人 ${e} 顆，分掉 ${used} 顆，${left === 0 ? '剛好分完' : `還剩下 ${left} 顆，不夠再分一圈`}。`;
}

// ── 發氣球 ───────────────────────────────────────────────────
export interface BalloonTask {
  friends: number; // 3–9
  per: 2 | 5;
}

/** 3–9 friends; two balloons each (most of the time) or five each. */
export function newBalloons(rand: Rand = Math.random): BalloonTask {
  return { friends: 3 + pick(rand, 7), per: rand() < 0.7 ? 2 : 5 };
}

export function balloonTotal(t: BalloonTask): number {
  return t.friends * t.per;
}

/** 2、4、6 … for the friends given balloons so far (shown as a hint or after answering). */
export function skipCount(per: number, upTo: number): number[] {
  return Array.from({ length: upTo }, (_, i) => (i + 1) * per);
}

/**
 * Three options smallest first, the answer's place picked at random:
 * - answer first: total, total+per, total+2per
 * - answer middle: the number of friends (counting friends, not balloons), total, total+per
 * - answer last: the number of friends, total−per, total
 */
export function balloonOptions(t: BalloonTask, rand: Rand = Math.random): number[] {
  const total = balloonTotal(t);
  const { per, friends } = t;
  const sets = [
    [total, total + per, total + 2 * per],
    [friends, total, total + per],
    [friends, total - per, total],
  ];
  const set = new Set(sets[pick(rand, 3)]);
  // friends === total − per cannot happen for 3+ friends, but stay safe
  for (let k = 1; set.size < 3; k++) set.add(total + k * per);
  return [...set].sort((a, b) => a - b);
}

export function balloonSentence(t: BalloonTask): string {
  return `${t.per === 2 ? '兩個兩個' : '五個五個'}數：${skipCount(t.per, t.friends).join('、')}。${t.friends} 個朋友，每人 ${t.per} 個，一共 ${balloonTotal(t)} 個氣球。`;
}

// ── 五級提示 ─────────────────────────────────────────────────
/**
 * Five-level hints for sharing. Levels 3–4 depend on where the child is:
 * still dealing (bag has enough for a round) or done dealing.
 */
export function shareHintAt(t: ShareTask, level: number, rounds = 0): string {
  const dealing = canDeal(t, rounds);
  switch (Math.max(1, Math.min(5, level))) {
    case 1:
      return `有 ${t.friends} 個朋友，袋子裡有 ${t.candies} 顆糖果。`;
    case 2:
      return '一次發一圈：每個朋友各一顆。發不完一整圈，就停下來。';
    case 3:
      return dealing ? '一圈一圈發下去，直到袋子裡的糖果不夠每人一顆。' : '看每個朋友的盤子：數一數其中一個盤子就好。';
    case 4:
      if (rounds === 0) return '小青蛙幫你發一圈，剩下的你來。';
      return dealing
        ? `看袋子：還有 ${afterRounds(t, rounds).bag} 顆，夠不夠每個朋友再拿一顆？`
        : '每個盤子裡的糖果一樣多：一個盤子有幾顆，每個朋友就分到幾顆。';
    default:
      return shareSentence(t);
  }
}

/** How many friends the level-3/4 balloon help counts along to (never the last one: that number is the child's). */
export function balloonHelpUpTo(t: BalloonTask, level: number): number {
  if (level >= 4) return t.friends - 1;
  if (level >= 3) return Math.min(2, t.friends - 1);
  return 0;
}

export function balloonHintAt(t: BalloonTask, level: number): string {
  switch (Math.max(1, Math.min(5, level))) {
    case 1:
      return `每個朋友手上有 ${t.per} 個氣球。`;
    case 2:
      return t.per === 2 ? '兩個兩個數：2、4、6……' : '五個五個數：5、10、15……';
    case 3:
      return `前兩個朋友：${skipCount(t.per, 2).join('、')}。接下來呢？`;
    case 4:
      return '朋友下面寫了數到他為止一共幾個；最後一個朋友，你接著數。';
    default:
      return balloonSentence(t);
  }
}
