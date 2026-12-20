import { useSettings } from './SettingsContext';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Icon } from '../../components/accessibility/Icon';
import type { Settings } from './settingsModel';

/**
 * Learning preferences in a child's words. These are choices, not labels —
 * nobody has to explain why they want them. Each one is a real switch that
 * changes the site immediately.
 */
const PREFS: Array<{ id: string; label: string; isOn: (s: Settings) => boolean; on: Partial<Settings>; off: Partial<Settings> }> = [
  { id: 'step', label: '我想一步一步學', isOn: (s) => s.stepByStep, on: { stepByStep: true }, off: { stepByStep: false } },
  {
    id: 'listen',
    label: '我想聽解說',
    isOn: (s) => s.speechMode === 'all' || s.speechMode === 'content',
    on: { speechMode: 'all' },
    off: { speechMode: 'manual' },
  },
  { id: 'picture', label: '我想看圖像提示', isOn: (s) => s.hintStart === 3, on: { hintStart: 3 }, off: { hintStart: 1 } },
  { id: 'simple', label: '我想讓畫面簡單一點', isOn: (s) => s.focusMode, on: { focusMode: true }, off: { focusMode: false } },
  { id: 'big', label: '我想要更大的按鈕', isOn: (s) => s.largeButtons, on: { largeButtons: true }, off: { largeButtons: false } },
  { id: 'space', label: '我想讓按鈕之間空大一點', isOn: (s) => s.buttonSpacing, on: { buttonSpacing: true }, off: { buttonSpacing: false } },
  { id: 'keys', label: '我想用一兩個按鍵玩', isOn: (s) => s.scanMode !== 'off', on: { scanMode: 'keys' }, off: { scanMode: 'off' } },
];

export function PreferenceChips() {
  const { settings, update } = useSettings();
  return (
    <div className="pref-chips">
      <ul className="pref-chips__list list-plain">
        {PREFS.map((p) => {
          const on = p.isOn(settings);
          return (
            <li key={p.id}>
              <button
                type="button"
                className={`pref-chip ${on ? 'is-on' : ''}`}
                aria-pressed={on}
                data-speak={`${p.label}，${on ? '關掉' : '打開'}`}
                data-speak-kind="ui"
                onClick={() => update(on ? p.off : p.on)}
              >
                <span className="pref-chip__check" aria-hidden="true">
                  {on && <Icon name="check" size={18} />}
                </span>
                <Zh>{p.label}</Zh>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="muted pref-chips__note">
        <Zh speak>沒有計時，照自己的速度。</Zh>
      </p>
    </div>
  );
}
