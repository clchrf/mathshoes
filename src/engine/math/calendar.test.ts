import { describe, expect, it } from 'vitest';
import {
  CALENDAR_PIECE,
  MONTH_DAYS,
  answerValue,
  calendarHints,
  calendarOptions,
  calendarTask,
  dateOptions,
  dateValue,
  dayOfValue,
  fitsRung,
  isCalendarTask,
  monthGrid,
  retryLine,
  rowOf,
  stripCards,
  taskKey,
  weekdayOf,
  weekdayOptions,
  weekdayWord,
  type CalendarTask,
  type SampleMonth,
} from './calendar';

const MAY: SampleMonth = { month: 5, days: 31, first: 4 }; // 5 月 1 日 is a 星期四
const all = (level: number) => Array.from({ length: 200 }, (_, k) => Array.from({ length: CALENDAR_PIECE }, (_, slot) => calendarTask(level, k + 1, slot))).flat();
/** The day word: 8 日 (not 18 日, and not the 8 of 8 月). */
const has = (p: string, n: number) => new RegExp(`(?<!\\d)${n}\\s*日`).test(p);
/** The words that would give a task's answer away. */
function answerWords(t: CalendarTask): (p: string) => boolean {
  const a = Number(answerValue(t));
  switch (t.kind) {
    case 'near': {
      const c = stripCards(t)[t.at + t.rel];
      return t.ask === 'day' ? (p) => has(p, c.day) : t.ask === 'weekday' ? (p) => p.includes(weekdayWord(c.wd)) : (p) => has(p, c.day);
    }
    case 'date':
    case 'week':
      return (p) => has(p, dayOfValue(a));
    default:
      return (p) => p.includes(weekdayWord(a)) || p.includes(`「${weekdayWord(a).slice(2)}」`) || (a === 0 && p.includes('星期天'));
  }
}

describe('月曆 engine', () => {
  it('lays a month out in rows of seven, starting on 日', () => {
    const grid = monthGrid(MAY);
    expect(grid).toHaveLength(5);
    expect(grid[0]).toEqual([null, null, null, null, 1, 2, 3]);
    expect(grid[1]).toEqual([4, 5, 6, 7, 8, 9, 10]);
    expect(grid[4]).toEqual([25, 26, 27, 28, 29, 30, 31]);
    expect(weekdayOf(MAY, 8)).toBe(4); // 星期四
    expect(rowOf(MAY, 8)).toBe(1);
    expect(monthGrid({ month: 8, days: 31, first: 5 })).toHaveLength(6);
  });

  it('never uses the device date, and leaves 2 月 out', () => {
    const files = import.meta.glob(['/src/engine/math/calendar.ts', '/src/features/games/calendar/*.tsx', '!/src/features/games/calendar/*.test.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(files)).toHaveLength(3);
    for (const [f, raw] of Object.entries(files)) expect(raw.replace(/\/\/.*$/gm, ''), f).not.toMatch(/new Date|Date\.now|getDate|getDay|toLocaleDate/);
    expect(MONTH_DAYS[2]).toBeUndefined();
    for (const t of [...all(1), ...all(2), ...all(3)]) if (t.kind !== 'near') expect(t.cal.days).toBe(MONTH_DAYS[t.cal.month]);
  });

  it('幾月幾日 options: the date, the month and day swapped, the header read as the day; earlier → later', () => {
    expect(dateOptions(MAY, 8)).toEqual([dateValue(5, 4), dateValue(5, 8), dateValue(8, 5)]);
    // 5 月 20 日 (星期二, in row 4): no month 20, so the header (2 日) and the row (4 日)
    expect(dateOptions(MAY, 20)).toEqual([dateValue(5, 2), dateValue(5, 4), dateValue(5, 20)]);
    for (const t of all(1)) {
      if (t.kind !== 'date') throw new Error(t.kind);
      expect(t.options).toEqual([...t.options].sort((a, b) => a - b));
      if (t.day <= 12) expect(t.options).toContain(dateValue(t.day, t.cal.month));
      expect(t.options.every((v) => dayOfValue(v) >= 1 && dayOfValue(v) <= 31)).toBe(true);
    }
  });

  it('星期幾 options: four, 日 → 六, with the row and the day number read as the weekday', () => {
    // 5 月 8 日 is 星期四 in row 2: 星期二 (the row) is there
    expect(weekdayOptions(MAY, 8)).toEqual([2, 3, 4, 5]);
    // 5 月 3 日 is 星期六 in row 1: 星期一 (the row), 星期三 (the day number), 星期五 next to it
    expect(weekdayOptions(MAY, 3)).toEqual([1, 3, 5, 6]);
    for (const t of all(2)) {
      if (t.kind !== 'weekday') throw new Error(t.kind);
      expect(new Set(t.options).size).toBe(4);
      expect(t.options).toEqual([...t.options].sort((a, b) => a - b));
      expect(t.options).toContain(weekdayOf(t.cal, t.day));
    }
  });

  it('rung 0: 昨天 and 明天 are always both options; the strip stays inside one week', () => {
    for (const t of all(0)) {
      if (t.kind !== 'near') throw new Error(t.kind);
      const cards = stripCards(t);
      expect(cards[0].wd).toBeGreaterThanOrEqual(0);
      expect(cards[3].wd).toBeLessThanOrEqual(6);
      expect(cards[0].day).toBeGreaterThanOrEqual(1);
      const values = calendarOptions(t).map((o) => o.value);
      const pickOf = (i: number) => String(t.ask === 'day' ? cards[i].day : t.ask === 'weekday' ? cards[i].wd : i);
      expect(values).toContain(pickOf(t.at - 1));
      expect(values).toContain(pickOf(t.at + 1));
      expect(answerValue(t)).toBe(pickOf(t.at + t.rel));
    }
    // the first three slots ask 明天是幾日？ 昨天是星期幾？ 哪一張……？
    expect([0, 1, 2].map((s) => (calendarTask(0, 5, s) as { ask: string }).ask)).toEqual(['day', 'weekday', 'card']);
  });

  it('rung 3: +7 stays in the month and options hold +6; the wrap is 六 → 日 and 日 → 六', () => {
    for (const t of all(3)) {
      if (t.kind === 'week') {
        expect(t.day + 7).toBeLessThanOrEqual(t.cal.days);
        expect(t.options).toContain(dateValue(t.cal.month, t.day + 6));
        expect(weekdayOf(t.cal, dayOfValue(Number(answerValue(t))))).toBe(weekdayOf(t.cal, t.day));
      } else if (t.kind === 'wrap') {
        expect(answerValue(t)).toBe(t.rel === 1 ? '0' : '6');
        expect(t.options).toEqual([0, 1, 5, 6]);
      } else throw new Error(t.kind);
    }
  });

  it('every task is valid, fits its rung, and a slot never repeats the task before it', () => {
    for (const level of [0, 1, 2, 3])
      for (const t of all(level)) {
        expect(isCalendarTask(t), JSON.stringify(t)).toBe(true);
        expect(fitsRung(t, level)).toBe(true);
        expect(calendarOptions(t).map((o) => o.value)).toContain(answerValue(t));
      }
    const t = calendarTask(2, 9, 1);
    expect(taskKey(calendarTask(2, 9, 1, t))).not.toBe(taskKey(t));
    expect(isCalendarTask({ kind: 'date', cal: { month: 2, days: 28, first: 0 }, day: 3, options: [] })).toBe(false);
    expect(isCalendarTask({ kind: 'weekday', cal: { month: 4, days: 31, first: 0 }, day: 3, options: [0, 1, 2, 3] })).toBe(false); // 4 月 has 30 days
  });

  it('hints 1–4 and the lines after a wrong answer never give the answer; hint 5 does', () => {
    for (const level of [0, 1, 2, 3])
      for (const t of all(level)) {
        const leaks = answerWords(t);
        const hints = calendarHints(t);
        expect(hints).toHaveLength(5);
        hints.slice(0, 4).forEach((h, i) => expect(leaks(h), `${taskKey(t)} hint ${i + 1}: ${h}`).toBe(false));
        if (!(t.kind === 'near' && t.ask === 'card')) expect(leaks(hints[4]), `${taskKey(t)} hint 5`).toBe(true);
        for (const o of calendarOptions(t))
          if (o.value !== answerValue(t)) {
            const line = retryLine(t, o.value);
            expect(line.startsWith('你選了'), line).toBe(true);
            expect(line).not.toMatch(/答錯/);
            expect(leaks(line), `${taskKey(t)}: ${line}`).toBe(false);
          }
      }
  });

  it('the kind observations: 昨天／明天 swapped, the month and day swapped, the row read as the weekday, 7 cells counted from today', () => {
    const near: CalendarTask = { kind: 'near', ask: 'day', rel: 1, day: 8, wd: 4, at: 1 };
    expect(retryLine(near, '7')).toBe('你選了 7 日。這是昨天：已經過去的那一天，在今天的左邊。明天還沒到，在今天的另一邊。');
    expect(retryLine(near, '8')).toBe('你選了 8 日。這是今天，青蛙貼紙貼著的那一天。明天是今天過完的下一天。');
    const date: CalendarTask = { kind: 'date', cal: MAY, day: 8, options: dateOptions(MAY, 8) };
    expect(retryLine(date, String(dateValue(8, 5)))).toBe('你選了 8 月 5 日。8 月 5 日是 8 月裡的一天。這一頁月曆是幾月，要看最上面寫的字。');
    expect(retryLine(date, String(dateValue(5, 4)))).toBe('你選了 5 月 4 日。最上面一排寫的是星期幾，「四」是星期四，不是 4 日。幾日要看圈起來的格子裡寫的數。');
    const wd: CalendarTask = { kind: 'weekday', cal: MAY, day: 8, options: weekdayOptions(MAY, 8) };
    expect(retryLine(wd, '2')).toBe('你選了星期二。8 日在月曆的第 2 排，第幾排不是星期幾。從 8 日的格子往上看，最上面一排寫的字才是星期幾。');
    const week: CalendarTask = { kind: 'week', cal: MAY, day: 8, options: [501, 514, 515] };
    expect(isCalendarTask(week)).toBe(true);
    expect(retryLine(week, '514')).toBe('你選了 5 月 14 日。14 日是星期三，今天 8 日是星期四。過了一個星期，又會是星期幾呢？');
    expect(retryLine(week, '501')).toBe('你選了 5 月 1 日。1 日在 8 日的上面一排，是一個星期以前。再過一個星期，是一個星期以後。');
  });
});
