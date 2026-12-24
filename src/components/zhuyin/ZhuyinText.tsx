import { Fragment, memo, type ElementType } from 'react';
import { annotate, parseZhuyin, type Token } from './annotate';
import { joinWords, mathChunks } from './words';
import { useSettings } from '../../features/settings/SettingsContext';

export interface ZhProps {
  /** The Chinese text. Must be a plain string. */
  children: string;
  /** Make the text clickable-to-speak. true = speak the text itself, string = custom speech. */
  speak?: boolean | string;
  /** 'content' (lesson/math material, default) or 'ui' (labels). Affects speech modes. */
  speakKind?: 'content' | 'ui';
  /** Render wrapper element (default span). */
  as?: ElementType;
  className?: string;
  center?: boolean;
  /** Force zhuyin off for this run (e.g. inside tiny chips). */
  noZhuyin?: boolean;
  /** The text marks its words with spaces ('裝成 一箱'): each word stays whole on one line, so a
   *  narrow box breaks only between words. The spaces are not shown, spoken or read out. */
  words?: boolean;
  /** Draw a ring around each number written in digits (一題一頁's 幫我把數字圈起來). Only the
   *  look changes: the text, the zhuyin, the line breaks and what is read stay the same. */
  markNumbers?: boolean;
  id?: string;
  tabIndex?: number;
}

/** Numbers in digits: 23, ２３, 1.5, 1,200. */
const DIGIT_RUN = /([0-9０-９]+(?:[.,．][0-9０-９]+)*)/;

/** Text with each digit run wrapped in a ring (an outline, so nothing moves). */
function ringNumbers(text: string) {
  return text.split(DIGIT_RUN).map((p, i) =>
    i % 2 === 1 ? (
      <span key={i} className="zy-ring">
        {p}
      </span>
    ) : (
      p
    ),
  );
}

function ZhuyinColumn({ reading }: { reading: string }) {
  let parsed;
  try {
    parsed = parseZhuyin(reading);
  } catch {
    return null;
  }
  return (
    <span className="zy-col" data-n={parsed.symbols.length}>
      {parsed.light && <span className="zy-light">˙</span>}
      {parsed.symbols.map((s, i) => (
        <span className="zy-sym" key={i}>
          {s}
        </span>
      ))}
      {parsed.tone && <span className="zy-tone">{parsed.tone}</span>}
    </span>
  );
}

function renderTokens(tokens: Token[], showFor: (t: Extract<Token, { kind: 'han' }>) => boolean, markNumbers = false) {
  return tokens.map((t, i) => {
    if (t.kind === 'text') {
      const plain = (p: string, j: number) => (
        <span key={j} className={/\d/.test(p) ? 'zy-plain num' : 'zy-plain'}>
          {markNumbers ? ringNumbers(p) : p}
        </span>
      );
      return (
        <Fragment key={i}>
          {mathChunks(t.text).map((chunk, j) =>
            chunk.length === 1 ? plain(chunk[0], j) : (
              // an equation (2 × 5 = 10) stays on one line, like a word; it breaks inside
              // only if it is wider than its whole box
              <span key={j} className="zy-word zy-math">
                {chunk.map(plain)}
              </span>
            ),
          )}
        </Fragment>
      );
    }
    return (
      <span className="zy-unit" key={i}>
        <span className="zy-han">{t.char}</span>
        {t.reading && showFor(t) && <ZhuyinColumn reading={t.reading} />}
        {t.trailing && <span className="zy-punct">{t.trailing}</span>}
      </span>
    );
  });
}

/**
 * Zh — the one component for all visible Chinese text.
 * Screen readers get the original text once (sr-only); the visual zhuyin
 * layout is aria-hidden so hanzi + bopomofo are never read twice.
 */
export const Zh = memo(function Zh({ children, speak, speakKind = 'content', as, className, center, noZhuyin, words, markNumbers, id, tabIndex }: ZhProps) {
  const { settings } = useSettings();
  const Tag = (as ?? 'span') as ElementType;
  const groups = words ? String(children).split(/\s+/).filter(Boolean) : null;
  const text = groups ? joinWords(groups) : String(children);
  const mode = noZhuyin ? 'off' : settings.zhuyinMode;
  const speakText = speak === true ? text : typeof speak === 'string' ? speak : undefined;
  const speakAttrs = speakText ? { 'data-speak': speakText, 'data-speak-kind': speakKind } : {};
  const cls = [className, center ? 'zy-center' : ''].filter(Boolean).join(' ') || undefined;

  if (mode === 'off') {
    return (
      <Tag className={cls} id={id} tabIndex={tabIndex} {...speakAttrs}>
        {groups ? (
          <>
            <span className="sr-only">{text}</span>
            <span aria-hidden="true">
              {groups.map((g, i) => (
                <span key={i} className="zy-word">
                  {g}
                </span>
              ))}
            </span>
          </>
        ) : markNumbers ? (
          ringNumbers(text)
        ) : (
          text
        )}
      </Tag>
    );
  }

  const showFor = mode === 'all' ? () => true : (t: Extract<Token, { kind: 'han' }>) => !t.easy;
  return (
    <Tag className={cls} id={id} tabIndex={tabIndex} {...speakAttrs}>
      <span className="sr-only">{text}</span>
      <span className="zy-run" aria-hidden="true">
        {groups
          ? groups.map((g, i) => (
              <span key={i} className="zy-word">
                {renderTokens(annotate(g), showFor, markNumbers)}
              </span>
            ))
          : renderTokens(annotate(text), showFor, markNumbers)}
      </span>
    </Tag>
  );
});
