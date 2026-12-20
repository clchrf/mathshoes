import { ChoiceGroup } from '../../components/accessibility/Controls';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button } from '../../components/accessibility/Button';
import type { ChoiceSpec } from '../../curriculum/types';
import { playReceived } from '../../components/speech/sfx';
import { useSettings } from '../settings/SettingsContext';

export interface ChoiceTaskProps {
  spec: ChoiceSpec;
  selected: string | null;
  confirmed: string | null;
  onSelect: (v: string) => void;
  onConfirm: () => void;
  onUndo: () => void;
  /** lock after a correct answer */
  locked?: boolean;
}

/** Select → confirm, with undo. Options keep their authored order. */
export function ChoiceTask({ spec, selected, confirmed, onSelect, onConfirm, onUndo, locked }: ChoiceTaskProps) {
  const { settings } = useSettings();
  const correct = confirmed !== null && confirmed === spec.answer;
  // the same soft 收到了 for every answer, before any feedback
  const confirm = () => {
    playReceived(settings.soundEffects);
    onConfirm();
  };
  const feedbackFor = confirmed !== null && confirmed === selected ? { value: confirmed, correct } : null;
  return (
    <div className="choice-task">
      <ChoiceGroup
        legend={spec.legend}
        options={spec.options}
        selected={selected}
        onSelect={onSelect}
        disabled={locked}
        columns={spec.columns}
        feedbackFor={feedbackFor}
      />
      <div className="choice-task__actions">
        <Button label="重新選" icon="reselect" variant="ghost" onClick={onUndo} disabled={locked || selected === null} />
        <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirm} disabled={locked || selected === null || selected === confirmed} />
      </div>
      {!locked && selected === null && (
        <p className="confirm-hint">
          <Zh speak>{'先選一個，再按確定。'}</Zh>
        </p>
      )}
    </div>
  );
}
