// Pure logic for 寫成除法 (write-division): the first grade-3 activity. The
// sharing and packing of 裝一裝、分一分 (packShare.ts, N-2-9) are written as
// division, division is worked out with multiplication, and what cannot fill
// a bag gets its name: 餘數.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md):
//   N-3-4 「除法：除法的意義與應用。基於 N-2-9 之學習，透過幾個一數的解題方法，
//          理解如何用乘法解決除法問題。熟練十十乘法範圍的除法，包含有餘數的情況。」
//          備註「建議先處理整除情境，再處理有餘數的情境。教學中應有乘、除法並陳之單元」
//   R-3-1 「乘除互逆」：「3 的幾倍是 15」要用除法列式解題
//   N-3-6 (part): a division story, or a multiplication one beside it
//
// Equations in the textbook order 每份的數量 × 份數 (owner decision, as in
// 一雙一雙 and 裝一裝、分一分):
//   平分 18 to 3 frogs → 每隻 6 → 18 ÷ 3 = 6, 6 × 3 = 18 (6 each, 3 shares)
//   分裝 18, 3 in a bag → 6 bags → 18 ÷ 3 = 6, 3 × 6 = 18 (3 in a bag, 6 bags)
// A remainder is written 17 ÷ 5 = 3 … 2 and read 十七除以五等於三餘二
// (speechText.ts). Whether classrooms say it that way is for a teacher to
// confirm (docs/ROADMAP.md §5).
//
// Rungs (DIV_LEVELS), each a short piece of DIV_PIECE tasks:
//   0  平分寫成除法 (I13)  share: deal T to d frogs (發一圈); T ÷ d = ？
//                           d 2–5, exact, T ≤ 30
//   1  分裝寫成除法 (I14)  pack: T, d in a bag (裝一袋); T ÷ d = ？ — and
//                           story: 「這個算式說的是哪一個故事？」 (one of two)
//   2  用乘法算除法 (I15)  think: T ÷ d next to d × ？ = T; times: 「3 的幾倍
//                           是 15？」; mul: a multiplication story among the
//                           division ones (乘除並陳); bags: a division story.
//                           d 2–9 (十十乘法), no objects (具體性漸退)
//   3  餘數 (I16)          rem: T, d in a bag, something left: T ÷ d = q … r.
//                           The word 餘數 first appears here. T ≤ 50, d 2–9
//
// What the stage shows after a wrong 確定 (packing and sharing only; a
// consequence of the chosen number, never a guess at why):
//   fewer bags or rounds than fit  the board shows that many; 「籃子裡還有，
//                                  還能再裝一袋嗎？」 (17 ÷ 5 = 2 … 7: 7 are left)
//   one more bag than fits         the last bag cannot be filled (17 ÷ 5 = 4:
//                                  第 4 袋裝不滿)
//
// No answer leaks: the question, the picture's name, the status line, hints
// 1–4 and the retry lines never name the number asked before 確定; only hint 5
// and the lines said after a right answer do. A task is only made when that
// holds (safeTask), so it is checked for every task, not by hand.

import { THING_WORDS, THINGS, type Thing } from './packShare';

/* ------------------------------------------------------------------ types */

/** The kind of task; each belongs to one rung (DIV_KIND_RUNG). */
export type DivKind = 'share' | 'pack' | 'story' | 'think' | 'times' | 'mul' | 'bags' | 'rem';
export const DIV_KINDS: DivKind[] = ['share', 'pack', 'story', 'think', 'times', 'mul', 'bags', 'rem'];
export const DIV_KIND_RUNG: Record<DivKind, number> = { share: 0, pack: 1, story: 1, think: 2, times: 2, mul: 2, bags: 2, rem: 3 };

/** The story that does not fit (story tasks): the numbers swapped, or a multiplication. */
export type WrongStory = 'swap' | 'mul';

export interface DivTask {
  kind: DivKind;
  thing: Thing;
  /** the divisor: frogs (share), one bag's worth (pack, story, bags, rem, mul), the 3 of 3 的幾倍, the 6 of 6 × 幾 */
  d: number;
  /** the dividend (mul: the product the child finds) */
  total: number;
  /** the answer values in the order shown (numbers small → large; stories as made) */
  options: string[];
  /** story tasks: the story that does not fit */
  wrong?: WrongStory;
}

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const DIV_LEVELS = ['平分寫成除法（18 ÷ 3 = 6）', '分裝寫成除法（每袋 3 顆，可以裝幾袋）', '用乘法算除法（6 × 幾 = 24）', '餘數（17 ÷ 5 = 3 … 2）'];
/** Tasks in one short piece. */
export const DIV_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const DIV_SKILLS: string[][] = [['I13'], ['I14'], ['I15'], ['I16']];
/** The kinds of each slot of a piece, by rung: one multiplication story among the division ones (乘除並陳). */
export const DIV_SLOTS: DivKind[][] = [
  ['share', 'share', 'share', 'share'],
  ['pack', 'pack', 'story', 'pack'],
  ['think', 'times', 'mul', 'bags'],
  ['rem', 'rem', 'rem', 'rem'],
];
/** The most rounds or bags: one press each, and at most ten bags drawn (two rows of five). */
export const MAX_Q = 9;

export const clampDivLevel = (level: number) => Math.max(0, Math.min(DIV_LEVELS.length - 1, Math.round(level) || 0));

/** The back and forward buttons (the same words as 裝一裝、分一分). */
export const UNDO_LABEL = '拿回來';
export const stepLabel = (t: Pick<DivTask, 'kind'>) => (t.kind === 'share' ? '發一圈' : '裝一袋');
/** Whether the child deals or packs with buttons on this task. */
export const acts = (t: Pick<DivTask, 'kind'>) => t.kind === 'share' || t.kind === 'pack' || t.kind === 'rem';
/** Whether the basket is drawn. */
export const hasBasket = (t: Pick<DivTask, 'kind'>) => acts(t) || t.kind === 'story';

/* ---------------------------------------------------------------- numbers */

/** The quotient: full rounds or bags (mul: the bags given). */
export const quotientOf = (t: Pick<DivTask, 'total' | 'd'>) => Math.floor(t.total / t.d);
/** The remainder (0 unless rem). */
export const remainderOf = (t: Pick<DivTask, 'total' | 'd'>) => t.total % t.d;
/** An option value of a remainder answer: 3…2. */
export const remValue = (q: number, r: number) => `${q}…${r}`;
/**
 * Story tasks: an option's value is its story's equation, without the
 * answer (18÷3 fits; 18÷6 or 3×6 does not), so nothing in the page says which.
 */
export function storyValue(t: Pick<DivTask, 'total' | 'd' | 'wrong'>, which: 'right' | 'wrong'): string {
  const q = quotientOf(t);
  if (which === 'right') return `${t.total}÷${t.d}`;
  return t.wrong === 'mul' ? `${t.d}×${q}` : `${t.total}÷${q}`;
}

/** The value the child should pick. */
export function answerValue(t: DivTask): string {
  if (t.kind === 'story') return storyValue(t, 'right');
  if (t.kind === 'rem') return remValue(quotientOf(t), remainderOf(t));
  if (t.kind === 'mul') return String(t.total);
  return String(quotientOf(t));
}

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

/* ---------------------------------------------------------------- options */

/** Four distinct whole numbers ≥ 1, ascending: `want` first, then `fill` until there are four. */
function four(want: number[], fill: number[]): number[] {
  const out: number[] = [];
  for (const n of [...want, ...fill]) if (n >= 1 && !out.includes(n) && out.length < 4) out.push(n);
  return out.sort((a, b) => a - b);
}

/** A remainder answer the child might write: the quotient and what would be left with it. */
type Pair = [number, number];

/**
 * The four remainder options (rem), by quotient then remainder:
 *   q − 1 … r + d   one bag too few: what is left is more than a bag (the 「還能再裝一袋嗎？」 state)
 *   q … r           the answer
 *   q … r′          the right bags, what is left miscounted (r ± 1)
 *   q + 1 … d − r   one bag too many: 5 × 4 = 20 is nearest (the 「第 4 袋裝不滿」 state)
 * With d = 2 there is no r′: q − 2 … r + 2d instead.
 */
export function remPairs(d: number, q: number, r: number): Pair[] {
  const other = r + 1 < d ? r + 1 : r - 1;
  const pairs: Pair[] = [[q - 1, r + d], [q, r], [q + 1, d - r]];
  pairs.push(other >= 1 && other !== r ? [q, other] : [q - 2, r + 2 * d]);
  return pairs.filter(([a]) => a >= 1).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
}

const parsePair = (v: string): Pair | null => {
  const m = /^(\d+)…(\d+)$/.exec(v);
  return m ? [Number(m[1]), Number(m[2])] : null;
};

function optionsOf(kind: DivKind, d: number, q: number, r: number, rightFirst: boolean, wrong?: WrongStory): string[] {
  const T = d * q + r;
  switch (kind) {
    case 'story': {
      const right = storyValue({ total: T, d, wrong }, 'right');
      const other = storyValue({ total: T, d, wrong }, 'wrong');
      return rightFirst ? [right, other] : [other, right];
    }
    case 'rem':
      return remPairs(d, q, r).map(([a, b]) => remValue(a, b));
    case 'mul':
      // the sum (d + q) and one bag fewer or more
      return four([T, d + q, d * (q - 1), d * (q + 1)], [d * (q + 2), d * (q - 2)]).map(String);
    case 'times':
      // 「3 再多幾是 15」 (T − d) instead of 3 的幾倍
      return four([q, T - d, q - 1, q + 1], [q + 2, q - 2]).map(String);
    default:
      // share, pack, think, bags: the divisor (the frogs or one bag's worth), one fewer, one more
      return four([q, d, q - 1, q + 1], [q + 2, q - 2]).map(String);
  }
}

/* ---------------------------------------------------------------- words */

const words = (t: Pick<DivTask, 'thing'>) => THING_WORDS[t.thing];
/** 18 顆草莓 */
const amount = (t: DivTask, n = t.total) => `${n} ${words(t).unit}${words(t).name}`;

/** The two stories of a story task: [the one that fits T ÷ d = q, the other one]. */
export function storyTexts(t: DivTask): { right: string; wrong: string; wrongEquation: string } {
  const { unit: u, name } = words(t);
  const q = quotientOf(t);
  const right = `${t.total} ${u}${name}，每袋裝 ${t.d} ${u}，可以裝幾袋？`;
  if (t.wrong === 'mul') return { right, wrong: `每袋裝 ${t.d} ${u}${name}，裝了 ${q} 袋，一共幾${u}？`, wrongEquation: `${t.d} × ${q} = ${t.total}` };
  return { right, wrong: `${t.total} ${u}${name}，每袋裝 ${q} ${u}，可以裝幾袋？`, wrongEquation: `${t.total} ÷ ${q} = ${t.d}` };
}

/** The answer options as the child sees them (label), and as they are read (speak). */
export function divChoices(t: DivTask): Array<{ value: string; label: string; speak?: string }> {
  const u = words(t).unit;
  if (t.kind === 'story') {
    const s = storyTexts(t);
    return t.options.map((v) => ({ value: v, label: v === storyValue(t, 'right') ? s.right : s.wrong }));
  }
  if (t.kind === 'rem')
    return t.options.map((v) => {
      const [a, b] = parsePair(v) ?? [0, 0];
      return { value: v, label: `${a} … ${b}`, speak: `${a} 餘 ${b}` };
    });
  const unit = t.kind === 'share' || t.kind === 'mul' ? ` ${u}` : t.kind === 'pack' || t.kind === 'bags' ? ' 袋' : '';
  return t.options.map((v) => ({ value: v, label: `${v}${unit}` }));
}

/** The question. */
export function askText(t: DivTask): string {
  const { unit: u } = words(t);
  switch (t.kind) {
    case 'share':
      return `每隻青蛙分到幾${u}？`;
    case 'pack':
      return '可以裝幾袋？';
    case 'story':
      return '這個算式說的是哪一個故事？';
    case 'think':
      return `${t.total} ÷ ${t.d} 是多少？`;
    case 'times':
      return `${t.d} 的幾倍是 ${t.total}？`;
    case 'mul':
      return `每袋 ${t.d} ${u}，${quotientOf(t)} 袋一共幾${u}？`;
    case 'bags':
      return `${amount(t)}，每袋裝 ${t.d} ${u}，可以裝幾袋？`;
    default:
      return `可以裝滿幾袋？剩下幾${u}？`;
  }
}

/** 18 顆草莓，平分給 3 隻青蛙 · 18 顆草莓，每袋裝 3 顆 · 18 顆草莓 */
export function setupWords(t: DivTask): string {
  if (t.kind === 'share') return `${amount(t)}，平分給 ${t.d} 隻青蛙`;
  if (t.kind === 'story') return amount(t);
  return `${amount(t)}，每袋裝 ${t.d} ${words(t).unit}`;
}

/** Said when the task appears. */
export function lookLine(t: DivTask): string {
  switch (t.kind) {
    case 'share':
    case 'pack':
    case 'rem':
      return `${setupWords(t)}。${askText(t)}`;
    case 'story':
      return `${t.total} ÷ ${t.d} = ${quotientOf(t)}。${askText(t)}`;
    case 'think':
      return `${askText(t)}想一想：${t.d} × 幾 = ${t.total}？`;
    default:
      return askText(t);
  }
}

/** One equation on the stage: what is shown (？ for a blank) and what is read. */
export interface Equation {
  /** the pieces: numbers and signs as text, a blank as { blank: value } */
  parts: Array<string | { blank: string }>;
  speak: string;
}

const eq = (parts: Equation['parts'], solved: boolean): Equation => {
  const shown = parts.map((p) => (typeof p === 'string' ? p : solved ? p.blank : '幾')).join(' ');
  // 17 ÷ 5 = 幾 … 幾 reads 十七除以五等於幾餘幾？
  const speak = solved ? shown : `${shown.replace(/幾 … 幾/, '幾 餘 幾')}？`;
  return { parts, speak };
};

/**
 * The equations on the stage: the division, and on rung 2 the multiplication
 * beside it (乘除並陳). A story to work out (mul, bags) shows its equations
 * only once found: deciding to multiply or divide is part of the task.
 */
export function equations(t: DivTask, solved: boolean): Equation[] {
  const T = String(t.total);
  const d = String(t.d);
  const q = String(quotientOf(t));
  const r = String(remainderOf(t));
  switch (t.kind) {
    case 'story':
      return [eq([T, '÷', d, '=', q], true)];
    case 'think':
    case 'times':
      return [eq([T, '÷', d, '=', { blank: q }], solved), eq([d, '×', { blank: q }, '=', T], solved)];
    case 'mul':
      return solved ? [eq([d, '×', q, '=', T], true)] : [];
    case 'bags':
      return solved ? [eq([T, '÷', d, '=', q], true), eq([d, '×', q, '=', T], true)] : [];
    case 'rem':
      return [eq([T, '÷', d, '=', { blank: q }, '…', { blank: r }], solved)];
    default:
      return [eq([T, '÷', d, '=', { blank: q }], solved)];
  }
}

/** The words before the equations: 寫成除法 · (rung 2 stories) the question to think about first. */
export function equationLead(t: DivTask, solved: boolean): string {
  if ((t.kind === 'mul' || t.kind === 'bags') && !solved) return '想一想：要用乘法，還是除法？';
  if (t.kind === 'think' || t.kind === 'times' || t.kind === 'mul' || t.kind === 'bags') return '寫成算式：';
  return '寫成除法：';
}

/** Rung 3: the first time the word 餘數 is said, under the equation. */
export const REM_NOTE = '「…」後面寫剩下幾個，叫做餘數。';

/* ------------------------------------------------------- what the board does */

/** What happened last on the board, for the status line. */
export type LastMove = 'step' | 'undo' | 'shown' | null;

/**
 * The status line under the picture: what happened and whether there is
 * more to do — never a number that changes while the child acts, and never
 * the answer. `over`: one more bag than fits is shown (after a wrong 確定).
 */
export function statusLine(t: DivTask, steps: number, last: LastMove, over = false): string {
  if (!acts(t)) return '';
  const { unit: u } = words(t);
  const share = t.kind === 'share';
  const q = quotientOf(t);
  const more = steps < q;
  if (last === 'shown') {
    if (over) return remainderOf(t) > 0 ? '最後一袋裝不滿。' : '最後一袋是空的。';
    if (more) return share ? '籃子裡還有，還可以再發一圈。' : '籃子裡還有，還能再裝一袋嗎？';
  }
  let did = '';
  if (last === 'step') did = share ? `每隻青蛙都多了一${u}。` : '裝好一袋了。';
  else if (last === 'undo') did = share ? '拿回來一圈。' : '拿回來一袋。';
  else if (last === null && steps === 0) return share ? `按「發一圈」，每隻青蛙各拿一${u}。` : `按「裝一袋」，一次裝 ${t.d} ${u}。`;
  if (more) return `${did}${share ? '還可以再發一圈。' : '還可以再裝一袋。'}`;
  if (remainderOf(t) > 0) return `${did}剩下的不夠裝一袋了。`;
  return `${did}${share ? '發完了，籃子裡沒有了。' : '裝完了，籃子裡沒有了。'}`;
}

/**
 * The board after a wrong 確定 (share, pack, rem): the rounds or bags the
 * chosen number means, as far as they go; one more bag than fits shows the
 * last bag not full. Null: the board stays as the child left it.
 */
export function wrongBoard(t: DivTask, chosen: string): { steps: number; over: boolean } | null {
  if (!acts(t)) return null;
  const q = quotientOf(t);
  const c = t.kind === 'rem' ? (parsePair(chosen)?.[0] ?? NaN) : Number(chosen);
  if (!Number.isInteger(c)) return null;
  // the frogs or the bag size picked as the answer: nothing to show
  if (t.kind !== 'rem' && c === t.d) return null;
  if (c < q) return { steps: c, over: false };
  if (c === q) return { steps: q, over: false };
  // too many rounds cannot be dealt; too many bags: the last one is not full
  return t.kind === 'share' ? null : { steps: q, over: true };
}

/** Things still in the basket after `steps` rounds or bags. */
export const inBasket = (t: DivTask, steps: number) => t.total - Math.max(0, Math.min(steps, quotientOf(t))) * t.d;

/** The picture's name (and what a tap reads): the task, and the result once found. */
export function pictureLabel(t: DivTask, solved = false): string {
  if (!hasBasket(t)) return '';
  if (!solved) return `${setupWords(t)}。`;
  const { unit: u } = words(t);
  const q = quotientOf(t);
  const r = remainderOf(t);
  if (t.kind === 'share') return `${setupWords(t)}。每隻青蛙分到 ${q} ${u}。`;
  if (t.kind === 'rem') return `${setupWords(t)}。裝滿 ${q} 袋，剩下 ${r} ${u}。`;
  if (t.kind === 'story') return `${setupWords(t)}。每袋裝 ${t.d} ${u}，可以裝 ${q} 袋。`;
  return `${setupWords(t)}。可以裝 ${q} 袋。`;
}

/* ----------------------------------------------------------------- hints */

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function divHints(t: DivTask): string[] {
  const { unit: u, name } = words(t);
  const d = t.d;
  const T = t.total;
  const q = quotientOf(t);
  const found = foundLine(t);
  switch (t.kind) {
    case 'share':
      return [
        `先看看：${amount(t)}，平分給 ${d} 隻青蛙，每隻都要一樣多。寫成除法是 ${T} ÷ ${d}。`,
        `按「發一圈」，每隻青蛙各拿一${u}，發到不能再發。也可以想乘法：幾 × ${d} = ${T}？`,
        `我把籃子裡的${name} ${d} ${u} ${d} ${u}圈起來：一個圈是發一圈要用的。`,
        `發 1 圈用掉 ${d} ${u}，籃子裡還有 ${T - d} ${u}；再發 1 圈，又用掉 ${d} ${u}……一直發到籃子裡沒有。`,
        found,
      ];
    case 'pack':
      return [
        `先看看：${amount(t)}，每袋裝 ${d} ${u}。寫成除法是 ${T} ÷ ${d}。`,
        `按「裝一袋」，一次裝 ${d} ${u}，裝到不能再裝，再數有幾袋。也可以想乘法：${d} × 幾 = ${T}？`,
        `我把籃子裡的${name} ${d} ${u} ${d} ${u}圈起來：一個圈剛好裝一袋。`,
        `裝 1 袋用掉 ${d} ${u}，籃子裡還有 ${T - d} ${u}；再裝 1 袋，又用掉 ${d} ${u}……一直裝到籃子裡沒有。`,
        found,
      ];
    case 'story':
      return [
        `先看算式：${T} ÷ ${d} = ${q}。再把兩個故事都讀一讀。`,
        `把每個故事寫成算式，看看哪一個是 ${T} ÷ ${d}。`,
        `我把 ${amount(t)} ${d} ${u} ${d} ${u}圈起來，這就是 ${T} ÷ ${d}：一個圈 ${d} ${u}。`,
        `${T} ÷ ${d} = ${q}：故事裡知道 ${T} 和 ${d}，要找的是 ${q}。看看哪一個故事是這樣。`,
        found,
      ];
    case 'think':
      return [
        `先看看：${T} ÷ ${d}，是 ${T} 裡面有幾個 ${d}。`,
        `用乘法想：${d} × 幾 = ${T}？想一想 ${d} 的乘法。`,
        `我把花排成一排一排，每排 ${d} 朵，排尾寫著數到那裡是幾朵。`,
        `${d} × 1 = ${d}，${d} × 2 = ${2 * d}，再往下想：${d} × 幾 = ${T}？`,
        found,
      ];
    case 'times':
      return [
        `先看看：${d} 的幾倍，就是幾個 ${d} 合起來。要合起來是 ${T}。`,
        `用乘法想：${d} × 幾 = ${T}？也可以寫成除法：${T} ÷ ${d}。`,
        `我把花排成一排一排，每排 ${d} 朵，排尾寫著數到那裡是幾朵。`,
        `${d} 的 1 倍是 ${d}，${d} 的 2 倍是 ${2 * d}，再往下想：${d} 的幾倍是 ${T}？`,
        found,
      ];
    case 'mul':
      return [
        `先看看：每袋 ${d} ${u}，有 ${q} 袋。要找的是一共幾${u}：要用乘法，還是除法？`,
        `每袋一樣多，要找一共幾${u}，用乘法：每袋的數量 × 袋數。`,
        `我把花排成 ${q} 排，每排 ${d} 朵，就像 ${q} 袋、每袋 ${d} ${u}。排尾寫著數到那裡是幾朵。`,
        `${d} × 1 = ${d}，${d} × 2 = ${2 * d}，再往下數到 ${q} 袋。`,
        found,
      ];
    case 'bags':
      return [
        `先看看：${amount(t)}，每袋裝 ${d} ${u}。要找的是可以裝幾袋：要用乘法，還是除法？`,
        `可以裝幾袋，寫成除法是 ${T} ÷ ${d}。用乘法想：${d} × 幾 = ${T}？`,
        `我把花排成一排一排，每排 ${d} 朵，就像每袋 ${d} ${u}。排尾寫著數到那裡是幾朵。`,
        `${d} × 1 = ${d}，${d} × 2 = ${2 * d}，再往下想：${d} × 幾 = ${T}？`,
        found,
      ];
    default:
      return [
        `先看看：${amount(t)}，每袋裝 ${d} ${u}。裝不滿的袋子不算，裝不下的就剩下來。`,
        `按「裝一袋」，裝到剩下的不夠裝一袋。也可以想：${d} × 幾，最接近 ${T}，又不比 ${T} 多？`,
        `我把籃子裡的${name} ${d} ${u} ${d} ${u}圈起來：一個圈裝一袋，沒有被圈起來的就是剩下的。`,
        `裝 1 袋用掉 ${d} ${u}，裝 2 袋用掉 ${2 * d} ${u}……一直裝，裝到剩下的比 ${d} ${u}少。剩下的就是餘數。`,
        found,
      ];
  }
}

/* ---------------------------------------------------------- after 確定 */

/**
 * After a confirmed answer that does not match: what the chosen number means
 * (an observation of the math, never a guess at why), never the answer.
 */
export function retryLine(t: DivTask, chosen: string): string {
  const { unit: u } = words(t);
  const d = t.d;
  const T = t.total;
  const q = quotientOf(t);
  if (t.kind === 'story') return `你選的故事，寫成算式是 ${storyTexts(t).wrongEquation}，不是 ${T} ÷ ${d} = ${q}。`;
  if (t.kind === 'rem') {
    const [a, b] = parsePair(chosen) ?? [0, 0];
    const pickWords = `你選了 ${a} … ${b}。`;
    if (a > q) return `${pickWords}${a} 袋、每袋 ${d} ${u}要 ${a * d} ${u}，可是只有 ${T} ${u}：第 ${a} 袋裝不滿。`;
    if (a < q) return `${pickWords}裝 ${a} 袋，籃子裡還有 ${b} ${u}。${b} ${u}比 ${d} ${u}多，還能再裝一袋嗎？`;
    return `${pickWords}裝 ${a} 袋用掉 ${a * d} ${u}，數一數籃子裡還有幾${u}。`;
  }
  const c = Number(chosen);
  switch (t.kind) {
    case 'share':
      if (c === d) return `你選了 ${c} ${u}。${d} 是有幾隻青蛙；${T} ÷ ${d} 要找的是每一隻青蛙分到幾${u}。`;
      if (c > q) return `你選了 ${c} ${u}。每隻 ${c} ${u}的話，${d} 隻青蛙要 ${c * d} ${u}，可是只有 ${T} ${u}。`;
      return `你選了 ${c} ${u}。每隻 ${c} ${u}的話，${d} 隻青蛙只用掉 ${c * d} ${u}，籃子裡還有，還可以再發一圈。`;
    case 'pack':
    case 'bags':
      if (c === d) return `你選了 ${c} 袋。${d} 是每袋裝幾${u}；要找的是可以裝幾袋。`;
      if (c > q) return `你選了 ${c} 袋。${c} 袋、每袋 ${d} ${u}要 ${c * d} ${u}，可是只有 ${T} ${u}${c === q + 1 && t.kind === 'pack' ? `：第 ${c} 袋裝不滿` : ''}。`;
      return `你選了 ${c} 袋。裝 ${c} 袋只用掉 ${c * d} ${u}，籃子裡還有。還能再裝一袋嗎？`;
    case 'think':
      return `你選了 ${c}。${d} × ${c} = ${d * c}，不是 ${T}。`;
    case 'times':
      return `你選了 ${c}。${d} 的 ${c} 倍是 ${c} 個 ${d}：${d} × ${c} = ${d * c}，不是 ${T}。`;
    default: {
      // mul
      if (c === d + q) return `你選了 ${c} ${u}。${d} + ${q} = ${c}；可是有 ${q} 袋，每袋都是 ${d} ${u}。`;
      return `你選了 ${c} ${u}。${c} ${u}是 ${c / d} 袋，每袋 ${d} ${u}；這裡有 ${q} 袋。`;
    }
  }
}

/** Said (and shown) after the answer is found: the division, with the multiplication. */
export function foundLine(t: DivTask): string {
  const { unit: u } = words(t);
  const d = t.d;
  const T = t.total;
  const q = quotientOf(t);
  const r = remainderOf(t);
  switch (t.kind) {
    case 'share':
      return `${T} ÷ ${d} = ${q}：${T} ${u}平分給 ${d} 隻青蛙，每隻 ${q} ${u}。${q} × ${d} = ${T}。`;
    case 'pack':
      return `${T} ÷ ${d} = ${q}：每袋裝 ${d} ${u}，可以裝 ${q} 袋。${d} × ${q} = ${T}。`;
    case 'story': {
      const s = storyTexts(t);
      return `「${s.right}」是 ${T} ÷ ${d} = ${q}：每袋裝 ${d} ${u}，可以裝 ${q} 袋。另一個故事是 ${s.wrongEquation}。`;
    }
    case 'think':
      return `${d} × ${q} = ${T}，所以 ${T} ÷ ${d} = ${q}。`;
    case 'times':
      return `${d} × ${q} = ${T}，${d} 的 ${q} 倍是 ${T}，也寫成 ${T} ÷ ${d} = ${q}。`;
    case 'mul':
      return `${d} × ${q} = ${T}：每袋 ${d} ${u}，${q} 袋一共 ${T} ${u}。這一題用乘法。`;
    case 'bags':
      return `${T} ÷ ${d} = ${q}，因為 ${d} × ${q} = ${T}：可以裝 ${q} 袋。`;
    default:
      return `${T} ÷ ${d} = ${q} … ${r}：裝滿 ${q} 袋，剩下 ${r} ${u}。${r} 是餘數，比 ${d} 小。`;
  }
}

/** The finding at the end of a piece on `level` (a math idea; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampDivLevel(level)) {
    case 0:
      return '18 ÷ 3 = 6：18 顆平分給 3 隻青蛙，每隻 6 顆。';
    case 1:
      return '18 ÷ 3 = 6 也可以是：18 顆、每袋裝 3 顆，可以裝 6 袋。';
    case 2:
      return '24 ÷ 6 = 4，因為 6 × 4 = 24：除法可以用乘法想。';
    default:
      return '17 ÷ 5 = 3 … 2：裝滿 3 袋，剩下的 2 顆是餘數，餘數比 5 小。';
  }
}

/* ------------------------------------------------ rung 2: the flower bed */

/**
 * Rung 2, hint 3: the rows of 乘法花圃 (d flowers a row) and the running
 * totals at the row ends. Division: the rows up to T (the rows are what is
 * asked, never named); mul: the last total is 「?」.
 */
export function bedRows(t: DivTask): { per: number; rows: number; totals: Array<number | '?'> } | null {
  if (DIV_KIND_RUNG[t.kind] !== 2) return null;
  const q = quotientOf(t);
  const totals: Array<number | '?'> = Array.from({ length: q }, (_, i) => (t.kind === 'mul' && i === q - 1 ? '?' : t.d * (i + 1)));
  return { per: t.d, rows: q, totals };
}

/** What a screen reader gets for the flower bed (the same numbers as the picture, no more). */
export function bedWords(t: DivTask): string {
  const bed = bedRows(t);
  if (!bed) return '';
  return `每排 ${bed.per} 朵花。排尾寫著：${bed.totals.map((n) => (n === '?' ? '問號' : String(n))).join('、')}。`;
}

/* ---------------------------------------------------- answer safety */

/** Standalone numbers in a text (17 ÷ 5 → 17, 5). */
const numbersIn = (text: string) => (text.match(/\d+/g) ?? []).map(Number);

/**
 * Whether a text gives the answer away before it is found:
 *   rem    the pair (3 … 2, 3 餘 2), what is left said as left (剩下 2 顆,
 *          還有 2 顆, 餘數是 2), or the full bags said as found (裝滿 3 袋)
 *   story  never by number (the equation is given); hints are checked by the test
 *   others the asked number standing alone
 */
export function revealsAnswer(t: DivTask, text: string): boolean {
  if (t.kind === 'story') return false;
  const q = quotientOf(t);
  if (t.kind === 'rem') {
    const r = remainderOf(t);
    return (
      new RegExp(`(?<!\\d)${q}\\s*(…|⋯|餘)\\s*${r}(?!\\d)`).test(text) ||
      new RegExp(`(剩下|還剩|剩|還有|餘數是|餘)\\s*${r}\\s*(${THING_WORDS[t.thing].unit}|個)`).test(text) ||
      new RegExp(`(裝滿|可以裝)\\s*${q}\\s*袋`).test(text)
    );
  }
  const asked = t.kind === 'mul' ? t.total : q;
  return numbersIn(text).includes(asked);
}

/** Every text the child can see or hear before the answer is found, on a fresh board. */
export function beforeTexts(t: DivTask): string[] {
  const out = [askText(t), lookLine(t), pictureLabel(t), equationLead(t, false), bedWords(t), t.kind === 'rem' ? REM_NOTE : '', ...divHints(t).slice(0, 4)];
  for (const e of equations(t, false)) out.push(e.speak);
  if (acts(t)) {
    const q = quotientOf(t);
    for (let s = 0; s <= q; s++) for (const last of ['step', 'undo', 'shown', null] as const) out.push(statusLine(t, s, last), statusLine(t, s, last, true));
  }
  return out.filter(Boolean);
}

/** A task the child can do without anything naming its answer first; the rem retry lines echo the chosen pair only. */
export function safeTask(t: DivTask): boolean {
  if (beforeTexts(t).some((s) => revealsAnswer(t, s))) return false;
  const right = answerValue(t);
  const retries = t.options.filter((v) => v !== right).map((v) => retryLine(t, v));
  if (retries.some((s) => revealsAnswer(t, s))) return false;
  if (t.kind === 'rem') {
    // before acting, nothing says how many full bags (q) either
    const q = quotientOf(t);
    if (beforeTexts(t).some((s) => numbersIn(s).includes(q))) return false;
  }
  return true;
}

/* ------------------------------------------------------------ the tasks */

/** [d, q, r]: d 2–5 or 2–9, q 3–9 and never d (the frogs or the bag size is an option), r < d. */
type Shape = [number, number, number];

function shapesFor(kind: DivKind): Shape[] {
  const out: Shape[] = [];
  const small = kind === 'share' || kind === 'pack' || kind === 'story';
  for (let d = 2; d <= (small ? 5 : 9); d++)
    for (let q = 3; q <= MAX_Q; q++) {
      if (q === d) continue;
      if (kind === 'rem') {
        for (let r = 1; r < d; r++) if (d * q + r <= 50) out.push([d, q, r]);
      } else if (!small || d * q <= 30) out.push([d, q, 0]);
    }
  return out;
}

/** A short key: two tasks with the same key look the same to the child. */
export const taskKey = (t: DivTask) => `${t.kind}:${t.thing}:${t.d}:${t.total}:${t.wrong ?? ''}:${t.options.join(',')}`;

function build(kind: DivKind, thing: Thing, [d, q, r]: Shape, rightFirst: boolean, wrong?: WrongStory): DivTask {
  const story = kind === 'story' ? (wrong ?? 'swap') : undefined;
  const t: DivTask = { kind, thing, d, total: d * q + r, options: optionsOf(kind, d, q, r, rightFirst, story) };
  if (story) t.wrong = story;
  return t;
}

/** Every safe task of a kind and thing, made once (the same list every time). */
const POOL = new Map<string, DivTask[]>();
function poolOf(kind: DivKind, thing: Thing): DivTask[] {
  const key = `${kind}:${thing}`;
  let list = POOL.get(key);
  if (!list) {
    list = [];
    for (const shape of shapesFor(kind)) {
      const made = kind === 'story' ? [build(kind, thing, shape, true, 'swap'), build(kind, thing, shape, false, 'swap'), build(kind, thing, shape, true, 'mul'), build(kind, thing, shape, false, 'mul')] : [build(kind, thing, shape, true)];
      for (const t of made) if (safeTask(t)) list.push(t);
    }
    POOL.set(key, list);
  }
  return list;
}

/** The brief's examples, first in a piece when they are safe: 18 ÷ 3, 24 ÷ 6, 3 的幾倍是 15, 17 ÷ 5. */
const FIRST: Partial<Record<DivKind, Shape>> = { share: [3, 6, 0], pack: [3, 6, 0], think: [6, 4, 0], times: [3, 5, 0], rem: [5, 3, 2] };

/** The task for one slot (0 … DIV_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function divTask(level: number, seed: number, slot: number, prev?: DivTask | null): DivTask {
  const rung = clampDivLevel(level);
  const i = Math.max(0, Math.min(DIV_PIECE - 1, Math.floor(slot) || 0));
  const kind = DIV_SLOTS[rung][i];
  const rand = seededRandom(seed * 7 + i * 131 + rung * 977);
  // the first task of a piece is a strawberry one, sometimes the brief's example
  const thing: Thing = i === 0 ? 'strawberry' : pick(rand, THINGS);
  const pool = poolOf(kind, thing);
  const first = FIRST[kind];
  if (i <= 1 && first && rand() < 0.4) {
    const t = pool.find((p) => p.d === first[0] && p.total === first[0] * first[1] + first[2]);
    if (t && (!prev || taskKey(t) !== taskKey(prev))) return t;
  }
  let t = pick(rand, pool);
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = pick(rand, pool);
  return t;
}

/** Whether a task belongs on a rung (a saved state of another rung starts over). */
export const fitsRung = (t: DivTask, level: number) => DIV_KIND_RUNG[t.kind] === clampDivLevel(level);

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;

/** A saved task we can show again, or false. */
export function isDivTask(raw: unknown): raw is DivTask {
  const t = raw as DivTask | undefined;
  if (!t || typeof t !== 'object' || !DIV_KINDS.includes(t.kind) || !THINGS.includes(t.thing)) return false;
  if (!int(t.d, 2, 9) || !int(t.total, 4, 90)) return false;
  const q = quotientOf(t);
  const r = remainderOf(t);
  if (q < 3 || q > MAX_Q || (t.kind === 'rem' ? r === 0 : r !== 0)) return false;
  if (t.kind === 'story' && t.wrong !== 'swap' && t.wrong !== 'mul') return false;
  if (!Array.isArray(t.options) || !t.options.every((o) => typeof o === 'string') || new Set(t.options).size !== t.options.length) return false;
  if (!t.options.includes(answerValue(t))) return false;
  return t.options.length === (t.kind === 'story' ? 2 : 4) || (t.kind === 'rem' && t.options.length === 3);
}
