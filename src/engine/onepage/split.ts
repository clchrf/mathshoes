// 一題一頁: split a pasted worksheet into problems. Pure functions, no DOM.
//
// The tool never rewrites a problem. cleanText only removes things that are
// not part of the wording (zhuyin that PDF text layers carry next to each
// character, and extra whitespace); splitProblems only cuts at question
// numbers and drops the numbers themselves. Every other character is kept,
// in order (see the tests: the pieces put back together equal the input).

/* ------------------------------------------------------------------ */
/* cleanText                                                           */
/* ------------------------------------------------------------------ */

/** Bopomofo letters (incl. extended) and the zhuyin tone marks ˊ ˇ ˋ ˙ (and ˉ). */
const ZHUYIN_CHARS = /[\u3100-\u312F\u31A0-\u31BF\u02CA\u02C7\u02CB\u02D9\u02C9]/u;
/** A zhuyin run, with the combining tone marks some fonts put right after it. */
const ZHUYIN_RUN = /[\u3100-\u312F\u31A0-\u31BF](?:[\u3100-\u312F\u31A0-\u31BF\u02CA\u02C7\u02CB\u02D9\u02C9]|\p{Mn})*|[\u02CA\u02C7\u02CB\u02D9\u02C9]/gu;
/** Spaces of every width (full-width, no-break, thin …) and tabs. */
const SPACES = /[\t\v\f \u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+/gu;
/** Invisible zero-width marks that copy-paste and PDFs leave behind. */
const ZERO_WIDTH = /[\u200B\u2060\uFEFF]/gu;
/** Han characters and the CJK punctuation that sits flush against them. */
const CJK = String.raw`\p{Script=Han}，。、？！：；「」『』《》〈〉…—`;
/** Where zhuyin was taken out between two CJK characters, the space around it goes too. */
const HOLE = '\uFDD0'; // a noncharacter: never part of real text
const CJK_HOLE = new RegExp(`(?<=[${CJK}])[ ${HOLE}]*${HOLE}[ ${HOLE}]*(?=[${CJK}])`, 'gu');

/** True if the line holds zhuyin. */
export const hasZhuyin = (s: string) => ZHUYIN_CHARS.test(s);

/**
 * Tidy pasted or extracted text without touching the wording:
 * - removes zhuyin letters and tone marks (the site adds its own zhuyin);
 *   a line that was ONLY zhuyin is removed, and the lines around it are
 *   joined (PDFs often put the zhuyin of a line on a line of its own);
 * - turns every kind of space into one plain space, trims each line, keeps
 *   at most one blank line.
 * Every other character stays exactly as it was.
 */
export function cleanText(raw: string): string {
  const lines = raw.replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(ZERO_WIDTH, '').split('\n');
  const out: string[] = [];
  let glue = false; // the previous line was zhuyin only: join the next line to the one before it
  for (const line of lines) {
    const hadZhuyin = hasZhuyin(line);
    const tidy = line.replaceAll(HOLE, '').replace(ZHUYIN_RUN, HOLE).replace(SPACES, ' ').replace(CJK_HOLE, '').replaceAll(HOLE, ' ').replace(/ {2,}/g, ' ').trim();
    if (!tidy && hadZhuyin) {
      glue = out.length > 0 && out[out.length - 1] !== '';
      continue;
    }
    if (glue && tidy) {
      const prev = out[out.length - 1];
      out[out.length - 1] = joinPair(prev, tidy);
    } else {
      out.push(tidy);
    }
    glue = false;
  }
  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Join two pieces of one line: no space between CJK characters, one space otherwise. */
export function joinPair(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  const cjk = new RegExp(`[${CJK}]`, 'u');
  return cjk.test(a.slice(-1)) && cjk.test(b[0]) ? a + b : `${a} ${b}`;
}

/* ------------------------------------------------------------------ */
/* Question numbers                                                    */
/* ------------------------------------------------------------------ */

/**
 * arabic 1. 1、 1） 1)    paren (1) （1） ⑴    circled ①
 * cjk 一、 一．           cjk-paren （一）     di 第1題 第一題
 * `cjk` (一、二、) is the section level of Taiwanese worksheets; the others
 * number problems.
 */
export type MarkerKind = 'arabic' | 'paren' | 'circled' | 'cjk' | 'cjk-paren' | 'di';

export interface Marker {
  kind: MarkerKind;
  value: number;
  /** the numbering as it appears at the start of the line, with the space after it */
  text: string;
  /** the rest of the line */
  rest: string;
}

const D = '[0-9０-９]';
const CN = '[一二三四五六七八九十]';
const toAscii = (s: string) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

/** 一 → 1, 十 → 10, 十二 → 12, 二十 → 20, 二十三 → 23 (1–99). */
export function chineseNumber(s: string): number | null {
  const digit = (c: string) => '一二三四五六七八九'.indexOf(c) + 1;
  if (!/^[一二三四五六七八九十]{1,3}$/.test(s)) return null;
  const ten = s.indexOf('十');
  if (ten < 0) return s.length === 1 ? digit(s) : null;
  const tens = ten === 0 ? 1 : ten === 1 ? digit(s[0]) : 0;
  const onesPart = s.slice(ten + 1);
  if (!tens || onesPart.length > 1 || onesPart.includes('十')) return null;
  return tens * 10 + (onesPart ? digit(onesPart) : 0);
}

const PATTERNS: Array<{ kind: MarkerKind; re: RegExp; value: (m: RegExpExecArray) => number | null }> = [
  { kind: 'di', re: new RegExp(`^第\\s*(${D}{1,3}|${CN}{1,3})\\s*題\\s*[:：.．、]?\\s*`, 'u'), value: (m) => (/\d|[０-９]/.test(m[1]) ? Number(toAscii(m[1])) : chineseNumber(m[1])) },
  { kind: 'paren', re: new RegExp(`^[(（]\\s*(${D}{1,3})\\s*[)）]\\s*`, 'u'), value: (m) => Number(toAscii(m[1])) },
  { kind: 'paren', re: /^([\u2474-\u2487])\s*/u, value: (m) => m[1].charCodeAt(0) - 0x2473 },
  { kind: 'cjk-paren', re: new RegExp(`^[(（]\\s*(${CN}{1,3})\\s*[)）]\\s*`, 'u'), value: (m) => chineseNumber(m[1]) },
  { kind: 'circled', re: /^([\u2460-\u2473\u3251-\u325F\u32B1-\u32BF])\s*/u, value: (m) => circledValue(m[1]) },
  // 1. but not 1.5; 1、 but not 10、20、30 (a list of numbers)
  { kind: 'arabic', re: new RegExp(`^(${D}{1,3})\\s*(?:[.．](?!${D})|、(?!\\s*${D}+\\s*、)|[)）])\\s*`, 'u'), value: (m) => Number(toAscii(m[1])) },
  { kind: 'arabic', re: /^([\u2488-\u249B])\s*/u, value: (m) => m[1].charCodeAt(0) - 0x2487 },
  // 一、 but not 三、四年級 (a list of numbers)
  { kind: 'cjk', re: new RegExp(`^(${CN}{1,3})\\s*[、.．](?!\\s*${CN})\\s*`, 'u'), value: (m) => chineseNumber(m[1]) },
];

function circledValue(c: string): number {
  const code = c.charCodeAt(0);
  if (code <= 0x2473) return code - 0x245f; // ① 1 … ⑳ 20
  if (code <= 0x325f) return code - 0x3250 + 20; // ㉑ 21 … ㉟ 35
  return code - 0x32b0 + 35; // ㊱ 36 … ㊿ 50
}

/** The question number at the start of a line, if there is one. */
export function readMarker(line: string): Marker | null {
  for (const p of PATTERNS) {
    const m = p.re.exec(line);
    if (!m) continue;
    const value = p.value(m);
    if (!value || value < 1) continue;
    return { kind: p.kind, value, text: m[0], rest: line.slice(m[0].length) };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Splitting                                                           */
/* ------------------------------------------------------------------ */

/**
 * One piece of the worksheet, in order:
 * - preamble: text before the first question number (a title, 姓名…)
 * - heading:  a section (一、計算題) whose own problems are numbered inside it
 * - problem:  one problem
 * `marker` is the numbering that was removed; `body` is the text, untouched.
 */
export interface Piece {
  role: 'preamble' | 'heading' | 'problem';
  marker: string;
  body: string;
}

interface Line {
  text: string;
  marker: Marker | null;
}

/**
 * Keep numbers that go on in order: the first one, a restart at 1, or a
 * step of 1–3 up (so a number missed by a PDF does not glue two problems).
 * A number that jumps elsewhere is part of the text, not a question number.
 */
function inSequence(lines: Line[], idxs: number[]): number[] {
  const kept: number[] = [];
  let prev: number | null = null;
  for (const i of idxs) {
    const v = lines[i].marker!.value;
    if (prev === null || v === 1 || (v > prev && v <= prev + 3)) {
      kept.push(i);
      prev = v;
    }
  }
  return kept;
}

/** Real numbering: it starts at 1, or at least two numbers go on in order. */
const looksNumbered = (lines: Line[], kept: number[]) => kept.length >= 2 || (kept.length === 1 && lines[kept[0]].marker!.value === 1);

/**
 * Inside lines[from, to): the problem numbering is the kind of number that
 * comes FIRST (the outer level: 1. with (1)(2) inside stays one problem).
 */
function problemStarts(lines: Line[], from: number, to: number): number[] {
  const byKind = new Map<MarkerKind, number[]>();
  for (let i = from; i < to; i++) {
    const k = lines[i].marker?.kind;
    if (!k || k === 'cjk') continue;
    if (!byKind.has(k)) byKind.set(k, []);
    byKind.get(k)!.push(i);
  }
  let best: number[] = [];
  for (const idxs of byKind.values()) {
    const kept = inSequence(lines, idxs);
    if (looksNumbered(lines, kept) && (!best.length || kept[0] < best[0])) best = kept;
  }
  return best;
}

const bodyOf = (lines: Line[], from: number, to: number, firstRest?: string) => {
  const parts = lines.slice(from, to).map((l) => l.text);
  if (firstRest !== undefined) parts[0] = firstRest;
  return parts.join('\n').trim();
};

/** Split cleaned text into pieces (see Piece). */
export function splitPieces(text: string): Piece[] {
  const lines: Line[] = text.split('\n').map((t) => ({ text: t, marker: readMarker(t) }));
  const cjkAll = lines.flatMap((l, i) => (l.marker?.kind === 'cjk' ? [i] : []));
  const cjkKept = inSequence(lines, cjkAll);
  const sections = looksNumbered(lines, cjkKept) ? cjkKept : [];

  const pieces: Piece[] = [];
  const push = (role: Piece['role'], marker: string, body: string) => {
    if (body || marker) pieces.push({ role, marker, body });
  };

  // Ranges: before the first section, then each section.
  const bounds = [0, ...sections, lines.length];
  let anyNumbers = sections.length > 0;
  const ranges: Array<{ from: number; to: number; heading: boolean; starts: number[] }> = [];
  for (let r = 0; r < bounds.length - 1; r++) {
    const from = bounds[r];
    const to = bounds[r + 1];
    if (from === to) continue;
    const heading = sections.includes(from);
    const starts = problemStarts(lines, heading ? from + 1 : from, to);
    if (starts.length) anyNumbers = true;
    ranges.push({ from, to, heading, starts });
  }
  if (!anyNumbers) return paragraphs(text);

  for (const { from, to, heading, starts } of ranges) {
    const head = heading ? lines[from].marker! : null;
    if (!starts.length) {
      // a section with no numbered problems inside is itself one problem; text before any number is the preamble
      if (head) push('problem', head.text, bodyOf(lines, from, to, head.rest));
      else push('preamble', '', bodyOf(lines, from, to));
      continue;
    }
    if (head) push('heading', head.text, bodyOf(lines, from, starts[0], head.rest));
    else if (starts[0] > from) push('preamble', '', bodyOf(lines, from, starts[0]));
    starts.forEach((s, k) => {
      const end = k + 1 < starts.length ? starts[k + 1] : to;
      const m = lines[s].marker!;
      push('problem', m.text, bodyOf(lines, s, end, m.rest));
    });
  }
  return pieces;
}

/** No question numbers anywhere: one problem per paragraph (blank lines between). */
function paragraphs(text: string): Piece[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((body) => ({ role: 'problem' as const, marker: '', body }));
}

/**
 * The problems of a worksheet, each as its own text, in order. A section
 * heading (一、算算看：) is put on the first line of each of its problems, so
 * every page says what to do; text before the first number (a title) is a
 * page of its own that the grown-up can delete. No empty problems.
 */
export function splitProblems(text: string): string[] {
  const out: string[] = [];
  let heading = '';
  for (const p of splitPieces(cleanText(text))) {
    if (p.role === 'heading') {
      heading = p.body;
      continue;
    }
    if (p.role === 'preamble') {
      if (p.body) out.push(p.body);
      continue;
    }
    if (!p.body) continue;
    out.push(heading ? `${heading}\n${p.body}` : p.body);
  }
  return out;
}
