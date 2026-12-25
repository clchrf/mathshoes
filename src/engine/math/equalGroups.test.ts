import { describe, expect, it } from 'vitest';
import {
  GROUPS_LEVELS,
  GROUPS_PIECE,
  STRIP_CELLS,
  TURN_OPTIONS,
  answerValue,
  askText,
  countOptions,
  eqKey,
  eqParts,
  eqText,
  eqValue,
  findingLine,
  fitsRung,
  foundLine,
  groupsHints,
  groupsOptions,
  groupsTask,
  isGroupsTask,
  lookLine,
  nearOptions,
  pictureLabel,
  retryLine,
  shownTotals,
  taskKey,
  totalsWords,
  writeOptions,
  type GroupsTask,
} from './equalGroups';

/** Every task the game can give (4 rungs × 4 slots × many seeds). */
function allTasks(): Array<{ level: number; slot: number; t: GroupsTask }> {
  const out: Array<{ level: number; slot: number; t: GroupsTask }> = [];
  for (let level = 0; level < 4; level++) for (let slot = 0; slot < GROUPS_PIECE; slot++) for (let seed = 1; seed <= 300; seed++) out.push({ level, slot, t: groupsTask(level, seed, slot) });
  return out;
}
const has = (text: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text);
/** Whether a text gives the answer away (before 確定). */
export function leaks(t: GroupsTask, text: string): boolean {
  switch (t.kind) {
    case 'count':
    case 'product':
      return has(text, t.g.size * t.g.count);
    case 'write':
      return text.includes(`${t.g.size} × ${t.g.count}`) || has(text, t.g.size * t.g.count);
    case 'times':
      return has(text, t.small * t.times);
    case 'turn':
      return /一樣多|沒有變/.test(text);
    case 'swap':
      return new RegExp(`${t.rows} × ${t.per}\\s*(=|是)\\s*${t.rows * t.per}`).test(text);
  }
}
/** Every "a × b" in a text. */
const products = (text: string) => [...text.matchAll(/(\d+) × (\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe('一雙一雙 (equal groups): the tasks', () => {
  const tasks = allTasks();

  it('has four rungs of four tasks, in the planned kinds', () => {
    expect(GROUPS_LEVELS).toHaveLength(4);
    expect(GROUPS_PIECE).toBe(4);
    const kinds = (level: number, slot: number) => new Set(tasks.filter((x) => x.level === level && x.slot === slot).map((x) => x.t.kind));
    for (let slot = 0; slot < 4; slot++) {
      expect([...kinds(0, slot)]).toEqual(['count']);
      expect([...kinds(1, slot)]).toEqual([slot % 2 === 0 ? 'write' : 'product']);
      expect([...kinds(2, slot)]).toEqual(['times']);
      expect([...kinds(3, slot)]).toEqual([slot % 2 === 0 ? 'turn' : 'swap']);
    }
  });

  it('rung 0: sizes 2, 5, 10 first, then 3 or 4; 2 to 5 groups; pairs are shoes, 10 are eggs', () => {
    const sizes = (slot: number) => new Set(tasks.filter((x) => x.level === 0 && x.slot === slot).map((x) => (x.t as Extract<GroupsTask, { kind: 'count' }>).g.size));
    expect([...sizes(0)]).toEqual([2]);
    expect([...sizes(1)]).toEqual([5]);
    expect([...sizes(2)]).toEqual([10]);
    expect([...sizes(3)].sort()).toEqual([3, 4]);
    for (const { t } of tasks)
      if (t.kind === 'count' || t.kind === 'write' || t.kind === 'product') {
        expect(t.g.count).toBeGreaterThanOrEqual(2);
        expect(t.g.count).toBeLessThanOrEqual(5);
        if (t.g.size === 2) expect(t.g.thing).toBe('shoe');
        if (t.g.thing === 'shoe') expect(t.g.size).toBe(2);
        if (t.g.size === 10) expect(t.g.thing).toBe('egg');
      }
  });

  it('options: distinct, small → large, the answer always there; the misconceptions are options', () => {
    for (const { t } of tasks) {
      const opts = groupsOptions(t).map((o) => o.value);
      expect(new Set(opts).size).toBe(opts.length);
      expect(opts).toContain(answerValue(t));
      if (t.kind === 'turn') {
        expect(groupsOptions(t).map((o) => o.label)).toEqual(['變少了', '一樣多', '變多了']);
        continue;
      }
      const values = t.kind === 'write' ? t.options.map(eqValue) : t.options;
      expect(values).toEqual([...values].sort((a, b) => a - b));
      if (t.kind === 'count') {
        expect(t.options).toHaveLength(4);
        expect(t.options).toContain(t.g.count); // the number of groups
        expect(t.options).toContain(t.g.size + t.g.count); // size + groups
      }
      if (t.kind === 'product') expect(t.options).toContain(t.g.size + t.g.count);
      if (t.kind === 'times') expect(t.options).toContain(t.small + t.times); // 3 倍 read as + 3
      if (t.kind === 'swap') expect(t.options).toContain(t.rows + t.per);
      if (t.kind === 'write') expect(t.options).toContain(eqKey('+', t.g.size, t.g.count));
    }
    // the answer is not always in the same place
    const places = new Set(tasks.filter((x) => x.t.kind === 'count').map((x) => groupsOptions(x.t).findIndex((o) => o.value === answerValue(x.t))));
    expect(places.size).toBeGreaterThan(1);
  });

  it('the near-miss options never collide (2 × 3 = 2 + 4, 3 × 2 = 3 + 3)', () => {
    expect(countOptions(2, 4, -1)).toEqual([4, 6, 8, 10]);
    expect(countOptions(3, 3, -1)).toEqual([3, 6, 9, 12]);
    expect(countOptions(5, 2, -1)).toEqual([2, 7, 10, 15]);
    expect(countOptions(2, 3, -1)).toEqual([3, 4, 5, 6]);
    expect(nearOptions(3, 4, 1)).toEqual([7, 12, 15]);
    expect(writeOptions(3, 4, -1)).toEqual(['p:3:4', 'x:3:3', 'x:3:4']);
  });

  it('TEXTBOOK ORDER: every equation on rungs 0–2 is 每份 × 份數; the swapped equation is never an option', () => {
    for (const { t } of tasks) {
      if (t.kind === 'turn' || t.kind === 'swap') continue;
      const each = t.kind === 'times' ? t.small : t.g.size;
      const texts = [askText(t), lookLine(t), foundLine(t), ...groupsHints(t), ...groupsOptions(t).flatMap((o) => [o.label, retryLine(t, o.value)])];
      for (const s of texts) for (const [a] of products(s)) expect(a, s).toBe(each);
      if (t.kind === 'write') {
        expect(t.g.size).not.toBe(t.g.count); // the order shows
        expect(t.options).not.toContain(eqKey('×', t.g.count, t.g.size));
        expect(t.options.map((k) => eqParts(k)!).filter((e) => e.op === '×').every((e) => e.a === t.g.size)).toBe(true);
      }
    }
    expect(eqText(eqKey('×', 3, 4))).toBe('3 × 4 = 12');
    expect(findingLine(1)).toContain('3 × 4 = 12');
    // both orders appear only on rung 3, which shows they are equal
    for (const { t } of tasks)
      if (t.kind === 'turn') {
        const f = foundLine(t);
        expect(f).toContain(`${t.per} × ${t.rows} = ${t.rows * t.per}`);
        expect(f).toContain(`${t.rows} × ${t.per} = ${t.rows * t.per}`);
      }
  });

  it('nothing names the answer before 確定: the question, the picture’s words, hints 1–4, the hint-3 totals, the retry lines', () => {
    for (const { level, slot, t } of tasks) {
      const where = `${level}/${slot} ${taskKey(t)}`;
      const before = [lookLine(t), pictureLabel(t), pictureLabel(t, { turned: true }), totalsWords(t, 3, false), totalsWords(t, 3, false, true), ...groupsHints(t).slice(0, 4)];
      // the question of 轉一轉 names its options; the question of a swap names the product it gives
      if (t.kind !== 'turn') before.push(askText(t));
      for (const s of before) expect(leaks(t, t.kind === 'turn' ? s.replace(askText(t), '') : s), `${where}: ${s}`).toBe(false);
      for (const o of groupsOptions(t)) if (o.value !== answerValue(t)) expect(leaks(t, retryLine(t, o.value)), `${where}: ${retryLine(t, o.value)}`).toBe(false);
      // hint 5 and the found line do say it
      expect(leaks(t, groupsHints(t)[4]), where).toBe(true);
      expect(leaks(t, foundLine(t)), where).toBe(true);
    }
  });

  it('the hint-3 totals stop before the last group; all are shown after the answer', () => {
    expect(shownTotals(2, 3, 0, false)).toEqual([]);
    expect(shownTotals(2, 3, 2, false)).toEqual([]);
    expect(shownTotals(2, 3, 3, false)).toEqual([2, 4, '?']);
    expect(shownTotals(2, 3, 5, false)).toEqual([2, 4, '?']);
    expect(shownTotals(2, 3, 0, true)).toEqual([2, 4, 6]);
  });

  it('retry lines are specific observations of the chosen answer, never a bare 答錯了', () => {
    const shoes: GroupsTask = { kind: 'count', g: { thing: 'shoe', size: 2, count: 3 }, options: [3, 4, 5, 6] };
    expect(retryLine(shoes, '3')).toBe('你選了 3 隻。3 是有幾雙；每雙有 2 隻，要數的是一共有幾隻鞋。');
    expect(retryLine(shoes, '5')).toBe('你選了 5 隻。2 再加 3 是 5；可是這裡有 3 雙，每一雙都有 2 隻。');
    expect(retryLine(shoes, '4')).toBe('你選了 4 隻。2 雙鞋是 4 隻鞋；這裡有 3 雙。');
    const frogs: GroupsTask = { kind: 'times', small: 2, times: 3, options: [5, 6, 8] };
    expect(retryLine(frogs, '5')).toBe('你選了 5 格。比 2 格多 3 格是 5 格；3 倍是 3 個 2 格接起來。');
    expect(retryLine(frogs, '8')).toBe('你選了 8 格。8 格是 4 個 2 格，是 2 的 4 倍；這裡是 3 倍。');
    const eggs: GroupsTask = { kind: 'write', g: { thing: 'egg', size: 3, count: 4 }, options: ['p:3:4', 'x:3:4', 'x:3:5'] };
    expect(retryLine(eggs, 'p:3:4')).toBe('你選了 3 + 4 = 7。3 + 4 是把 3 和 4 合起來；圖上有 4 盒，每盒都有 3 顆，是 4 個 3。');
    expect(retryLine(eggs, 'x:3:5')).toBe('你選了 3 × 5 = 15。3 × 5 是 5 個 3，要 5 盒；圖上有 4 盒。');
    const turn: GroupsTask = { kind: 'turn', rows: 3, per: 4 };
    expect(retryLine(turn, 'more')).toBe('你選了變多了。轉一轉的時候，沒有放進新的圓球；轉一轉以後是 4 排，每排 3 顆。');
    for (const { t } of tasks) for (const o of groupsOptions(t)) if (o.value !== answerValue(t)) expect(retryLine(t, o.value)).toMatch(/^你選了/);
  });

  it('the pictures in words: what is there, the total only after the answer', () => {
    const shoes: GroupsTask = { kind: 'count', g: { thing: 'shoe', size: 2, count: 3 }, options: [3, 4, 5, 6] };
    expect(pictureLabel(shoes)).toBe('3 雙鞋，每雙 2 隻。');
    expect(pictureLabel(shoes, { solved: true })).toBe('3 雙鞋，每雙 2 隻。一共 6 隻鞋。');
    const petals: GroupsTask = { kind: 'count', g: { thing: 'flower', size: 5, count: 3 }, options: [3, 8, 10, 15] };
    expect(pictureLabel(petals)).toBe('3 朵花，每朵 5 片花瓣。');
    expect(askText(petals)).toBe('一共有幾片花瓣？');
    const turn: GroupsTask = { kind: 'turn', rows: 3, per: 4 };
    expect(pictureLabel(turn)).toBe('圓球排成 3 排，每排 4 顆。');
    expect(pictureLabel(turn, { turned: true })).toBe('圓球排成 4 排，每排 3 顆。');
    expect(askText({ kind: 'swap', rows: 3, per: 4, options: [7, 12, 15] })).toBe('4 × 3 = 12。3 × 4 是多少？');
  });

  it('the frogs stay on their 13-cell strips, never landing on the last cell', () => {
    for (const { t } of tasks) if (t.kind === 'times') expect(t.small * t.times).toBeLessThan(STRIP_CELLS - 1);
  });

  it('the same seed gives the same task; the next task is never the same as the last', () => {
    expect(groupsTask(1, 42, 2)).toEqual(groupsTask(1, 42, 2));
    for (let seed = 1; seed < 200; seed++)
      for (let level = 0; level < 4; level++) {
        const prev = groupsTask(level, seed, 1);
        expect(taskKey(groupsTask(level, seed, 1, prev))).not.toBe(taskKey(prev));
      }
  });

  it('a saved task of another shape or rung is refused', () => {
    for (const { level, t } of tasks.slice(0, 2000)) {
      expect(isGroupsTask(t)).toBe(true);
      expect(fitsRung(t, level)).toBe(true);
    }
    expect(isGroupsTask({ kind: 'count', g: { thing: 'shoe', size: 3, count: 2 }, options: [2, 5, 6, 9] })).toBe(false);
    expect(isGroupsTask({ kind: 'times', small: 5, times: 3, options: [8, 10, 15] })).toBe(false);
    expect(isGroupsTask({ kind: 'turn', rows: 3, per: 3 })).toBe(false);
    expect(isGroupsTask({ kind: 'nine-times-table' })).toBe(false);
    expect(fitsRung({ kind: 'turn', rows: 3, per: 4 }, 1)).toBe(false);
  });

  it('the findings are math, one sentence each, and do not start with 剛剛你發現了', () => {
    for (let level = 0; level < 4; level++) {
      expect(findingLine(level)).not.toMatch(/^剛剛你發現了/);
      expect(findingLine(level).length).toBeLessThan(60);
    }
    expect(findingLine(3)).toMatch(/4 × 3 和 3 × 4 一樣多/);
    expect(TURN_OPTIONS.map((o) => o.value)).toEqual(['fewer', 'same', 'more']);
  });
});
