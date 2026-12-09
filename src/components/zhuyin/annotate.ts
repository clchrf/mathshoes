import { CHAR_READINGS, PHRASE_READINGS, EASY_CHARS } from './data';

export interface ParsedZhuyin {
  /** neutral tone (輕聲) — dot is drawn above the symbols */
  light: boolean;
  symbols: string[];
  /** '' for first tone (no mark), or one of ˊ ˇ ˋ */
  tone: '' | 'ˊ' | 'ˇ' | 'ˋ';
}

const TONES = new Set(['ˊ', 'ˇ', 'ˋ']);
const BOPOMOFO = /^[ㄅ-ㄯㆠ-ㆿ]+$/;

export function parseZhuyin(reading: string): ParsedZhuyin {
  let r = reading.trim();
  let light = false;
  if (r.startsWith('˙')) {
    light = true;
    r = r.slice(1);
  }
  let tone: ParsedZhuyin['tone'] = '';
  const last = r.slice(-1);
  if (TONES.has(last)) {
    tone = last as ParsedZhuyin['tone'];
    r = r.slice(0, -1);
  }
  if (!BOPOMOFO.test(r)) throw new Error(`Invalid zhuyin reading: "${reading}"`);
  const symbols = Array.from(r);
  if (symbols.length < 1 || symbols.length > 3) throw new Error(`Zhuyin must have 1–3 symbols: "${reading}"`);
  if (light && tone) throw new Error(`Neutral tone cannot carry a tone mark: "${reading}"`);
  return { light, symbols, tone };
}

export const HAN = /\p{Script=Han}/u;
/** Punctuation that must stay attached to the previous unit (no line-start). */
const CLOSING_PUNCT = /[，。、？！：；」』）》…,.!?:;)]/;

export type Token =
  | { kind: 'han'; char: string; reading: string | null; easy: boolean; trailing: string }
  | { kind: 'text'; text: string };

/**
 * Split text into hanzi tokens with readings (phrase overrides first — this is
 * how polyphones such as 數學 ㄕㄨˋ / 數一數 ㄕㄨˇ are resolved by context)
 * and plain text tokens (Latin, digits, math symbols: never get zhuyin).
 */
export function annotate(text: string): Token[] {
  const chars = Array.from(text);
  const out: Token[] = [];
  const maxPhrase = 6;
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];
    if (HAN.test(ch)) {
      let matched = false;
      for (let len = Math.min(maxPhrase, chars.length - i); len >= 2; len--) {
        const phrase = chars.slice(i, i + len).join('');
        const readings = PHRASE_READINGS[phrase];
        if (readings) {
          const parts = readings.split(/\s+/);
          for (let k = 0; k < len; k++) {
            const c = chars[i + k];
            out.push({ kind: 'han', char: c, reading: parts[k] ?? null, easy: EASY_CHARS.has(c), trailing: '' });
          }
          i += len;
          matched = true;
          break;
        }
      }
      if (matched) continue;
      out.push({ kind: 'han', char: ch, reading: CHAR_READINGS[ch] ?? null, easy: EASY_CHARS.has(ch), trailing: '' });
      i++;
      continue;
    }
    const prev = out[out.length - 1];
    if (CLOSING_PUNCT.test(ch) && prev && prev.kind === 'han') {
      prev.trailing += ch;
      i++;
      continue;
    }
    if (prev && prev.kind === 'text') prev.text += ch;
    else out.push({ kind: 'text', text: ch });
    i++;
  }
  return out;
}

/** Characters in `text` that have no reading in the dictionary. */
export function missingReadings(text: string): string[] {
  const missing = new Set<string>();
  for (const t of annotate(text)) if (t.kind === 'han' && !t.reading) missing.add(t.char);
  return [...missing];
}
