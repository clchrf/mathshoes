import { describe, expect, it } from 'vitest';
import {
  BILL_LEVELS,
  BILL_PIECE,
  BILL_SKILLS,
  CHANGE_PRICES,
  PAY_PRICES,
  TRICK_WALLETS,
  WALLET_PAIRS,
  answerValue,
  askText,
  billHints,
  billTask,
  boardLabel,
  changeMoney,
  countOptions,
  countSlips,
  countUpPath,
  demoMoney,
  exchangeLine,
  exchanged,
  fewestMoney,
  findingLine,
  foundEquation,
  foundLine,
  givenText,
  isBillTask,
  listMoney,
  lookLine,
  maxSwaps,
  namesNumber,
  otherWay,
  retryLine,
  sideOf,
  trayStatus,
  trayText,
  type BillTask,
  type ChangeTask,
  type Money,
  type PayTask,
} from './bigBills';
import { total } from './coinPurse';
import { toSpeechText } from './speechText';

/** Every task the game can make, over many seeds. */
function allTasks(): Array<{ level: number; slot: number; t: BillTask }> {
  const out: Array<{ level: number; slot: number; t: BillTask }> = [];
  for (let level = 0; level < 4; level++) for (let slot = 0; slot < BILL_PIECE; slot++) for (let seed = 1; seed <= 200; seed++) out.push({ level, slot, t: billTask(level, seed, slot) });
  return out;
}
const TASKS = allTasks();

describe('皮夾 engine (big-bills)', () => {
  it('has four rungs of four tasks, each with its skills (C10 數大錢, C11 大鈔換錢, C12 付大錢和找錢)', () => {
    expect(BILL_LEVELS).toHaveLength(4);
    expect(BILL_PIECE).toBe(4);
    expect(BILL_SKILLS).toEqual([['C10'], ['C11'], ['C12'], ['C12']]);
    const kinds = [['count'], ['trade', 'purses'], ['pay'], ['change']];
    for (const { level, slot, t } of TASKS) {
      expect(kinds[level]).toContain(t.kind);
      if (level === 1) expect(t.kind).toBe(slot < 2 ? 'trade' : 'purses');
      expect(isBillTask(t), JSON.stringify(t)).toBe(true);
    }
  });

  it('keeps every amount within 1000 元, and prices in whole tens', () => {
    for (const { t } of TASKS) {
      if (t.kind === 'count') expect(t.answer).toBeLessThanOrEqual(1000);
      if (t.kind === 'purses') expect(Math.max(total(t.left), total(t.right))).toBeLessThanOrEqual(1000);
      if (t.kind === 'pay' || t.kind === 'change') {
        expect(t.price % 10).toBe(0);
        expect(t.price).toBeLessThanOrEqual(1000);
      }
    }
  });

  it('數大錢: four options, small → large; each wrong one is a slip (how many pieces, 100 as 10, coins as 1) or a hundred off', () => {
    for (const { t } of TASKS.filter((x) => x.t.kind === 'count')) {
      if (t.kind !== 'count') continue;
      expect(t.options).toHaveLength(4);
      expect(t.options).toEqual([...t.options].sort((a, b) => a - b));
      expect(t.options.every((v) => v > 0 && v <= 1000)).toBe(true);
      const s = countSlips(t.money);
      for (const v of t.options.filter((v) => v !== t.answer)) expect([s.items, s.asTen, s.coinsAsOnes, t.answer + 100, t.answer - 100]).toContain(v);
    }
    // 4 bills of 100: 4 (how many bills), 40 (each as 10), 400, and 500
    expect(countOptions([100, 100, 100, 100])).toEqual([4, 40, 400, 500]);
    // 2 bills, a 50 and 3 tens: 6 pieces, 100 (each 100 as 10), 204 (each coin as 1), 280
    expect(countOptions([100, 100, 50, 10, 10, 10])).toEqual([6, 100, 204, 280]);
  });

  it('數大錢: slot 0 is 100 元 bills only, slot 3 has a 500 元 and is mixed up', () => {
    for (let seed = 1; seed < 60; seed++) {
      const a = billTask(0, seed, 0);
      if (a.kind === 'count') expect(a.money.every((k) => k === 100)).toBe(true);
      const d = billTask(0, seed, 3);
      if (d.kind === 'count') {
        expect(d.money).toContain(500);
        expect(d.money.join()).not.toBe([...d.money].sort((x, y) => y - x).join());
      }
    }
  });

  it('a wrong count gets an observation about the number chosen, never the answer', () => {
    const t = { kind: 'count', money: [100, 100, 100, 100], answer: 400, options: [4, 40, 400, 500] } as BillTask;
    expect(retryLine(t, '4')).toBe('你選了 4。4 是皮夾裡有幾張紙鈔。一張紙鈔不是 1 元：要看紙鈔上的數字，一百、兩百……往上數。');
    expect(retryLine(t, '40')).toBe('你選了 40。如果每張一百元都只算 10 元，才是 40 元。紙鈔上寫著 100：一張是一百元。');
    expect(retryLine(t, '500')).toMatch(/再數一次/);
    const u = { kind: 'count', money: [100, 100, 50, 10, 10, 10], answer: 280, options: [6, 100, 204, 280] } as BillTask;
    expect(retryLine(u, '204')).toBe('你選了 204。如果每個錢幣都只算 1 元，才是 204 元。錢幣也要看上面的數字：一個十元是 10 元。');
    for (const { t: x } of TASKS) {
      if (x.kind !== 'count' && x.kind !== 'trade') continue;
      for (const v of x.options.filter((o) => o !== x.answer)) expect(namesNumber([retryLine(x, String(v))], x.answer), `${JSON.stringify(x)} ${v}`).toBe(false);
    }
  });

  it('換錢: a 500 元 is five 100 元, a 1000 元 two 500 元 or ten 100 元, a 100 元 ten 10 元; each wrong option is worth what it says', () => {
    for (const { t } of TASKS) {
      if (t.kind !== 'trade') continue;
      expect(t.answer * t.to).toBe(t.from);
      // what a wrong option is worth is said, and stays within 1000 元
      for (const v of t.options) expect(Math.max(...(retryLine(t, String(v)).match(/\d+/g) ?? ['0']).map(Number))).toBeLessThanOrEqual(1000);
    }
    const t = { kind: 'trade', from: 1000, to: 100, answer: 10, options: [2, 9, 10] } as BillTask;
    expect(retryLine(t, '2')).toBe('你選了 2。兩張五百元是一千元；這裡要換的是一百元。');
    expect(retryLine(t, '9')).toBe('你選了 9。9 張一百元是 900 元，還不到一千元。');
  });

  it('two wallets: 換一換 makes one exchange per press (five 100 元 → one 500 元, two 500 元 → one 1000 元), the money stays', () => {
    for (const [a, b] of [...WALLET_PAIRS, ...TRICK_WALLETS]) {
      const t = { kind: 'purses' as const, left: a, right: b, answer: sideOf(total(a), total(b)) };
      for (let k = 0; k <= maxSwaps(t); k++) {
        const e = exchanged(t, k);
        expect(total(e.left)).toBe(total(a));
        expect(total(e.right)).toBe(total(b));
      }
    }
    for (const [a, b] of TRICK_WALLETS) {
      // more pieces, less money
      const more = a.length > b.length ? a : b;
      const less = more === a ? b : a;
      expect(total(more)).toBeLessThan(total(less));
    }
    const t = { kind: 'purses' as const, left: [1000] as Money[], right: [500, 100, 100, 100, 100, 100] as Money[], answer: 'same' as const };
    expect(maxSwaps(t)).toBe(2);
    expect(exchangeLine(exchanged(t, 1).last)).toBe('右邊：五張一百元換成一張五百元。');
    expect(exchangeLine(exchanged(t, 2).last)).toBe('右邊：兩張五百元換成一張一千元。');
    expect(exchanged(t, 2).right).toEqual([1000]);
  });

  it('付錢: any money with the right total is right; hint 4 lays a part, never all; another way is offered', () => {
    for (const prices of PAY_PRICES) for (const p of prices) expect(p % 10 === 0 && p >= 110 && p <= 1000).toBe(true);
    for (const { t } of TASKS) {
      if (t.kind !== 'pay') continue;
      const demo = demoMoney(t);
      expect(total(demo)).toBeGreaterThan(0);
      expect(total(demo)).toBeLessThan(t.price);
      expect(trayStatus(t, fewestMoney(t.price))).toBe('exact');
      expect(trayStatus(t, Array.from({ length: t.price / 10 }, () => 10))).toBe('exact');
      const other = otherWay(t.price, fewestMoney(t.price));
      expect(total(other)).toBe(t.price);
      expect(other.join()).not.toBe(fewestMoney(t.price).join());
    }
    const t: PayTask = { kind: 'pay', item: 'bag', price: 380 };
    expect(demoMoney(t)).toEqual([100, 100, 100]);
    expect(trayStatus(t, [100, 100, 100, 50])).toBe('short');
    expect(trayStatus(t, [500])).toBe('over');
    expect(trayText(t, 'short')).not.toMatch(/\d/);
    expect(foundLine(t, [100, 100, 100, 50, 10, 10, 10])).toBe('100、200、300、350、360、370、380：剛好 380 元。也可以這樣付：兩張一百元、三個五十元和三個十元。');
    expect(foundLine(t, [100, 100, 100, 10, 10, 10, 10, 10, 10, 10, 10])).toMatch(/也可以這樣付：三張一百元、一個五十元和三個十元。$/);
  });

  it('找錢: count up to the next hundred, then hundreds (and a 500); the change adds up', () => {
    expect(countUpPath(380, 1000)).toEqual([380, 400, 500, 1000]);
    expect(countUpPath(700, 1000)).toEqual([700, 1000]);
    expect(countUpPath(120, 500)).toEqual([120, 200, 500]);
    const t: ChangeTask = { kind: 'change', item: 'bag', price: 380, paid: 1000, answer: 620 };
    expect(changeMoney(t)).toEqual([10, 10, 100, 500]);
    expect(demoMoney(t)).toEqual([10, 10]);
    for (const [, prices] of CHANGE_PRICES) expect(prices.length).toBeGreaterThan(2);
    // 250 from 500: the price would be the change; 200 from 500: hint 4 (200、300) would say it
    expect(CHANGE_PRICES[0][1]).not.toContain(200);
    expect(CHANGE_PRICES[2][1]).not.toContain(250);
    expect(CHANGE_PRICES[1][1]).not.toContain(500);
    for (const { t: c } of TASKS) {
      if (c.kind !== 'change') continue;
      expect(total(changeMoney(c))).toBe(c.answer);
      expect(total(demoMoney(c))).toBeLessThan(c.answer);
      expect(foundEquation(c)).toBe(`${c.price}＋${c.answer}＝${c.paid}`);
    }
  });

  it('nothing before the answer names it: the picture, the given line, the question and hints 1–4', () => {
    for (const { t } of TASKS) {
      const hints = billHints(t);
      expect(hints).toHaveLength(5);
      const before = [askText(t), givenText(t) ?? '', lookLine(t), boardLabel(t), ...hints.slice(0, 4)];
      if (t.kind === 'pay' || t.kind === 'change') before.push(boardLabel(t, { tray: demoMoney(t) }));
      if (t.kind === 'purses') {
        for (let k = 0; k <= maxSwaps(t); k++) before.push(boardLabel(t, { swaps: k }), exchangeLine(exchanged(t, k).last));
        expect(before.some((p) => /一樣多|比較多|比較少/.test(p.replace('哪一邊的錢比較多', '').replace('紙鈔比較多，錢不一定比較多', ''))), JSON.stringify(t)).toBe(false);
      } else if (t.kind !== 'pay') expect(namesNumber(before, Number(answerValue(t))), `${JSON.stringify(t)}: ${before.join(' | ')}`).toBe(false);
      // hint 5 explains it all
      if (t.kind !== 'purses') expect(namesNumber([hints[4]], Number(answerValue(t)))).toBe(true);
    }
  });

  it('the picture names money by kind with 張 for bills and 個 for coins, never a total', () => {
    expect(listMoney([500, 100, 100, 50, 10, 1])).toBe('一張五百元、兩張一百元、一個五十元、一個十元和一個一元');
    expect(boardLabel({ kind: 'count', money: [100, 100, 10], answer: 210, options: [3, 30, 202, 210] })).toBe('皮夾裡有兩張一百元和一個十元。');
  });

  it('the found lines and equations say the math; counting groups each kind (500＋300＋30＋3)', () => {
    const t = { kind: 'count', money: [10, 500, 100, 1, 100, 10, 100, 1, 10, 1], answer: 833, options: [10, 113, 806, 833] } as BillTask;
    expect(foundEquation(t)).toBe('500＋300＋30＋3＝833');
    expect(foundLine(t)).toBe('500、600、700、800、810、820、830、831、832、833：皮夾裡一共有 833 元。');
    expect(foundEquation({ kind: 'count', money: [100, 100, 100], answer: 300, options: [3, 30, 300, 400] })).toBe('100＋100＋100＝300');
    expect(foundEquation({ kind: 'trade', from: 500, to: 100, answer: 5, options: [4, 5, 6] })).toBe('100＋100＋100＋100＋100＝500');
  });

  it('a piece ends with a finding: math, not praise', () => {
    for (let level = 0; level < 4; level++) {
      expect(findingLine(level)).not.toMatch(/^剛剛你發現了|你好棒|答對/);
      expect(findingLine(level).length).toBeGreaterThan(8);
    }
  });

  it('speech reads money the Taiwan way: 兩百元, 五百元, 一千元, 兩張一百元', () => {
    expect(toSpeechText('100、200、300：皮夾裡一共有 300 元。')).toBe('一百、兩百、三百：皮夾裡一共有 三百 元。');
    expect(toSpeechText('客人買書包，250 元，給你一張五百元。')).toBe('客人買書包，兩百五十 元，給你一張五百元。');
    expect(toSpeechText('2 張 500 元是 1000 元')).toBe('兩張 五百 元是 一千 元');
  });

  it('a saved task of another shape is not shown', () => {
    expect(isBillTask(undefined)).toBe(false);
    expect(isBillTask({ kind: 'count', money: [100, 3], answer: 103, options: [2, 13, 103, 203] })).toBe(false);
    expect(isBillTask({ kind: 'count', money: [100, 100], answer: 300, options: [2, 20, 200, 300] })).toBe(false);
    expect(isBillTask({ kind: 'pay', item: 'bag', price: 1010 })).toBe(false);
    expect(isBillTask({ kind: 'pay', item: 'bag', price: 385 })).toBe(false);
    expect(isBillTask({ kind: 'change', item: 'bag', price: 300, paid: 500, answer: 300 })).toBe(false);
    expect(isBillTask({ kind: 'trade', from: 500, to: 10, answer: 50, options: [49, 50, 51] })).toBe(false);
  });
});
