/**
 * A math expression like "8＋5＝13". Rendered in the number font, never given
 * zhuyin, and spoken as "八加五等於十三" when clicked (speech mode permitting).
 * Use `hidden` parts (e.g. '?') to avoid revealing answers.
 */
export function Equation({ text, size = 'md', speak = true, className }: { text: string; size?: 'sm' | 'md' | 'lg' | 'xl'; speak?: boolean | string; className?: string }) {
  const speakText = speak === true ? text.replace(/[?？＿_]/g, '多少') : typeof speak === 'string' ? speak : undefined;
  return (
    <span className={['equation', `equation--${size}`, 'num', className].filter(Boolean).join(' ')} data-speak={speakText} data-speak-kind="content">
      {text}
    </span>
  );
}
