import { useRef } from 'react';
import { useSettings } from './SettingsContext';
import { Button } from '../../components/accessibility/Button';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import type { ZhuyinMode } from './settingsModel';

/** Quick zhuyin on/off. Its own words carry zhuyin like every label (they go when zhuyin is turned off). */
export function ZhuyinToggle() {
  const { settings, update } = useSettings();
  const lastOn = useRef<ZhuyinMode>(settings.zhuyinMode === 'off' ? 'all' : settings.zhuyinMode);
  const on = settings.zhuyinMode !== 'off';
  return (
    <Button
      label="注音"
      extra={
        <span className="toggle-state" aria-hidden="true">
          <Zh>{on ? '開' : '關'}</Zh>
        </span>
      }
      className="zhuyin-toggle"
      aria-pressed={on}
      speak={on ? '關掉注音' : '打開注音'}
      onClick={() => {
        if (on) {
          lastOn.current = settings.zhuyinMode;
          update({ zhuyinMode: 'off' });
        } else update({ zhuyinMode: lastOn.current });
      }}
    />
  );
}
