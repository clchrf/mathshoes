import { Fragment, memo, type ElementType } from 'react';
import { annotate, parseZhuyin, type Token } from './annotate';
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
  id?: string;
  tabIndex?: number;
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

function renderTokens(tokens: Token[], showFor: (t: Extract<Token, { kind: 'han' }>) => boolean) {
  return tokens.map((t, i) => {
    if (t.kind === 'text') {
      const parts = t.text.split(/(\s+)/).filter((p) => p.length > 0 && !/^\s+$/.test(p));
      return (
        <Fragment key={i}>
          {parts.map((p, j) => (
            <span key={j} className={/\d/.test(p) ? 'zy-plain num' : 'zy-plain'}>
              {p}
            </span>
          ))}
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
export const Zh = memo(function Zh({ children, speak, speakKind = 'content', as, className, center, noZhuyin, id, tabIndex }: ZhProps) {
  const { settings } = useSettings();
  const Tag = (as ?? 'span') as ElementType;
  const text = String(children);
  const mode = noZhuyin ? 'off' : settings.zhuyinMode;
  const speakText = speak === true ? text : typeof speak === 'string' ? speak : undefined;
  const speakAttrs = speakText ? { 'data-speak': speakText, 'data-speak-kind': speakKind } : {};
  const cls = [className, center ? 'zy-center' : ''].filter(Boolean).join(' ') || undefined;

  if (mode === 'off') {
    return (
      <Tag className={cls} id={id} tabIndex={tabIndex} {...speakAttrs}>
        {text}
      </Tag>
    );
  }

  const tokens = annotate(text);
  const showFor = mode === 'all' ? () => true : (t: Extract<Token, { kind: 'han' }>) => !t.easy;
  return (
    <Tag className={cls} id={id} tabIndex={tabIndex} {...speakAttrs}>
      <span className="sr-only">{text}</span>
      <span className="zy-run" aria-hidden="true">
        {renderTokens(tokens, showFor)}
      </span>
    </Tag>
  );
});
