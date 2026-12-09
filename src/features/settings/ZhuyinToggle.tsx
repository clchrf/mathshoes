import { useRef } from 'react';
import { useSettings } from './SettingsContext';
import { Button } from '../../components/accessibility/Button';
import type { ZhuyinMode } from './settingsModel';

/** Quick zhuyin on/off. Fixed width so neighbouring buttons never move. */
export function ZhuyinToggle() {
  const { settings, update } = useSettings();
  const lastOn = useRef<ZhuyinMode>(settings.zhuyinMode === 'off' ? 'all' : settings.zhuyinMode);
  const on = settings.zhuyinMode !== 'off';
  return (
    <Button
      label="注音"
      extra={
        <span className="toggle-state" aria-hidden="true">
          {on ? '開' : '關'}
        </span>
      }
      className="zhuyin-toggle"
      aria-pressed={on}
      speak={on ? '關掉注音' : '打開注音'}
      noZhuyin
      onClick={() => {
        if (on) {
          lastOn.current = settings.zhuyinMode;
          update({ zhuyinMode: 'off' });
        } else update({ zhuyinMode: lastOn.current });
      }}
    />
  );
}
