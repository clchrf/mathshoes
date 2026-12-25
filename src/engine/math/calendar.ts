// Pure logic for 月曆 (calendar): 今天、明天、昨天 on a strip of days, reading
// 幾月幾日 and 星期幾 on a month page, and the week of 7 days (再過一個星期; the
// day after 星期六 is 星期日 again).
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md §4):
//   N-1-6   「日常時間用語：以操作活動為主。簡單日期報讀「幾月幾日」；「明天」、
//            「今天」、「昨天」……」(n-I-9)
//   N-2-14  「時間：「年」、「月」、「星期」、「日」。理解所列時間單位之關係與約定。」
//            (n-I-9; its note: 可觀察月曆結構模式)
// Covered: 今天／明天／昨天, 幾月幾日, 星期幾, and that a week is 7 days (one row
// of the month page; the weekdays repeat). Not covered: 年, how many days a
// month has, 2 月, dates across two months, and the real calendar.
//
// Rungs (CALENDAR_LEVELS), each a short piece of CALENDAR_PIECE tasks:
//   0  今天明天昨天  a strip of 4 day cards, earlier on the left, later on the
//                   right; a frog sticker marks 今天. 明天是幾日？ 昨天是星期幾？
//                   哪一張是明天？ The misconception to meet: 昨天 and 明天
//                   swapped; both are always options
//   1  幾月幾日      a day on the month page is circled: 這一天是幾月幾日？ The
//                   month and the day swapped (8 月 5 日 for 5 月 8 日) and the
//                   weekday header read as the day (星期四 → 5 月 4 日) or the row
//                   (第 2 排 → 5 月 2 日) are options
//   2  星期幾        5 月 8 日是星期幾？ find the cell, then read the header of its
//                   column. The row number (第 2 排 → 星期二) and the day number
//                   (3 日 → 星期三) read as the weekday are options
//   3  一星期有 7 天  再過一個星期 (+7: the same column, one row down; 7 cells
//                   counted from today is an option) and the day after 星期六 /
//                   before 星期日 (the week starts again on the next row)
//
// The calendar is a SAMPLE month made here (示範月曆), never the device's date:
// every child gets the same kind of task whatever day it really is, nothing
// on the screen is about the child's own day, and a child is never "wrong
// about today". The frog sticker marks a pretend 今天 (我們假裝……是今天; the
// questions say 如果今天是……). No `new Date()`, no `Date.now()`.
// The week starts on 日, as Taiwanese school calendars do: 日 一 二 三 四 五 六.
// Options in time order: days and dates small → large, weekdays 日 → 六,
// cards left → right (CLAUDE.md §5). Hints 1–4 and every name never say the
// answer; only hint 5 and the lines said after a right answer do.
// Child text says 幾月幾日 (the textbook's words); 幾號 is said once, in the
// finding of rung 1, and 星期天 once, in the finding of rung 2.

/* ------------------------------------------------------------------ types */

/** 0 = 日 (Sunday) … 6 = 六 (Saturday): the columns of the month page, left → right. */
export type Weekday = number;

/** A sample month: its number, its length and the weekday of day 1. */
export interface SampleMonth {
  month: number;
  days: number;
  first: Weekday;
}

/** Rung 0: four day cards in a row; today is card `at`. */
export interface NearTask {
  kind: 'near';
  /** 明天是幾日？ · 昨天是星期幾？ · 哪一張是明天？ */
  ask: 'day' | 'weekday' | 'card';
  /** 1 = 明天, −1 = 昨天 */
  rel: 1 | -1;
  /** today's day number and weekday */
  day: number;
  wd: Weekday;
  /** today's card (1 or 2 of 0–3) */
  at: number;
}
/** Rung 1: a circled day; 這一天是幾月幾日？ */
export interface DateTask {
  kind: 'date';
  cal: SampleMonth;
  day: number;
  /** dates (month × 100 + day), ascending */
  options: number[];
}
/** Rung 2: 5 月 8 日是星期幾？ */
export interface WeekdayTask {
  kind: 'weekday';
  cal: SampleMonth;
  day: number;
  /** weekdays, 日 → 六 */
  options: Weekday[];
}
/** Rung 3: 如果今天是 5 月 8 日，再過一個星期是幾月幾日？ */
export interface WeekTask {
  kind: 'week';
  cal: SampleMonth;
  /** today */
  day: number;
  /** dates (month × 100 + day), ascending */
  options: number[];
}
/** Rung 3: 如果今天是星期六，明天是星期幾？ (or 星期日 and 昨天): the week starts again. */
export interface WrapTask {
  kind: 'wrap';
  cal: SampleMonth;
  /** today: a 星期六 when rel = 1, a 星期日 when rel = −1 */
  day: number;
  rel: 1 | -1;
  /** weekdays, 日 → 六 */
  options: Weekday[];
}

export type CalendarTask = NearTask | DateTask | WeekdayTask | WeekTask | WrapTask;
export type CalendarKind = CalendarTask['kind'];
export const CALENDAR_KINDS: CalendarKind[] = ['near', 'date', 'weekday', 'week', 'wrap'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const CALENDAR_LEVELS = ['今天、明天、昨天', '幾月幾日', '星期幾', '一個星期有 7 天'];
/** Tasks in one short piece. */
export const CALENDAR_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const CALENDAR_SKILLS: string[][] = [['G14'], ['G15'], ['G16'], ['G17']];
/** Day cards on the strip of rung 0. */
export const STRIP = 4;
/** The header of the month page, left → right. */
export const WEEKDAY_CHARS = ['日', '一', '二', '三', '四', '五', '六'] as const;
/**
 * Sample months and their lengths. 2 月 is left out on purpose: its length
 * changes from year to year, and the game has no year.
 */
export const MONTH_DAYS: Record<number, number> = { 1: 31, 3: 31, 4: 30, 5: 31, 6: 30, 7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31 };
const MONTHS = Object.keys(MONTH_DAYS).map(Number);

export const clampCalendarLevel = (level: number) => Math.max(0, Math.min(CALENDAR_LEVELS.length - 1, Math.round(level) || 0));

/* ---------------------------------------------------------------- random */

/** Small deterministic PRNG (mulberry32): the same seed gives the same task. */
function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const pick = <T>(rand: Rand, list: T[]): T => list[Math.floor(rand() * list.length)] ?? list[0];
const between = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const range = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);

/* -------------------------------------------------------- calendar math */

export const weekdayOf = (cal: SampleMonth, day: number): Weekday => (cal.first + day - 1) % 7;
/** The row of the month page a day is on (0 = the first row under the header). */
export const rowOf = (cal: SampleMonth, day: number) => Math.floor((cal.first + day - 1) / 7);
export const rowCount = (cal: SampleMonth) => Math.ceil((cal.first + cal.days) / 7);
/** The month page: rows of 7 cells, a day number or null (no day there). */
export function monthGrid(cal: SampleMonth): Array<Array<number | null>> {
  return Array.from({ length: rowCount(cal) }, (_, r) =>
    Array.from({ length: 7 }, (_, c) => {
      const d = r * 7 + c - cal.first + 1;
      return d >= 1 && d <= cal.days ? d : null;
    }),
  );
}
/** A date as one number: month × 100 + day (so dates sort in time order). */
export const dateValue = (month: number, day: number) => month * 100 + day;
export const monthOfValue = (v: number) => Math.floor(v / 100);
export const dayOfValue = (v: number) => v % 100;

/* ---------------------------------------------------------------- words */

export const weekdayWord = (w: Weekday) => `星期${WEEKDAY_CHARS[((w % 7) + 7) % 7]}`;
export const dayWord = (d: number) => `${d} 日`;
export const dateWord = (month: number, day: number) => `${month} 月 ${day} 日`;
export const valueWord = (v: number) => dateWord(monthOfValue(v), dayOfValue(v));
export const monthWord = (m: number) => `${m} 月`;
const relWord = (rel: 1 | -1) => (rel === 1 ? '明天' : '昨天');

/* ------------------------------------------------------------ the tasks */

function sampleMonth(rand: Rand): SampleMonth {
  const month = pick(rand, MONTHS);
  return { month, days: MONTH_DAYS[month], first: between(rand, 0, 6) };
}

/** Rung 0: the strip stays inside one week (日 … 六), so left → right is also 日 → 六. */
function nearTask(rand: Rand, slot: number): NearTask {
  const ask: NearTask['ask'] = slot === 0 ? 'day' : slot === 1 ? 'weekday' : slot === 2 ? 'card' : pick(rand, ['day', 'weekday'] as const);
  const rel: 1 | -1 = slot === 0 ? 1 : slot === 1 ? -1 : slot === 2 ? pick(rand, [1, -1] as const) : ask === 'day' ? -1 : 1;
  const at = pick(rand, [1, 2]);
  const wd = between(rand, at, at + 3);
  const day = between(rand, at + 1, 28 - (STRIP - 1 - at));
  return { kind: 'near', ask, rel, day, wd, at };
}

/** The strip of rung 0: each card's day and weekday, left → right. */
export const stripCards = (t: NearTask) => Array.from({ length: STRIP }, (_, i) => ({ day: t.day - t.at + i, wd: t.wd - t.at + i, today: i === t.at }));

/**
 * Rung 1 options: the date, the month and the day swapped (when the day can
 * be a month), the weekday header read as the day (星期四 → 4 日), the row
 * read as the day (第 2 排 → 2 日), then the days next to it.
 */
export function dateOptions(cal: SampleMonth, day: number): number[] {
  const answer = dateValue(cal.month, day);
  const wd = weekdayOf(cal, day);
  const ideas = [
    day <= 12 && day !== cal.month ? dateValue(day, cal.month) : null,
    wd >= 1 ? dateValue(cal.month, wd) : null,
    dateValue(cal.month, rowOf(cal, day) + 1),
    day + 1 <= cal.days ? dateValue(cal.month, day + 1) : null,
    day - 1 >= 1 ? dateValue(cal.month, day - 1) : null,
  ];
  const out = [answer];
  for (const v of ideas) if (v !== null && !out.includes(v) && out.length < 3) out.push(v);
  return out.sort((a, b) => a - b);
}
/** Rung 1 days by slot: a day that can be a month (so the swap is an option), then a larger one. */
function dateTask(rand: Rand, slot: number): DateTask {
  const cal = sampleMonth(rand);
  const small = range(1, 12).filter((d) => d !== cal.month);
  const day = slot === 1 ? between(rand, 13, cal.days) : slot === 3 ? pick(rand, [...small, ...range(13, cal.days)]) : pick(rand, small);
  return { kind: 'date', cal, day, options: dateOptions(cal, day) };
}

/**
 * Rung 2 options (four): the weekday, the row read as the weekday (第 2 排 →
 * 星期二), the day number read as the weekday (3 日 → 星期三), then the
 * columns next to it; 日 → 六.
 */
export function weekdayOptions(cal: SampleMonth, day: number): Weekday[] {
  const w = weekdayOf(cal, day);
  const row = rowOf(cal, day) + 1;
  // then the nearest columns, right before left
  const near = [1, 2, 3, 4, 5, 6].flatMap((k) => [w + k, w - k]).filter((v) => v >= 0 && v <= 6);
  const ideas = [row <= 6 ? row : null, day <= 6 ? day : null, ...near];
  const out = [w];
  for (const v of ideas) if (v !== null && !out.includes(v) && out.length < 4) out.push(v);
  return out.sort((a, b) => a - b);
}
/** Rung 2 days by slot: the first rows, a day 1–6 (its number is not its weekday), later rows, any. */
function weekdayTask(rand: Rand, slot: number): WeekdayTask {
  const cal = sampleMonth(rand);
  const all = range(1, cal.days);
  const lists = [
    all.filter((d) => rowOf(cal, d) === 1),
    all.filter((d) => d <= 6 && d !== weekdayOf(cal, d)),
    all.filter((d) => rowOf(cal, d) >= 2),
    all.filter((d) => d >= 7),
  ];
  const list = lists[slot].length ? lists[slot] : all;
  const day = pick(rand, list);
  return { kind: 'weekday', cal, day, options: weekdayOptions(cal, day) };
}

/**
 * 再過一個星期 options: one week later, 7 cells counted from today itself (+6)
 * and one week earlier (−7), or 明天 (+1) when there is no week before.
 */
export function weekOptions(cal: SampleMonth, day: number): number[] {
  const other = day - 7 >= 1 ? day - 7 : day + 1;
  return [other, day + 6, day + 7].sort((a, b) => a - b).map((d) => dateValue(cal.month, d));
}
function weekTask(rand: Rand, slot: number): WeekTask {
  const cal = sampleMonth(rand);
  // slot 0: in the first week (nothing a week before); slot 2: further down the page
  const day = slot === 0 ? between(rand, 2, 7) : between(rand, 8, cal.days - 7);
  return { kind: 'week', cal, day, options: weekOptions(cal, day) };
}

/** The four weekdays a wrap task offers: today, the day it asks for, 昨天／明天 swapped, one day too far. */
export const WRAP_OPTIONS: Weekday[] = [0, 1, 5, 6];
function wrapTask(rand: Rand, slot: number): WrapTask {
  const rel: 1 | -1 = slot === 1 ? 1 : -1;
  const cal = sampleMonth(rand);
  const want = rel === 1 ? 6 : 0;
  // 星期六 with a day after it in the month, or 星期日 with a day before it
  const days = range(1, cal.days).filter((d) => weekdayOf(cal, d) === want && (rel === 1 ? d + 1 <= cal.days : d >= 2));
  return { kind: 'wrap', cal, day: pick(rand, days), rel, options: WRAP_OPTIONS };
}

/** A short key: two tasks with the same key look the same to the child. */
export function taskKey(t: CalendarTask): string {
  if (t.kind === 'near') return `n:${t.ask}${t.rel}:${t.day}/${t.wd}/${t.at}`;
  return `${t.kind[0]}${t.kind === 'wrap' ? t.rel : ''}:${t.cal.month}/${t.cal.first}/${t.day}`;
}

/** The task for one slot (0 … CALENDAR_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function calendarTask(level: number, seed: number, slot: number, prev?: CalendarTask): CalendarTask {
  const rung = clampCalendarLevel(level);
  const i = Math.max(0, Math.min(CALENDAR_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed * 7 + i);
  const make = (): CalendarTask => (rung === 0 ? nearTask(rand, i) : rung === 1 ? dateTask(rand, i) : rung === 2 ? weekdayTask(rand, i) : i % 2 === 0 ? weekTask(rand, i) : wrapTask(rand, i));
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/** Whether a task belongs on a rung (a saved state of another rung starts over). */
export function fitsRung(t: CalendarTask, level: number): boolean {
  const rung = clampCalendarLevel(level);
  return rung === 0 ? t.kind === 'near' : rung === 1 ? t.kind === 'date' : rung === 2 ? t.kind === 'weekday' : t.kind === 'week' || t.kind === 'wrap';
}

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const isCal = (c: unknown): c is SampleMonth => {
  const m = c as SampleMonth | undefined;
  return !!m && typeof m === 'object' && int(m.month, 1, 12) && MONTH_DAYS[m.month] === m.days && int(m.first, 0, 6);
};
const ascending = (o: unknown, n: number, ok: (k: unknown) => boolean): o is number[] => Array.isArray(o) && o.length === n && o.every(ok) && o.every((v, i) => i === 0 || o[i - 1] < v);
const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** A saved task we can show again, or false. */
export function isCalendarTask(raw: unknown): raw is CalendarTask {
  const t = raw as CalendarTask | undefined;
  if (!t || typeof t !== 'object' || !CALENDAR_KINDS.includes(t.kind)) return false;
  if (t.kind === 'near')
    return (
      (['day', 'weekday', 'card'] as unknown[]).includes(t.ask) &&
      (t.rel === 1 || t.rel === -1) &&
      int(t.at, 1, 2) &&
      int(t.wd, t.at, t.at + 3) &&
      int(t.day, t.at + 1, 28 - (STRIP - 1 - t.at))
    );
  if (!isCal(t.cal) || !int(t.day, 1, t.cal.days)) return false;
  switch (t.kind) {
    case 'date':
      return ascending(t.options, 3, (k) => int(k, 101, 1231)) && same(t.options, dateOptions(t.cal, t.day));
    case 'weekday':
      return ascending(t.options, 4, (k) => int(k, 0, 6)) && same(t.options, weekdayOptions(t.cal, t.day));
    case 'week':
      return t.day + 7 <= t.cal.days && ascending(t.options, 3, (k) => int(k, 101, 1231)) && same(t.options, weekOptions(t.cal, t.day));
    case 'wrap':
      return (t.rel === 1 || t.rel === -1) && weekdayOf(t.cal, t.day) === (t.rel === 1 ? 6 : 0) && (t.rel === 1 ? t.day + 1 <= t.cal.days : t.day >= 2) && same(t.options, WRAP_OPTIONS);
  }
}

/** The answer, as the value of the option the child picks. */
export function answerValue(t: CalendarTask): string {
  switch (t.kind) {
    case 'near':
      return String(t.ask === 'day' ? t.day + t.rel : t.ask === 'weekday' ? t.wd + t.rel : t.at + t.rel);
    case 'date':
      return String(dateValue(t.cal.month, t.day));
    case 'weekday':
      return String(weekdayOf(t.cal, t.day));
    case 'week':
      return String(dateValue(t.cal.month, t.day + 7));
    case 'wrap':
      return String((weekdayOf(t.cal, t.day) + t.rel + 7) % 7);
  }
}

/** The options as the child sees them, in time order (cards: left → right). */
export function calendarOptions(t: CalendarTask): Array<{ value: string; label: string }> {
  if (t.kind === 'near') {
    const cards = stripCards(t);
    if (t.ask === 'day') return cards.map((c) => ({ value: String(c.day), label: dayWord(c.day) }));
    if (t.ask === 'weekday') return cards.map((c) => ({ value: String(c.wd), label: weekdayWord(c.wd) }));
    return cards.map((c, i) => ({ value: String(i), label: dayWord(c.day) }));
  }
  if (t.kind === 'date' || t.kind === 'week') return t.options.map((v) => ({ value: String(v), label: valueWord(v) }));
  return t.options.map((w) => ({ value: String(w), label: weekdayWord(w) }));
}

/** What a day card says, for the screen reader and 點擊朗讀 (never 昨天 or 明天 before it is found). */
export function cardWords(c: { day: number; wd: Weekday; today: boolean }, tag?: string): string {
  return `${weekdayWord(c.wd)}，${dayWord(c.day)}${c.today ? '，今天' : tag ? `，${tag}` : ''}`;
}

/* ----------------------------------------------------------- the words */

/** The question. */
export function askText(t: CalendarTask): string {
  switch (t.kind) {
    case 'near':
      return t.ask === 'day' ? `${relWord(t.rel)}是幾日？` : t.ask === 'weekday' ? `${relWord(t.rel)}是星期幾？` : `哪一張是${relWord(t.rel)}？`;
    case 'date':
      return '圈起來的這一天是幾月幾日？';
    case 'weekday':
      return `${dateWord(t.cal.month, t.day)}是星期幾？`;
    case 'week':
      return `如果今天是 ${dateWord(t.cal.month, t.day)}，再過一個星期是幾月幾日？`;
    case 'wrap':
      return t.rel === 1 ? '如果今天是星期六，明天是星期幾？' : '如果今天是星期日，昨天是星期幾？';
  }
}

/** Said when the task appears. */
export function lookLine(t: CalendarTask): string {
  if (t.kind === 'near') return `我們假裝青蛙貼紙那一天是今天。${askText(t)}`;
  if (t.kind === 'week' || t.kind === 'wrap') return `青蛙貼紙貼在今天。${askText(t)}`;
  return `這是一頁示範月曆。${askText(t)}`;
}

/** The strip's name (rung 0): what any strip has. */
export const STRIP_LABEL = '一排日子：左邊的比較早，右邊的比較晚。';
/** The month page's name: its title is the material the child reads, like the numerals of a clock. */
export const pageLabel = (cal: SampleMonth) => `示範月曆：${monthWord(cal.month)}`;

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function calendarHints(t: CalendarTask): string[] {
  switch (t.kind) {
    case 'near': {
      const word = relWord(t.rel);
      const side = t.rel === 1 ? '右邊' : '左邊';
      const cards = stripCards(t);
      const today = cards[t.at];
      const target = cards[t.at + t.rel];
      const found = t.ask === 'day' ? dayWord(target.day) : t.ask === 'weekday' ? weekdayWord(target.wd) : `${dayWord(target.day)}那一張`;
      return [
        '青蛙貼紙貼著的那一天是今天。先找到今天。',
        '這一排日子，左邊的比較早，右邊的比較晚。昨天已經過去了，明天還沒到。',
        '我畫了一個箭頭：往右走，日子越來越晚。',
        `今天是 ${dayWord(today.day)}，${weekdayWord(today.wd)}。${word}是今天${side}的那一張，就在今天旁邊。`,
        `${word}在今天的${side}：今天是 ${dayWord(today.day)}，${word}是 ${found}。`,
      ];
    }
    case 'date': {
      const m = t.cal.month;
      return [
        '月曆上有兩個地方要看：最上面寫著幾月，格子裡寫著幾日。',
        '先說月，再說日：先看月曆最上面的月，再看圈起來的格子裡寫的數。',
        '我把月曆最上面的月框起來了，圈起來的格子也框起來了。',
        `這一頁是 ${monthWord(m)}。圈起來的格子裡寫的數是幾，就是 ${monthWord(m)}幾日。`,
        `月曆最上面寫著 ${monthWord(m)}，圈起來的格子裡是 ${t.day}，所以是 ${dateWord(m, t.day)}。`,
      ];
    }
    case 'weekday': {
      const d = t.day;
      const up = d - 7 >= 1 ? `${dayWord(d)}的上面是 ${dayWord(d - 7)}，再往上走，一直走到最上面一排。` : `${dayWord(d)}的上面沒有日子了，再往上就是最上面一排。`;
      return [
        `月曆最上面一排寫的是星期：日、一、二、三、四、五、六。先找到 ${dayWord(d)}在哪一格。`,
        `找到 ${dayWord(d)}的格子，再往上看，看到最上面一排，那裡的字就是星期幾。`,
        `我把 ${dayWord(d)}圈起來，再把它上面的格子框起來，一直到最上面一排。`,
        up,
        `${dayWord(d)}的格子往上看，最上面一排寫著「${WEEKDAY_CHARS[weekdayOf(t.cal, d)]}」，所以 ${dateWord(t.cal.month, d)}是${weekdayWord(weekdayOf(t.cal, d))}。`,
      ];
    }
    case 'week': {
      const d = t.day;
      return [
        '月曆的一排有 7 格，是一個星期。先找到青蛙貼的今天。',
        '一個星期有 7 天。從今天的下一天開始，一天一天往後數 7 天。',
        '我從今天的下一天開始，在 7 個格子裡各點了一個點。',
        `從 ${dayWord(d)}的下一格開始數，數到第 7 個點，就在 ${dayWord(d)}的正下面：再過一個星期，又是同一個星期幾。`,
        `${dayWord(d)}再過 7 天：${d}＋7＝${d + 7}，是 ${dateWord(t.cal.month, d + 7)}，就在 ${dayWord(d)}的正下面。`,
      ];
    }
    case 'wrap':
      return t.rel === 1
        ? [
            '月曆最上面一排寫的是星期：日、一、二、三、四、五、六。先找到青蛙貼的今天。',
            '一個星期有 7 天：日、一、二、三、四、五、六，過完了，又是新的一個星期。',
            '月曆的一排是一個星期。這一排走完了，明天在下一排的最左邊，我把那一格框起來了。',
            '從框起來的那一格往上看，一直看到最上面一排的字。',
            '星期六過完了，就是新的一個星期：星期六的明天是星期日。',
          ]
        : [
            '月曆最上面一排寫的是星期：日、一、二、三、四、五、六。先找到青蛙貼的今天。',
            '一個星期有 7 天：日、一、二、三、四、五、六，過完了，又是新的一個星期。',
            '月曆的一排是一個星期。今天在這一排的最左邊，昨天在上一排的最右邊，我把那一格框起來了。',
            '從框起來的那一格往上看，一直看到最上面一排的字。',
            '星期日是一個星期的第一天。它的昨天，是上一個星期的最後一天：星期六。',
          ];
  }
}

/**
 * After a confirmed answer that does not match: what the chosen option is,
 * kindly, never the answer and never a guess at why.
 */
export function retryLine(t: CalendarTask, chosen: string): string {
  const c = Number(chosen);
  switch (t.kind) {
    case 'near': {
      const cards = stripCards(t);
      const i = t.ask === 'card' ? c : cards.findIndex((k) => (t.ask === 'day' ? k.day : k.wd) === c);
      const k = cards[i];
      const what = t.ask === 'card' ? `${dayWord(k.day)}那一張` : t.ask === 'day' ? dayWord(k.day) : weekdayWord(k.wd);
      const you = t.ask === 'weekday' ? `你選了${what}。` : `你選了 ${what}。`;
      if (i === t.at) return `${you}這是今天，青蛙貼紙貼著的那一天。${relWord(t.rel)}${t.rel === 1 ? '是今天過完的下一天' : '是今天的前一天'}。`;
      if (i === t.at - 1) return `${you}這是昨天：已經過去的那一天，在今天的左邊。${t.rel === 1 ? '明天還沒到，在今天的另一邊。' : ''}`.trim();
      if (i === t.at + 1) return `${you}這是明天：還沒到的那一天，在今天的右邊。${t.rel === -1 ? '昨天已經過去了，在今天的另一邊。' : ''}`.trim();
      return `${you}${i < t.at ? '從這一天到今天，已經過了兩天' : '從今天到這一天，要過兩天'}。${relWord(t.rel)}就在今天旁邊。`;
    }
    case 'date': {
      const cm = monthOfValue(c);
      const cd = dayOfValue(c);
      const you = `你選了 ${valueWord(c)}。`;
      if (cm !== t.cal.month) return `${you}${valueWord(c)}是 ${monthWord(cm)}裡的一天。這一頁月曆是幾月，要看最上面寫的字。`;
      const wd = weekdayOf(t.cal, t.day);
      if (cd === wd) return `${you}最上面一排寫的是星期幾，「${WEEKDAY_CHARS[cd]}」是${weekdayWord(cd)}，不是 ${dayWord(cd)}。幾日要看圈起來的格子裡寫的數。`;
      return `${you}${dayWord(cd)}的格子沒有圈起來。找到圈起來的那一格，看格子裡寫的數。`;
    }
    case 'weekday': {
      const d = t.day;
      const row = rowOf(t.cal, d) + 1;
      const you = `你選了${weekdayWord(c)}。`;
      const look = `從 ${dayWord(d)}的格子往上看，最上面一排寫的字才是星期幾。`;
      if (c === row) return `${you}${dayWord(d)}在月曆的第 ${row} 排，第幾排不是星期幾。${look}`;
      if (c === d) return `${you}${dayWord(d)}的 ${d} 是幾日，不是星期幾。${look}`;
      return `${you}從 ${dayWord(d)}的格子往上看，最上面寫的是「${WEEKDAY_CHARS[c]}」嗎？`;
    }
    case 'week': {
      const d = t.day;
      const cd = dayOfValue(c);
      const you = `你選了 ${valueWord(c)}。`;
      if (cd === d - 7) return `${you}${dayWord(cd)}在 ${dayWord(d)}的上面一排，是一個星期以前。再過一個星期，是一個星期以後。`;
      if (cd === d + 1) return `${you}${dayWord(cd)}是明天，只過了一天。一個星期有 7 天。`;
      return `${you}${dayWord(cd)}是${weekdayWord(weekdayOf(t.cal, cd))}，今天 ${dayWord(d)}是${weekdayWord(weekdayOf(t.cal, d))}。過了一個星期，又會是星期幾呢？`;
    }
    case 'wrap': {
      const today = weekdayOf(t.cal, t.day);
      const you = `你選了${weekdayWord(c)}。`;
      if (c === today) return `${you}${weekdayWord(c)}是今天，青蛙貼紙貼著的那一天。${t.rel === 1 ? '明天是今天過完的下一天。' : '昨天是今天的前一天。'}`;
      if (t.rel === 1)
        return c === 5 ? `${you}星期五在星期六的前面，是昨天，已經過去了。明天是還沒到的那一天。` : `${you}從星期六到星期一，要過兩天。明天只要過一天。`;
      return c === 1 ? `${you}星期一在星期日的後面，是明天，還沒到。昨天是已經過去的那一天。` : `${you}從星期五到星期日，要過兩天。昨天只差一天。`;
    }
  }
}

/** Said (and shown) after the answer is found. */
export function foundLine(t: CalendarTask): string {
  switch (t.kind) {
    case 'near': {
      const cards = stripCards(t);
      const today = cards[t.at];
      const target = cards[t.at + t.rel];
      const side = t.rel === 1 ? '明天在今天的右邊' : '昨天在今天的左邊';
      if (t.ask === 'day') return `${side}：今天是 ${dayWord(today.day)}，${relWord(t.rel)}是 ${dayWord(target.day)}。`;
      if (t.ask === 'weekday') return `${side}：今天是${weekdayWord(today.wd)}，${relWord(t.rel)}是${weekdayWord(target.wd)}。`;
      return `${side}：這一張是 ${dayWord(target.day)}，${weekdayWord(target.wd)}。`;
    }
    case 'date':
      return `月曆最上面寫著 ${monthWord(t.cal.month)}，圈起來的格子裡是 ${t.day}：是 ${dateWord(t.cal.month, t.day)}。`;
    case 'weekday': {
      const w = weekdayOf(t.cal, t.day);
      return `${dayWord(t.day)}的格子往上看，最上面一排寫著「${WEEKDAY_CHARS[w]}」：${dateWord(t.cal.month, t.day)}是${weekdayWord(w)}。`;
    }
    case 'week': {
      const d = t.day;
      return `${dayWord(d)}再過 7 天，${d}＋7＝${d + 7}：是 ${dateWord(t.cal.month, d + 7)}，和今天一樣是${weekdayWord(weekdayOf(t.cal, d))}。`;
    }
    case 'wrap':
      return t.rel === 1 ? '星期六的明天是星期日，又是新的一個星期，在下一排的最左邊。' : '星期日的昨天是星期六，是上一個星期的最後一天，在上一排的最右邊。';
  }
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampCalendarLevel(level)) {
    case 0:
      return '昨天在今天的左邊，明天在今天的右邊：左邊的日子比較早，右邊的比較晚。';
    case 1:
      return '先看月曆最上面的月，再看格子裡的日，先說月、再說日；8 日也可以說 8 號。';
    case 2:
      return '找到那一天的格子，往上看到最上面一排，就知道是星期幾；星期日也叫星期天。';
    default:
      return '一個星期有 7 天：再過一個星期，在月曆的下一排，還是同一個星期幾；星期六過完了，又是星期日。';
  }
}

/* ------------------------------------------------------- the marks */

/** What the month page marks for a task (rungs 1–3), by hint level; never text. */
export interface PageMarks {
  /** the day circled (rung 1: always) */
  ring: number | null;
  /** the pretend today (frog sticker) */
  today: number | null;
  /** a dashed box around the month's title */
  title: boolean;
  /** a column lit up from row `colRow` to its header */
  col: Weekday | null;
  colRow: number;
  /** a dashed box around one cell */
  focus: number | null;
  /** a dot in each of these days */
  dots: number[];
}
export function pageMarks(t: CalendarTask, hint: number, solved: boolean): PageMarks {
  const none: PageMarks = { ring: null, today: null, title: false, col: null, colRow: 0, focus: null, dots: [] };
  const h = solved ? 0 : hint;
  switch (t.kind) {
    case 'near':
      return none;
    case 'date':
      return { ...none, ring: t.day, title: h >= 3, focus: h >= 3 ? t.day : null };
    case 'weekday':
      return { ...none, ring: h >= 3 || solved ? t.day : null, col: h >= 3 || solved ? weekdayOf(t.cal, t.day) : null, colRow: rowOf(t.cal, t.day) };
    case 'week':
      // the column from the header down to one week later
      return { ...none, today: t.day, dots: h >= 3 || solved ? range(t.day + 1, t.day + 7) : [], col: h >= 4 || solved ? weekdayOf(t.cal, t.day) : null, colRow: rowOf(t.cal, t.day + 7) };
    case 'wrap': {
      const other = t.day + t.rel;
      return { ...none, today: t.day, focus: h >= 3 || solved ? other : null, col: h >= 4 || solved ? weekdayOf(t.cal, other) : null, colRow: rowOf(t.cal, other) };
    }
  }
}
