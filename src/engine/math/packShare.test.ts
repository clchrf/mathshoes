import { describe, expect, it } from 'vitest';
import {
  MAX_STEPS,
  MAX_TOTAL,
  PACK_LEVELS,
  PACK_PIECE,
  answerOf,
  answerValue,
  askText,
  bagTags,
  findingLine,
  fitsRung,
  foundLine,
  fullSteps,
  inBasket,
  isPackTask,
  leftOver,
  lookLine,
  packChoices,
  packHints,
  packOptions,
  packTask,
  pictureLabel,
  retryLine,
  statusLine,
  stepLabel,
  tagsWords,
  thinkLine,
  type PackTask,
} from './packShare';
import { toSpeechText } from './speechText';

/** Every task the game can make (rung × slot × many seeds). */
function allTasks(): PackTask[] {
  const out: PackTask[] = [];
  for (let level = 0; level < PACK_LEVELS.length; level++) for (let slot = 0; slot < PACK_PIECE; slot++) for (let seed = 1; seed <= 300; seed++) out.push(packTask(level, seed, slot));
  return out;
}
const has = (text: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text);
/**
 * Some text names the asked number. The rounds or the bags: the number
 * itself (a task never shows it otherwise). What is left: said as what is
 * left, or (for 0) as 「沒有剩下」「發完了」「裝完了」.
 */
function leaks(t: PackTask, text: string): boolean {
  if (t.ask !== 'left') return has(text, fullSteps(t));
  const r = leftOver(t);
  if (r === 0) return /沒有剩|剛好(裝|發|分)完|(發|裝|分)完了|籃子裡沒有了/.test(text);
  return new RegExp(`(剩下|還剩|剩|還有)\\s*${r}\\s*(顆|片)|${r}\\s*(顆|片)(不夠|剩)`).test(text);
}
/** What the child can see or hear before 確定 (not the options, not the question). */
function before(t: PackTask): string[] {
  const out = [lookLine(t).replace(askText(t), ''), pictureLabel(t), ...packHints(t).slice(0, 4), stepLabel(t)];
  for (let s = 0; s <= fullSteps(t); s++) {
    for (const last of ['step', 'undo', null] as const) out.push(statusLine(t, s, last));
    for (let h = 0; h <= 4; h++) out.push(...bagTags(t, s, h, false).map(String), tagsWords(t, s, h, false));
  }
  return out;
}

describe('裝一裝、分一分 (packShare)', () => {
  const tasks = allTasks();

  it('makes valid tasks on every rung: at most six presses, at most 30 things, the misconception always an option', () => {
    for (const t of tasks) {
      const where = JSON.stringify(t);
      expect(isPackTask(t), where).toBe(true);
      const q = fullSteps(t);
      const r = leftOver(t);
      expect(q, where).toBeGreaterThanOrEqual(3);
      expect(q, where).toBeLessThanOrEqual(MAX_STEPS);
      expect(t.total, where).toBeLessThanOrEqual(MAX_TOTAL);
      expect(r, where).toBeLessThan(t.unit);
      // the share or the bags is never the number of frogs or the bag size, nor twice it
      expect([t.unit, 2 * t.unit], where).not.toContain(q);
      expect(t.options, where).toContain(answerOf(t));
      expect([...t.options].sort((a, b) => a - b), where).toEqual(t.options);
      expect(new Set(t.options).size, where).toBe(3);
      // the misconception: the frogs or the bag size; for 剩下幾顆 also the rounds or bags
      expect(t.options, where).toContain(t.unit);
      if (t.ask === 'left') expect(t.options, where).toContain(q);
      expect(fitsRung(t, ['deal', 'pack', 'mixed', 'think'].indexOf(t.kind)), where).toBe(true);
    }
  });

  it('rungs: 0 平分 (even), 1 分裝 (even), 2 mixed with remainders (and a 0 left), 3 with the multiplication to think', () => {
    const on = (k: string) => tasks.filter((t) => t.kind === k);
    expect(on('deal').every((t) => t.mode === 'share' && t.ask === 'each' && leftOver(t) === 0)).toBe(true);
    expect(on('pack').every((t) => t.mode === 'pack' && t.ask === 'bags' && leftOver(t) === 0)).toBe(true);
    const mixed = on('mixed');
    expect(mixed.some((t) => t.mode === 'pack' && t.ask === 'bags' && leftOver(t) > 0)).toBe(true);
    expect(mixed.some((t) => t.mode === 'share' && t.ask === 'each' && leftOver(t) > 0)).toBe(true);
    expect(mixed.some((t) => t.ask === 'left' && leftOver(t) === 0)).toBe(true);
    expect(mixed.some((t) => t.ask === 'left' && t.mode === 'share' && leftOver(t) > 0)).toBe(true);
    expect(on('think').every((t) => leftOver(t) === 0 && thinkLine(t) !== null)).toBe(true);
    expect(on('think').some((t) => t.mode === 'share')).toBe(true);
    // the first task of rung 0 is 12 strawberries for 3 frogs
    expect(packTask(0, 7, 0)).toMatchObject({ kind: 'deal', thing: 'strawberry' });
    expect([12, 10]).toContain(packTask(0, 7, 0).total);
    // the same seed gives the same task, and a new task is never the one before it
    expect(packTask(2, 9, 1)).toEqual(packTask(2, 9, 1));
    for (let seed = 1; seed < 80; seed++) {
      const a = packTask(1, seed, 0);
      expect(packTask(1, seed, 0, a)).not.toEqual(a);
    }
  });

  it('options: 12 for 3 frogs → 3 (the frogs) | 4 | 5; 14 每袋 3 → 3 (the size) | 4 | 5 (the unfilled bag); 剩下 → 2 | 3 | 4', () => {
    expect(packOptions({ kind: 'deal', mode: 'share', ask: 'each', thing: 'strawberry', unit: 3, total: 12 }, -1)).toEqual([3, 4, 5]);
    expect(packOptions({ kind: 'pack', mode: 'pack', ask: 'bags', thing: 'strawberry', unit: 3, total: 12 }, 1)).toEqual([3, 4, 5]);
    expect(packOptions({ kind: 'mixed', mode: 'pack', ask: 'bags', thing: 'strawberry', unit: 3, total: 14 }, -1)).toEqual([3, 4, 5]);
    expect(packOptions({ kind: 'mixed', mode: 'pack', ask: 'left', thing: 'strawberry', unit: 3, total: 14 }, -1)).toEqual([2, 3, 4]);
    expect(packOptions({ kind: 'mixed', mode: 'share', ask: 'each', thing: 'cookie', unit: 4, total: 14 }, 1)).toEqual([2, 3, 4]);
    const t = packTask(0, 3, 0);
    expect(packChoices(t).map((c) => c.label)).toEqual(t.options.map((n) => `${n} 顆`));
    expect(packChoices({ ...packTask(1, 3, 0), thing: 'cookie' }).every((c) => c.label.endsWith(' 袋'))).toBe(true);
    expect(answerValue({ kind: 'mixed', mode: 'pack', ask: 'left', thing: 'cookie', unit: 3, total: 14, options: [2, 3, 4] })).toBe('2');
  });

  it('nothing names the asked number before 確定: the picture, the status line, hints 1–4, the buttons and the bag tags', () => {
    for (const t of tasks) for (const text of before(t)) expect(leaks(t, text), `${JSON.stringify(t)}: ${text}`).toBe(false);
    // only hint 5 and the lines after a right answer do
    const t: PackTask = { kind: 'mixed', mode: 'pack', ask: 'left', thing: 'strawberry', unit: 3, total: 14, options: [2, 3, 4] };
    expect(leaks(t, packHints(t)[4])).toBe(true);
    expect(leaks(t, foundLine(t))).toBe(true);
    expect(leaks(t, pictureLabel(t, true))).toBe(true);
  });

  it('the status line: what happened and if there is more; 發完了 only when the question is not 剩下幾顆', () => {
    const deal: PackTask = { kind: 'deal', mode: 'share', ask: 'each', thing: 'strawberry', unit: 3, total: 12, options: [3, 4, 5] };
    expect(stepLabel(deal)).toBe('發一圈');
    expect(statusLine(deal, 0, null)).toBe('按「發一圈」，每隻青蛙各拿一顆。');
    expect(statusLine(deal, 1, 'step')).toBe('每隻青蛙都多了一顆。還可以再發一圈。');
    expect(statusLine(deal, 4, 'step')).toBe('每隻青蛙都多了一顆。發完了，籃子裡沒有了。');
    expect(statusLine(deal, 2, 'undo')).toBe('拿回來一圈。還可以再發一圈。');
    const pack: PackTask = { kind: 'mixed', mode: 'pack', ask: 'bags', thing: 'cookie', unit: 3, total: 14, options: [3, 4, 5] };
    expect(stepLabel(pack)).toBe('裝一袋');
    expect(statusLine(pack, 0, null)).toBe('按「裝一袋」，一次裝 3 片。');
    expect(statusLine(pack, 4, 'step')).toBe('裝好一袋了。剩下的不夠裝一袋了。');
    // 剩下幾顆: the end sounds the same with or without something left
    const left0: PackTask = { kind: 'mixed', mode: 'pack', ask: 'left', thing: 'strawberry', unit: 3, total: 12, options: [0, 3, 4] };
    const left2: PackTask = { ...left0, total: 14, options: [2, 3, 4] };
    expect(statusLine(left0, 4, 'step')).toBe(statusLine(left2, 4, 'step'));
    expect(statusLine(left0, 4, 'step')).toBe('裝好一袋了。不能再裝一袋了。');
    // numbers never change in it while the child acts
    for (const t of tasks) for (let s = 1; s <= fullSteps(t); s++) expect(statusLine(t, s, 'step')).not.toMatch(/\d/);
  });

  it('the basket loses one round or bag per press; bag tags only on rung 3 with hint 3, and only for packed bags', () => {
    const t: PackTask = { kind: 'think', mode: 'pack', ask: 'bags', thing: 'strawberry', unit: 4, total: 20, options: [4, 5, 6] };
    expect([0, 1, 5].map((s) => inBasket(t, s))).toEqual([20, 16, 0]);
    expect(bagTags(t, 2, 2, false)).toEqual([]);
    expect(bagTags(t, 2, 3, false)).toEqual([4, 8]);
    expect(tagsWords(t, 2, 3, false)).toBe('裝好的袋子下面寫著：4、8。');
    expect(bagTags(t, 5, 0, true)).toEqual([4, 8, 12, 16, 20]);
    expect(bagTags({ ...t, kind: 'pack', total: 12, unit: 3, options: [3, 4, 5] }, 2, 4, false)).toEqual([]);
  });

  it('words: the task, the question, the multiplication in the order 每份 × 份數, and no ÷ or 除法 anywhere', () => {
    const deal: PackTask = { kind: 'deal', mode: 'share', ask: 'each', thing: 'strawberry', unit: 3, total: 12, options: [3, 4, 5] };
    expect(lookLine(deal)).toBe('12 顆草莓，平分給 3 隻青蛙。每隻青蛙分到幾顆？');
    expect(pictureLabel(deal)).toBe('12 顆草莓，平分給 3 隻青蛙。');
    expect(foundLine(deal)).toBe('12 顆草莓，平分給 3 隻青蛙：每隻青蛙分到 4 顆，沒有剩下。4 × 3 = 12。');
    const pack: PackTask = { kind: 'mixed', mode: 'pack', ask: 'bags', thing: 'strawberry', unit: 3, total: 14, options: [3, 4, 5] };
    expect(askText(pack)).toBe('可以裝滿幾袋？');
    expect(foundLine(pack)).toBe('14 顆草莓，每袋裝 3 顆：裝了 4 袋，剩下 2 顆。3 × 4 = 12，12 + 2 = 14。');
    const think: PackTask = { kind: 'think', mode: 'pack', ask: 'bags', thing: 'strawberry', unit: 4, total: 20, options: [4, 5, 6] };
    expect(askText(think)).toBe('每袋 4 顆，20 顆可以裝幾袋？');
    expect(thinkLine(think)).toBe('4 × 幾 = 20？');
    expect(foundLine(think)).toBe('4、8、12、16、20：4 × 5 = 20。每袋 4 顆，20 顆可以裝 5 袋。');
    const share: PackTask = { kind: 'think', mode: 'share', ask: 'each', thing: 'cookie', unit: 3, total: 15, options: [3, 5, 6] };
    expect(thinkLine(share)).toBe('幾 × 3 = 15？');
    expect(foundLine(share)).toMatch(/^5 × 3 = 15：/);
    const words = tasks.flatMap((t) => [askText(t), lookLine(t), foundLine(t), ...packHints(t), ...t.options.map((o) => retryLine(t, String(o)))]);
    expect(words.filter((w) => /÷|除|餘數/.test(w))).toEqual([]);
    for (let level = 0; level < 4; level++) {
      expect(findingLine(level)).not.toMatch(/^剛剛你發現了/);
      expect(findingLine(level)).not.toMatch(/÷|除/);
    }
  });

  it('a wrong answer gets an observation of what the number is, never 答錯了 and never the answer', () => {
    const deal: PackTask = { kind: 'deal', mode: 'share', ask: 'each', thing: 'strawberry', unit: 3, total: 12, options: [3, 4, 5] };
    expect(retryLine(deal, '3')).toBe('你選了 3 顆。3 是有幾隻青蛙；要找的是每一隻青蛙分到幾顆。');
    expect(retryLine(deal, '5')).toBe('你選了 5 顆。每隻 5 顆的話，3 隻青蛙要 15 顆，可是只有 12 顆。');
    const pack: PackTask = { kind: 'pack', mode: 'pack', ask: 'bags', thing: 'strawberry', unit: 3, total: 12, options: [3, 4, 5] };
    expect(retryLine(pack, '3')).toBe('你選了 3 袋。3 是每袋裝幾顆；要找的是可以裝幾袋。');
    const mixed: PackTask = { ...pack, kind: 'mixed', total: 14 };
    expect(retryLine(mixed, '5')).toBe('你選了 5 袋。5 袋、每袋 3 顆，要 15 顆，可是只有 14 顆；裝不滿的袋子不算。');
    const left: PackTask = { kind: 'mixed', mode: 'pack', ask: 'left', thing: 'strawberry', unit: 3, total: 14, options: [2, 3, 4] };
    expect(retryLine(left, '4')).toBe('你選了 4 顆。4 是裝了幾袋；要找的是沒有裝進袋子、還在籃子裡的有幾顆。');
    expect(retryLine(left, '3')).toBe('你選了 3 顆。3 顆可以再裝滿一袋；剩下的不夠裝一袋，比 3 顆少。');
    for (const t of tasks)
      for (const o of t.options) {
        if (String(o) === answerValue(t)) continue;
        const line = retryLine(t, String(o));
        expect(line, line).not.toMatch(/答錯|錯了/);
        expect(leaks(t, line), `${JSON.stringify(t)}: ${line}`).toBe(false);
      }
  });

  it('a saved task of another shape is not resumed', () => {
    const ok = packTask(2, 5, 0);
    expect(isPackTask(ok)).toBe(true);
    expect(isPackTask({ ...ok, kind: 'divide' })).toBe(false);
    expect(isPackTask({ ...ok, options: [9, 8, 7] })).toBe(false);
    expect(isPackTask({ ...ok, total: 99 })).toBe(false);
    expect(isPackTask({ kind: 'deal', mode: 'share', ask: 'left', thing: 'strawberry', unit: 3, total: 12, options: [0, 3, 4] })).toBe(false);
    expect(isPackTask({ kind: 'deal', mode: 'share', ask: 'each', thing: 'strawberry', unit: 3, total: 9, options: [2, 3, 4] })).toBe(false);
  });

  it('speech: 2 袋 → 兩袋, 2 隻 → 兩隻, 2 顆 → 兩顆; 4 × 5 = 20 → 四乘以五等於二十; 4 × 幾 = 20 → 四乘以幾等於二十; no digit left in any line', () => {
    const say = (s: string) => toSpeechText(s).replace(/\s+/g, '');
    expect(say('裝 2 袋用 6 顆')).toBe('裝兩袋用六顆');
    expect(say('平分給 2 隻青蛙')).toBe('平分給兩隻青蛙');
    expect(say('剩下 2 顆')).toBe('剩下兩顆');
    expect(say('每袋裝 2 片')).toBe('每袋裝兩片');
    expect(say('4 × 5 = 20')).toBe('四乘以五等於二十');
    expect(say('4 × 幾 = 20？')).toBe('四乘以幾等於二十？');
    expect(say('幾 × 2 = 12？')).toBe('幾乘以二等於十二？');
    expect(say('2 × 6 = 12')).toBe('二乘以六等於十二');
    expect(say('12 + 2 = 14')).toBe('十二加二等於十四');
    expect(say('2 袋')).toBe('兩袋');
    expect(say('第 2 袋')).toBe('第二袋');
    expect(say('12 袋')).toBe('十二袋');
    const spoken = tasks.flatMap((t) => [lookLine(t), foundLine(t), ...packHints(t), pictureLabel(t), ...t.options.map((o) => retryLine(t, String(o)))]).map(toSpeechText);
    expect(spoken.filter((s) => /[\d×=+]/.test(s))).toEqual([]);
  });
});
