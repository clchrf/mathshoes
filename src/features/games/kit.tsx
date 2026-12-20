// Small shared pieces for v2 games, so every game asks for help and picks an
// answer the same way (predictable rhythm, BLUEPRINT §4.4).
import { Button } from '../../components/accessibility/Button';
import { ChoiceGroup, type ChoiceOption } from '../../components/accessibility/Controls';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { useSettings } from '../settings/SettingsContext';
import { playReceived } from '../../components/speech/sfx';

/**
 * 提示 (a raised hand): each press shows the next level of help, from the
 * child's chosen starting level up to the last one given. Five levels
 * (CLAUDE.md §7): 1 提醒觀察 · 2 提示策略 · 3 圖像輔助 · 4 示範一部分 · 5 完整說明.
 * `hints[0]` is level 1. Levels 3–5 may also change the stage (the game reads
 * `level`); the text alone must still make sense. Never just "答錯了".
 */
export function HintHand({
  hints,
  level,
  onLevel,
  disabled,
}: {
  hints: string[];
  /** 0 = no hint shown yet */
  level: number;
  onLevel: (next: number) => void;
  disabled?: boolean;
}) {
  const { settings } = useSettings();
  const max = Math.min(5, hints.length);
  const next = level === 0 ? Math.min(settings.hintStart, max) : Math.min(max, level + 1);
  const text = level > 0 ? hints[Math.min(level, max) - 1] : null;
  return (
    <div className="pond-hint">
      <Button label="提示" icon="hint" variant="ghost" size="lg" onClick={() => onLevel(next)} disabled={disabled || max === 0 || level >= max} />
      {text && (
        <p className="pond-hint__text" aria-live="polite">
          <Zh speak>{text}</Zh>
        </p>
      )}
    </div>
  );
}

/**
 * Pick, then confirm, with 重新選 (CLAUDE.md §5). Options keep the given
 * order: numbers small → large, 左邊｜一樣多｜右邊. A confirmed option gets a
 * text badge (答對了／再想想), never colour alone.
 */
export function PickAndConfirm({
  legend,
  options,
  selected,
  confirmed,
  correct,
  onSelect,
  onConfirm,
  onReset,
  locked,
  columns,
  confirmLabel = '確定',
}: {
  legend: string;
  options: ChoiceOption[];
  selected: string | null;
  /** the last confirmed value, if any */
  confirmed: string | null;
  /** whether `confirmed` matched; null before any confirm */
  correct: boolean | null;
  onSelect: (value: string) => void;
  onConfirm: () => void;
  onReset: () => void;
  /** lock after a correct answer */
  locked?: boolean;
  columns?: number;
  confirmLabel?: string;
}) {
  const { settings } = useSettings();
  const feedbackFor = confirmed !== null && confirmed === selected && correct !== null ? { value: confirmed, correct } : null;
  // the same soft 收到了 for every answer, before any feedback
  const confirm = () => {
    playReceived(settings.soundEffects);
    onConfirm();
  };
  return (
    <div className="pick-confirm">
      <ChoiceGroup legend={legend} options={options} selected={selected} onSelect={onSelect} disabled={locked} columns={columns} feedbackFor={feedbackFor} />
      <div className="pick-confirm__actions">
        <Button label="重新選" icon="reselect" variant="ghost" onClick={onReset} disabled={locked || selected === null} />
        <Button label={confirmLabel} icon="check" variant="primary" size="lg" onClick={confirm} disabled={locked || selected === null || selected === confirmed} />
      </div>
      {!locked && selected === null && (
        <p className="confirm-hint">
          <Zh speak>{'先選一個，再按確定。'}</Zh>
        </p>
      )}
    </div>
  );
}
