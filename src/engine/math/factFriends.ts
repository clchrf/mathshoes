// Pure logic for 算式好朋友 (fact-friends): from a fact the child already
// knows, think out a fact next to it (derived-fact strategies), instead of
// memorising facts under time pressure. The known fact is always on screen;
// the child picks the answer of the new fact: select → 確定, 重新選.
//
// Rungs (FACT_FRIENDS_LEVELS):
//   0  double + 1     5＋5＝10  →  5＋6＝?   (D2 合起來)
//   1  double − 1     6＋6＝12  →  6＋5＝?   (D2)
//   2  make ten       8＋2＝10  →  8＋5＝?   (C6 湊十)
//   3  undo addition  7＋5＝12  →  12－5＝?  (D6 加減互相還原)
//
// No timers, no counting of right answers. Options: 3 neighbouring numbers,
// small → large, left → right (CLAUDE.md §5). Hints 1–4 and the retry line
// never name the answer; only hint 5 (完整說明) and the lines said after a
// confirm do. Numbers are written as digits: the speech manager reads them.

export type FriendKind = 'double-up' | 'double-down' | 'make-ten' | 'undo';

export interface FriendTask {
  kind: FriendKind;
  /** the known fact, e.g. 5＋5＝10 */
  known: { a: number; b: number; sum: number };
  /** the new fact: a op b = answer */
  a: number;
  b: number;
  op: '+' | '-';
  answer: number;
  /** option numbers: contiguous, ascending */
  options: number[];
}

/** For grown-ups (GameDef.levels). */
export const FACT_FRIENDS_LEVELS = ['雙倍再多 1（5＋6）', '雙倍少 1（6＋5）', '先湊十（8＋5）', '加法變減法（12－5）'];
/** Tasks in one short piece. */
export const FACT_FRIENDS_PIECE = 4;
/** Skills observed on each rung. */
export const FACT_FRIENDS_SKILLS: string[][] = [['D2'], ['D2'], ['C6'], ['D6']];

const KINDS: FriendKind[] = ['double-up', 'double-down', 'make-ten', 'undo'];

export const clampFriendLevel = (level: number) => Math.max(0, Math.min(KINDS.length - 1, Math.round(level) || 0));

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

/** Three neighbouring numbers that hold `answer` (never below 0), ascending. */
export function friendOptions(answer: number, shift: number): number[] {
  const s = Math.max(0, Math.min(2, Math.floor(shift)));
  const start = Math.max(0, answer - s);
  return [start, start + 1, start + 2];
}

/** Every task a rung can give, in a fixed order (tests walk all of them). */
export function allFriendTasks(level: number): Omit<FriendTask, 'options'>[] {
  const kind = KINDS[clampFriendLevel(level)];
  const out: Omit<FriendTask, 'options'>[] = [];
  if (kind === 'double-up') {
    // n＋n is known; the new fact has one more on the right
    for (let n = 2; n <= 8; n++) out.push({ kind, known: { a: n, b: n, sum: 2 * n }, a: n, b: n + 1, op: '+', answer: 2 * n + 1 });
  } else if (kind === 'double-down') {
    for (let n = 3; n <= 9; n++) out.push({ kind, known: { a: n, b: n, sum: 2 * n }, a: n, b: n - 1, op: '+', answer: 2 * n - 1 });
  } else if (kind === 'make-ten') {
    // a＋(10−a) is known; the new fact adds more than that, crossing 10
    for (let a = 6; a <= 9; a++) {
      for (let b = 11 - a; b <= 9; b++) out.push({ kind, known: { a, b: 10 - a, sum: 10 }, a, b, op: '+', answer: a + b });
    }
  } else {
    // a＋b＝s is known; s − b is the new fact (crossing back over 10)
    for (let a = 3; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) if (a + b > 10 && a + b <= 18) out.push({ kind, known: { a, b, sum: a + b }, a: a + b, b, op: '-', answer: a });
    }
  }
  return out;
}

const sameTask = (x: Omit<FriendTask, 'options'>, y?: { a: number; b: number; op: string }) => !!y && x.a === y.a && x.b === y.b && x.op === y.op;

/** A new task for `level`, never the same as the one just played. */
export function friendTask(level: number, seed: number, prev?: { a: number; b: number; op: string }): FriendTask {
  const rand = seededRandom(seed);
  const all = allFriendTasks(level);
  const pool = all.filter((t) => !sameTask(t, prev));
  const t = pool[Math.floor(rand() * pool.length)] ?? all[0];
  return { ...t, options: friendOptions(t.answer, rand() * 3) };
}

/* ------------------------------------------------------------------ words */

const plus = (a: number, b: number) => `${a}＋${b}`;

/** The known fact, written out: 5＋5＝10. */
export const knownText = (t: FriendTask) => `${plus(t.known.a, t.known.b)}＝${t.known.sum}`;
/** The new fact with the answer hidden: 5＋6＝? */
export const askText = (t: FriendTask) => `${t.op === '+' ? plus(t.a, t.b) : `${t.a}－${t.b}`}＝?`;
/** The new fact solved: 5＋6＝11 */
export const solvedText = (t: FriendTask) => askText(t).replace('?', String(t.answer));

/** Said when the task appears. */
export function lookLine(t: FriendTask): string {
  return `你知道 ${knownText(t)}。用它想一想 ${askText(t).replace('?', '多少')}。`;
}

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function friendHints(t: FriendTask): string[] {
  const k = t.known;
  if (t.kind === 'double-up') {
    return [
      '看看兩個算式，哪裡一樣，哪裡不一樣？',
      `第一個數都是 ${t.a}。第二個數從 ${k.b} 變成 ${t.b}，多了 1。`,
      '看看十格板：下面這一組，比上面那一組多 1 個。',
      `${knownText(t)}。多 1 個，答案也要多 1。`,
      `${knownText(t)}，再多 1 是 ${t.answer}，所以 ${solvedText(t)}。`,
    ];
  }
  if (t.kind === 'double-down') {
    return [
      '看看兩個算式，哪裡一樣，哪裡不一樣？',
      `第一個數都是 ${t.a}。第二個數從 ${k.b} 變成 ${t.b}，少了 1。`,
      '看看十格板：下面這一組，比上面那一組少 1 個。',
      `${knownText(t)}。少 1 個，答案也要少 1。`,
      `${knownText(t)}，少 1 是 ${t.answer}，所以 ${solvedText(t)}。`,
    ];
  }
  if (t.kind === 'make-ten') {
    const rest = t.b - k.b;
    return [
      `${t.a} 還差幾個就是 10？上面的算式告訴你了。`,
      `把 ${t.b} 拆開：先拿 ${k.b} 個去湊成 10。`,
      `看看十格板：${t.a} 再放 ${k.b} 個就滿了，還剩下幾個？`,
      `${t.b} 拆成 ${k.b} 和 ${rest}。${t.a}＋${k.b}＝10，10 再加 ${rest}。`,
      `${t.a}＋${k.b}＝10，10＋${rest}＝${t.answer}，所以 ${solvedText(t)}。`,
    ];
  }
  return [
    `看看兩個算式，都有 ${k.sum} 和 ${k.b}。`,
    `${k.a} 和 ${k.b} 合起來是 ${k.sum}。從 ${k.sum} 拿走 ${k.b}，剩下的是另一部分。`,
    `看看十格板：一共 ${k.sum} 個，拿走 ${k.b} 個，剩下的是哪一部分？`,
    `${knownText(t)}。拿走 ${k.b}，就是把加上去的 ${k.b} 拿回來。`,
    `${knownText(t)}，拿走 ${k.b}，剩下 ${t.answer}，所以 ${solvedText(t)}。`,
  ];
}

/** After a confirmed option that does not match: look again, never the answer. */
export function retryLine(t: FriendTask, chosen: number): string {
  if (t.kind === 'double-up' || t.kind === 'double-down') {
    return `你選了 ${chosen}。${knownText(t)}，新的算式第二個數${t.kind === 'double-up' ? '多' : '少'}了 1，答案會怎麼變？再想一想。`;
  }
  if (t.kind === 'make-ten') return `你選了 ${chosen}。先湊成 10，再看看還剩下幾個要加。`;
  return `你選了 ${chosen}。${knownText(t)}，從 ${t.known.sum} 拿走 ${t.b}，會剩下哪一部分？`;
}

/** Said after the answer is found: how the two facts are friends. */
export function foundLine(t: FriendTask): string {
  if (t.kind === 'double-up') return `對，${knownText(t)}，多 1 個，所以 ${solvedText(t)}。`;
  if (t.kind === 'double-down') return `對，${knownText(t)}，少 1 個，所以 ${solvedText(t)}。`;
  if (t.kind === 'make-ten') return `對，${t.a} 先湊成 10，再加 ${t.b - t.known.b}，所以 ${solvedText(t)}。`;
  return `對，${knownText(t)}，拿走 ${t.b}，剩下 ${t.a}，所以 ${solvedText(t)}。`;
}

/** The finding at the end of a piece (a math idea, not praise). */
export function findingLine(t: FriendTask): string {
  if (t.kind === 'double-up') return '剛剛你發現了：知道雙倍，多 1 個的算式也想得出來。';
  if (t.kind === 'double-down') return '剛剛你發現了：知道雙倍，少 1 個的算式也想得出來。';
  if (t.kind === 'make-ten') return '剛剛你發現了：先湊成 10，再加剩下的，就不用一個一個數。';
  return '剛剛你發現了：知道一個加法，就知道它的減法。';
}
