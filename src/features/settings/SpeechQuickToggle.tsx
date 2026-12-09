import { useSettings } from './SettingsContext';
import { Button } from '../../components/accessibility/Button';
import { useSpeech } from '../../components/speech/SpeechProvider';

/**
 * Quick "點擊朗讀" switch in the header. On = read every meaningful click
 * ('all'); off = only the 🔊 buttons ('manual'). Finer control lives in 學習設定.
 */
export function SpeechQuickToggle() {
  const { settings, update } = useSettings();
  const { say, snapshot } = useSpeech();
  if (snapshot.support === 'unsupported') return null;
  const on = settings.speechMode === 'all' || settings.speechMode === 'content';
  return (
    <Button
      label="點擊朗讀"
      icon="speaker"
      aria-pressed={on}
      className="speech-toggle"
      speak={false}
      extra={
        <span className="toggle-state" aria-hidden="true">
          {on ? '開' : '關'}
        </span>
      }
      onClick={() => {
        if (on) update({ speechMode: 'manual' });
        else {
          update({ speechMode: 'all' });
          say('點擊朗讀，打開了', 'manual');
        }
      }}
    />
  );
}
