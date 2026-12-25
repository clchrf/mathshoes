import { describe, expect, it } from 'vitest';
import {
  CHANGE_PRICES,
  PAY_PRICES,
  PURSE_LEVELS,
  PURSE_PAIRS,
  PURSE_PIECE,
  PURSE_SKILLS,
  TRICK_PAIRS,
  answerValue,
  askText,
  boardLabel,
  changeCoins,
  countUpPath,
  demoCoins,
  exchangeLine,
  exchangeOnce,
  exchanged,
  fewestCoins,
  findingLine,
  foundEquation,
  foundLine,
  givenText,
  isPurseTask,
  listCoins,
  lookLine,
  maxSwaps,
  otherWay,
  purseHints,
  purseTask,
  retryLine,
  runningTotals,
  sideOf,
  taskKey,
  total,
  trayStatus,
  trayText,
  type ChangeTask,
  type CoinKind,
  type CountTask,
  type PayTask,
  type PurseTask,
  type PursesTask,
} from './coinPurse';
import { toSpeechText } from './speechText';

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 13);

/** Every task the game can give: rung × slot × many seeds. */
function everyTask(): Array<{ level: number; slot: number; t: PurseTask }> {
  const out: Array<{ level: number; slot: number; t: PurseTask }> = [];
  for (let level = 0; level < PURSE_LEVELS.length; level++) for (let slot = 0; slot < PURSE_PIECE; slot++) for (const seed of SEEDS) out.push({ level, slot, t: purseTask(level, seed, slot) });
  return out;
}
const ALL = everyTask();

/** Does `text` name the number `n` (as digits, not inside a longer number)? */
const names = (text: string, n: number) => new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text);
/** Words that say which purse has more (or that they are the same). */
const RELATION = /一樣多|比較多|比較少/;

/** Everything said or shown before a confirm: the picture's name, the question, hints 1–4, the tray's status. */
function beforeConfirm(t: PurseTask, tray: CoinKind[] = []): string[] {
  const out = [givenText(t) ?? '', lookLine(t), boardLabel(t, { tray }), ...purseHints(t).slice(0, 4)];
  if (t.kind === 'pay' || t.kind === 'change') out.push(trayText(t, trayStatus(t, tray)));
  if (t.kind === 'purses') for (let k = 0; k <= maxSwaps(t); k++) out.push(boardLabel(t, { swaps: k }), exchangeLine(exchanged(t, k).last));
  return out;
}

describe('coin purse: rungs and pieces', () => {
  it('has four rungs of four tasks, each with its skills (C7 數錢, C8 換錢, C9 付錢和找錢)', () => {
    expect(PURSE_LEVELS).toHaveLength(4);
    expect(PURSE_PIECE).toBe(4);
    expect(PURSE_SKILLS).toEqual([['C7'], ['C8'], ['C9'], ['C9']]);
  });

  it('gives the kinds of each rung, the same task for the same seed, and never the previous task again', () => {
    const kinds = [['count'], ['trade', 'trade', 'purses', 'purses'], ['pay'], ['change']];
    for (const { level, slot, t } of ALL) {
      expect(isPurseTask(t), `${level}/${slot}`).toBe(true);
      const want = kinds[level];
      expect(t.kind).toBe(want.length === 1 ? want[0] : want[slot]);
    }
    expect(purseTask(2, 5, 1)).toEqual(purseTask(2, 5, 1));
    for (const { level, slot, t } of ALL.slice(0, 2000)) expect(taskKey(purseTask(level, 77, slot, t))).not.toBe(taskKey(t));
  });

  it('a finding for every rung, never starting with 剛剛你發現了', () => {
    for (let level = 0; level < 4; level++) {
      expect(findingLine(level).length).toBeGreaterThan(8);
      expect(findingLine(level)).not.toMatch(/^剛剛你發現了/);
    }
  });

  it('checks saved tasks', () => {
    expect(isPurseTask({ kind: 'count', coins: [5, 1, 1], answer: 8, options: [3, 7, 8] })).toBe(false);
    expect(isPurseTask({ kind: 'count', coins: [5, 1, 1], answer: 7, options: [3, 7, 8] })).toBe(true);
    expect(isPurseTask({ kind: 'count', coins: [5, 2], answer: 7, options: [2, 7, 8] })).toBe(false);
    expect(isPurseTask({ kind: 'purses', left: [10], right: [5, 5], answer: 'left' })).toBe(false);
    expect(isPurseTask({ kind: 'change', item: 'pencil', price: 35, paid: 50, answer: 15 })).toBe(true);
    expect(isPurseTask({ kind: 'change', item: 'pencil', price: 35, paid: 20, answer: -15 })).toBe(false);
    expect(isPurseTask({ kind: 'pay', item: 'car', price: 35 })).toBe(false);
  });
});

describe('coin purse: 數錢 (rung 0)', () => {
  it('within 20 元 with 1, 5 and 10; a five first, then a ten, then both; the last purse mixed up', () => {
    for (const { level, slot, t } of ALL) {
      if (t.kind !== 'count') continue;
      expect(level).toBe(0);
      expect(t.answer).toBe(total(t.coins));
      expect(t.answer).toBeLessThanOrEqual(20);
      expect(t.coins.every((c) => c === 1 || c === 5 || c === 10)).toBe(true);
      if (slot === 0) expect(t.coins.filter((c) => c === 5)).toHaveLength(1);
      if (slot === 1) expect(t.coins[0]).toBe(10);
    }
  });

  it('options: small → large, with the answer and the number of coins (counting coins, not value)', () => {
    for (const { t } of ALL) {
      if (t.kind !== 'count') continue;
      expect([...t.options].sort((a, b) => a - b)).toEqual(t.options);
      expect(new Set(t.options).size).toBe(3);
      expect(t.options).toContain(t.answer);
      expect(t.options).toContain(t.coins.length);
    }
  });

  it('a confirmed number of coins gets a kind, specific observation; nothing guesses', () => {
    const t: CountTask = { kind: 'count', coins: [10, 5, 1, 1], answer: 17, options: [4, 17, 18] };
    expect(retryLine(t, '4')).toBe('錢包裡有 4 個錢幣。再看看每個錢幣上的數字。');
    expect(retryLine(t, '18')).not.toMatch(/個錢幣。/);
    for (const r of [retryLine(t, '4'), retryLine(t, '18')]) expect(names(r, 17)).toBe(false);
    expect(foundLine(t)).toBe('10、15、16、17：錢包裡一共有 17 元。');
    expect(foundEquation(t)).toBe('10＋5＋1＋1＝17');
  });
});

describe('coin purse: 換錢 (rung 1)', () => {
  it('trades: one 5 元 is five 1 元, one 10 元 is two 5 元 or ten 1 元', () => {
    for (const { t } of ALL) if (t.kind === 'trade') expect(t.answer * t.to).toBe(t.from);
    const t = purseTask(1, 3, 0);
    if (t.kind !== 'trade') throw new Error('slot 0 trades');
    expect(t.options).toEqual([t.answer - 1, t.answer, t.answer + 1]);
  });

  it('purses: the answer follows the money; slot 3 always has more coins on the side with less money', () => {
    for (const { slot, t } of ALL) {
      if (t.kind !== 'purses') continue;
      expect(t.answer).toBe(sideOf(total(t.left), total(t.right)));
      if (slot === 3) {
        const more = sideOf(t.left.length, t.right.length);
        expect(more).not.toBe('same');
        expect(more).not.toBe(t.answer);
      }
    }
    for (const [a, b] of TRICK_PAIRS) expect(sideOf(a.length, b.length)).not.toBe(sideOf(total(a), total(b)));
    expect(PURSE_PAIRS.length).toBeGreaterThan(3);
  });

  it('換一換: one exchange per press, left purse first, the money never changes', () => {
    expect(exchangeOnce([1, 1, 1, 1, 1, 1])).toEqual({ coins: [5, 1], from: 1, n: 5, to: 5 });
    expect(exchangeOnce([5, 5, 1])).toEqual({ coins: [10, 1], from: 5, n: 2, to: 10 });
    expect(exchangeOnce([10, 1, 1])).toBeNull();
    const t: PursesTask = { kind: 'purses', left: [1, 1, 1, 1, 1, 1], right: [5, 5], answer: 'right' };
    expect(maxSwaps(t)).toBe(2);
    const one = exchanged(t, 1);
    expect(one.left).toEqual([5, 1]);
    expect(exchangeLine(one.last)).toBe('左邊：五個一元換成一個五元。');
    const two = exchanged(t, 2);
    expect(two.right).toEqual([10]);
    expect(exchangeLine(two.last)).toBe('右邊：兩個五元換成一個十元。');
    expect(two.more).toBe(false);
    for (const { t: p } of ALL)
      if (p.kind === 'purses')
        for (let k = 0; k <= maxSwaps(p); k++) {
          const e = exchanged(p, k);
          expect(total(e.left)).toBe(total(p.left));
          expect(total(e.right)).toBe(total(p.right));
        }
  });

  it('a wrong side with more coins gets that observation', () => {
    const t: PursesTask = { kind: 'purses', left: [10], right: [1, 1, 1, 1, 1, 1], answer: 'left' };
    expect(retryLine(t, 'right')).toContain('右邊的錢幣個數比較多');
    expect(foundLine(t)).toBe('左邊 10 元，右邊 6 元：左邊的錢比較多。錢幣比較多，錢不一定比較多。');
  });
});

describe('coin purse: 付錢 and 找錢 (rungs 2, 3)', () => {
  it('pay: prices under 100, never a whole ten; any coins with the right total are right', () => {
    for (const list of PAY_PRICES) for (const p of list) expect(p % 10 !== 0 && p > 0 && p < 100).toBe(true);
    const t: PayTask = { kind: 'pay', item: 'pencil', price: 27 };
    expect(trayStatus(t, [])).toBe('empty');
    expect(trayStatus(t, [10, 10, 5])).toBe('short');
    expect(trayStatus(t, [10, 10, 5, 1, 1])).toBe('exact');
    expect(trayStatus(t, [5, 5, 5, 5, 5, 1, 1])).toBe('exact');
    expect(trayStatus(t, [1, 1, 5, 10, 10])).toBe('exact');
    expect(trayStatus(t, [50])).toBe('over');
  });

  it('pay: hint 4 lays only the big coins; the rest is the child’s', () => {
    for (const { t } of ALL) {
      if (t.kind !== 'pay') continue;
      const demo = demoCoins(t);
      expect(demo.length).toBeGreaterThan(0);
      expect(total(demo)).toBeLessThan(t.price);
    }
    expect(demoCoins({ kind: 'pay', item: 'pencil', price: 27 })).toEqual([10, 10]);
    expect(demoCoins({ kind: 'pay', item: 'puzzle', price: 63 })).toEqual([50, 10]);
    expect(demoCoins({ kind: 'pay', item: 'sticker', price: 8 })).toEqual([5]);
  });

  it('pay: the found line counts the child’s own coins and shows another way to pay', () => {
    expect(foundLine({ kind: 'pay', item: 'pencil', price: 27 }, [1, 10, 5, 10, 1])).toBe('10、20、25、26、27：剛好 27 元。也可以這樣付：一個十元、三個五元和兩個一元。');
    for (const price of [7, 16, 27, 63, 99]) {
      const fewest = fewestCoins(price);
      expect(total(fewest)).toBe(price);
      const other = otherWay(price, fewest);
      expect(total(other)).toBe(price);
      expect(other.join()).not.toBe(fewest.join());
    }
  });

  it('change: paid 50 or 100, the change is paid − price, and the count-up path ends at what was paid', () => {
    for (const [paid, prices] of CHANGE_PRICES) for (const p of prices) expect(p * 2).not.toBe(paid);
    expect(countUpPath(35, 50)).toEqual([35, 40, 50]);
    expect(countUpPath(37, 50)).toEqual([37, 40, 50]);
    expect(countUpPath(33, 50)).toEqual([33, 35, 40, 50]);
    expect(countUpPath(30, 50)).toEqual([30, 50]);
    expect(countUpPath(45, 100)).toEqual([45, 50, 100]);
    for (const { t } of ALL) {
      if (t.kind !== 'change') continue;
      expect(t.answer).toBe(t.paid - t.price);
      expect(total(changeCoins(t))).toBe(t.answer);
      const demo = demoCoins(t);
      expect(total(demo)).toBeGreaterThan(0);
      expect(total(demo)).toBeLessThan(t.answer);
    }
    const t: ChangeTask = { kind: 'change', item: 'pencil', price: 35, paid: 50, answer: 15 };
    expect(foundLine(t, [10, 5])).toBe('從 35 往上數：40、50。找回 15 元。');
    expect(foundEquation(t)).toBe('35＋15＝50');
    expect(trayStatus(t, [10, 5])).toBe('exact');
    expect(trayStatus(t, [5, 5, 5])).toBe('exact');
    expect(trayStatus(t, [10])).toBe('short');
  });
});

describe('coin purse: nothing names the answer before a confirm', () => {
  it('hints 1–4, the picture’s name, the question and the status never hold the total, the change or the side', () => {
    for (const { level, slot, t } of ALL) {
      const where = `${level}/${slot} ${taskKey(t)}`;
      if (t.kind === 'count' || t.kind === 'trade' || t.kind === 'change') {
        const trays: CoinKind[][] = t.kind === 'change' ? [[], demoCoins(t), [1]] : [[]];
        for (const tray of trays) for (const line of beforeConfirm(t, tray)) expect(names(line, t.answer), `${where}: ${line}`).toBe(false);
        if (t.kind !== 'change') for (const v of t.options) if (v !== t.answer) expect(names(retryLine(t, String(v)), t.answer), where).toBe(false);
        if (t.kind === 'change') for (const tray of [[10], [50, 10]] as CoinKind[][]) expect(names(retryLine(t, '', tray), t.answer), where).toBe(false);
        // hint 5 and the found line do say it
        expect(names(purseHints(t)[4], t.answer), where).toBe(true);
      }
      if (t.kind === 'purses') {
        // (the question itself asks 哪一邊的錢比較多)
        for (const line of beforeConfirm(t)) expect(RELATION.test(line.replace('哪一邊的錢比較多', '')), `${where}: ${line}`).toBe(false);
        // (a wrong pick is named back in 「」, and more coins is an observation, not the answer)
        for (const v of ['left', 'same', 'right']) if (v !== t.answer) expect(RELATION.test(retryLine(t, v).replace(/「[^」]*」/, '').replace('錢幣個數比較多', '')), where).toBe(false);
      }
      if (t.kind === 'pay') {
        // the tray is listed by kind, never summed: the only number is the price
        for (const tray of [[10, 5], [50, 1, 1], [1, 1, 1]] as CoinKind[][]) {
          const label = boardLabel(t, { tray });
          expect(label.match(/\d+/g)?.map(Number)).toEqual([t.price]);
          expect(trayText(t, trayStatus(t, tray))).not.toMatch(/\d/);
        }
      }
    }
  });

  it('coins are listed by kind, big → small, never summed', () => {
    expect(listCoins([1, 5, 1, 10, 1])).toBe('一個十元、一個五元和三個一元');
    expect(listCoins([5, 5])).toBe('兩個五元');
    expect(boardLabel({ kind: 'count', coins: [1, 5, 1, 10], answer: 17, options: [4, 17, 18] })).toBe('錢包裡有一個十元、一個五元和兩個一元。');
    expect(runningTotals([10, 5, 1, 1])).toEqual([10, 15, 16, 17]);
    expect(runningTotals([5, 10], 35)).toEqual([40, 50]);
  });

  it('answerValue: the option to pick, or the amount to lay', () => {
    expect(answerValue({ kind: 'purses', left: [10], right: [5, 5], answer: 'same' })).toBe('same');
    expect(answerValue({ kind: 'pay', item: 'pencil', price: 27 })).toBe('27');
  });
});

describe('coin purse: the speech reads money right', () => {
  // spaces stay in the speech text (the voice does not read them)
  const said = (s: string) => toSpeechText(s).replace(/\s+/g, '');
  it('2 元 → 兩元, 50 元 → 五十元, 15 元 → 十五元, 100 元 → 一百元', () => {
    expect(said('2 元')).toBe('兩元');
    expect(said('50 元')).toBe('五十元');
    expect(said('15 元')).toBe('十五元');
    expect(said('一共 2 元')).toBe('一共兩元');
    expect(said('找回 15 元。')).toBe('找回十五元。');
    expect(said('剛好 12 元')).toBe('剛好十二元');
    expect(said('2 個五元是 10 元')).toBe('兩個五元是十元');
    expect(said('35＋15＝50')).toBe('三十五加十五等於五十');
    expect(said('10、15、16、17：錢包裡一共有 17 元。')).toBe('十、十五、十六、十七：錢包裡一共有十七元。');
    expect(said('客人給你一張一百元。100 元')).toBe('客人給你一張一百元。一百元');
  });

  it('every line with a price or a total reads without a bare digit left over', () => {
    for (const { t } of ALL.filter((_, i) => i % 7 === 0)) for (const line of [askText(t), lookLine(t), ...purseHints(t), foundLine(t, t.kind === 'pay' ? fewestCoins(t.price) : t.kind === 'change' ? changeCoins(t) : [])]) expect(toSpeechText(line)).not.toMatch(/\d/);
  });
});
