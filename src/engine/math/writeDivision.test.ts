import { describe, expect, it } from 'vitest';
import { toSpeechText } from './speechText';
import {
  DIV_KIND_RUNG,
  DIV_LEVELS,
  DIV_PIECE,
  DIV_SKILLS,
  DIV_SLOTS,
  REM_NOTE,
  answerValue,
  askText,
  beforeTexts,
  bedRows,
  divChoices,
  divHints,
  divTask,
  equations,
  findingLine,
  fitsRung,
  foundLine,
  isDivTask,
  lookLine,
  quotientOf,
  remPairs,
  remainderOf,
  retryLine,
  revealsAnswer,
  safeTask,
  statusLine,
  storyTexts,
  taskKey,
  wrongBoard,
  type DivTask,
} from './writeDivision';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
/** Every task the game can make, by rung and slot. */
function all(): Array<{ level: number; slot: number; t: DivTask }> {
  const out: Array<{ level: number; slot: number; t: DivTask }> = [];
  for (let level = 0; level < 4; level++) for (let slot = 0; slot < DIV_PIECE; slot++) for (const seed of SEEDS) out.push({ level, slot, t: divTask(level, seed, slot) });
  return out;
}
const TASKS = all();
const spoken = (s: string) => toSpeechText(s).replace(/\s+/g, '');
const share = (d: number, total: number): DivTask => ({ kind: 'share', thing: 'strawberry', d, total, options: ['3', '5', '6', '7'] });
const rem = (d: number, total: number): DivTask => ({ kind: 'rem', thing: 'strawberry', d, total, options: remPairs(d, Math.floor(total / d), total % d).map(([a, b]) => `${a}…${b}`) });

describe('寫成除法: the ladder', () => {
  it('has four rungs of four tasks, one skill each (I13–I16), in the planned kinds', () => {
    expect(DIV_LEVELS).toHaveLength(4);
    expect(DIV_PIECE).toBe(4);
    expect(DIV_SKILLS).toEqual([['I13'], ['I14'], ['I15'], ['I16']]);
    expect(DIV_SLOTS).toEqual([
      ['share', 'share', 'share', 'share'],
      ['pack', 'pack', 'story', 'pack'],
      ['think', 'times', 'mul', 'bags'],
      ['rem', 'rem', 'rem', 'rem'],
    ]);
    for (const { level, slot, t } of TASKS) {
      expect(t.kind, `${level}/${slot}`).toBe(DIV_SLOTS[level][slot]);
      expect(fitsRung(t, level)).toBe(true);
      expect(isDivTask(t), JSON.stringify(t)).toBe(true);
    }
  });

  it('keeps the curriculum ranges: d 2–5 and T ≤ 30 exact on rungs 0–1; 十十乘法 on rung 2; T ≤ 50 with a remainder on rung 3', () => {
    for (const { level, t } of TASKS) {
      const q = quotientOf(t);
      const r = remainderOf(t);
      expect(q).toBeGreaterThanOrEqual(3);
      expect(q).toBeLessThanOrEqual(9);
      if (level <= 1) {
        expect(t.d).toBeGreaterThanOrEqual(2);
        expect(t.d).toBeLessThanOrEqual(5);
        expect(t.total).toBeLessThanOrEqual(30);
        expect(r).toBe(0);
      } else if (level === 2) {
        expect(t.d).toBeGreaterThanOrEqual(2);
        expect(t.d).toBeLessThanOrEqual(9);
        expect(r).toBe(0);
      } else {
        expect(t.total).toBeLessThanOrEqual(50);
        expect(r).toBeGreaterThanOrEqual(1);
        // the remainder is always smaller than the divisor
        expect(r).toBeLessThan(t.d);
      }
    }
  });

  it('varies the tasks, and a new task is never the one just done', () => {
    for (let level = 0; level < 4; level++)
      for (let slot = 0; slot < DIV_PIECE; slot++) {
        const keys = new Set(SEEDS.map((seed) => taskKey(divTask(level, seed, slot))));
        expect(keys.size, `${level}/${slot}`).toBeGreaterThanOrEqual(level <= 1 ? 10 : 20);
        for (const seed of SEEDS.slice(0, 60)) {
          const prev = divTask(level, seed, slot);
          expect(taskKey(divTask(level, seed + 1, slot, prev))).not.toBe(taskKey(prev));
        }
      }
    // the brief's examples come up
    const seen = new Set(TASKS.map(({ t }) => `${t.kind}:${t.total}÷${t.d}`));
    for (const k of ['share:18÷3', 'pack:18÷3', 'think:24÷6', 'times:15÷3', 'rem:17÷5']) expect(seen.has(k), k).toBe(true);
  });
});

describe('寫成除法: the options', () => {
  it('numbers small → large, four of them, the answer among them; the misconceptions are there', () => {
    for (const { t } of TASKS) {
      const values = t.options;
      expect(values).toContain(answerValue(t));
      if (t.kind === 'story') {
        expect(values).toHaveLength(2);
        continue;
      }
      expect(values).toHaveLength(4);
      const q = quotientOf(t);
      if (t.kind === 'rem') {
        const pairs = values.map((v) => v.split('…').map(Number));
        // by quotient, then remainder
        expect(pairs.map(([a, b]) => a * 100 + b)).toEqual(pairs.map(([a, b]) => a * 100 + b).sort((x, y) => x - y));
        const r = remainderOf(t);
        // one bag too few (what is left is more than a bag) and one bag too many
        expect(values).toContain(`${q - 1}…${r + t.d}`);
        expect(values).toContain(`${q + 1}…${t.d - r}`);
        continue;
      }
      const n = values.map(Number);
      expect(n).toEqual([...n].sort((a, b) => a - b));
      expect(new Set(n).size).toBe(4);
      if (t.kind === 'share' || t.kind === 'pack' || t.kind === 'think' || t.kind === 'bags') expect(n, 'the divisor').toContain(t.d);
      if (t.kind === 'times') expect(n, '3 再多 12 是 15').toContain(t.total - t.d);
      if (t.kind === 'mul') expect(n, 'the sum').toContain(t.d + q);
    }
  });

  it('17 ÷ 5: 2 … 7, 3 … 2, 3 … 3, 4 … 3 (read 三餘二)', () => {
    const t = rem(5, 17);
    expect(answerValue(t)).toBe('3…2');
    expect(divChoices(t)).toEqual([
      { value: '2…7', label: '2 … 7', speak: '2 餘 7' },
      { value: '3…2', label: '3 … 2', speak: '3 餘 2' },
      { value: '3…3', label: '3 … 3', speak: '3 餘 3' },
      { value: '4…3', label: '4 … 3', speak: '4 餘 3' },
    ]);
    expect(spoken('3 餘 2')).toBe('三餘二');
    // d = 2 has no other remainder: two bags too few instead
    expect(remPairs(2, 5, 1)).toEqual([
      [3, 5],
      [4, 3],
      [5, 1],
      [6, 1],
    ]);
  });

  it('a story task: the story that fits, and one with the numbers swapped or a multiplication', () => {
    const swap: DivTask = { kind: 'story', thing: 'strawberry', d: 4, total: 12, options: ['12÷4', '12÷3'], wrong: 'swap' };
    expect(storyTexts(swap)).toEqual({ right: '12 顆草莓，每袋裝 4 顆，可以裝幾袋？', wrong: '12 顆草莓，每袋裝 3 顆，可以裝幾袋？', wrongEquation: '12 ÷ 3 = 4' });
    expect(answerValue(swap)).toBe('12÷4');
    expect(divChoices(swap).map((o) => o.label)).toEqual(['12 顆草莓，每袋裝 4 顆，可以裝幾袋？', '12 顆草莓，每袋裝 3 顆，可以裝幾袋？']);
    const mul: DivTask = { ...swap, options: ['4×3', '12÷4'], wrong: 'mul' };
    expect(storyTexts(mul).wrong).toBe('每袋裝 4 顆草莓，裝了 3 袋，一共幾顆？');
    expect(retryLine(mul, '4×3')).toBe('你選的故事，寫成算式是 4 × 3 = 12，不是 12 ÷ 4 = 3。');
    // the right story is left on some tasks and right on others
    const stories = TASKS.filter(({ t }) => t.kind === 'story').map(({ t }) => t);
    expect(new Set(stories.map((t) => t.options.indexOf(answerValue(t))))).toEqual(new Set([0, 1]));
    expect(new Set(stories.map((t) => t.wrong))).toEqual(new Set(['swap', 'mul']));
  });
});

describe('寫成除法: what the stage shows after a wrong 確定', () => {
  it('rem 17 ÷ 5: 2 … 7 shows 2 bags and 7 left (還能再裝一袋嗎？); 4 … 3 shows the last bag short', () => {
    const t = rem(5, 17);
    expect(wrongBoard(t, '2…7')).toEqual({ steps: 2, over: false });
    expect(statusLine(t, 2, 'shown')).toBe('籃子裡還有，還能再裝一袋嗎？');
    expect(retryLine(t, '2…7')).toBe('你選了 2 … 7。裝 2 袋，籃子裡還有 7 顆。7 顆比 5 顆多，還能再裝一袋嗎？');
    expect(wrongBoard(t, '4…3')).toEqual({ steps: 3, over: true });
    expect(statusLine(t, 3, 'shown', true)).toBe('最後一袋裝不滿。');
    expect(retryLine(t, '4…3')).toBe('你選了 4 … 3。4 袋、每袋 5 顆要 20 顆，可是只有 17 顆：第 4 袋裝不滿。');
    expect(wrongBoard(t, '3…3')).toEqual({ steps: 3, over: false });
    expect(retryLine(t, '3…3')).toBe('你選了 3 … 3。裝 3 袋用掉 15 顆，數一數籃子裡還有幾顆。');
  });

  it('share and pack: fewer rounds or bags are shown; too many bags shows the last one short; the frogs or the bag size picked shows nothing', () => {
    const s = share(3, 18);
    expect(wrongBoard(s, '5')).toEqual({ steps: 5, over: false });
    expect(statusLine(s, 5, 'shown')).toBe('籃子裡還有，還可以再發一圈。');
    expect(wrongBoard(s, '7')).toBeNull();
    expect(wrongBoard(s, '3')).toBeNull();
    expect(retryLine(s, '3')).toBe('你選了 3 顆。3 是有幾隻青蛙；18 ÷ 3 要找的是每一隻青蛙分到幾顆。');
    expect(retryLine(s, '7')).toBe('你選了 7 顆。每隻 7 顆的話，3 隻青蛙要 21 顆，可是只有 18 顆。');
    const p: DivTask = { kind: 'pack', thing: 'strawberry', d: 3, total: 18, options: ['3', '5', '6', '7'] };
    expect(wrongBoard(p, '7')).toEqual({ steps: 6, over: true });
    // an even task's extra bag is empty
    expect(statusLine(p, 6, 'shown', true)).toBe('最後一袋是空的。');
    expect(retryLine(p, '7')).toBe('你選了 7 袋。7 袋、每袋 3 顆要 21 顆，可是只有 18 顆：第 7 袋裝不滿。');
    expect(retryLine(p, '5')).toBe('你選了 5 袋。裝 5 袋只用掉 15 顆，籃子裡還有。還能再裝一袋嗎？');
    // rung 2 has no board
    expect(wrongBoard({ kind: 'think', thing: 'strawberry', d: 6, total: 24, options: ['3', '4', '5', '6'] }, '5')).toBeNull();
  });
});

describe('寫成除法: nothing names the answer before it is found', () => {
  it('every task: the question, the picture, the status lines, hints 1–4 and the retry lines', () => {
    for (const { level, slot, t } of TASKS) {
      expect(safeTask(t), `${level}/${slot} ${taskKey(t)}`).toBe(true);
      for (const s of beforeTexts(t)) expect(revealsAnswer(t, s), `${taskKey(t)}: ${s}`).toBe(false);
      // hint 5 and the found line do
      if (t.kind !== 'story') {
        expect(revealsAnswer(t, divHints(t)[4]), taskKey(t)).toBe(true);
        expect(revealsAnswer(t, foundLine(t)), taskKey(t)).toBe(true);
      }
    }
  });

  it('story hints 1–4 never quote the story that fits', () => {
    for (const { t } of TASKS.filter(({ t }) => t.kind === 'story')) {
      const right = storyTexts(t).right;
      for (const h of divHints(t).slice(0, 4)) expect(h).not.toContain(right);
      expect(divHints(t)[4]).toContain(right);
    }
  });

  it('a mul task shows no equation before it is found (deciding is part of it); think and times show both, with blanks', () => {
    const mul = TASKS.find(({ t }) => t.kind === 'mul')!.t;
    expect(equations(mul, false)).toEqual([]);
    expect(equations(mul, true).map((e) => e.speak)).toEqual([`${mul.d} × ${quotientOf(mul)} = ${mul.total}`]);
    const think: DivTask = { kind: 'think', thing: 'strawberry', d: 6, total: 24, options: ['3', '4', '5', '6'] };
    expect(equations(think, false).map((e) => e.speak)).toEqual(['24 ÷ 6 = 幾？', '6 × 幾 = 24？']);
    expect(equations(think, true).map((e) => e.speak)).toEqual(['24 ÷ 6 = 4', '6 × 4 = 24']);
    expect(bedRows(think)).toEqual({ per: 6, rows: 4, totals: [6, 12, 18, 24] });
    expect(bedRows({ ...mul })!.totals.at(-1)).toBe('?');
  });
});

describe('寫成除法: words and speech', () => {
  it('hints have five levels; the first four never say the answer for the brief examples', () => {
    const s = share(3, 18);
    expect(divHints(s)).toEqual([
      '先看看：18 顆草莓，平分給 3 隻青蛙，每隻都要一樣多。寫成除法是 18 ÷ 3。',
      '按「發一圈」，每隻青蛙各拿一顆，發到不能再發。也可以想乘法：幾 × 3 = 18？',
      '我把籃子裡的草莓 3 顆 3 顆圈起來：一個圈是發一圈要用的。',
      '發 1 圈用掉 3 顆，籃子裡還有 15 顆；再發 1 圈，又用掉 3 顆……一直發到籃子裡沒有。',
      '18 ÷ 3 = 6：18 顆平分給 3 隻青蛙，每隻 6 顆。6 × 3 = 18。',
    ]);
    expect(lookLine(s)).toBe('18 顆草莓，平分給 3 隻青蛙。每隻青蛙分到幾顆？');
    expect(foundLine(rem(5, 17))).toBe('17 ÷ 5 = 3 … 2：裝滿 3 袋，剩下 2 顆。2 是餘數，比 5 小。');
    expect(askText({ kind: 'times', thing: 'cookie', d: 3, total: 15, options: [] })).toBe('3 的幾倍是 15？');
  });

  it('reads ÷ as 除以 and 3 … 2 as 三餘二; a blank as 幾', () => {
    expect(spoken('18 ÷ 3 = 6')).toBe('十八除以三等於六');
    expect(spoken(foundLine(rem(5, 17)))).toContain('十七除以五等於三餘二');
    expect(spoken(equations(rem(5, 17), false)[0].speak)).toBe('十七除以五等於幾餘幾？');
    expect(spoken(equations(rem(5, 17), true)[0].speak)).toBe('十七除以五等於三餘二');
    expect(spoken('6 × 幾 = 24？')).toBe('六乘以幾等於二十四？');
    expect(spoken('3 的幾倍是 15？')).toBe('三的幾倍是十五？');
    // the word 餘數 first appears on rung 3 (rungs 0–2 never say it)
    for (const { level, t } of TASKS) {
      const texts = [askText(t), lookLine(t), foundLine(t), ...divHints(t), ...t.options.filter((v) => v !== answerValue(t)).map((v) => retryLine(t, v))];
      if (level < 3) expect(texts.join('').includes('餘'), taskKey(t)).toBe(false);
    }
    expect(REM_NOTE).toContain('餘數');
    expect(DIV_KIND_RUNG.rem).toBe(3);
  });

  it('the findings are math ideas (the shell adds 剛剛你發現了)', () => {
    for (let level = 0; level < 4; level++) {
      expect(findingLine(level)).not.toMatch(/^剛剛你發現了/);
      expect(findingLine(level)).toContain('÷');
    }
    expect(findingLine(3)).toContain('餘數');
  });
});
