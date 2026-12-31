// A fraction as Taiwan's textbooks write it: the numerator over a bar over
// the denominator, in the number font with tabular figures. It is one image
// for assistive technology, named the way it is read (2/3 → 三分之二, from
// fractionToSpeech, the same words toSpeechText gives), and 點擊朗讀 reads
// the same words. A whole number (d = 1) is just the number.
//
// FractionEquation lays out "2/5 + 1/5 = ?" with stacked fractions; a "?" is
// an empty dashed box of a fraction's size (so the answer fills it without
// moving anything). The whole equation is one image named by toSpeechText
// (五分之二加五分之一等於多少). It may wrap only before "=", never inside a
// fraction or between a sign and its number.
//
// Sizes are in rem (they grow with the 150% text setting) and capped by the
// viewport width, like .equation, so a 320px phone still fits them.
import { fractionToSpeech, toSpeechText } from '../../engine/math/speechText';
import { numberToChinese } from '../../engine/math/numbers';
import './fraction.css';

export type FractionSize = 'sm' | 'md' | 'lg' | 'xl';

/** 三分之二 (a whole number: 二). */
export const fractionWords = (n: number, d: number) => (d === 1 ? numberToChinese(n) : fractionToSpeech(n, d));

export function Fraction({
  n,
  d,
  size = 'md',
  decorative = false,
  className,
}: {
  n: number;
  d: number;
  size?: FractionSize;
  /** inside something that already names it (an answer card, a picture): no name, no 朗讀 of its own */
  decorative?: boolean;
  className?: string;
}) {
  const words = fractionWords(n, d);
  const name = decorative ? { 'aria-hidden': true as const } : { role: 'img', 'aria-label': words, 'data-speak': words, 'data-speak-kind': 'content' };
  const cls = ['frac', `frac--${size}`, d === 1 && 'frac--whole', 'num', className].filter(Boolean).join(' ');
  if (d === 1)
    return (
      <span className={cls} {...name}>
        <span className="frac__whole">{n}</span>
      </span>
    );
  return (
    <span className={cls} {...name}>
      <span className="frac__n">{n}</span>
      <span className="frac__bar" />
      <span className="frac__d">{d}</span>
    </span>
  );
}

type Token = { kind: 'frac'; n: number; d: number } | { kind: 'whole'; n: number } | { kind: 'op'; text: string } | { kind: 'blank' };

/** "2/5 + 1/5 = ?" → fractions, whole numbers, signs and blanks (space-separated). */
export function equationTokens(text: string): Token[] {
  return text
    .trim()
    .split(/\s+/)
    .map((p): Token => {
      const f = /^(\d+)\/(\d+)$/.exec(p);
      if (f) return { kind: 'frac', n: Number(f[1]), d: Number(f[2]) };
      if (/^\d+$/.test(p)) return { kind: 'whole', n: Number(p) };
      if (p === '?' || p === '？') return { kind: 'blank' };
      return { kind: 'op', text: p };
    });
}

/** How 點擊朗讀 and screen readers say an equation: 五分之二加五分之一等於多少. */
export const equationSpeech = (text: string) => toSpeechText(text).replace(/[?？]/g, '多少').replace(/\s+/g, '');

export function FractionEquation({ text, size = 'lg', className, speak = true }: { text: string; size?: FractionSize; className?: string; speak?: boolean }) {
  const tokens = equationTokens(text);
  // break only before "=": each group stays on one line
  const groups: Token[][] = [[]];
  for (const t of tokens) {
    if (t.kind === 'op' && (t.text === '=' || t.text === '＝') && groups[groups.length - 1].length) groups.push([]);
    groups[groups.length - 1].push(t);
  }
  const words = equationSpeech(text);
  const name = speak ? { role: 'img', 'aria-label': words, 'data-speak': words, 'data-speak-kind': 'content' } : { 'aria-hidden': true as const };
  return (
    <span className={['frac-eq', `frac-eq--${size}`, className].filter(Boolean).join(' ')} {...name}>
      {groups.map((g, i) => (
        <span key={i} className="frac-eq__group">
          {g.map((t, k) =>
            t.kind === 'frac' ? (
              <Fraction key={k} n={t.n} d={t.d} size={size} decorative />
            ) : t.kind === 'whole' ? (
              <Fraction key={k} n={t.n} d={1} size={size} decorative />
            ) : t.kind === 'blank' ? (
              <span key={k} className="frac-eq__blank" data-blank="true" />
            ) : (
              <span key={k} className="frac-eq__op num">
                {t.text}
              </span>
            ),
          )}
        </span>
      ))}
    </span>
  );
}
