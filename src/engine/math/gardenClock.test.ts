import { describe, expect, it } from 'vitest';
import {
  CLOCK_LEVELS,
  CLOCK_PIECE,
  DAY_PARTS,
  RUNG_KINDS,
  answerValue,
  clockHints,
  clockLabel,
  clockOptions,
  clockTask,
  dayLabel,
  findingLine,
  foundEquation,
  foundLine,
  hourChain,
  hourOf,
  hoursForward,
  hoursStatus,
  hoursText,
  isClockTask,
  isHalf,
  partWord,
  retryLine,
  setDemoTurns,
  skyLook,
  stepsTo,
  taskKey,
  timeAt,
  timeWord,
  turnedHour,
  wayTo,
  wrapHour,
  type ClockTask,
} from './gardenClock';
import { toSpeechText } from './speechText';

/** Every task of every slot of every rung, for many seeds. */
function all(seeds = 400): Array<{ level: number; slot: number; t: ClockTask }> {
  const out: Array<{ level: number; slot: number; t: ClockTask }> = [];
  for (let level = 0; level < CLOCK_LEVELS.length; level++)
    for (let slot = 0; slot < CLOCK_PIECE; slot++) for (let seed = 1; seed <= seeds; seed++) out.push({ level, slot, t: clockTask(level, seed, slot) });
  return out;
}
const num = (text: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text);

describe('花園時鐘: clock math', () => {
  it('wraps hours on a 12-hour face and counts hours forward', () => {
    expect([0, 1, 12, 13, 14, 24, -1].map(wrapHour)).toEqual([12, 1, 12, 1, 2, 12, 11]);
    expect(hoursForward(2, 5)).toBe(3);
    expect(hoursForward(11, 2)).toBe(3);
    expect(hoursForward(10, 1)).toBe(3);
    expect(hourChain(10, 3)).toEqual([10, 11, 12, 1]);
    expect(timeWord(timeAt(3))).toBe('3 點');
    expect(timeWord(timeAt(3, true))).toBe('3 點半');
    expect([stepsTo(12, 3), stepsTo(12, 9), wayTo(12, 3), wayTo(12, 9)]).toEqual([3, 3, 1, -1]);
  });

  it('reads times the Taiwan way: 兩點, 兩點半, 十二點', () => {
    expect(toSpeechText(timeWord(timeAt(2)))).toBe('兩點');
    expect(toSpeechText(timeWord(timeAt(2, true)))).toBe('兩點半');
    expect(toSpeechText(timeWord(timeAt(12)))).toBe('十二 點');
    expect(toSpeechText('過了 2 個小時')).toBe('過了 兩個小時');
  });
});

describe('花園時鐘: tasks', () => {
  const tasks = all();

  it('every task is valid, of its rung, and never the same twice in a row', () => {
    for (const { level, slot, t } of tasks) {
      expect(isClockTask(t), `${level}/${slot} ${taskKey(t)}`).toBe(true);
      expect(RUNG_KINDS[level]).toContain(t.kind);
    }
    let prev: ClockTask | undefined;
    for (let seed = 1; seed < 200; seed++) {
      const t = clockTask(2, seed, 1, prev);
      if (prev) expect(taskKey(t)).not.toBe(taskKey(prev));
      prev = t;
    }
  });

  it('options keep a fixed time order (上午｜中午｜下午｜晚上; times small → large) and hold the answer', () => {
    for (const { t } of tasks) {
      const opts = clockOptions(t);
      if (t.kind === 'set') {
        expect(opts).toEqual([]);
        continue;
      }
      expect(opts.map((o) => o.value)).toContain(answerValue(t));
      if (t.kind === 'sky' || t.kind === 'strip') expect(opts.map((o) => o.label)).toEqual(['上午', '中午', '下午', '晚上']);
      else {
        const v = opts.map((o) => Number(o.value));
        expect(v).toEqual([...v].sort((a, b) => a - b));
      }
    }
  });

  it('rung 0: two skies (slot 2 is 上午 or 下午), three parts in one day, and five parts into the next day', () => {
    for (const { level, slot, t } of tasks.filter((x) => x.level === 0)) {
      if (slot === 0 || slot === 2) expect(t.kind).toBe('sky');
      if (slot === 2 && t.kind === 'sky') expect(['morning', 'afternoon']).toContain(t.part);
      if (t.kind !== 'strip') continue;
      expect(t.parts.length).toBe(slot === 1 ? 3 : 5);
      if (slot === 3) {
        // all four parts are on show, so the ? is found by the order, not by what is missing
        expect(new Set(t.parts.slice(0, 4)).size).toBe(4);
        expect(t.gap).toBe(4);
        expect(t.parts[4]).toBe(t.parts[0]);
      }
      expect(level).toBe(0);
    }
  });

  it('rung 1: whole hours (never 12), with the long hand’s 12 always an option; slot 3 sets the clock 2–4 hours away', () => {
    for (const { slot, t } of tasks.filter((x) => x.level === 1)) {
      if (slot < 3) {
        if (t.kind !== 'read') throw new Error('reads');
        expect(isHalf(t.at)).toBe(false);
        expect(hourOf(t.at)).toBeLessThan(12);
        expect(t.options).toContain(timeAt(12));
        expect(t.options.every((o) => !isHalf(o))).toBe(true);
      } else {
        if (t.kind !== 'set') throw new Error('sets');
        expect(stepsTo(t.from, t.to)).toBeGreaterThanOrEqual(2);
        expect(stepsTo(t.from, t.to)).toBeLessThanOrEqual(4);
        // hint 4 leaves exactly the last hour for the child
        expect(stepsTo(turnedHour(t, setDemoTurns(t)), t.to)).toBe(1);
      }
    }
  });

  it('rung 2: half hours always offer (H + 1) 點半 (the hand read as the next hour) and H 點; slot 2 is a whole hour among halves', () => {
    for (const { slot, t } of tasks.filter((x) => x.level === 2)) {
      if (t.kind !== 'read') throw new Error('reads');
      const h = hourOf(t.at);
      expect(h).not.toBe(6); // the long hand points at 6: the number would give the hour away
      if (slot === 2) {
        expect(isHalf(t.at)).toBe(false);
        expect(t.options).toEqual([timeAt(h), timeAt(h, true), timeAt(h + 1)]);
      } else {
        expect(isHalf(t.at)).toBe(true);
        expect(t.options).toEqual([timeAt(h), timeAt(h, true), timeAt(h + 1, true)]);
      }
    }
  });

  it('rung 3: 2, 3, then 3–4 hours; the last goes past 12; the options always hold the count of numbers (n + 1)', () => {
    for (const { slot, t } of tasks.filter((x) => x.level === 3)) {
      if (t.kind !== 'hours') throw new Error('hours');
      expect(t.answer).toBe(hoursForward(t.from, t.to));
      expect(t.options).toEqual([t.answer - 1, t.answer, t.answer + 1]);
      if (slot === 0) expect(t.answer).toBe(2);
      if (slot === 1) expect(t.answer).toBe(3);
      if (slot === 3) expect(t.from + t.answer).toBeGreaterThan(12);
      else expect(t.from + t.answer).toBeLessThanOrEqual(12);
      expect(foundEquation(t) !== null).toBe(slot !== 3);
    }
  });

  it('a saved task of another shape is refused', () => {
    expect(isClockTask({ kind: 'read', at: 7, options: [6, 7] })).toBe(false);
    expect(isClockTask({ kind: 'read', at: 7, options: [8, 7, 9] })).toBe(false);
    expect(isClockTask({ kind: 'hours', from: 2, to: 5, answer: 4, options: [3, 4, 5] })).toBe(false);
    expect(isClockTask({ kind: 'strip', parts: ['morning', 'night', 'noon'], gap: 1 })).toBe(false);
    expect(isClockTask({ kind: 'set', from: 3, to: 3 })).toBe(false);
    expect(isClockTask({ kind: 'sky', part: 'dawn' })).toBe(false);
  });
});

describe('花園時鐘: no answer before it is found', () => {
  const tasks = all(250);

  it('hints 1–4 and the pictures’ names never name the answer; hint 5 does', () => {
    for (const { level, slot, t } of tasks) {
      const where = `${level}/${slot} ${taskKey(t)}`;
      const early = clockHints(t).slice(0, 4);
      expect(clockHints(t)).toHaveLength(5);
      if (t.kind === 'sky' || t.kind === 'strip') {
        const word = partWord(t.kind === 'sky' ? t.part : t.parts[t.gap]);
        for (const h of early) expect(h.includes(word), `${where}: ${h}`).toBe(false);
        expect(clockHints(t)[4]).toContain(word);
        if (t.kind === 'sky') expect(DAY_PARTS.some((p) => dayLabel(t).includes(partWord(p)))).toBe(false);
        else {
          expect(dayLabel(t)).toContain('問號');
          // the hidden card is named 問號; a 3-part row shows no other card with the answer
          if (t.parts.length === 3) expect(dayLabel(t).includes(word)).toBe(false);
        }
      }
      if (t.kind === 'read') {
        const h = hourOf(t.at);
        for (const x of [...early, clockLabel(t)]) expect(num(x, h) || x.includes(timeWord(t.at)), `${where}: ${x}`).toBe(false);
        expect(clockHints(t)[4]).toContain(timeWord(t.at));
        expect(clockLabel(t, { solved: true })).toContain(timeWord(t.at));
      }
      if (t.kind === 'hours') {
        const n = t.answer;
        const says = new RegExp(`(?<!\\d)${n}\\s*(個小時|次)`);
        const texts = [...early, ...(['before', 'at', 'past'] as const).map((a) => hoursText(t, a)), ...[0, 1, 2, 3, 4, 5].map((k) => clockLabel(t, { turns: k }))];
        for (const x of texts) expect(says.test(x), `${where}: ${x}`).toBe(false);
        expect(clockHints(t)[4]).toMatch(says);
      }
    }
  });

  it('a confirmed wrong answer gets a specific observation without the answer', () => {
    for (const { level, slot, t } of tasks) {
      if (t.kind === 'set') {
        for (let k = -4; k <= 4; k++) if (turnedHour(t, k) !== t.to) expect(retryLine(t, '', k)).toMatch(/^短針指著 \d+，是 \d+ 點。要撥到/);
        continue;
      }
      for (const o of clockOptions(t)) {
        if (o.value === answerValue(t)) continue;
        const line = retryLine(t, o.value);
        const where = `${level}/${slot} ${taskKey(t)} chose ${o.value}: ${line}`;
        expect(line, where).not.toMatch(/答錯|錯了/);
        if (t.kind === 'sky' || t.kind === 'strip') expect(line.includes(partWord(t.kind === 'sky' ? t.part : t.parts[t.gap])), where).toBe(false);
        if (t.kind === 'read') {
          const ans = timeWord(t.at);
          expect(isHalf(t.at) ? line.includes(ans) : new RegExp(`(?<!\\d)${hourOf(t.at)} 點(?!半)`).test(line), where).toBe(false);
        }
        if (t.kind === 'hours') expect(new RegExp(`(?<!\\d)${t.answer}\\s*(個小時|次|個)`).test(line), where).toBe(false);
      }
    }
  });

  it('the misconceptions get their own observations', () => {
    // 3 點半 read as 4 點半: the short hand has not reached 4
    const half: ClockTask = { kind: 'read', at: timeAt(3, true), options: [timeAt(3), timeAt(3, true), timeAt(4, true)] };
    expect(retryLine(half, String(timeAt(4, true)))).toBe('你選了 4 點半。看短針：它還沒走到 4。短針走到 4 的時候，才是 4 點。');
    expect(retryLine(half, String(timeAt(3)))).toMatch(/長針指著 12；現在長針指著 6/);
    // the long hand's 12 read as the hour
    const whole: ClockTask = { kind: 'read', at: timeAt(5), options: [timeAt(4), timeAt(5), timeAt(12)] };
    expect(retryLine(whole, String(timeAt(12)))).toMatch(/^長針指著 12。短針/);
    // 2 點 to 5 點: four numbers, three hours
    const hours: ClockTask = { kind: 'hours', from: 2, to: 5, answer: 3, options: [2, 3, 4] };
    expect(retryLine(hours, '4')).toMatch(/^從 2 到 5，數字有 4 個。可是過了幾個小時，要數短針跳了幾次/);
    expect(foundLine(hours)).toBe('2 點、3 點、4 點、5 點：短針跳了 3 次，過了 3 個小時。');
    expect(foundEquation(hours)).toBe('5－2＝3');
    expect(toSpeechText(foundLine(hours))).toBe('兩點、三 點、四 點、五 點：短針跳了 三 次，過了 三 個小時。');
    // a sky: the sun past the top is not 上午
    expect(retryLine({ kind: 'sky', part: 'afternoon' }, 'morning')).toBe('你選了「上午」。太陽已經過了最高的地方，正在往右邊下去。');
  });

  it('the hours status says where the short hand is, in words, never the count', () => {
    const t: ClockTask = { kind: 'hours', from: 11, to: 2, answer: 3, options: [2, 3, 4] };
    expect([0, 1, 2, 3, 4].map((k) => hoursStatus(t, k))).toEqual(['before', 'before', 'before', 'at', 'past']);
    expect(hoursText(t, 'at')).toBe('到 2 點了！數一數，短針跳了幾次？');
    expect(clockLabel(t, { turns: 2 })).toBe('時鐘：短針指著 1，長針指著 12。時鐘外面有短針跳過的弧線。');
  });

  it('the sky words describe the picture, never the part of the day', () => {
    for (const p of DAY_PARTS) expect(DAY_PARTS.some((q) => skyLook(p).includes(partWord(q)))).toBe(false);
  });

  it('each rung ends with one sentence of math, not 剛剛你發現了', () => {
    for (let k = 0; k < CLOCK_LEVELS.length; k++) {
      expect(findingLine(k)).not.toMatch(/^剛剛你發現了/);
      expect(findingLine(k)).toMatch(/。$/);
    }
  });
});
