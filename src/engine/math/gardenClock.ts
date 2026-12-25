// Pure logic for 花園時鐘 (garden-clock): the parts of a day in order, reading
// whole and half hours on a clock face, and counting the whole hours between
// two times.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md §4):
//   N-1-6   「日常時間用語：以操作活動為主。…「上午」、「中午」、「下午」、「晚上」。
//            簡單時刻報讀「整點」與「半點」。」(n-I-9)
//   N-2-13  「鐘面的時刻：…以鐘面時針與分針之位置認識「幾時幾分」。含兩整時時刻之間的
//            整時點數（時間加減的前置經驗）。」(n-I-9)
// Covered here: 上午｜中午｜下午｜晚上 in order (and the day starting again),
// 整點 and 半點 on a 12-hour clock face, setting a whole hour with buttons,
// and counting the whole hours between two whole hours. Not covered: dates
// (幾月幾日), 今天／明天／昨天, minutes other than :00 and :30 (幾時幾分),
// 24-hour times, and the units of N-2-14.
//
// Rungs (CLOCK_LEVELS), each a short piece of CLOCK_PIECE tasks:
//   0  一天的時段  a sky (the sun on its path from left to right, or the night)
//                 → 上午｜中午｜下午｜晚上; a row of day pictures with one ?
//                 (the last row goes on into the next day: the day repeats)
//   1  整點        read a whole hour; the 12 the long hand points at is always
//                 an option (reading the long hand); then set the clock to a
//                 whole hour with 往回一小時｜往前一小時
//   2  半點        read a half hour. The misconception to meet: at 3 點半 the
//                 short hand is between 3 and 4, and children say 4 點半, so
//                 (H + 1) 點半 is always an option; one whole hour in between
//   3  過了幾個小時 from one whole hour to another: move the clock one hour at a
//                 time; the count is the jumps, not the numbers (2、3、4、5 are
//                 four numbers but three hours); the last one goes past 12
//
// No timers, nothing counts right answers, never the device's real time.
// Options in time order: small → large, left → right (CLAUDE.md §5). Hints
// 1–4, the pictures' names and the status lines never name the answer (the
// time read, the part of the day, the number of hours); only hint 5 and the
// lines said after a right answer do. Numbers are digits with spaces
// (3 點半): the speech manager reads them (2 點 → 兩點).

/* ------------------------------------------------------------------ types */

export type DayPart = 'morning' | 'noon' | 'afternoon' | 'night';
/** The parts of a day, in order. */
export const DAY_PARTS: DayPart[] = ['morning', 'noon', 'afternoon', 'night'];

/** Rung 0: which part of the day is this sky? */
export interface SkyTask {
  kind: 'sky';
  part: DayPart;
}
/** Rung 0: a row of parts of the day (left → right) with one hidden. */
export interface StripTask {
  kind: 'strip';
  parts: DayPart[];
  /** the hidden one */
  gap: number;
}
/**
 * Rungs 1–2: what time is it? A time is a half-hour index: hour × 2, plus 1
 * for 點半 (3 點 = 6, 3 點半 = 7). Options are such indexes, ascending.
 */
export interface ReadTask {
  kind: 'read';
  at: number;
  options: number[];
}
/** Rung 1: set the clock from one whole hour to another. */
export interface SetTask {
  kind: 'set';
  from: number;
  to: number;
}
/** Rung 3: from one whole hour to another, how many hours? */
export interface HoursTask {
  kind: 'hours';
  from: number;
  to: number;
  answer: number;
  options: number[];
}

export type ClockTask = SkyTask | StripTask | ReadTask | SetTask | HoursTask;
export type ClockKind = ClockTask['kind'];
export const CLOCK_KINDS: ClockKind[] = ['sky', 'strip', 'read', 'set', 'hours'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const CLOCK_LEVELS = ['一天的時段（上午、中午、下午、晚上）', '整點（看時鐘、撥時鐘）', '半點（幾點半）', '過了幾個小時（兩個整點之間）'];
/** Tasks in one short piece. */
export const CLOCK_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const CLOCK_SKILLS: string[][] = [['G6'], ['G7'], ['G8'], ['G9']];
/** The kinds each rung gives. */
export const RUNG_KINDS: ClockKind[][] = [['sky', 'strip'], ['read', 'set'], ['read'], ['hours']];
/** How far 往回／往前 may turn a set-the-clock task (hours either way). */
export const SET_TURNS = 11;

export const clampClockLevel = (level: number) => Math.max(0, Math.min(CLOCK_LEVELS.length - 1, Math.round(level) || 0));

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

/* ----------------------------------------------------------- clock math */

/** An hour on a 12-hour clock face: …, 11, 12, 1, 2, … (13 → 1, 0 → 12). */
export const wrapHour = (h: number) => ((((Math.round(h) - 1) % 12) + 12) % 12) + 1;
export const hourOf = (at: number) => Math.floor(at / 2);
export const isHalf = (at: number) => at % 2 === 1;
/** A half-hour index from an hour and whether it is 點半. */
export const timeAt = (hour: number, half = false) => hour * 2 + (half ? 1 : 0);
/** Minutes past 12 o'clock that a clock face shows for a half-hour index. */
export const minutesOf = (at: number) => hourOf(at) * 60 + (isHalf(at) ? 30 : 0);
/** 3 點 · 3 點半 */
export const timeWord = (at: number) => `${hourOf(at)} 點${isHalf(at) ? '半' : ''}`;
/** How many hours forward from one whole hour to another (0–11). */
export const hoursForward = (from: number, to: number) => (((wrapHour(to) - wrapHour(from)) % 12) + 12) % 12;
/** The whole hours from `from`, one hour at a time, `n` jumps: [10, 11, 12, 1]. */
export const hourChain = (from: number, n: number) => Array.from({ length: n + 1 }, (_, i) => wrapHour(from + i));

/* ---------------------------------------------------------------- words */

const PART_WORD: Record<DayPart, string> = { morning: '上午', noon: '中午', afternoon: '下午', night: '晚上' };
/** 上午 · 中午 · 下午 · 晚上 */
export const partWord = (p: DayPart) => PART_WORD[p];
/** The parts of the day as options, in time order. */
export const PART_OPTIONS = DAY_PARTS.map((p) => ({ value: p, label: partWord(p) }));
const nextPart = (p: DayPart): DayPart => DAY_PARTS[(DAY_PARTS.indexOf(p) + 1) % 4];
const prevPart = (p: DayPart): DayPart => DAY_PARTS[(DAY_PARTS.indexOf(p) + 3) % 4];

/* ------------------------------------------------------------ the tasks */

/** Rung 0. Slot 0: any sky; 1: three parts in one day, one hidden; 2: 上午 or 下午 (the pair most alike); 3: five parts, into the next day, the last hidden. */
function dayTask(rand: Rand, slot: number): SkyTask | StripTask {
  if (slot === 0) return { kind: 'sky', part: pick(rand, DAY_PARTS) };
  if (slot === 2) return { kind: 'sky', part: pick(rand, ['morning', 'afternoon'] as DayPart[]) };
  if (slot === 1) {
    const start = between(rand, 0, 1);
    return { kind: 'strip', parts: DAY_PARTS.slice(start, start + 3), gap: between(rand, 0, 2) };
  }
  const start = between(rand, 0, 3);
  return { kind: 'strip', parts: Array.from({ length: 5 }, (_, i) => DAY_PARTS[(start + i) % 4]), gap: 4 };
}

/** Whole-hour options: the answer, the long hand's 12 and a neighbour; ascending. */
export function wholeOptions(hour: number, near: number): number[] {
  const step = hour === 1 ? 1 : hour === 11 ? -1 : near < 0.5 ? -1 : 1;
  return [hour, 12, hour + step].map((h) => timeAt(h)).sort((a, b) => a - b);
}
/** Half-hour options: H 點, H 點半 and (H + 1) 點半 (the hand between H and H + 1 read as H + 1). */
export const halfOptions = (hour: number): number[] => [timeAt(hour), timeAt(hour, true), timeAt(hour + 1, true)];
/** A whole hour among halves: H 點, H 點半, (H + 1) 點. */
export const mixedOptions = (hour: number): number[] => [timeAt(hour), timeAt(hour, true), timeAt(hour + 1)];

/** Hours read on a clock: never 12 (both hands on 12) and, where 6 is the long hand's number, never 6. */
const WHOLE_HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const HALF_HOURS = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11];

function readWhole(rand: Rand): ReadTask {
  const hour = pick(rand, WHOLE_HOURS);
  return { kind: 'read', at: timeAt(hour), options: wholeOptions(hour, rand()) };
}

/** Rung 1. Slots 0–2: read a whole hour; 3: set the clock (2–4 hours forward or back). */
function hourTask(rand: Rand, slot: number): ReadTask | SetTask {
  if (slot < 3) return readWhole(rand);
  const from = between(rand, 1, 12);
  const steps = between(rand, 2, 4) * (rand() < 0.6 ? 1 : -1);
  return { kind: 'set', from, to: wrapHour(from + steps) };
}

/** Rung 2. Slots 0, 1, 3: a half hour; 2: a whole hour among halves. */
function halfTask(rand: Rand, slot: number): ReadTask {
  const hour = pick(rand, HALF_HOURS);
  if (slot === 2) return { kind: 'read', at: timeAt(hour), options: mixedOptions(hour) };
  return { kind: 'read', at: timeAt(hour, true), options: halfOptions(hour) };
}

/** Rung 3. Slot 0: 2 hours; 1: 3; 2: 3 or 4; 3: 3 or 4 past 12. */
function hoursTask(rand: Rand, slot: number): HoursTask {
  const n = slot === 0 ? 2 : slot === 1 ? 3 : between(rand, 3, 4);
  const from = slot === 3 ? between(rand, 13 - n, 11) : between(rand, 1, 12 - n);
  return { kind: 'hours', from, to: wrapHour(from + n), answer: n, options: [n - 1, n, n + 1] };
}

/** A short key: two tasks with the same key look the same to the child. */
export function taskKey(t: ClockTask): string {
  switch (t.kind) {
    case 'sky':
      return `s:${t.part}`;
    case 'strip':
      return `r:${t.parts.join(',')}/${t.gap}`;
    case 'read':
      return `t:${t.at}`;
    case 'set':
      return `e:${t.from}>${t.to}`;
    case 'hours':
      return `h:${t.from}>${t.to}`;
  }
}

/** The task for one slot (0 … CLOCK_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function clockTask(level: number, seed: number, slot: number, prev?: ClockTask): ClockTask {
  const rung = clampClockLevel(level);
  const i = Math.max(0, Math.min(CLOCK_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed);
  const make = (): ClockTask => {
    if (rung === 0) return dayTask(rand, i);
    if (rung === 1) return hourTask(rand, i);
    if (rung === 2) return halfTask(rand, i);
    return hoursTask(rand, i);
  };
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const isPart = (p: unknown): p is DayPart => DAY_PARTS.includes(p as DayPart);
const ascending = (o: unknown, lo: number, hi: number): o is number[] => Array.isArray(o) && o.length === 3 && o.every((k) => int(k, lo, hi)) && o[0] < o[1] && o[1] < o[2];

/** A saved task we can show again (every derived number re-checked), or false. */
export function isClockTask(raw: unknown): raw is ClockTask {
  const t = raw as ClockTask | undefined;
  if (!t || typeof t !== 'object' || !CLOCK_KINDS.includes(t.kind)) return false;
  switch (t.kind) {
    case 'sky':
      return isPart(t.part);
    case 'strip':
      return Array.isArray(t.parts) && t.parts.length >= 3 && t.parts.length <= 5 && t.parts.every(isPart) && t.parts.every((p, i) => i === 0 || p === nextPart(t.parts[i - 1])) && int(t.gap, 0, t.parts.length - 1);
    case 'read':
      return int(t.at, 2, 23) && ascending(t.options, 2, 25) && t.options.includes(t.at);
    case 'set':
      return int(t.from, 1, 12) && int(t.to, 1, 12) && t.from !== t.to;
    case 'hours':
      return int(t.from, 1, 12) && int(t.to, 1, 12) && int(t.answer, 1, 11) && t.answer === hoursForward(t.from, t.to) && ascending(t.options, 0, 12) && t.options.includes(t.answer);
  }
}

/** For grown-ups and tests: the answer as the option value the child picks (set: the hour to set). */
export function answerValue(t: ClockTask): string {
  switch (t.kind) {
    case 'sky':
      return t.part;
    case 'strip':
      return t.parts[t.gap];
    case 'read':
      return String(t.at);
    case 'set':
      return String(t.to);
    case 'hours':
      return String(t.answer);
  }
}

/** The answer options as the child sees them (none for set: the clock is the answer). */
export function clockOptions(t: ClockTask): Array<{ value: string; label: string; speak?: string; numeric?: boolean }> {
  switch (t.kind) {
    case 'sky':
    case 'strip':
      return PART_OPTIONS;
    case 'read':
      return t.options.map((at) => ({ value: String(at), label: timeWord(at) }));
    case 'hours':
      return t.options.map((n) => ({ value: String(n), label: String(n), numeric: true, speak: `${n} 個小時` }));
    case 'set':
      return [];
  }
}

/* -------------------------------------------------- moving the clock */

/** The hour the short hand points at after `turns` presses (negative: 往回). */
export const turnedHour = (t: SetTask | HoursTask, turns: number) => wrapHour(t.from + turns);
/** Minutes the clock face shows (not wrapped, so the hands keep turning the same way). */
export const turnedMinutes = (t: SetTask | HoursTask, turns: number) => (t.from + turns) * 60;
/** How far 往前 may go: set — SET_TURNS; hours — one past the end, so "too far" can be seen. */
export const maxTurns = (t: SetTask | HoursTask) => (t.kind === 'set' ? SET_TURNS : t.answer + 1);
export const minTurns = (t: SetTask | HoursTask) => (t.kind === 'set' ? -SET_TURNS : 0);
/** The shorter way from one hour to another: +1 往前, −1 往回 (6 hours: 往前). */
export const wayTo = (from: number, to: number): 1 | -1 => (hoursForward(from, to) <= 6 ? 1 : -1);
/** Steps from `from` to `to` the shorter way (2–4 in a set task). */
export const stepsTo = (from: number, to: number) => {
  const f = hoursForward(from, to);
  return f <= 6 ? f : 12 - f;
};
/** Hint 4 of set: the clock one hour short of the target, coming from `from`. */
export const setDemoTurns = (t: SetTask) => wayTo(t.from, t.to) * (stepsTo(t.from, t.to) - 1);

export type HoursAt = 'before' | 'at' | 'past';
export function hoursStatus(t: HoursTask, turns: number): HoursAt {
  return turns === t.answer ? 'at' : turns < t.answer ? 'before' : 'past';
}
/** The clock's state in words (shown and read; never how many hours). */
export function hoursText(t: HoursTask, at: HoursAt): string {
  if (at === 'at') return `到 ${t.to} 點了！數一數，短針跳了幾次？`;
  if (at === 'past') return `超過 ${t.to} 點了。按「往回一小時」。`;
  return `還沒到 ${t.to} 點。`;
}

/* ----------------------------------------------------------- the words */

/** A short line over the question: what is already known (no answer in it). */
export function givenText(t: ClockTask): string | null {
  if (t.kind === 'strip') return t.parts.length > 3 ? '一天過完了，又是新的一天。' : '一天的時間，從左邊排到右邊。';
  return null;
}

/** The question. */
export function askText(t: ClockTask): string {
  switch (t.kind) {
    case 'sky':
      return '看看天空，現在是一天的什麼時候？';
    case 'strip':
      return '問號是什麼時候？';
    case 'read':
      return '時鐘上是幾點？';
    case 'set':
      return `把時鐘撥到 ${t.to} 點。`;
    case 'hours':
      return `從 ${t.from} 點到 ${t.to} 點，過了幾個小時？`;
  }
}

/** Said when the task appears. */
export function lookLine(t: ClockTask): string {
  if (t.kind === 'read') return `看看短針和長針。${askText(t)}`;
  return `${givenText(t) ?? ''}${askText(t)}`;
}

const SKY_LOOK: Record<DayPart, string> = {
  morning: '天空亮亮的。太陽在虛線的左邊，還沒走到最高的地方。',
  noon: '天空亮亮的。太陽在虛線最高的地方。',
  afternoon: '天空亮亮的。太陽在虛線的右邊，已經走過最高的地方。',
  night: '天空黑黑的，有月亮和星星，看不到太陽。',
};
/** What a sky looks like, in words (never the part of the day). */
export const skyLook = (p: DayPart) => SKY_LOOK[p];

/** The clock face in words: before the answer, only what any clock has (read) or where the hands are (set, hours). */
export function clockLabel(t: ReadTask | SetTask | HoursTask, state: { turns?: number; solved?: boolean } = {}): string {
  const hands = (h: number) => `短針指著 ${h}，長針指著 12。`;
  if (t.kind === 'read') {
    if (!state.solved) return '一個時鐘：數字圍成一圈，有一根短針和一根長針。';
    const h = hourOf(t.at);
    return isHalf(t.at) ? `時鐘：${timeWord(t.at)}。短針在 ${h} 和 ${wrapHour(h + 1)} 中間，長針指著 6。` : `時鐘：${timeWord(t.at)}。${hands(h)}`;
  }
  const turns = state.turns ?? 0;
  const at = `時鐘：${hands(turnedHour(t, turns))}`;
  return t.kind === 'hours' && turns > 0 ? `${at}時鐘外面有短針跳過的弧線。` : at;
}

/** The pictures of rung 0 in words. */
export function dayLabel(t: SkyTask | StripTask): string {
  if (t.kind === 'sky') return skyLook(t.part);
  return `${t.parts.length} 張圖，從左邊到右邊：${t.parts.map((p, i) => (i === t.gap ? '問號' : partWord(p))).join('、')}。`;
}

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function clockHints(t: ClockTask): string[] {
  switch (t.kind) {
    case 'sky': {
      const near: Record<DayPart, string> = {
        morning: '太陽還沒爬到最高的地方。最高的時候是中午，中午以前是什麼時候？',
        noon: '太陽不在左邊，也不在右邊：它在最高的地方。比上午晚，比下午早。',
        afternoon: '太陽已經走過最高的地方。最高的時候是中午，中午以後是什麼時候？',
        night: '天黑了，太陽下山了。下午過了以後，是什麼時候？',
      };
      const full: Record<DayPart, string> = {
        morning: '太陽在左邊，還沒爬到最高（中午），是上午。',
        noon: '太陽在最高的地方，是中午。',
        afternoon: '太陽已經過了最高的地方（中午），往右邊下去，是下午。',
        night: '天黑了，太陽下山了，是晚上。',
      };
      return [
        '看看天空：天是亮的還是黑的？太陽在哪裡？',
        '太陽每天從左邊出來，慢慢爬到最高，再往右邊下去，然後天就黑了。',
        '看虛線：太陽沿著它，從左邊走到右邊。圈起來的是最高的地方。',
        near[t.part],
        full[t.part],
      ];
    }
    case 'strip': {
      const ans = t.parts[t.gap];
      const before = t.gap > 0 ? t.parts[t.gap - 1] : null;
      const after = t.gap < t.parts.length - 1 ? t.parts[t.gap + 1] : null;
      const part = before ? `問號前面是${partWord(before)}。${partWord(before)}過了，接下來是什麼時候？` : `問號後面是${partWord(after!)}。${partWord(after!)}的前面是什麼時候？`;
      const wrap = t.parts.length > 3 ? '一天過完了，又是新的一天，從頭開始。' : '';
      return [
        '從左邊看到右邊：看看每一張圖的太陽和天空。',
        `一天的時間照順序走：太陽出來、爬到最高、往下走，最後天黑。${wrap}`,
        '我在圖的下面畫了箭頭：時間從左邊走到右邊。',
        part,
        before ? `${partWord(before)}過了，接下來是${partWord(ans)}。` : `${partWord(ans)}過了，接下來是${partWord(after!)}：問號是${partWord(ans)}。`,
      ];
    }
    case 'read': {
      const h = hourOf(t.at);
      if (isHalf(t.at))
        return [
          '先看長針：它指著哪裡？再看短針：它有沒有剛好指著一個數字？',
          '長針指著 6，走了半圈，是半點。短針在兩個數字中間時，要看它剛剛走過的那一個數字。',
          '看塗色的地方：短針在這兩個數字中間。它是從哪一個數字出發的？',
          '虛線是整點的時候短針在的地方。走了半個小時，短針才走到現在這裡。虛線指著哪一個數字？',
          `短針過了 ${h}，還沒到 ${wrapHour(h + 1)}；長針指著 6：是 ${timeWord(t.at)}。`,
        ];
      const mixed = t.options.some(isHalf);
      return [
        '時鐘上有兩根針：短針比較短、比較粗，長針比較長、比較細。先找到短針。',
        mixed ? '長針指著 12，是整點；長針指著 6，才是半點。短針指著哪一個數字，就是幾點。' : '短針指著哪一個數字，就是幾點。長針指著 12，就是整點。',
        '我把短針框起來了。順著短針看出去，它指著哪一個數字？',
        '我把短針畫長一點，一直畫到數字那裡。長針指著 12，是整點。短針碰到哪一個數字？',
        `短針指著 ${h}，長針指著 12：是 ${timeWord(t.at)}。`,
      ];
    }
    case 'set': {
      const way = wayTo(t.from, t.to) > 0 ? '往前' : '往回';
      return [
        `看看短針現在指著哪裡。要撥到 ${t.to} 點。`,
        `${t.to} 點的時候，短針指著 ${t.to}，長針指著 12。按「往前一小時」，短針走到下一個數字；按「往回一小時」，走回前一個數字。`,
        `我把 ${t.to} 圈起來了：讓短針走到這裡。`,
        '我先幫你撥，只差最後一小時。最後一小時你來撥。',
        `從 ${t.from} 點${way}撥 ${stepsTo(t.from, t.to)} 個小時：短針指著 ${t.to}，長針指著 12，就是 ${t.to} 點。`,
      ];
    }
    case 'hours':
      return [
        `短針現在指著 ${t.from}。要走到 ${t.to}，看它要跳幾次。`,
        '按「往前一小時」，短針就跳到下一個數字，長針走一圈：過了 1 個小時。要數的是跳了幾次，不是有幾個數字。',
        '我在時鐘外面畫了虛線：每一段是 1 個小時。數一數有幾段。',
        `我先跳第一次：${t.from} 點到 ${wrapHour(t.from + 1)} 點，是 1 個小時。接下來你來數。`,
        hoursFound(t),
      ];
  }
}

function hoursFound(t: HoursTask): string {
  const chain = hourChain(t.from, t.answer).map((h) => `${h} 點`).join('、');
  return `${chain}：短針跳了 ${t.answer} 次，過了 ${t.answer} 個小時。`;
}

const SKY_NEAR: Record<DayPart, string> = {
  morning: '太陽還在往上爬，還沒到最高的地方。',
  noon: '太陽在最高的地方，沒有在往上爬，也還沒往下走。',
  afternoon: '太陽已經過了最高的地方，正在往右邊下去。',
  night: '天黑了，看不到太陽，天上有月亮。',
};

/**
 * After a confirmed answer that does not match: what to look at again, never
 * the answer. Set: `turns` is where the child left the clock.
 */
export function retryLine(t: ClockTask, chosen: string, turns = 0): string {
  switch (t.kind) {
    case 'sky': {
      const c = chosen as DayPart;
      const lit = c === 'night' ? '天還亮著，太陽還在天上。' : '';
      return `你選了「${isPart(c) ? partWord(c) : chosen}」。${lit || SKY_NEAR[t.part]}`;
    }
    case 'strip': {
      const before = t.gap > 0 ? t.parts[t.gap - 1] : null;
      const after = t.gap < t.parts.length - 1 ? t.parts[t.gap + 1] : null;
      const c = isPart(chosen) ? partWord(chosen) : chosen;
      if (before && after) return `你選了「${c}」。問號在${partWord(before)}和${partWord(after)}中間：要找${partWord(before)}過了以後、${partWord(after)}來以前的時候。`;
      if (before) return `你選了「${c}」。問號在${partWord(before)}的後面：${partWord(before)}過了，接下來是什麼時候？`;
      return `你選了「${c}」。問號在${partWord(after!)}的前面：什麼時候過了，才是${partWord(after!)}？`;
    }
    case 'read': {
      const h = hourOf(t.at);
      const c = Number(chosen);
      const ch = hourOf(c);
      if (isHalf(t.at)) {
        if (isHalf(c) && ch === h + 1) return `你選了 ${timeWord(c)}。看短針：它還沒走到 ${ch}。短針走到 ${ch} 的時候，才是 ${ch} 點。`;
        if (!isHalf(c)) return `你選了 ${timeWord(c)}。${timeWord(c)}的時候，長針指著 12；現在長針指著 6。`;
        return '再看一次短針：它在哪兩個數字中間？它剛剛走過的是哪一個？';
      }
      if (isHalf(c)) return '長針指著 12，是整點。點半的時候，長針指著 6。';
      if (ch === 12) return '長針指著 12。短針指著哪一個數字，才是幾點。';
      return `你選了 ${timeWord(c)}。再看一次短針：它${ch > h ? `還沒走到 ${ch}` : `已經走過 ${ch} 了`}。`;
    }
    case 'set': {
      const cur = turnedHour(t, turns);
      return `短針指著 ${cur}，是 ${cur} 點。要撥到 ${t.to} 點：按「${wayTo(cur, t.to) > 0 ? '往前一小時' : '往回一小時'}」。`;
    }
    case 'hours': {
      const c = Number(chosen);
      if (c === t.answer + 1) return `從 ${t.from} 到 ${t.to}，數字有 ${c} 個。可是過了幾個小時，要數短針跳了幾次：從一個數字跳到下一個數字，才是 1 個小時。`;
      return `再數一次短針跳了幾次：從 ${t.from} 點開始，每跳一次是 1 個小時，一直跳到 ${t.to} 點。`;
    }
  }
}

/** Said (and shown) after the answer is found: the math, not praise. */
export function foundLine(t: ClockTask): string {
  switch (t.kind) {
    case 'sky':
    case 'strip':
      return clockHints(t)[4];
    case 'read':
      return clockHints(t)[4];
    case 'set':
      return t.to === 12 ? '短針和長針都指著 12：是 12 點。' : `短針指著 ${t.to}，長針指著 12：是 ${t.to} 點。`;
    case 'hours':
      return hoursFound(t);
  }
}

/** The equation under the found line (hours that do not go past 12). */
export function foundEquation(t: ClockTask): string | null {
  return t.kind === 'hours' && t.from < t.to ? `${t.to}－${t.from}＝${t.answer}` : null;
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampClockLevel(level)) {
    case 0:
      return '一天的時間照順序走：上午、中午、下午、晚上，過完了又是新的一天。';
    case 1:
      return '短針指著幾，就是幾點；整點的時候，長針指著 12。';
    case 2:
      return '半點的時候長針指著 6，短針在兩個數字中間，要看它剛剛走過的那一個。';
    default:
      return '過了幾個小時，要數短針跳了幾次，不是數有幾個數字。';
  }
}

/** For tests: the parts of the day just before and after. */
export const neighbours = (p: DayPart) => ({ before: prevPart(p), after: nextPart(p) });
