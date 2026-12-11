// 你怎麼想 (how-think): one sum, several friends' ways of thinking about it
// (BLUEPRINT §6 #10). Pure functions: the problem ladder, which strategies
// fit which numbers, the friends' step texts, answer options, hints and the
// finding that praises the strategy the child chose.
//
// Rules kept here so the component cannot get them wrong:
// - Only strategies that actually fit the numbers are offered
//   (雙倍再加一 only for near doubles; 往回數 only for small take-aways).
// - A friend's idea never states the final answer: its last step is a
//   question ("10＋5＝？"), so the child still does the last bit of math
//   and nothing is revealed before they confirm.
// - Options are 4 consecutive numbers, small → large, never shuffled.

export type HowThinkOp = '+' | '-';

export interface HowThinkProblem {
  a: number;
  b: number;
  op: HowThinkOp;
}

export type StrategyId = 'make-ten' | 'double-plus-one' | 'count-on' | 'count-back' | 'think-add' | 'take-from-ten';
/** what the child chose: a friend's strategy, or their own way */
export type ChosenWay = StrategyId | 'own';
/** who shows a strategy (CastId of src/components/characters/cast.ts) */
export type StrategyFriend = 'bear' | 'leopardCat' | 'frog';

export interface StrategyInfo {
  id: StrategyId;
  /** short child-facing name, e.g. 湊十 */
  name: string;
  friend: StrategyFriend;
}

export const STRATEGIES: Record<StrategyId, StrategyInfo> = {
  'make-ten': { id: 'make-ten', name: '湊十', friend: 'bear' },
  'double-plus-one': { id: 'double-plus-one', name: '雙倍再加一', friend: 'leopardCat' },
  'count-on': { id: 'count-on', name: '往上數', friend: 'frog' },
  'take-from-ten': { id: 'take-from-ten', name: '拆十', friend: 'bear' },
  'think-add': { id: 'think-add', name: '想加法', friend: 'leopardCat' },
  'count-back': { id: 'count-back', name: '往回數', friend: 'frog' },
};

/** Difficulty ladder (GameDef.levels): L0 sums 11–14 crossing ten, L1 11–18 with near doubles, L2 teen take-aways. */
export const HOW_THINK_LEVELS = ['11～14 的加法', '11～18 的加法', '20 以內的減法'];

const add = (a: number, b: number): HowThinkProblem => ({ a, b, op: '+' });
const sub = (a: number, b: number): HowThinkProblem => ({ a, b, op: '-' });

/** Fixed order inside a rung (predictable, no randomness): easier first, then mixed. */
export const LADDER: HowThinkProblem[][] = [
  [add(9, 3), add(8, 5), add(6, 5), add(9, 4), add(7, 5), add(8, 3), add(7, 6), add(8, 4), add(9, 5), add(7, 4)],
  [add(8, 7), add(9, 6), add(7, 6), add(9, 8), add(8, 6), add(9, 7), add(6, 5), add(8, 5)],
  [sub(13, 5), sub(12, 9), sub(11, 3), sub(14, 6), sub(12, 4), sub(15, 7), sub(13, 8), sub(16, 9)],
];

export const clampLevel = (level: number) => Math.max(0, Math.min(LADDER.length - 1, Math.floor(level)));

/** The problem at position `seq` of a rung (wraps around). */
export function problemAt(level: number, seq: number): HowThinkProblem {
  const rung = LADDER[clampLevel(level)];
  return rung[((seq % rung.length) + rung.length) % rung.length];
}

export function answerOf(p: HowThinkProblem): number {
  return p.op === '+' ? p.a + p.b : p.a - p.b;
}

/** "8＋7＝？" with full-width signs (the site's math typography). */
export function questionText(p: HowThinkProblem): string {
  return `${p.a}${p.op === '+' ? '＋' : '－'}${p.b}＝？`;
}

export function equationText(p: HowThinkProblem): string {
  return `${p.a}${p.op === '+' ? '＋' : '－'}${p.b}＝${answerOf(p)}`;
}

/** Does this strategy fit these numbers? Only fitting ones are offered. */
export function fits(s: StrategyId, p: HowThinkProblem): boolean {
  const { a, b, op } = p;
  if (op === '+') {
    const crosses = a + b > 10 && a < 10 && b < 10;
    switch (s) {
      case 'make-ten':
        return crosses && a >= b;
      case 'double-plus-one':
        return a - b === 1 && b >= 2;
      case 'count-on':
        // the frog's way always works when counting on from the bigger number
        return a >= b;
      default:
        return false;
    }
  }
  const teen = a > 10 && a < 20;
  const ones = a - 10;
  switch (s) {
    case 'take-from-ten':
      return teen && b < 10 && b > ones;
    case 'count-back':
      return b <= 5 && b < a;
    case 'think-add':
      return teen && b >= 5 && b < 10;
    default:
      return false;
  }
}

const ADD_ORDER: StrategyId[] = ['make-ten', 'double-plus-one', 'count-on'];
const SUB_ORDER: StrategyId[] = ['take-from-ten', 'think-add', 'count-back'];

/** The friends' ideas that fit this problem, in a fixed order. */
export function strategiesFor(p: HowThinkProblem): StrategyId[] {
  return (p.op === '+' ? ADD_ORDER : SUB_ORDER).filter((s) => fits(s, p));
}

/** Four consecutive whole numbers around the answer, small → large. Where
 *  the answer sits among them depends on the numbers only (deterministic). */
export function optionsFor(p: HowThinkProblem): number[] {
  const s = answerOf(p);
  const offset = (p.a * 3 + p.b) % 4;
  const start = Math.max(0, s - offset);
  return [start, start + 1, start + 2, start + 3];
}

export interface IdeaStep {
  /** what the friend says (shown through <Zh>, digits read by toSpeechText) */
  text: string;
  /** a small equation chip for the step, never the final answer */
  eq?: string;
}

/** How many single hops the frog shows before asking (never the last one). */
export function hopsShown(p: HowThinkProblem): number {
  return Math.max(1, Math.min(3, p.b - 1));
}

/** Parts of each strategy, shared by texts and pictures. */
export function parts(p: HowThinkProblem) {
  const { a, b } = p;
  const need = 10 - a; // make-ten: what a needs to become 10
  const rest = b - need; // make-ten: what is left of b
  const ones = a - 10; // subtraction: the ones of a teen
  const left = 10 - b; // take-from-ten: what is left of the ten
  const toTen = 10 - b; // think-add: b up to ten
  return { need, rest, ones, left, toTen, double: b * 2 };
}

/** A friend's idea as 3 short steps; the last one asks, it never tells. */
export function ideaSteps(s: StrategyId, p: HowThinkProblem): IdeaStep[] {
  const { a, b } = p;
  const { need, rest, ones, left, toTen, double } = parts(p);
  const shown = hopsShown(p);
  const hops = (dir: 1 | -1) => Array.from({ length: shown }, (_, i) => a + dir * (i + 1)).join('、');
  switch (s) {
    case 'make-ten':
      return [
        { text: `${a}再${need}個，就湊成10。` },
        { text: `把${b}拆成${need}和${rest}，${need}個先放進來。`, eq: `${a}＋${need}＝10` },
        { text: `10再加${rest}，是多少呢？`, eq: `10＋${rest}＝？` },
      ];
    case 'double-plus-one':
      return [
        { text: `${a}就是${b}再多1個。` },
        { text: `兩個${b}合起來是${double}。`, eq: `${b}＋${b}＝${double}` },
        { text: `${double}再加1，是多少呢？`, eq: `${double}＋1＝？` },
      ];
    case 'count-on':
      return [
        { text: `我站在${a}，往上數${b}步。` },
        { text: `${hops(1)}，已經跳了${shown}步。` },
        { text: `再跳${b - shown}步，會停在哪一格呢？` },
      ];
    case 'count-back':
      return [
        { text: `我站在${a}，往回數${b}步。` },
        { text: `${hops(-1)}，已經往回跳了${shown}步。` },
        { text: `再往回跳${b - shown}步，會停在哪一格呢？` },
      ];
    case 'take-from-ten':
      return [
        { text: `${a}是10和${ones}。` },
        { text: `從10拿走${b}，還剩${left}。`, eq: `10－${b}＝${left}` },
        { text: `${left}再加${ones}，是多少呢？`, eq: `${left}＋${ones}＝？` },
      ];
    case 'think-add':
      return [
        { text: `${b}再加多少，會變成${a}呢？`, eq: `${b}＋？＝${a}` },
        { text: `${b}再加${toTen}，就湊成10。`, eq: `${b}＋${toTen}＝10` },
        { text: `10再加${ones}就到${a}。加了${toTen}和${ones}，一共是多少呢？`, eq: `${toTen}＋${ones}＝？` },
      ];
  }
}

/** The friend's one-line invitation on its card (no numbers that give anything away). */
export function ideaTeaser(s: StrategyId, p: HowThinkProblem): string {
  switch (s) {
    case 'make-ten':
      return '我先湊成十。';
    case 'double-plus-one':
      return `${p.a}和${p.b}差不多，我用兩個${p.b}。`;
    case 'count-on':
      return `我從${p.a}往上數。`;
    case 'count-back':
      return `我從${p.a}往回數。`;
    case 'take-from-ten':
      return '我把十拆開來。';
    case 'think-add':
      return '我用加法想。';
  }
}

/** Praise the strategy, not the child (BLUEPRINT §3.5). Said after a confirmed match. */
export function findingFor(way: ChosenWay, p: HowThinkProblem): string {
  const { a, b } = p;
  const { need, rest, ones, toTen, double } = parts(p);
  switch (way) {
    case 'make-ten':
      return `你用湊十的方法：${a}和${need}湊成10，再加${rest}。`;
    case 'double-plus-one':
      return `你用雙倍再加一的方法：${b}＋${b}＝${double}，再加1。`;
    case 'count-on':
      return `你從${a}開始，往上數了${b}步。`;
    case 'count-back':
      return `你從${a}開始，往回數了${b}步。`;
    case 'take-from-ten':
      return `你把${a}拆成10和${ones}：10拿走${b}，再加${ones}。`;
    case 'think-add':
      return `你用加法想減法：${b}先加${toTen}到10，再加${ones}到${a}。`;
    case 'own':
      return '你用自己的方法想出來了！說給家人聽聽看，你是怎麼想的。';
  }
}

/** The end-of-piece sentence: the ways this short piece used. */
export function pieceFinding(ways: ChosenWay[]): string {
  const names = [...new Set(ways.filter((w): w is StrategyId => w !== 'own').map((w) => STRATEGIES[w].name))];
  if (names.length === 0) return '同一題可以有很多種想法，你也有自己的想法。';
  if (names.length === 1) return `同一題可以有很多種想法，你用了「${names[0]}」。`;
  return `同一題可以有很多種想法，你用了${names.map((n) => `「${n}」`).join('和')}。`;
}

/**
 * Five hint levels for the answer (CLAUDE.md §7): 1 observe, 2 strategy,
 * 3 picture (the stage shows the idea's worked picture), 4 part of it,
 * 5 the whole explanation. `own` gets the hints of the first fitting idea.
 */
export function hintsFor(way: ChosenWay, p: HowThinkProblem): string[] {
  const s: StrategyId = way === 'own' ? strategiesFor(p)[0] : way;
  const { a, b } = p;
  const ans = answerOf(p);
  const { need, rest, ones, left, toTen, double } = parts(p);
  const shown = hopsShown(p);
  const seq = (dir: 1 | -1, n: number) => Array.from({ length: n }, (_, i) => a + dir * (i + 1)).join('、');
  switch (s) {
    case 'make-ten':
      return [
        '看看第一個十格板，還有幾個空格？',
        '先湊成十，再加剩下的。',
        `看：十格板裝滿了，旁邊還有${rest}個。`,
        `${a}＋${need}＝10，${b}拆成${need}和${rest}。`,
        `${a}＋${need}＝10，10＋${rest}＝${ans}，所以${a}＋${b}＝${ans}。`,
      ];
    case 'double-plus-one':
      return [
        `${a}和${b}差不多大，看看兩排點點。`,
        `先想${b}＋${b}，再多加1。`,
        '看：上下兩排一樣多，上面多了1個。',
        `${b}＋${b}＝${double}。`,
        `${b}＋${b}＝${double}，${double}＋1＝${ans}，所以${a}＋${b}＝${ans}。`,
      ];
    case 'count-on':
      return [
        `從${a}開始，不用從1數起。`,
        `從${a}往上數${b}步。`,
        '看步道：一步跳一格。',
        `${seq(1, shown)}……一步一步數。`,
        `${seq(1, b)}，數了${b}步，停在${ans}，所以${a}＋${b}＝${ans}。`,
      ];
    case 'count-back':
      return [
        `從${a}開始，往回數。`,
        `往回數${b}步。`,
        '看步道：往回一步跳一格。',
        `${seq(-1, shown)}……一步一步數。`,
        `${seq(-1, b)}，往回數了${b}步，停在${ans}，所以${a}－${b}＝${ans}。`,
      ];
    case 'take-from-ten':
      return [
        `${a}是10和${ones}。`,
        `從10裡面拿走${b}。`,
        `看：十格板拿走${b}個，還剩${left}個。`,
        `10－${b}＝${left}。`,
        `10－${b}＝${left}，${left}＋${ones}＝${ans}，所以${a}－${b}＝${ans}。`,
      ];
    case 'think-add':
      return [
        `${b}再加多少會變成${a}？`,
        `先從${b}加到10，再加到${a}。`,
        `看：${b}加${toTen}個湊成10，再加${ones}個。`,
        `${b}＋${toTen}＝10，10＋${ones}＝${a}。`,
        `${b}＋${toTen}＝10，10＋${ones}＝${a}，加了${toTen}和${ones}，一共${ans}，所以${a}－${b}＝${ans}。`,
      ];
  }
}

/** Starting rung from skill records: subtraction only after independent make-ten. */
export function pickHowThinkLevel(statusOf: (skillId: string) => string): number {
  if (statusOf('C6') !== 'independent') return 0;
  const d6 = statusOf('D6');
  return d6 === 'independent' || d6 === 'supported' || statusOf('D5') === 'independent' ? 2 : 1;
}

/** The skill a task of this problem observes: crossing ten (C6) or the add–subtract relation (D6). */
export function skillsFor(p: HowThinkProblem): string[] {
  return p.op === '+' ? ['C6'] : ['D6'];
}

/** Tasks in one short piece (GameApi.finishPiece after this many). */
export const TASKS_PER_PIECE = 3;
