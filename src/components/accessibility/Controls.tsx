import { useId, type ReactNode } from 'react';
import { Zh } from '../zhuyin/ZhuyinText';
import { Icon } from './Icon';
import { useSpeech } from '../speech/SpeechProvider';
import { Button } from './Button';

/* ------------------------------------------------------------------ */
/* Stepper: − value +  (decrease always LEFT, increase always RIGHT)   */
/* Replaces sliders so nobody has to drag.                              */
/* ------------------------------------------------------------------ */
export interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  /** How to show/speak the value. */
  format?: (v: number) => string;
  decreaseLabel?: string;
  increaseLabel?: string;
  /** what − and + say (default: 減少／增加 + the label; a custom button label is said alone,
   *  since it already names what it does: 放一個十元, 少一格) */
  decreaseSpeak?: string;
  increaseSpeak?: string;
  /** a long button label with spaces between its words ('拿回 一個 十元'), shown under the icon in
   *  large-button mode: a narrow button then breaks only between words (Zh words) */
  decreaseDisplay?: string;
  increaseDisplay?: string;
  size?: 'md' | 'lg';
}

const DEFAULT_DECREASE = '減少';
const DEFAULT_INCREASE = '增加';

export function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
  decreaseLabel = DEFAULT_DECREASE,
  increaseLabel = DEFAULT_INCREASE,
  decreaseSpeak,
  increaseSpeak,
  decreaseDisplay,
  increaseDisplay,
  size = 'md',
}: StepperProps) {
  const id = useId();
  const shown = format ? format(value) : String(value);
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return (
    <div className={`stepper stepper--${size}`} role="group" aria-labelledby={id}>
      <span id={id} className="stepper__label">
        <Zh>{label}</Zh>
      </span>
      <div className="stepper__controls">
        <Button
          label={decreaseLabel}
          display={decreaseDisplay}
          icon="minus"
          iconOnly
          variant="secondary"
          disabled={value <= min}
          onClick={() => onChange(round(Math.max(min, value - step)))}
          speak={decreaseSpeak ?? (decreaseLabel === DEFAULT_DECREASE ? `${decreaseLabel}${label}` : decreaseLabel)}
        />
        <output className="stepper__value num" aria-live="polite" data-speak={`${label} ${shown}`} data-speak-kind="ui">
          {/[\u4e00-\u9fff]/.test(shown) ? <Zh>{shown}</Zh> : shown}
        </output>
        <Button
          label={increaseLabel}
          display={increaseDisplay}
          icon="plus"
          iconOnly
          variant="secondary"
          disabled={value >= max}
          onClick={() => onChange(round(Math.min(max, value + step)))}
          speak={increaseSpeak ?? (increaseLabel === DEFAULT_INCREASE ? `${increaseLabel}${label}` : increaseLabel)}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Segmented: a radio group drawn as big buttons (arrow keys work).     */
/* ------------------------------------------------------------------ */
export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  description?: string;
}

export function Segmented<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  name,
  hideLegend,
  scanGroup,
}: {
  legend: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (v: T) => void;
  name?: string;
  hideLegend?: boolean;
  /** "tools": a mode switch that starts over; 一個按鍵也能玩 lights it after the task, not first */
  scanGroup?: 'tools';
}) {
  const autoName = useId();
  return (
    <fieldset className="segmented" data-scan-group={scanGroup}>
      <legend className={hideLegend ? 'sr-only' : 'segmented__legend'}>
        <Zh>{legend}</Zh>
      </legend>
      <div className="segmented__options">
        {options.map((o) => (
          <label key={String(o.value)} className="segmented__option" data-speak={o.label} data-speak-kind="ui">
            <input
              type="radio"
              className="sr-only"
              name={name ?? autoName}
              value={String(o.value)}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
            />
            <span className="segmented__box">
              {o.value === value && <Icon name="check" size={20} />}
              <Zh>{o.label}</Zh>
            </span>
            {o.description && (
              <span className="segmented__desc muted">
                <Zh>{o.description}</Zh>
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* Switch: native checkbox with visible 開/關 text (not color only).    */
/* ------------------------------------------------------------------ */
export function Switch({ label, checked, onChange, description }: { label: string; checked: boolean; onChange: (v: boolean) => void; description?: string }) {
  return (
    <label className="switch" data-speak={`${label}，${checked ? '關' : '開'}`} data-speak-kind="ui">
      <input type="checkbox" role="switch" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch__text">
        <Zh>{label}</Zh>
        {description && (
          <span className="switch__desc muted">
            <Zh>{description}</Zh>
          </span>
        )}
      </span>
      <span className="switch__track" aria-hidden="true">
        <span className="switch__thumb" />
        <span className="switch__state">
          <Zh>{checked ? '開' : '關'}</Zh>
        </span>
      </span>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* SpeakButton: explicit 🔊 button. Works in every mode except "off".  */
/* Hidden when speech is fully off, so it is never a dead button.      */
/* ------------------------------------------------------------------ */
export function SpeakButton({ text, label = '聽一次', iconOnly = false, size = 'md' }: { text: string; label?: string; iconOnly?: boolean; size?: 'md' | 'lg' }) {
  const { say, mode, snapshot } = useSpeech();
  if (mode === 'off' || snapshot.support === 'unsupported') return null;
  return (
    <Button
      label={label}
      icon="speaker"
      iconOnly={iconOnly}
      size={size}
      variant="secondary"
      speak={false}
      // listening is not doing the activity (world/visitWork.ts)
      data-no-work=""
      onClick={(e) => say(text, 'manual', e.currentTarget)}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Choice: select first, then confirm (prevents accidental submits).   */
/* Options keep the order given — never shuffled — so spatial meaning  */
/* (左邊｜一樣多｜右邊, small → large) is preserved.                     */
/* ------------------------------------------------------------------ */
export interface ChoiceOption {
  value: string;
  label: string;
  /** spoken text when tapped (defaults to label) */
  speak?: string;
  /** render label in number font */
  numeric?: boolean;
  /** On-screen form of the label with spaces between words (e.g. '上面 比較多'): a narrow box breaks only
   *  between words. The label stays the spoken and accessible text. */
  display?: string;
  visual?: ReactNode;
}

/** A tap on the gap between two options lands here and does nothing (see .choices__gaps). */
const ignoreGapTap = () => {};
/** A native listener of its own makes the browser's touch adjustment treat the gap as a
 *  target, so a finger between two options is not moved onto either of them. */
const catchGapTaps = (el: HTMLSpanElement | null) => {
  if (!el) return;
  el.addEventListener('click', ignoreGapTap);
  return () => el.removeEventListener('click', ignoreGapTap);
};

function ChoiceLabel({ option: o }: { option: ChoiceOption }) {
  if (o.numeric) return <span className="choice__label num">{o.label}</span>;
  // `display` (the pond games' option boxes) marks where a label may break (上面／比較多);
  // every other label wraps exactly as it always did.
  return (
    <span className="choice__label">
      <Zh words={o.display !== undefined} center={o.display !== undefined}>
        {o.display ?? o.label}
      </Zh>
    </span>
  );
}

export function ChoiceGroup({
  legend,
  options,
  selected,
  onSelect,
  disabled,
  columns,
  feedbackFor,
}: {
  legend: string;
  options: ChoiceOption[];
  selected: string | null;
  onSelect: (v: string) => void;
  disabled?: boolean;
  columns?: number;
  /** mark a confirmed option with a text badge (not color only) */
  feedbackFor?: { value: string; correct: boolean } | null;
}) {
  const name = useId();
  return (
    <fieldset className="choices" disabled={disabled}>
      <legend className="sr-only">{legend}</legend>
      <div className="choices__grid" style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
        {/* the gaps between the options: a tap there chooses nothing (a finger between two
            answers is not a choice); it sits under the options, which stay on top */}
        <span className="choices__gaps" aria-hidden="true" ref={catchGapTaps} />
        {options.map((o) => {
          const isSel = selected === o.value;
          const fb = feedbackFor && feedbackFor.value === o.value ? feedbackFor : null;
          return (
            <label
              key={o.value}
              className={['choice', isSel && 'is-selected', isSel && fb && (fb.correct ? 'is-right' : 'is-retry')].filter(Boolean).join(' ')}
              data-speak={o.speak ?? o.label}
              data-speak-kind="content"
            >
              <input type="radio" className="sr-only" name={name} value={o.value} checked={isSel} onChange={() => onSelect(o.value)} />
              {o.visual}
              <ChoiceLabel option={o} />
              {/* Selected: a check badge on the corner (shape + thick frame, not colour alone).
                  After confirming, the corner badge shows a check (答對了) or a try-again arrow
                  in a dashed ring (再想想), and a tag on the bottom edge says the words: green and
                  solid, or white and dashed — words, shape and icon, never colour alone, and never
                  a check on 再想想. All of it sits outside the flow, so selecting and confirming
                  never make the option taller or move 確定 from under the finger, and the tag
                  holds only the words so it fits under the narrowest option (320px phones). */}
              {isSel && !fb && (
                <span className="choice__badge">
                  <Icon name="check" size={18} />
                  <span className="sr-only">已選</span>
                </span>
              )}
              {isSel && fb && (
                <span className={`choice__badge choice__badge--${fb.correct ? 'right' : 'retry'}`}>
                  <Icon name={fb.correct ? 'check' : 'replay'} size={18} />
                </span>
              )}
              {isSel && fb && (
                <span className={`choice__mark choice__mark--${fb.correct ? 'right' : 'retry'}`}>
                  <Zh>{fb.correct ? '答對了' : '再想想'}</Zh>
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * 「先選一個，再按確定。」 under 重新選｜確定. It keeps its room when it is not
 * needed (hidden, not removed), so picking or confirming never moves the
 * buttons above or below it.
 */
export function ConfirmHint({ show }: { show: boolean }) {
  return (
    <p className="confirm-hint" aria-hidden={show ? undefined : true} data-shown={show}>
      <Zh speak={show}>{'先選一個，再按確定。'}</Zh>
    </p>
  );
}
