import { useEffect, useRef } from 'react';
import { useSettings } from '../../features/settings/SettingsContext';
import { shouldIgnorePress } from '../../engine/input/tapGuard';

const PRESSABLE = 'button, a[href], input, label, select, summary, [role="button"], [role="switch"], [role="radio"]';

/**
 * 誤觸保護 (preference, off by default): a second press that comes sooner than
 * the chosen time after the last one is ignored, so a hand that bounces does
 * not press twice. It listens on the whole document in the CAPTURE phase and
 * swallows only that too-soon click (so neither the action nor click-to-speak
 * runs for it); every other click passes through untouched.
 * Only pointer presses are guarded (keyboard and scanning never are). One
 * time window for the whole page: a press on ANY button too soon after the
 * last one is ignored. Tested with simulated clicks only — not with real users.
 */
export function TapGuard() {
  const { settings } = useSettings();
  const ms = settings.tapGuard ? settings.tapGuardMs : 0;
  // Kept across changes of the time, so pressing 長一點 twice quickly is still guarded.
  const last = useRef<number | null>(null);
  const lastLabel = useRef<HTMLLabelElement | null>(null);

  useEffect(() => {
    if (ms <= 0) return;
    const onClick = (e: MouseEvent) => {
      // Only presses from a mouse, pen or finger. Keyboard (arrow keys in a
      // radio group, Enter, Space) and the scanning preference make clicks with
      // detail 0: those are never blocked, so focus and choice stay together.
      if (e.detail === 0) return;
      const t = e.target as Element | null;
      if (!t?.closest?.(PRESSABLE)) return;
      // A click on a <label> is followed by the browser's own click on its input:
      // that is the same press, so let it through.
      const lab = lastLabel.current;
      if (t instanceof HTMLInputElement && lab && last.current !== null && e.timeStamp - last.current < 100 && (lab.control === t || lab.contains(t))) {
        lastLabel.current = null;
        return;
      }
      if (shouldIgnorePress(last.current, e.timeStamp, ms)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      last.current = e.timeStamp;
      lastLabel.current = t instanceof HTMLInputElement ? null : t.closest('label');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [ms]);

  return null;
}
