// 設定 › 朗讀 › 選聲音: pick the reading voice from the ones this device has.
// Each choice (自動選 too) has its own 試聽 button, which plays a sample without choosing it;
// choosing is a plain radio (a setting, not an answer, so no 確定 step).
// The voices come from the device itself, so another device may offer others.
import { useId } from 'react';
import { Button } from '../../components/accessibility/Button';
import { Icon } from '../../components/accessibility/Icon';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { voiceLabel } from '../../components/speech/speechManager';
import { useSettings } from './SettingsContext';

export const VOICE_SAMPLE = '你好，我是小青蛙。三加四等於七。';
const AUTO_LABEL = '自動選';

export function VoicePicker() {
  const { settings, update } = useSettings();
  const { snapshot, preview } = useSpeech();
  const name = useId();
  const voices = snapshot.voices;
  if (snapshot.support === 'unsupported' || snapshot.support === 'loading') return null;
  if (voices.length === 0) return null;

  // a voice chosen earlier that this device no longer has counts as automatic
  const chosen = voices.some((v) => v.id === settings.speechVoice) ? settings.speechVoice : '';
  const canListen = settings.speechMode !== 'off';
  const options = [{ id: '', label: AUTO_LABEL }, ...voices.map((v) => ({ id: v.id, label: voiceLabel(v.name) }))];

  return (
    <fieldset className="segmented voice-picker">
      <legend className="segmented__legend">
        <Zh>選聲音</Zh>
      </legend>
      <p className="muted voice-picker__note">
        <Zh>
          {voices.length > 1
            ? '聲音是這台裝置內建的，換一台裝置可以選的聲音可能不一樣。按「試聽」可以先聽聽看。'
            : '這台裝置只有一個中文聲音。換一台裝置，可能會有其他聲音可以選。'}
        </Zh>
      </p>
      <ul className="voice-picker__list">
        {options.map((o, i) => {
          const on = o.id === chosen;
          // voice ids can hold spaces, so the element id uses the row number
          const nameId = `${name}-voice-${i}`;
          return (
            <li key={o.id || 'auto'} className="voice-picker__row" data-voice={o.id || 'auto'}>
              <label className="segmented__option" data-speak={o.label} data-speak-kind="ui">
                <input type="radio" className="sr-only" name={name} value={o.id} checked={on} onChange={() => update({ speechVoice: o.id })} />
                <span className="segmented__box">
                  {on && <Icon name="check" size={20} />}
                  <span id={nameId}>
                    <Zh>{o.label}</Zh>
                  </span>
                </span>
              </label>
              {canListen && (
                // the name stays the visible 試聽 (WCAG 2.5.3); which voice it plays is its description.
                // automatic = the first voice offered (Taiwan voices come first)
                <Button label="試聽" icon="speaker" speak={false} aria-describedby={nameId} onClick={() => preview(VOICE_SAMPLE, o.id || voices[0].id)} />
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
