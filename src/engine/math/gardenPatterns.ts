// Pure logic for 接著種花 (garden-patterns, BLUEPRINT §6 game #6, host 穿山甲排排):
// a row of plants follows a repeating pattern and the child plants what
// comes next, fills a gap, or finds the part that keeps repeating.
//
// Rungs (GARDEN_LEVELS):
//   0  AB: what comes next; then 再種三棵 (G2)
//   1  AAB / ABB / ABC: what comes next; then 再種三棵 (G3)
//   2  a missing plant in the middle (G4) and 哪一段一直重複？ (G3)
//
// Plants differ by SHAPE as well as colour (round flower, pointed tulip,
// leaf sprout), and each has a two-syllable beat — a word, not a lone syllable
// (圓圓, 尖尖, 綠葉; 綠葉 is not the button's 葉子, so reading the row never
// says the name of the plant a hint must not give away) — so the row can be read in
// rhythm: 「圓圓、尖尖、圓圓、尖尖」. A row that does not fit is READ, so the
// child hears the break: 「圓圓、尖尖、圓圓、尖尖、尖尖？」.

export type PlantKind = 'round' | 'tulip' | 'leaf';
/** Fixed order of the plant buttons (never shuffled). */
export const PLANT_KINDS: PlantKind[] = ['round', 'tulip', 'leaf'];
/** Name on the plant button (and read aloud). */
export const PLANT_NAME: Record<PlantKind, string> = { round: '圓圓的花', tulip: '尖尖的花', leaf: '葉子' };
/** The same names with a word break, for narrow answer boxes (圓圓的／花, never 圓圓／的花). */
export const PLANT_DISPLAY: Record<PlantKind, string> = { round: '圓圓的 花', tulip: '尖尖的 花', leaf: '葉子' };
/** A two-syllable beat for reading a row in rhythm: words, not lone syllables (圓、尖 alone are not words). */
export const PLANT_BEAT: Record<PlantKind, string> = { round: '圓圓', tulip: '尖尖', leaf: '綠葉' };

export type PatternStructure = 'AB' | 'AAB' | 'ABB' | 'ABC';
export type GardenAsk = 'next' | 'more3' | 'missing' | 'unit';

export interface GardenTask {
  ask: GardenAsk;
  structure: PatternStructure;
  /** the repeating part, e.g. ['round', 'round', 'tulip'] */
  unit: PlantKind[];
  /** the whole row, answers included */
  row: PlantKind[];
  /** row positions the child plants, in order (next: 1, more3: 3, missing: 1, unit: none) */
  blanks: number[];
  /** unit task: the lengths of the parts offered, ascending (short → long) */
  unitOptions: number[];
}

/** For grown-ups (GameDef.levels). */
export const GARDEN_LEVELS = ['AB 規律', 'AAB、ABB、ABC 規律', '補上缺的、找出重複的那一段'];
/** Tasks in one short piece. */
export const GARDEN_PIECE = 4;

export const clampGardenLevel = (level: number) => Math.max(0, Math.min(GARDEN_LEVELS.length - 1, Math.round(level) || 0));

/* --------------------------------------------------------------- patterns */

/** The repeating unit of a structure with the given kinds for A, B, C. */
export function unitOf(structure: PatternStructure, kinds: readonly PlantKind[]): PlantKind[] {
  const letters = Array.from(structure);
  const need = new Set(letters).size;
  if (kinds.length < need || new Set(kinds.slice(0, need)).size < need) throw new Error(`${structure} needs ${need} different kinds`);
  return letters.map((l) => kinds[l.charCodeAt(0) - 65]);
}

/** The unit repeated to `length` plants. */
export function repeatUnit(unit: readonly PlantKind[], length: number): PlantKind[] {
  return Array.from({ length }, (_, i) => unit[i % unit.length]);
}

/** Does the row keep repeating its first `len` plants (the last part may be cut short)? */
export function repeatsWith(row: readonly PlantKind[], len: number): boolean {
  if (len < 1 || len >= row.length) return false;
  return row.every((k, i) => k === row[i % len]);
}

/** The shortest part that keeps repeating (the row's length if none does). */
export function shortestUnit(row: readonly PlantKind[]): number {
  for (let len = 1; len < row.length; len++) if (repeatsWith(row, len)) return len;
  return row.length;
}

/** Split a row into parts of `len` (the last one may be shorter). */
export function chunks<T>(row: readonly T[], len: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < row.length; i += len) out.push(row.slice(i, i + len));
  return out;
}

/** For each part of `len`: is it the same as the start of the first part? */
export function chunkMatches(row: readonly PlantKind[], len: number): boolean[] {
  const first = row.slice(0, len);
  return chunks(row, len).map((c) => c.every((k, i) => k === first[i]));
}

/** Does `kind` fit at `index` of the task's row? */
export function fitsAt(task: Pick<GardenTask, 'row'>, index: number, kind: PlantKind): boolean {
  return task.row[index] === kind;
}

/** The answer for the blank the child is on (step = 0, 1, 2 for 再種三棵). */
export function answerAt(task: GardenTask, step = 0): PlantKind {
  const i = task.blanks[step];
  if (i === undefined) throw new Error(`task has no blank ${step}`);
  return task.row[i];
}

/** The plants shown on the stage: the row with not-yet-planted blanks left empty. */
export function shownRow(task: GardenTask, planted: number): (PlantKind | null)[] {
  const visible = task.ask === 'next' || task.ask === 'more3' ? task.blanks[task.blanks.length - 1] + 1 : task.row.length;
  const open = new Set(task.blanks.slice(planted));
  return task.row.slice(0, visible).map((k, i) => (open.has(i) ? null : k));
}

/* ------------------------------------------------------------- generation */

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

const PERMUTATIONS: PlantKind[][] = [
  ['round', 'tulip', 'leaf'],
  ['round', 'leaf', 'tulip'],
  ['tulip', 'round', 'leaf'],
  ['tulip', 'leaf', 'round'],
  ['leaf', 'round', 'tulip'],
  ['leaf', 'tulip', 'round'],
];

/** A short key for a pattern, so two tasks in a row never repeat one. */
export const patternKey = (task: Pick<GardenTask, 'unit'>) => task.unit.join('-');

/** What the task at `index` of a piece asks, on each rung. */
export function gardenAskAt(level: number, index: number): GardenAsk {
  if (clampGardenLevel(level) === 2) return index % 2 === 0 ? 'missing' : 'unit';
  return index >= GARDEN_PIECE - 1 ? 'more3' : 'next';
}

/**
 * The task at `index` (0…GARDEN_PIECE−1) of a piece on `level`, never the
 * same pattern (or, on rungs 1–2, the same structure) as `prev`.
 * Row lengths keep at most 9 plants on the stage.
 */
export function gardenTask(level: number, index: number, seed: number, prev?: Pick<GardenTask, 'unit' | 'structure'>): GardenTask {
  const lv = clampGardenLevel(level);
  const rand = seededRandom(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
  const ask = gardenAskAt(lv, index);

  const structures: PatternStructure[] = lv === 0 ? ['AB'] : ['AAB', 'ABB', 'ABC'];
  const structure = pick(structures.length > 1 ? structures.filter((s) => s !== prev?.structure) : structures);
  const prevKey = prev ? patternKey(prev) : '';
  const units = PERMUTATIONS.map((p) => unitOf(structure, p)).filter((u, i, all) => all.findIndex((v) => v.join() === u.join()) === i);
  const unit = pick(units.filter((u) => u.join('-') !== prevKey));
  const u = unit.length;

  let length: number;
  let blanks: number[] = [];
  let unitOptions: number[] = [];
  if (ask === 'next') {
    // 3 repeats of AB, 2 of a three-part unit, then 0…u−1 more, so the answer is not always "A"
    const shown = 6 + Math.floor(rand() * u);
    length = shown + 1;
    blanks = [shown];
  } else if (ask === 'more3') {
    const shown = u === 2 ? 4 + Math.floor(rand() * 2) : 6;
    length = shown + 3;
    blanks = [shown, shown + 1, shown + 2];
  } else if (ask === 'missing') {
    length = u === 2 ? 8 : 9;
    // after one whole unit, and never the last plant
    blanks = [u + Math.floor(rand() * (length - 1 - u))];
  } else {
    length = u === 2 ? 8 : 9;
    // three part lengths, ascending; the right one is not always in the middle
    unitOptions = u === 2 ? [1, 2, 3] : rand() < 0.5 ? [1, 2, 3] : [2, 3, 4];
  }
  return { ask, structure, unit, row: repeatUnit(unit, length), blanks, unitOptions };
}

/* ------------------------------------------------------------------ words */

/** 「圓圓、尖尖、圓圓」 */
export function beats(kinds: readonly (PlantKind | null)[]): string {
  return kinds.map((k) => (k ? PLANT_BEAT[k] : '？')).join('、');
}

/** The row read part by part, in rhythm: 「圓圓、尖尖，圓圓、尖尖，圓圓」 */
export function readInParts(row: readonly PlantKind[], len: number): string {
  return chunks(row, len)
    .map((c) => beats(c))
    .join('，');
}

/** The question for the task. */
export function gardenAskLine(task: GardenTask, step = 0): string {
  if (task.ask === 'missing') return '空的地方要種什麼？';
  if (task.ask === 'unit') return '哪一段一直重複？';
  if (task.ask === 'more3') return step === 0 ? '再種三棵！接下去要種什麼？' : '接下去呢？';
  return '接下去要種什麼？';
}

/** After a fitting plant: the row so far, read in parts. */
export function gardenFoundLine(task: GardenTask, step = 0): string {
  if (task.ask === 'unit') return `${readInParts(task.row, task.unit.length)}！`;
  const upTo = task.ask === 'missing' ? task.row.length : task.blanks[step] + 1;
  return `${readInParts(task.row.slice(0, upTo), task.unit.length)}！`;
}

/**
 * After a plant that does not fit (it stays in place until 重新選): the row
 * read one beat at a time up to the planted one, ending with a question, so
 * the child hears the break: 「圓圓、尖尖、圓圓、尖尖、尖尖？」.
 */
export function gardenBreakLine(task: GardenTask, step: number, planted: PlantKind): string {
  const i = task.blanks[step];
  return `${beats([...task.row.slice(0, i), planted])}？`;
}

/** After choosing a part that does not repeat: the row read in parts of that length. */
export function unitBreakLine(task: GardenTask, len: number): string {
  return `${readInParts(task.row, len)}？`;
}

const MOVES: Record<string, string> = { A: '拍手', B: '跺腳', C: '點頭' };

/** The finding of a short piece: the pattern, then the same pattern with the body. */
export function gardenFinding(task: GardenTask): string {
  const twice = [...task.unit, ...task.unit];
  const moves = chunks(Array.from(task.structure + task.structure), task.unit.length)
    .map((c) => c.map((l) => MOVES[l]).join('、'))
    .join('，');
  return `${readInParts(twice, task.unit.length)}，一直重複。回家試試看：${moves}！`;
}

/**
 * Five hint levels (CLAUDE.md §7): 1 read the row aloud → 2 find what repeats
 * → 3 outline each repeating part (stage) → 4 plant / find the next one
 * together (stage points at the same place in the first part) → 5 read and
 * plant together. Levels 1–4 never name the plant that goes in the blank.
 */
export function gardenHints(task: GardenTask, step = 0): string[] {
  const unitBeats = beats(task.unit);
  if (task.ask === 'unit') {
    const parts = chunks(task.row, task.unit.length).map(() => unitBeats);
    return [
      `我們一起念：${beats(task.row)}。`,
      '從第一棵開始念，念到又從頭開始的地方。',
      '小箭頭的地方，又從頭開始了。',
      '第一段框起來了，後面也一樣嗎？',
      `${parts.join('，')}，一直重複的是「${unitBeats}」。`,
    ];
  }
  const blank = task.blanks[step];
  const before = task.ask === 'missing' ? [...task.row.slice(0, blank), null, ...task.row.slice(blank + 1)] : task.row.slice(0, blank);
  const answer = PLANT_NAME[task.row[blank]];
  return [
    `我們一起念：${beats(before)}${task.ask === 'missing' ? '。' : '……'}`,
    '找一找，哪幾棵一直重複？',
    task.ask === 'missing' ? '框框裡的花一直重複，空的地方也在框框裡。' : '框框裡的花一直重複。',
    '看第一個框框，同一個位置種的是什麼？',
    task.ask === 'missing' ? `${unitBeats}一直重複，空的地方要種${answer}。` : `${unitBeats}一直重複，接下去要種${answer}。`,
  ];
}
