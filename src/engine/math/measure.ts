// Pure logic for 量一量 (measure): length, from comparing two things directly
// to measuring with shoes, with steps and with a centimetre ruler.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md §4):
//   N-1-5／S-1-1  「長度（同 S-1-1）：以操作活動為主。初步認識、直接比較、間接比較（含個別單位）。」
//                 備註「活動內容含直線與曲線。本條目教學無常用單位（N-2-11）。」
//   N-2-11        「長度：「公分」、「公尺」。實測、量感、估測與計算。單位換算。」
//                 備註「……長度的加減問題必須包含和數線加減可以連結之題材（N-3-11）。」
//   S-2-3         「直尺操作：測量長度。報讀公分數。指定長度之線段作圖。」
//   學習表現 n-I-7 「理解長度及其常用單位，並做實測、估測與計算。」
// Covered here: direct comparison (left ends aligned), measuring with copies
// of one shoe (iteration, no gaps, no overlap), bigger unit → fewer units,
// steps as a shared unit (a "step ruler" from 0), and reading 公分 on a
// ruler, also when the thing does not start at 0 (end − start). Not covered:
// curves, 公尺, estimating, drawing a line of a given length.
//
// In the shoe world a shoe's number is how many steps long it is (三號鞋三步
// 長), so shoes → steps is the bridge from a personal unit to a shared one.
//
// Rungs (MEASURE_LEVELS), each a short piece of MEASURE_PIECE tasks:
//   0  比長短     compare two things: aligned, then not aligned (the child
//                 presses 對齊左邊 first), 上面比較長｜一樣長｜下面比較長
//   1  用鞋子量   how many shoes long (放一隻鞋 lays the next shoe exactly
//                 at the end of the last one); then: with a bigger (or
//                 smaller) shoe, are there fewer or more? then check
//   2  換成步數   how many steps long: on a strip of steps from 0, from N
//                 shoes of one size, and the same thing measured with two
//                 shoes (both give the same number of steps)
//   3  用尺量     公分 on a ruler from 0; then things that do not start at 0
//
// No timers, nothing counts right answers. Number options: 3 neighbouring
// numbers, small → large, left → right (CLAUDE.md §5); comparison options in
// a fixed order with 一樣長／一樣多 in the middle. Hints 1–4 and the retry
// lines never name the answer; only hint 5 (完整說明) and the lines said
// after a confirm do. Numbers are digits with spaces (有 3 隻): the speech
// manager reads them.
import { shoeName } from './shoeTrains';

/* ------------------------------------------------------------------ types */

export type ThingId = 'pencil' | 'ribbon' | 'shoe';

/** A thing drawn as a horizontal bar: from `start` to `start + length` (steps, or 公分 on the ruler). */
export interface Bar {
  thing: ThingId;
  start: number;
  length: number;
}

export type CompareAnswer = 'top' | 'same' | 'bottom';
export type ChangeAnswer = 'fewer' | 'same' | 'more';

export interface CompareTask {
  kind: 'compare';
  top: Bar;
  bottom: Bar;
  ask: 'longer' | 'shorter';
  answer: CompareAnswer;
}
export interface ShoesTask {
  kind: 'shoes';
  bar: Bar;
  /** the shoe size used as the unit */
  shoe: number;
  /** how many shoes long */
  answer: number;
  options: number[];
}
export interface FewerTask {
  kind: 'fewer';
  bar: Bar;
  /** measured first (shown, with its count) */
  first: number;
  /** the other shoe: fewer or more of it? */
  second: number;
  answer: ChangeAnswer;
}
export interface StepsTask {
  kind: 'steps';
  bar: Bar;
  answer: number;
  options: number[];
}
export interface ShoeStepsTask {
  kind: 'shoe-steps';
  bar: Bar;
  shoe: number;
  answer: number;
  options: number[];
}
export interface SameStepsTask {
  kind: 'same-steps';
  bar: Bar;
  /** two shoe sizes, each lane measures the whole bar */
  shoes: [number, number];
  answer: number;
  options: number[];
}
export interface RulerTask {
  kind: 'ruler';
  bar: Bar;
  answer: number;
  options: number[];
}

export type MeasureTask = CompareTask | ShoesTask | FewerTask | StepsTask | ShoeStepsTask | SameStepsTask | RulerTask;
export type MeasureKind = MeasureTask['kind'];
export const MEASURE_KINDS: MeasureKind[] = ['compare', 'shoes', 'fewer', 'steps', 'shoe-steps', 'same-steps', 'ruler'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const MEASURE_LEVELS = ['比長短（先對齊左邊）', '用鞋子量（一隻接一隻）', '換成步數（一樣大的單位）', '用尺量公分（不一定從 0 開始）'];
/** Tasks in one short piece. */
export const MEASURE_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const MEASURE_SKILLS: string[][] = [['B7'], ['B8'], ['B9'], ['B9']];
/** The longest thing, in steps (so a phone still shows every shoe). */
export const MAX_STEPS = 10;
/** The ruler runs 0 … RULER_CM 公分. */
export const RULER_CM = 10;

export const clampMeasureLevel = (level: number) => Math.max(0, Math.min(MEASURE_LEVELS.length - 1, Math.round(level) || 0));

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

/** Three neighbouring numbers that hold `answer` (never below `min`), ascending. */
export function optionsAround(answer: number, shift: number, min = 1): number[] {
  const s = Math.max(0, Math.min(2, Math.floor(shift)));
  const start = Math.max(min, answer - s);
  return [start, start + 1, start + 2];
}

/* ------------------------------------------------------------ the tasks */

/** Shoe size × count for 用鞋子量 (whole bar ≤ MAX_STEPS). */
export const SHOE_MEASURES: Array<[number, number]> = [
  [2, 2],
  [2, 3],
  [2, 4],
  [2, 5],
  [3, 2],
  [3, 3],
  [4, 2],
  [5, 2],
];
/** first shoe, second shoe, bar length (both shoes fit a whole number of times). */
export const FEWER_PAIRS: Array<[number, number, number]> = [
  [2, 3, 6],
  [3, 2, 6],
  [2, 4, 8],
  [4, 2, 8],
  [2, 5, 10],
  [5, 2, 10],
];

const LINE_THINGS: ThingId[] = ['ribbon', 'pencil'];
const lineThing = (rand: Rand, length: number): ThingId => (length > 8 ? 'ribbon' : pick(rand, LINE_THINGS));
const bar = (thing: ThingId, length: number, start = 0): Bar => ({ thing, start, length });

const COMPARE_PAIRS: Array<[ThingId, ThingId]> = [
  ['pencil', 'ribbon'],
  ['ribbon', 'pencil'],
  ['ribbon', 'ribbon'],
  ['pencil', 'pencil'],
  ['shoe', 'pencil'],
  ['ribbon', 'shoe'],
];

/** Who is longer: top / bottom / same. */
const longerOf = (top: Bar, bottom: Bar): CompareAnswer => (top.length === bottom.length ? 'same' : top.length > bottom.length ? 'top' : 'bottom');
const shorterOf = (top: Bar, bottom: Bar): CompareAnswer => (top.length === bottom.length ? 'same' : top.length < bottom.length ? 'top' : 'bottom');
export const compareAnswer = (t: Pick<CompareTask, 'top' | 'bottom' | 'ask'>): CompareAnswer => (t.ask === 'longer' ? longerOf(t.top, t.bottom) : shorterOf(t.top, t.bottom));

/** Rung 0. Slot 0 aligned 比較長, 1 not aligned (the one that reaches further is shorter), 2 aligned 比較短, 3 not aligned (mixed). */
function compareTask(rand: Rand, slot: number): CompareTask {
  const [ta, tb] = pick(rand, COMPARE_PAIRS);
  const flip = rand() < 0.5;
  const make = (long: Bar, short: Bar, ask: CompareTask['ask']): CompareTask => {
    const [top, bottom] = flip ? [short, long] : [long, short];
    const t = { kind: 'compare' as const, top: { ...top, thing: ta }, bottom: { ...bottom, thing: tb }, ask };
    return { ...t, answer: compareAnswer(t) };
  };
  if (slot === 0 || slot === 2) {
    const L = between(rand, 4, 9);
    const d = between(rand, 1, Math.min(3, L - 3));
    return make(bar('ribbon', L), bar('ribbon', L - d), slot === 0 ? 'longer' : 'shorter');
  }
  const mode = slot === 1 ? 'trick' : pick(rand, ['trick', 'trick', 'same', 'same', 'honest'] as const);
  if (mode === 'same') {
    const S = between(rand, 3, 8);
    const o = between(rand, 1, Math.min(2, MAX_STEPS - S));
    return make(bar('ribbon', S, 0), bar('ribbon', S, o), 'longer');
  }
  if (mode === 'honest') {
    // the longer one starts later AND reaches further: aligning still matters
    const L = between(rand, 4, 8);
    const d = between(rand, 1, 2);
    const o = between(rand, 1, MAX_STEPS - L);
    return make(bar('ribbon', L, o), bar('ribbon', L - d, 0), 'longer');
  }
  // trick: the shorter one starts later and its right end reaches further
  const L = between(rand, 4, 8);
  const d = between(rand, 1, 2);
  const S = L - d;
  const o = Math.min(MAX_STEPS - S, d + between(rand, 1, 2));
  return make(bar('ribbon', L, 0), bar('ribbon', S, o), 'longer');
}

function shoesTask(rand: Rand, slot: number): ShoesTask {
  const pool = slot === 0 ? SHOE_MEASURES.filter(([size]) => size === 2) : SHOE_MEASURES;
  const [shoe, count] = pick(rand, pool);
  const length = shoe * count;
  return { kind: 'shoes', bar: bar(lineThing(rand, length), length), shoe, answer: count, options: optionsAround(count, rand() * 3) };
}

function fewerTask(rand: Rand): FewerTask {
  const [first, second, length] = pick(rand, FEWER_PAIRS);
  return { kind: 'fewer', bar: bar(lineThing(rand, length), length), first, second, answer: second > first ? 'fewer' : 'more' };
}

function stepsTask(rand: Rand): StepsTask {
  const length = between(rand, 5, MAX_STEPS);
  return { kind: 'steps', bar: bar(lineThing(rand, length), length), answer: length, options: optionsAround(length, rand() * 3) };
}

function shoeStepsTask(rand: Rand): ShoeStepsTask {
  const [shoe, count] = pick(
    rand,
    SHOE_MEASURES.filter(([size, n]) => size * n > 4),
  );
  const length = shoe * count;
  return { kind: 'shoe-steps', bar: bar(lineThing(rand, length), length), shoe, answer: length, options: optionsAround(length, rand() * 3) };
}

function sameStepsTask(rand: Rand): SameStepsTask {
  const [a, b, length] = pick(rand, FEWER_PAIRS.filter(([x, y]) => x < y));
  const shoes: [number, number] = rand() < 0.5 ? [a, b] : [b, a];
  return { kind: 'same-steps', bar: bar(lineThing(rand, length), length), shoes, answer: length, options: optionsAround(length, rand() * 3) };
}

function rulerTask(rand: Rand, fromZero: boolean): RulerTask {
  if (fromZero) {
    const length = between(rand, 3, RULER_CM - 1);
    return { kind: 'ruler', bar: bar('pencil', length, 0), answer: length, options: optionsAround(length, rand() * 3) };
  }
  let start = between(rand, 1, 3);
  let length = between(rand, 3, Math.min(7, RULER_CM - start));
  if (length === start) length = length + 1 <= RULER_CM - start ? length + 1 : length - 1;
  if (length === start) start = start === 1 ? 2 : 1;
  const end = start + length;
  // ending number in the options when it can be: the classic misreading
  const options = start <= 2 ? [end - 2, end - 1, end] : optionsAround(length, rand() * 3);
  return { kind: 'ruler', bar: bar(rand() < 0.5 ? 'pencil' : 'ribbon', length, start), answer: length, options };
}

/** A short key: two tasks with the same key look the same to the child. */
export function taskKey(t: MeasureTask): string {
  switch (t.kind) {
    case 'compare':
      return `c:${t.top.thing}${t.top.start}-${t.top.length}:${t.bottom.thing}${t.bottom.start}-${t.bottom.length}:${t.ask}`;
    case 'shoes':
      return `s:${t.shoe}x${t.answer}`;
    case 'fewer':
      return `f:${t.first}>${t.second}`;
    case 'steps':
      return `p:${t.bar.length}`;
    case 'shoe-steps':
      return `q:${t.shoe}x${t.bar.length}`;
    case 'same-steps':
      return `m:${t.shoes.join(',')}`;
    case 'ruler':
      return `r:${t.bar.start}-${t.bar.length}`;
  }
}

/** The task for one slot (0 … MEASURE_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function measureTask(level: number, seed: number, slot: number, prev?: MeasureTask): MeasureTask {
  const rung = clampMeasureLevel(level);
  const i = Math.max(0, Math.min(MEASURE_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed);
  const make = (): MeasureTask => {
    if (rung === 0) return compareTask(rand, i);
    if (rung === 1) return i === MEASURE_PIECE - 1 ? fewerTask(rand) : shoesTask(rand, i);
    if (rung === 2) return i === 0 ? stepsTask(rand) : i === 2 ? sameStepsTask(rand) : i === 1 ? shoeStepsTask(rand) : rand() < 0.5 ? stepsTask(rand) : shoeStepsTask(rand);
    return rulerTask(rand, i < 2);
  };
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const THINGS: ThingId[] = ['pencil', 'ribbon', 'shoe'];
const isBar = (b: unknown, max: number): b is Bar => {
  const x = b as Bar | undefined;
  return !!x && typeof x === 'object' && THINGS.includes(x.thing) && int(x.start, 0, max - 1) && int(x.length, 1, max) && x.start + x.length <= max;
};
const isOptions = (o: unknown, answer: number): o is number[] =>
  Array.isArray(o) && o.length === 3 && o.every((k) => int(k, 1, 99)) && o[1] === o[0] + 1 && o[2] === o[1] + 1 && o.includes(answer);

/** A saved task we can show again (every derived number re-checked), or false. */
export function isMeasureTask(raw: unknown): raw is MeasureTask {
  const t = raw as MeasureTask | undefined;
  if (!t || typeof t !== 'object' || !MEASURE_KINDS.includes(t.kind)) return false;
  switch (t.kind) {
    case 'compare':
      return isBar(t.top, MAX_STEPS) && isBar(t.bottom, MAX_STEPS) && (t.ask === 'longer' || t.ask === 'shorter') && t.answer === compareAnswer(t);
    case 'shoes':
      return isBar(t.bar, MAX_STEPS) && t.bar.start === 0 && int(t.shoe, 1, 10) && int(t.answer, 1, 10) && t.shoe * t.answer === t.bar.length && isOptions(t.options, t.answer);
    case 'fewer':
      return (
        isBar(t.bar, MAX_STEPS) &&
        t.bar.start === 0 &&
        int(t.first, 1, 10) &&
        int(t.second, 1, 10) &&
        t.first !== t.second &&
        t.bar.length % t.first === 0 &&
        t.bar.length % t.second === 0 &&
        t.answer === (t.second > t.first ? 'fewer' : 'more')
      );
    case 'steps':
      return isBar(t.bar, MAX_STEPS) && t.bar.start === 0 && t.answer === t.bar.length && isOptions(t.options, t.answer);
    case 'shoe-steps':
      return isBar(t.bar, MAX_STEPS) && t.bar.start === 0 && int(t.shoe, 1, 10) && t.bar.length % t.shoe === 0 && t.answer === t.bar.length && isOptions(t.options, t.answer);
    case 'same-steps':
      return (
        isBar(t.bar, MAX_STEPS) &&
        t.bar.start === 0 &&
        Array.isArray(t.shoes) &&
        t.shoes.length === 2 &&
        t.shoes.every((n) => int(n, 1, 10) && t.bar.length % n === 0) &&
        t.shoes[0] !== t.shoes[1] &&
        t.answer === t.bar.length &&
        isOptions(t.options, t.answer)
      );
    case 'ruler':
      return isBar(t.bar, RULER_CM) && t.answer === t.bar.length && isOptions(t.options, t.answer);
  }
}

/** For grown-ups and tests: the answer as the option value the child picks. */
export const answerValue = (t: MeasureTask): string => String(t.answer);

/* ---------------------------------------------------------------- words */

const THING_NAME: Record<ThingId, string> = { pencil: '鉛筆', ribbon: '緞帶', shoe: '鞋子' };
const THING_ONE: Record<ThingId, string> = { pencil: '一枝鉛筆', ribbon: '一條緞帶', shoe: '一隻鞋' };

/** 鉛筆 · 緞帶 · 五號鞋 */
export const thingName = (b: Bar): string => (b.thing === 'shoe' ? shoeName(b.length) : THING_NAME[b.thing]);
/** 一枝鉛筆 · 一條緞帶 · 一隻五號鞋 */
export const thingOne = (b: Bar): string => (b.thing === 'shoe' ? `一隻${shoeName(b.length)}` : THING_ONE[b.thing]);

const list = (from: number, to: number, step = 1) => {
  const out: number[] = [];
  for (let k = from; k <= to; k += step) out.push(k);
  return out.join('、');
};

/** The answer options as the child sees them. */
export function compareOptions(ask: CompareTask['ask']) {
  const word = ask === 'longer' ? '比較長' : '比較短';
  return [
    { value: 'top', label: `上面${word}`, display: `上面 ${word}` },
    { value: 'same', label: '一樣長' },
    { value: 'bottom', label: `下面${word}`, display: `下面 ${word}` },
  ];
}
export const CHANGE_OPTIONS = [
  { value: 'fewer', label: '比較少', display: '比較 少' },
  { value: 'same', label: '一樣多', display: '一樣 多' },
  { value: 'more', label: '比較多', display: '比較 多' },
];
/** The words of a non-number answer (上面比較長, 比較少 …); a number answer as digits. */
export function answerLabel(t: MeasureTask, value: string = answerValue(t)): string {
  if (t.kind === 'compare') return compareOptions(t.ask).find((o) => o.value === value)?.label ?? value;
  if (t.kind === 'fewer') return CHANGE_OPTIONS.find((o) => o.value === value)?.label ?? value;
  return value;
}

/** How many of a shoe fit the bar exactly. */
export const shoeCount = (length: number, shoe: number) => length / shoe;
const secondLonger = (t: FewerTask) => t.second > t.first;

/** A short line over the question: what is already known (no answer in it). */
export function givenText(t: MeasureTask): string | null {
  switch (t.kind) {
    case 'fewer':
      return `用${shoeName(t.first)}量，${thingName(t.bar)}有 ${shoeCount(t.bar.length, t.first)} 隻長。`;
    case 'shoe-steps':
      return `${thingName(t.bar)}有 ${shoeCount(t.bar.length, t.shoe)} 隻${shoeName(t.shoe)}長。`;
    case 'same-steps':
      return `用${shoeName(t.shoes[0])}量是 ${shoeCount(t.bar.length, t.shoes[0])} 隻，用${shoeName(t.shoes[1])}量是 ${shoeCount(t.bar.length, t.shoes[1])} 隻。`;
    case 'steps':
      return '一格是一步。';
    case 'ruler':
      return '尺上一格是 1 公分。';
    default:
      return null;
  }
}

/** The question. */
export function askText(t: MeasureTask): string {
  switch (t.kind) {
    case 'compare':
      return t.ask === 'longer' ? '上面和下面，哪一個比較長？' : '上面和下面，哪一個比較短？';
    case 'shoes':
      return `${thingName(t.bar)}有幾隻${shoeName(t.shoe)}長？`;
    case 'fewer':
      return `改用${shoeName(t.second)}量，要的鞋子會比較少、一樣多，還是比較多？`;
    case 'ruler':
      return `${thingName(t.bar)}有幾公分長？`;
    default:
      return `${thingName(t.bar)}有幾步長？`;
  }
}

/** Not lined up yet: the left ends differ. */
export const startsApart = (t: MeasureTask) => t.kind === 'compare' && t.top.start !== t.bottom.start;

/** Said when the task appears. */
export function lookLine(t: MeasureTask): string {
  if (t.kind === 'compare') return startsApart(t) ? '咦，兩個的左邊沒有對齊。先按「對齊左邊」！' : askText(t);
  if (t.kind === 'shoes') return `按「放一隻鞋」量量看：${askText(t)}`;
  return `${givenText(t) ?? ''}${askText(t)}`;
}

/** Hints, level 1 → 5. Only level 5 names the answer. Compare hints are for the aligned picture. */
export function measureHints(t: MeasureTask): string[] {
  switch (t.kind) {
    case 'compare': {
      const longer = t.ask === 'longer';
      const last =
        t.answer === 'same'
          ? '下面的右邊剛好碰到虛線，兩個一樣長。'
          : longer
            ? t.answer === 'top'
              ? '下面的右邊沒有碰到虛線，上面伸得比較遠，所以上面比較長。'
              : '下面的右邊超過虛線，下面伸得比較遠，所以下面比較長。'
            : t.answer === 'top'
              ? '下面的右邊超過虛線，上面停得比較近，所以上面比較短。'
              : '下面的右邊沒有碰到虛線，下面停得比較近，所以下面比較短。';
      return [
        '先看兩個的左邊：有沒有對齊？對齊了，再看右邊。',
        longer ? '左邊對齊了，右邊伸得比較遠的，就比較長。' : '左邊對齊了，右邊停得比較近的，就比較短。',
        '看虛線：它從上面那一個的右邊，往下畫。',
        '下面那一個的右邊：超過虛線、剛好碰到虛線，還是沒有碰到虛線？',
        last,
      ];
    }
    case 'shoes': {
      const thing = thingName(t.bar);
      const shoe = shoeName(t.shoe);
      return [
        `看看${thing}的右邊：鞋子排到那裡了嗎？`,
        `鞋子從${thing}的左邊開始，一隻接一隻排到右邊，再數一數有幾隻。`,
        `看虛線框：一個框，就是一隻${shoe}的長度。`,
        '我先數第一個框：1。接著一個框一個框數下去。',
        `${thing}有 ${t.answer} 隻${shoe}長：${list(1, t.answer)}。`,
      ];
    }
    case 'fewer': {
      const thing = thingName(t.bar);
      const [a, b] = [shoeName(t.first), shoeName(t.second)];
      return [
        `比一比：一隻${b}和一隻${a}，哪一隻比較長？`,
        '鞋子比較長，一隻就能蓋住比較長的一段。',
        `看下面：一隻${b}放在${a}下面，左邊對齊。`,
        `${b}比${a}${secondLonger(t) ? '長' : '短'}。量同一條${thing}，要的鞋子會變多還是變少？`,
        secondLonger(t) ? `${b}比${a}長，一隻蓋住的比較多，所以要的鞋子比較少。` : `${b}比${a}短，一隻蓋住的比較少，所以要的鞋子比較多。`,
      ];
    }
    case 'steps': {
      const thing = thingName(t.bar);
      return [
        '看看下面的格子：一格是一步，從 0 開始。',
        `從 0 開始，一格一格數到${thing}的右邊。`,
        `每一格放了一個腳印：數一數${thing}下面有幾個腳印。`,
        `我先數：1、2。接著數下去，數到${thing}的右邊。`,
        `從 0 開始，一格一格數到${thing}的右邊，一共 ${t.answer} 格：${thing}有 ${t.answer} 步長。`,
      ];
    }
    case 'shoe-steps': {
      const thing = thingName(t.bar);
      const shoe = shoeName(t.shoe);
      const n = shoeCount(t.bar.length, t.shoe);
      return [
        '看看鞋子上的點點：一個點點是一步。',
        `一隻${shoe}是 ${t.shoe} 步長。一隻一隻接著數，也可以 ${t.shoe} 步 ${t.shoe} 步往上數。`,
        `看下面的格子：每一隻${shoe}，蓋住 ${t.shoe} 格。`,
        `第一隻${shoe}是 ${list(1, t.shoe)}。第二隻接著數。`,
        `${n} 隻${shoe}：${list(t.shoe, t.answer, t.shoe)}，${thing}有 ${t.answer} 步長。`,
      ];
    }
    case 'same-steps': {
      const thing = thingName(t.bar);
      const [a, b] = t.shoes;
      const ca = shoeCount(t.bar.length, a);
      const cb = shoeCount(t.bar.length, b);
      return [
        `上面和下面用的鞋子不一樣，量的是同一條${thing}。`,
        `換成步來數：一隻${shoeName(a)}是 ${a} 步長，一隻${shoeName(b)}是 ${b} 步長。`,
        '看最下面的格子：一格是一步。',
        `${shoeName(a)}一隻一隻數：${list(a, (ca - 1) * a, a)}……接著數。`,
        `${ca} 隻${shoeName(a)}是 ${t.answer} 步，${cb} 隻${shoeName(b)}也是 ${t.answer} 步：${thing}有 ${t.answer} 步長。`,
      ];
    }
    case 'ruler': {
      const thing = thingName(t.bar);
      const { start } = t.bar;
      const end = start + t.answer;
      if (start === 0)
        return [
          `看看${thing}的左邊，對在尺的 0 嗎？右邊對到哪裡？`,
          `尺上一格是 1 公分。${thing}從 0 開始，看右邊對到幾。`,
          `看尺上的格子：${thing}下面的每一格，都是 1 公分。`,
          `我先數格子：1、2。接著數，數到${thing}的右邊。`,
          `${thing}的左邊對 0，右邊對 ${end}，有 ${t.answer} 格：${thing}有 ${t.answer} 公分長。`,
        ];
      return [
        `看看${thing}的左邊：有沒有對在 0？`,
        `沒有從 0 開始，就數一數${thing}下面有幾格。1 公分是兩條線中間的那一格。`,
        `看尺上的格子：${thing}下面的每一格，都是 1 公分。`,
        `從${thing}的左邊開始，一格一格數：1、2。接著數下去。`,
        `從 ${start} 到 ${end} 有 ${t.answer} 格，${end}－${start}＝${t.answer}：${thing}有 ${t.answer} 公分長。`,
      ];
    }
  }
}

/** Where a row of shoes ends compared with the thing it measures. */
export type LaneStatus = 'empty' | 'short' | 'exact' | 'over';
export function laneStatus(covered: number, length: number, placed: number): LaneStatus {
  if (placed === 0) return 'empty';
  return covered === length ? 'exact' : covered < length ? 'short' : 'over';
}
/** The lane's state in words (shown and read; never a count). */
export function laneText(status: LaneStatus, b: Bar): string {
  const thing = thingName(b);
  if (status === 'empty') return '還沒有放鞋子。';
  if (status === 'short') return `還沒排到${thing}的右邊。`;
  if (status === 'exact') return `剛好排到${thing}的右邊！`;
  return `超過${thing}的右邊了。`;
}

/**
 * After a confirmed option that does not match: what to look at again, never
 * the answer. `lane` is where the child's shoes end now (用鞋子量 only).
 */
export function retryLine(t: MeasureTask, chosen: string, lane: LaneStatus = 'exact'): string {
  switch (t.kind) {
    case 'compare':
      return `你選了「${answerLabel(t, chosen)}」。兩個的左邊對齊了，再看看右邊：哪一個${t.ask === 'longer' ? '伸得比較遠' : '停得比較近'}？`;
    case 'shoes': {
      const thing = thingName(t.bar);
      if (lane === 'empty') return `先按「放一隻鞋」，一隻接一隻排到${thing}的右邊。`;
      if (lane === 'short') return `鞋子還沒排到${thing}的右邊。再放鞋子，排到右邊再數。`;
      if (lane === 'over') return `鞋子超過${thing}的右邊了。拿走一隻，再數一數。`;
      return `鞋子剛好排到${thing}的右邊了。一隻一隻數，每隻只數一次。`;
    }
    case 'fewer':
      return `你選了「${answerLabel(t, chosen)}」。${shoeName(t.second)}和${shoeName(t.first)}，哪一隻比較長？一隻長鞋子能蓋住比較長的一段。`;
    case 'steps':
      return `一格是一步。從 0 開始，一格一格數到${thingName(t.bar)}的右邊，每格只數一次。`;
    case 'shoe-steps':
      return `一隻${shoeName(t.shoe)}是 ${t.shoe} 步長。數一數鞋子上的點點，或看下面的格子。`;
    case 'same-steps':
      return `量的是同一條${thingName(t.bar)}。換成步來數：幾號鞋，就是幾步長。`;
    case 'ruler': {
      const thing = thingName(t.bar);
      const end = t.bar.start + t.answer;
      const n = Number(chosen);
      if (t.bar.start > 0 && n === end) return `你選的是${thing}右邊對到的數字。可是${thing}的左邊不在 0，要數一數${thing}下面有幾格。`;
      if (n === t.answer + 1) return '你數的是尺上的線嗎？1 公分是兩條線中間的那一格，要數一數格子。';
      return `再數一次${thing}下面的格子，一格是 1 公分。`;
    }
  }
}

/** Said (and shown) after the answer is found: the math, not praise. */
export function foundLine(t: MeasureTask): string {
  switch (t.kind) {
    case 'compare': {
      const lead = startsApart(t) ? '對齊左邊以後，' : '左邊對齊，';
      const side = t.answer === 'top' ? '上面' : '下面';
      const core =
        t.answer === 'same'
          ? `${lead}右邊也停在同一個地方：兩個一樣長。`
          : t.ask === 'longer'
            ? `${lead}${side}的右邊伸得比較遠：${side}比較長。`
            : `${lead}${side}的右邊停得比較近：${side}比較短。`;
      // the one that reached further before aligning was not the longer one
      const fooled = startsApart(t) && t.ask === 'longer' && reachesFurther(t) !== t.answer;
      return fooled ? `${core}沒有對齊的時候，看右邊會看錯。` : core;
    }
    case 'shoes': {
      const thing = thingName(t.bar);
      return `${t.answer} 隻${shoeName(t.shoe)}一隻接一隻，剛好排到${thing}的右邊：${thing}有 ${t.answer} 隻${shoeName(t.shoe)}長。`;
    }
    case 'fewer': {
      const c1 = shoeCount(t.bar.length, t.first);
      const c2 = shoeCount(t.bar.length, t.second);
      return `${shoeName(t.first)}量是 ${c1} 隻，${shoeName(t.second)}量是 ${c2} 隻：鞋子比較${secondLonger(t) ? '長' : '短'}，要的鞋子比較${secondLonger(t) ? '少' : '多'}。`;
    }
    case 'steps':
      return `從 0 數到${thingName(t.bar)}的右邊，一共 ${t.answer} 格：${thingName(t.bar)}有 ${t.answer} 步長。`;
    case 'shoe-steps':
    case 'same-steps':
      return measureHints(t)[4];
    case 'ruler': {
      const thing = thingName(t.bar);
      const end = t.bar.start + t.answer;
      return t.bar.start === 0 ? `${thing}的左邊對 0，右邊對 ${end}：${thing}有 ${t.answer} 公分長。` : `從 ${t.bar.start} 到 ${end} 有 ${t.answer} 格：${thing}有 ${t.answer} 公分長。`;
    }
  }
}

/** Ruler not from 0: the subtraction under the found line (數線上的減法, N-2-11 備註). */
export function rulerEquation(t: MeasureTask): string | null {
  if (t.kind !== 'ruler' || t.bar.start === 0) return null;
  return `${t.bar.start + t.answer}－${t.bar.start}＝${t.answer}`;
}

/** Before aligning: which one's right end is further right. */
export function reachesFurther(t: CompareTask): CompareAnswer {
  const a = t.top.start + t.top.length;
  const b = t.bottom.start + t.bottom.length;
  return a === b ? 'same' : a > b ? 'top' : 'bottom';
}

/** Said when a prediction (fewer / more) was right: now check it. */
export function checkLine(t: FewerTask): string {
  return `對！放${shoeName(t.second)}量量看。`;
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampMeasureLevel(level)) {
    case 0:
      return '比長短，要先把左邊對齊，再看右邊。';
    case 1:
      return '鞋子越長，量出來的隻數越少；鞋子越短，隻數越多。';
    case 2:
      return '換成一樣大的步來數，用哪一號鞋量，長度都一樣。';
    default:
      return '用尺量，看中間有幾格 1 公分；從 0 開始，右邊的數字就是長度。';
  }
}

/** Accessible name of the picture: what is there, never a count or a length. */
export function boardLabel(t: MeasureTask, aligned: boolean): string {
  if (t.kind === 'compare') {
    const where = !startsApart(t) || aligned ? '兩個的左邊對齊了。' : '兩個的左邊沒有對齊。';
    return `上面：${thingOne(t.top)}。下面：${thingOne(t.bottom)}。${where}`;
  }
  const one = thingOne(t.bar);
  switch (t.kind) {
    case 'shoes':
      return `${one}，下面用${shoeName(t.shoe)}來量。`;
    case 'fewer':
      return `${one}，下面排著${shoeName(t.first)}，再下面用${shoeName(t.second)}來量。`;
    case 'steps':
      return `${one}，下面是一格一格的步，從 0 開始。`;
    case 'shoe-steps':
      return `${one}，下面排著${shoeName(t.shoe)}，最下面是一格一格的步，從 0 開始。`;
    case 'same-steps':
      return `${one}，下面排著${shoeName(t.shoes[0])}，再下面排著${shoeName(t.shoes[1])}，最下面是一格一格的步，從 0 開始。`;
    case 'ruler':
      return `${one}放在尺上面。尺從 0 到 ${RULER_CM} 公分。`;
  }
}
