// 一題一頁: turn the positioned text pieces of a PDF page (from pdf.js
// getTextContent) into plain lines. Pure functions, no pdf.js import, so the
// rules are tested without a PDF. Only layout is decided here (which pieces
// share a line, where a line or paragraph ends); the characters are the PDF's,
// except radical look-alikes (see plainHan).
import { hasZhuyin, joinPair, readMarker } from './split';

export interface PdfTextItem {
  str: string;
  /** left edge and baseline, in PDF units (y grows upwards) */
  x: number;
  y: number;
  width: number;
  /** font size (height of the text) */
  height: number;
}

interface PdfLine {
  items: PdfTextItem[];
  top: number;
  bottom: number;
}

const ZHUYIN_OR_SPACE = /[\s\u3100-\u312F\u31A0-\u31BF\u02CA\u02C7\u02CB\u02D9\u02C9]|\p{Mn}/gu;
const CJK_CHAR = /[\p{Script=Han}，。、？！：；「」『』《》〈〉…—]/u;
/** a sentence, a question or a sum that ends here: the next line is not a wrapped continuation */
const ENDS = /[。？！：:?!）)」』=＝]$/u;
/** only a long line can have been wrapped (about 12 characters or more) */
const WRAP_MIN = 12;

/**
 * Some PDFs (often made on Windows) store 一、二、小、用… as the Kangxi radical
 * look-alikes (⼀ U+2F00, ⼆, ⼩, ⽤…): they look the same but are other
 * characters, so 「⼀、計算題」 would not read as a section heading and the
 * zhuyin would be missing. Each becomes the ordinary character (Unicode NFKC,
 * only for these two radical blocks; full-width （ ） － stay as they are).
 */
export const plainHan = (s: string) => s.replace(/[\u2E80-\u2FDF]/g, (c) => c.normalize('NFKC'));

const sizeOf = (it: PdfTextItem) => (it.height > 0 ? it.height : 10);

/** Pieces that are only zhuyin (PDFs often draw each zhuyin as its own piece) are dropped before lines are made. */
function keep(it: PdfTextItem): boolean {
  if (!it.str || !it.str.trim()) return false;
  return !(hasZhuyin(it.str) && it.str.replace(ZHUYIN_OR_SPACE, '') === '');
}

/** Pieces whose heights overlap by at least half of the smaller one share a line. */
function groupLines(items: PdfTextItem[]): PdfLine[] {
  const sorted = [...items].sort((a, b) => b.y + sizeOf(b) - (a.y + sizeOf(a)) || a.x - b.x);
  const lines: PdfLine[] = [];
  for (const it of sorted) {
    const top = it.y + sizeOf(it);
    const bottom = it.y;
    const line = lines.find((l) => Math.min(l.top, top) - Math.max(l.bottom, bottom) >= 0.5 * Math.min(l.top - l.bottom, top - bottom));
    if (line) {
      line.items.push(it);
      line.top = Math.max(line.top, top);
      line.bottom = Math.min(line.bottom, bottom);
    } else {
      lines.push({ items: [it], top, bottom });
    }
  }
  for (const l of lines) l.items.sort((a, b) => a.x - b.x);
  return lines.sort((a, b) => b.top - a.top);
}

/**
 * The text of one line, left to right. A wide gap before a question number
 * (problems printed side by side) starts a new line; other gaps become one
 * space, except small gaps between two CJK characters.
 */
function lineText(line: PdfLine): string {
  let out = '';
  let prev: PdfTextItem | null = null;
  for (const it of line.items) {
    if (prev) {
      const gap = it.x - (prev.x + prev.width);
      const fs = Math.max(sizeOf(prev), sizeOf(it));
      const cjk = CJK_CHAR.test(out.slice(-1)) && CJK_CHAR.test(it.str.trimStart()[0] ?? '');
      if (gap > 2.5 * fs && readMarker(it.str.trimStart())) out += '\n';
      else if (gap > (cjk ? 1.2 : 0.15) * fs && !/\s$/.test(out) && !/^\s/.test(it.str)) out += ' ';
    }
    out += it.str;
    prev = it;
  }
  return out;
}

/** A page number printed alone at the top or bottom (3, - 3 -, 第 3 頁, 3 / 8). */
function isPageNumber(text: string, page: number): boolean {
  const m = /^[-–—(（\s]*(?:第\s*)?(\d{1,4})(?:\s*頁)?(?:\s*[/／]\s*\d{1,4})?[-–—)）\s]*$/u.exec(text.trim());
  return !!m && Number(m[1]) === page;
}

/**
 * Plain text of one page: lines top to bottom; a tall gap becomes a blank
 * line; a line that runs to the right edge and does not end a sentence is
 * joined with the next one (the PDF wrapped it), unless the next one starts
 * with a question number; the page number is left out.
 */
export function pageText(items: PdfTextItem[], pageNumber: number): string {
  const lines = groupLines(items.filter(keep).map((it) => ({ ...it, str: plainHan(it.str) })));
  if (!lines.length) return '';
  const rows = lines.map((l) => {
    const last = l.items[l.items.length - 1];
    return {
      text: lineText(l).trim(),
      top: l.top,
      bottom: l.bottom,
      left: l.items[0].x,
      right: last.x + last.width,
      size: Math.max(...l.items.map(sizeOf)),
    };
  });
  if (rows.length > 1 && isPageNumber(rows[rows.length - 1].text, pageNumber)) rows.pop();
  if (rows.length > 1 && isPageNumber(rows[0].text, pageNumber)) rows.shift();
  const edge = Math.max(...rows.map((r) => r.right));

  let out = rows[0].text;
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    const cur = rows[i];
    const gap = prev.bottom - cur.top;
    if (gap > 1.3 * Math.max(prev.size, cur.size)) {
      out += `\n\n${cur.text}`;
      continue;
    }
    const wrapped =
      prev.right >= edge - 2 * prev.size &&
      prev.right - prev.left >= WRAP_MIN * prev.size &&
      !ENDS.test(prev.text) &&
      !prev.text.includes('\n') &&
      !readMarker(cur.text);
    out = wrapped ? joinPair(out, cur.text) : `${out}\n${cur.text}`;
  }
  return out;
}

/** All pages, a blank line between pages. */
export function documentText(pages: string[]): string {
  return pages.filter((p) => p.trim()).join('\n\n');
}
