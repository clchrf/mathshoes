// Pure logic for 幾點幾分 (clock-minutes): reading the minutes on a clock face
// (the long hand's big steps are 5 minutes, its small ticks 1 minute), reading
// hours and minutes together, and setting a clock to a time with buttons.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md §4):
//   N-2-13  「鐘面的時刻：以操作活動為主。以鐘面時針與分針之位置認識「幾時幾分」。
//            含兩整時時刻之間的整時點數（時間加減的前置經驗）。」(n-I-9)
// 花園時鐘 (gardenClock.ts) covers 整點, 半點 and the whole hours between two
// times; this game covers 「幾時幾分」 on a 12-hour face. Not covered: how
// long between two times in minutes, 24-hour times, seconds, and the units
// of N-2-14.
//
// Rungs (MINUTES_LEVELS), each a short piece of MINUTES_PIECE tasks:
//   0  長針和幾分   the hour is given (時鐘上是 2 點幾分？); the long hand points at a
//                  numeral: one big step is 5 分, so count by fives. The
//                  misconception to meet: the numeral read as the minutes (3 →
//                  3 分), always an option
//   1  幾點幾分     both hands, minutes in fives. The second misconception: at 2:50
//                  the short hand is close to 3 and children say 3 點 50 分; it is
//                  an option whenever the minutes are 40 or more
//   2  數到 1 分    minutes that are not a multiple of 5: count by fives to the
//                  numeral the long hand passed, then by the small ticks
//   3  撥時鐘       set a time with 往回 5 分｜往前 5 分 and 往回 1 分｜往前 1 分; the
//                  hour hand moves on with the minutes (the clock is one
//                  mechanism). Every target needs six presses or fewer
//
// No timers, never the device's real time: the clock is a math object.
// Options in time order: small → large (CLAUDE.md §5). Hints 1–4, the clock's
// name and the hint marks never name the answer (the minutes, or the hour of
// a time to read); only hint 5 and the lines said after a right answer do.
// Child text says 幾點幾分 (as children talk); the found line adds the
// textbook form once (2 點 15 分，課本上寫成 2 時 15 分。). Numbers are digits
// with spaces: the speech manager reads them (2 點 → 兩點, and 2 時 → 兩時,
// owner decision 2026-12-23).

/* ------------------------------------------------------------------ types */

/**
 * A clock time: hour × 60 + minute, the hour 1–12 (so 12 點 sorts after
 * 11 點, as the options are in the order of the face: 11 → 12).
 */
export type ClockTime = number;

/** Rung 0: the hour is given; how many minutes? (the long hand on a numeral) */
export interface FiveTask {
  kind: 'five';
  at: ClockTime;
  /** minutes, ascending */
  options: number[];
}
/** Rungs 1–2: what time is it? */
export interface ReadTask {
  kind: 'read';
  at: ClockTime;
  /** clock times, ascending */
  options: ClockTime[];
}
/** Rung 3: set the clock from one time to another. */
export interface SetTask {
  kind: 'set';
  from: ClockTime;
  to: ClockTime;
}

export type MinutesTask = FiveTask | ReadTask | SetTask;
export type MinutesKind = MinutesTask['kind'];
export const MINUTES_KINDS: MinutesKind[] = ['five', 'read', 'set'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const MINUTES_LEVELS = ['長針和幾分（長針走一大格是 5 分）', '幾點幾分（五個五個數）', '幾點幾分（數到 1 分）', '撥時鐘（往回、往前 5 分和 1 分）'];
/** Tasks in one short piece. */
export const MINUTES_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const MINUTES_SKILLS: string[][] = [['G10'], ['G11'], ['G12'], ['G13']];
/** How far the buttons may turn a set-the-clock task, in minutes either way. */
export const SET_RANGE = 60;
/** The press buttons of 撥時鐘: back on the left, forward on the right; big steps, then small ones. */
export const PRESSES = [-5, 5, -1, 1] as const;
export type Press = (typeof PRESSES)[number];

export const clampMinutesLevel = (level: number) => Math.max(0, Math.min(MINUTES_LEVELS.length - 1, Math.round(level) || 0));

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
const sign = (rand: Rand): 1 | -1 => (rand() < 0.5 ? -1 : 1);

/* ----------------------------------------------------------- clock math */

/** An hour on a 12-hour clock face: …, 11, 12, 1, 2, … (13 → 1, 0 → 12). */
export const wrapHour = (h: number) => ((((Math.round(h) - 1) % 12) + 12) % 12) + 1;
export const clockTime = (hour: number, minute: number): ClockTime => wrapHour(hour) * 60 + minute;
export const hourOf = (t: ClockTime) => Math.floor(t / 60);
export const minuteOf = (t: ClockTime) => t % 60;
/** Minutes past 12 o'clock on the face (0–719). */
export const faceOf = (t: ClockTime) => (hourOf(t) % 12) * 60 + minuteOf(t);
/** A face position (any whole number of minutes) as a clock time. */
export const timeOfFace = (f: number): ClockTime => {
  const x = ((Math.round(f) % 720) + 720) % 720;
  return clockTime(Math.floor(x / 60) || 12, x % 60);
};
/** The shorter way round from one time to another, in minutes (−360 < d ≤ 360). */
export const minutesBetween = (from: ClockTime, to: ClockTime) => {
  const d = (((faceOf(to) - faceOf(from)) % 720) + 720) % 720;
  return d > 360 ? d - 720 : d;
};
/** The numeral the long hand is on or has just passed (12 before 5 分). */
export const numeralPassed = (minute: number) => Math.floor(minute / 5) || 12;

/* ---------------------------------------------------------------- words */

/** 2 點 15 分 · 2 點 (as children say it) */
export const timeWord = (t: ClockTime) => (minuteOf(t) === 0 ? `${hourOf(t)} 點` : `${hourOf(t)} 點 ${minuteOf(t)} 分`);
/** 2 時 15 分 (as the textbook writes it) */
export const bookWord = (t: ClockTime) => (minuteOf(t) === 0 ? `${hourOf(t)} 時` : `${hourOf(t)} 時 ${minuteOf(t)} 分`);
export const minuteWord = (m: number) => `${m} 分`;

/** Where the long hand is, in words (from the numeral it is on or has passed). */
export function longHandAt(minute: number): string {
  if (minute % 5 === 0) return `長針指著 ${minute / 5 || 12}`;
  return `長針過了 ${numeralPassed(minute)}，又走了 ${minute % 5} 小格`;
}
/** Where the short hand is, in words. */
export function shortHandAt(t: ClockTime): string {
  const h = hourOf(t);
  const m = minuteOf(t);
  if (m === 0) return `短針指著 ${h}`;
  if (m < 20) return `短針剛走過 ${h}`;
  if (m <= 40) return `短針在 ${h} 和 ${wrapHour(h + 1)} 中間`;
  return `短針快到 ${wrapHour(h + 1)} 了，還沒到`;
}

/* ------------------------------------------------------------ the tasks */

/** Hours of a time to read: never 12, so the next hour (an option) is 12 at most. */
const READ_HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

/** Rung 0 numerals by slot: the long hand goes further round through the piece. */
const FIVE_NUMERALS = [
  [2, 4],
  [4, 6],
  [6, 8],
  [8, 11],
];
/** Rung 0 options: the minutes, the numeral read as the minutes (3 → 3 分), and one big step off. */
export function minuteOptions(m: number, slip: 1 | -1): number[] {
  const s = m >= 55 ? -1 : m <= 10 ? 1 : slip;
  return [m / 5, m, m + s * 5].sort((a, b) => a - b);
}
function fiveTask(rand: Rand, slot: number): FiveTask {
  const [lo, hi] = FIVE_NUMERALS[slot];
  const m = 5 * between(rand, lo, hi);
  return { kind: 'five', at: clockTime(pick(rand, READ_HOURS), m), options: minuteOptions(m, sign(rand)) };
}

/** Rung 1 minutes by slot; 40 or more puts the short hand close to the next numeral. */
const FIVE_MINUTES = [
  [10, 15, 20, 25],
  [40, 45, 50, 55],
  [20, 25, 30, 35],
  [45, 50, 55],
];
/**
 * Rung 1 options: the answer, the numeral read as the minutes (H 點 n 分) and,
 * with 40 minutes or more, the next hour (H + 1 點 M 分); else one big step off.
 */
export function fiveOptions(at: ClockTime, slip: 1 | -1): ClockTime[] {
  const h = hourOf(at);
  const m = minuteOf(at);
  const s = m >= 55 ? -1 : m <= 10 ? 1 : slip;
  const third = m >= 40 ? clockTime(h + 1, m) : clockTime(h, m + s * 5);
  return [clockTime(h, m / 5), at, third].sort((a, b) => a - b);
}
function readFive(rand: Rand, slot: number): ReadTask {
  const at = clockTime(pick(rand, READ_HOURS), pick(rand, FIVE_MINUTES[slot]));
  return { kind: 'read', at, options: fiveOptions(at, sign(rand)) };
}

/** Rung 2 minutes by slot: not a multiple of 5, and never 12 (the hints say 12 for the top). */
const ONE_MINUTES = [
  [6, 24],
  [26, 39],
  [41, 59],
  [6, 59],
].map(([lo, hi]) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((m) => m % 5 !== 0 && m !== 12));
/**
 * Rung 2 options: the answer, one small tick off and, past 40 minutes, the
 * next hour; else one big step off.
 */
export function oneOptions(at: ClockTime, tick: 1 | -1, step: 1 | -1): ClockTime[] {
  const h = hourOf(at);
  const m = minuteOf(at);
  const t = m >= 59 ? -1 : tick;
  const s = m + 5 > 59 ? -1 : m - 5 < 1 ? 1 : step;
  const third = m > 40 ? clockTime(h + 1, m) : clockTime(h, m + s * 5);
  return [clockTime(h, m + t), at, third].sort((a, b) => a - b);
}
function readOne(rand: Rand, slot: number): ReadTask {
  const at = clockTime(pick(rand, READ_HOURS), pick(rand, ONE_MINUTES[slot]));
  return { kind: 'read', at, options: oneOptions(at, sign(rand), sign(rand)) };
}

/**
 * Rung 3 targets by slot. 0: from H 點 forward in fives; 1: from H 點 with
 * small steps too; 2: from (H + 1) 點 back to H 點 45–55 分 (the short hand is
 * close to H + 1); 3: from H 點 30 分, either way. Six presses at most.
 */
const SET_MINUTES = [
  [10, 15, 20, 25, 30],
  [6, 7, 8, 11, 13, 16, 17],
  [45, 50, 55],
  [21, 22, 23, 26, 27, 28, 32, 33, 34, 37, 38, 39],
];
function setTask(rand: Rand, slot: number): SetTask {
  const h = pick(rand, READ_HOURS);
  const m = pick(rand, SET_MINUTES[slot]);
  const from = slot === 2 ? clockTime(h + 1, 0) : clockTime(h, slot === 3 ? 30 : 0);
  return { kind: 'set', from, to: clockTime(h, m) };
}

/** A short key: two tasks with the same key look the same to the child. */
export function taskKey(t: MinutesTask): string {
  return t.kind === 'set' ? `s:${t.from}>${t.to}` : `${t.kind[0]}:${t.at}`;
}

/** The task for one slot (0 … MINUTES_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function minutesTask(level: number, seed: number, slot: number, prev?: MinutesTask): MinutesTask {
  const rung = clampMinutesLevel(level);
  const i = Math.max(0, Math.min(MINUTES_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed * 7 + i);
  const make = (): MinutesTask => (rung === 0 ? fiveTask(rand, i) : rung === 1 ? readFive(rand, i) : rung === 2 ? readOne(rand, i) : setTask(rand, i));
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/** Whether a task belongs on a rung (a saved state of another rung starts over). */
export function fitsRung(t: MinutesTask, level: number): boolean {
  switch (clampMinutesLevel(level)) {
    case 0:
      return t.kind === 'five';
    case 1:
      return t.kind === 'read' && minuteOf(t.at) % 5 === 0;
    case 2:
      return t.kind === 'read' && minuteOf(t.at) % 5 !== 0;
    default:
      return t.kind === 'set';
  }
}

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
/** A clock time: hour 1–12, minute 0–59. */
const isTime = (t: unknown): t is ClockTime => int(t, 60, 779);
const ascending = (o: unknown, ok: (k: unknown) => boolean): o is number[] => Array.isArray(o) && o.length === 3 && o.every(ok) && o[0] < o[1] && o[1] < o[2];

/** A saved task we can show again, or false. */
export function isMinutesTask(raw: unknown): raw is MinutesTask {
  const t = raw as MinutesTask | undefined;
  if (!t || typeof t !== 'object' || !MINUTES_KINDS.includes(t.kind)) return false;
  switch (t.kind) {
    case 'five':
      return isTime(t.at) && hourOf(t.at) <= 11 && minuteOf(t.at) % 5 === 0 && int(minuteOf(t.at), 10, 55) && ascending(t.options, (k) => int(k, 1, 59)) && t.options.includes(minuteOf(t.at));
    case 'read':
      return isTime(t.at) && hourOf(t.at) <= 11 && int(minuteOf(t.at), 1, 59) && ascending(t.options, isTime) && t.options.includes(t.at);
    case 'set':
      return isTime(t.from) && isTime(t.to) && t.from !== t.to && Math.abs(minutesBetween(t.from, t.to)) <= SET_RANGE;
  }
}

/** For grown-ups and tests: the answer as the option value the child picks (set: the time to set). */
export function answerValue(t: MinutesTask): string {
  return String(t.kind === 'five' ? minuteOf(t.at) : t.kind === 'read' ? t.at : t.to);
}

/** The answer options as the child sees them (none for set: the clock is the answer). */
export function minutesOptions(t: MinutesTask): Array<{ value: string; label: string }> {
  if (t.kind === 'five') return t.options.map((m) => ({ value: String(m), label: minuteWord(m) }));
  if (t.kind === 'read') return t.options.map((at) => ({ value: String(at), label: timeWord(at) }));
  return [];
}

/* -------------------------------------------------- moving the clock */

/** The time the clock shows after `turns` minutes of presses (negative: 往回). */
export const turnedTime = (t: SetTask, turns: number) => timeOfFace(faceOf(t.from) + turns);
/** Minutes past 12 the clock face shows (not wrapped, so the hands keep turning the same way). */
export const turnedFace = (t: SetTask, turns: number) => faceOf(t.from) + turns;
/** The button's words: 往回 5 分 · 往前 1 分 */
export const pressWord = (p: Press) => `${p < 0 ? '往回' : '往前'} ${Math.abs(p)} 分`;

/**
 * The fewest presses from one time to another, as [button, times] steps:
 * big steps first, then small ones; one big step past and a small step back
 * when that is fewer (3 點 → 3 點 19 分: 往前 5 分 × 4, then 往回 1 分 × 1).
 */
export function pressPlan(from: ClockTime, to: ClockTime): Array<{ press: Press; times: number }> {
  const d = minutesBetween(from, to);
  const dir = d < 0 ? -1 : 1;
  const a = Math.abs(d);
  const fives = Math.floor(a / 5);
  const ones = a % 5;
  if (ones === 4)
    return [
      { press: (dir * 5) as Press, times: fives + 1 },
      { press: -dir as Press, times: 1 },
    ];
  const plan: Array<{ press: Press; times: number }> = [];
  if (fives) plan.push({ press: (dir * 5) as Press, times: fives });
  if (ones) plan.push({ press: dir as Press, times: ones });
  return plan;
}
/** Presses the plan needs. */
export const pressCount = (from: ClockTime, to: ClockTime) => pressPlan(from, to).reduce((n, s) => n + s.times, 0);
/** Hint 4 of set: every press of the plan but the last one (as turns from `from`). */
export function setDemoTurns(t: SetTask): number {
  const plan = pressPlan(t.from, t.to);
  return minutesBetween(t.from, t.to) - plan[plan.length - 1].press;
}

/* ----------------------------------------------------------- the words */

/** The question. */
export function askText(t: MinutesTask): string {
  if (t.kind === 'five') return `時鐘上是 ${hourOf(t.at)} 點幾分？`;
  if (t.kind === 'read') return '時鐘上是幾點幾分？';
  return `把時鐘撥到 ${timeWord(t.to)}。`;
}

/** Said when the task appears. */
export function lookLine(t: MinutesTask): string {
  if (t.kind === 'five') return `先看長針。${askText(t)}`;
  if (t.kind === 'read') return `看看短針和長針。${askText(t)}`;
  return `時鐘現在是 ${timeWord(t.from)}。${askText(t)}`;
}

const NEUTRAL_LABEL = '一個時鐘：數字圍成一圈，有一根短針和一根長針。';
/** The clock in words: before a time is read, only what any clock has; set: where the hands are. */
export function clockLabel(t: MinutesTask, state: { turns?: number; solved?: boolean } = {}): string {
  const hands = (at: ClockTime) => `${shortHandAt(at)}，${longHandAt(minuteOf(at))}。`;
  if (t.kind !== 'set') return state.solved ? `時鐘：${timeWord(t.at)}。${hands(t.at)}` : NEUTRAL_LABEL;
  if (state.solved) return `時鐘：${timeWord(t.to)}。${hands(t.to)}`;
  return `時鐘：${hands(turnedTime(t, state.turns ?? 0))}`;
}

/** 五個五個數：5、10、15 for a few big steps; 數了 9 次 for more. */
function countFives(n: number): string {
  if (n <= 4) return `五個五個數：${Array.from({ length: n }, (_, i) => 5 * (i + 1)).join('、')}，`;
  return `五個五個數，數了 ${n} 次，`;
}
/** 16、17 after 15. */
const countOnes = (m: number) => Array.from({ length: m % 5 }, (_, i) => 5 * Math.floor(m / 5) + i + 1).join('、');

/** How the time is read, in words (hint 5 and the found line). */
function readExplain(t: FiveTask | ReadTask): string {
  const h = hourOf(t.at);
  const m = minuteOf(t.at);
  const k = Math.floor(m / 5);
  const minutes = m % 5 === 0 ? `長針指著 ${k}，${countFives(k)}是 ${m} 分` : `長針過了 ${k}，是 ${5 * k} 分；再一格一格數：${countOnes(m)}，是 ${m} 分`;
  if (t.kind === 'five') return `${minutes}。`;
  return `${shortHandAt(t.at)}，是 ${h} 點；${minutes}。`;
}
/** Hint 5 of set: the presses, in order. */
function setExplain(t: SetTask): string {
  let at = t.from;
  const steps = pressPlan(t.from, t.to).map((s) => {
    at = timeOfFace(faceOf(at) + s.press * s.times);
    return `按「${pressWord(s.press)}」${s.times} 次，是 ${timeWord(at)}`;
  });
  return `從 ${timeWord(t.from)}，${steps.join('；再')}。`;
}

/** Hints, level 1 → 5. Only level 5 names the answer (set: the target is the question itself). */
export function minutesHints(t: MinutesTask): string[] {
  if (t.kind === 'five') {
    const m = minuteOf(t.at);
    return [
      '先找到長針：它比較長、比較細。看它指著哪一個數字。',
      '長針從一個數字走到下一個數字，走了一大格，是 5 分。從 12 開始，五個五個數。',
      '我在數字外面寫上長針走到那裡是幾分。長針指著的地方，我畫了一個問號。',
      `長針走到前一個數字是 ${m - 5} 分。再走一大格，要再加 5 分。`,
      `${readExplain(t)}是 ${timeWord(t.at)}。`,
    ];
  }
  if (t.kind === 'read') {
    const m = minuteOf(t.at);
    if (m % 5 === 0)
      return [
        '時鐘上有兩根針：短針說幾點，長針說幾分。先看短針，再看長針。',
        m >= 40
          ? '短針剛走過的數字，就是幾點；短針快到下一個數字的時候，還沒到，還是前一個數字的點。長針走一大格是 5 分，五個五個數。'
          : '短針剛走過的數字，就是幾點。長針走一大格是 5 分，從 12 開始，五個五個數。',
        '塗色的地方是短針在的兩個數字中間。數字外面寫著長針走到那裡是幾分，問號是長針指著的地方。',
        `虛線是整點的時候短針在的地方，短針是從那裡出發的。長針走到前一個數字是 ${m - 5} 分，再走一大格，要再加 5 分。`,
        `${readExplain(t)}是 ${timeWord(t.at)}。`,
      ];
    return [
      '長針沒有剛好指著數字。先看短針說幾點，再看長針走過了哪一個數字。',
      '長針先五個五個數，數到它走過的那個數字；再一格一格數小格子，一小格是 1 分。',
      '塗色的地方是短針在的兩個數字中間。數字外面寫著長針走到那裡是幾分。',
      `虛線是整點的時候短針在的地方。長針走過的數字是 ${5 * Math.floor(m / 5)} 分，後面的小格子我畫了小點，一個點是 1 分。`,
      `${readExplain(t)}是 ${timeWord(t.at)}。`,
    ];
  }
  const back = minutesBetween(t.from, t.to) < 0;
  return [
    `要撥到 ${timeWord(t.to)}。先想一想長針要走到哪裡，再看短針。`,
    `按「${back ? '往回 5 分' : '往前 5 分'}」，長針走一大格；按「${back ? '往回 1 分' : '往前 1 分'}」，長針走一小格。先走大格，再走小格。短針也會跟著慢慢走。`,
    '數字外面寫著長針走到那裡是幾分。虛線畫的是長針要去的地方。',
    '我先幫你撥，只差最後一下。最後一下你來按。',
    setExplain(t),
  ];
}

/**
 * After a confirmed answer that does not match: what the chosen time looks
 * like, never the answer. Set: `turns` is where the child left the clock.
 */
export function retryLine(t: MinutesTask, chosen: string, turns = 0): string {
  if (t.kind === 'set') {
    const cur = turnedTime(t, turns);
    const next = pressPlan(cur, t.to)[0];
    return next ? `時鐘現在是 ${timeWord(cur)}。要撥到 ${timeWord(t.to)}：按「${pressWord(next.press)}」。` : `時鐘現在是 ${timeWord(cur)}。`;
  }
  const c = Number(chosen);
  const m = minuteOf(t.at);
  const look = (cm: number) => `${cm} 分的時候，${longHandAt(cm)}。`;
  if (t.kind === 'five') {
    if (c === m / 5) return `你選了 ${c} 分。${look(c)}長針走一大格是 5 分，不是 1 分。`;
    return `你選了 ${c} 分。${look(c)}看看長針現在指著哪一個數字？`;
  }
  const h = hourOf(t.at);
  const ch = hourOf(c);
  const cm = minuteOf(c);
  if (ch !== h) {
    if (ch === wrapHour(h + 1)) return `你選了 ${timeWord(c)}。看短針：它快到 ${ch} 了，可是還沒到。短針走到 ${ch}，才是 ${ch} 點。`;
    return `你選了 ${timeWord(c)}。再看一次短針：它剛走過的是哪一個數字？`;
  }
  if (m % 5 === 0 && cm === m / 5) return `你選了 ${timeWord(c)}。${look(cm)}長針走一大格是 5 分，不是 1 分。`;
  return `你選了 ${timeWord(c)}。${look(cm)}看看長針現在在哪裡？`;
}

/** Said (and shown) after the answer is found: the math, and the textbook form once. */
export function foundLine(t: MinutesTask): string {
  if (t.kind === 'set') return `${shortHandAt(t.to)}，${longHandAt(minuteOf(t.to))}，是 ${timeWord(t.to)}，課本上寫成 ${bookWord(t.to)}。`;
  return `${readExplain(t)}是 ${timeWord(t.at)}，課本上寫成 ${bookWord(t.at)}。`;
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampMinutesLevel(level)) {
    case 0:
      return '長針走一大格是 5 分：長針指著 3，是 15 分，不是 3 分。';
    case 1:
      return '短針剛走過幾，就是幾點；長針指著的數字，五個五個數，就是幾分。';
    case 2:
      return '長針沒有指著數字的時候，先五個五個數，再一格一格數小格子。';
    default:
      return '撥時鐘的時候，長針走，短針也跟著慢慢走：長針走一圈，短針才走到下一個數字。';
  }
}
