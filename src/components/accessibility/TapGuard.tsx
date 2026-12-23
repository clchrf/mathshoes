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
 * Only pointer presses are guarded (keyboard and scanning never are). The
 * guard is per BUTTON: a press on the same button as the last one, too soon
 * after it, is ignored; a press on a different button always counts (so
 * counting taps like 咚 or 往前 1 stay fast, and moving between buttons is not
 * slowed down). A bounce onto the NEIGHBOURING button is therefore not caught.
 * Tested with simulated clicks only — not with real users.
 * Buttons marked data-tap-repeat (the 咚 button: pressing it many times IS the
 * activity) are never guarded.
 * A press that is ignored gets a calm sign so the child does not think the
 * button is broken: the button shows a dotted outline (data-tap-held) until
 * the waiting time is over. One still change — no blinking, no sound.
 */

/** The thing a press is "on": a label stands for the control it points at. */
function pressTarget(t: Element): Element | null {
  const el = t.closest(PRESSABLE);
  if (!el) return null;
  return el instanceof HTMLLabelElement ? (el.control ?? el) : el;
}
export function TapGuard() {
  const { settings } = useSettings();
  const ms = settings.tapGuard ? settings.tapGuardMs : 0;
  // Kept across changes of the time, so pressing 長一點 twice quickly is still guarded.
  const last = useRef<number | null>(null);
  const lastLabel = useRef<HTMLLabelElement | null>(null);
  const lastEl = useRef<Element | null>(null);

  useEffect(() => {
    if (ms <= 0) return;
    let held: Element | null = null;
    let heldTimer: number | undefined;
    const release = () => {
      held?.removeAttribute('data-tap-held');
      held = null;
      if (heldTimer !== undefined) window.clearTimeout(heldTimer);
      heldTimer = undefined;
    };
    const hold = (el: Element, wait: number) => {
      if (held !== el) release();
      held = el;
      el.setAttribute('data-tap-held', '');
      if (heldTimer !== undefined) window.clearTimeout(heldTimer);
      heldTimer = window.setTimeout(release, Math.max(400, wait));
    };
    const onClick = (e: MouseEvent) => {
      // Only presses from a mouse, pen or finger. Keyboard (arrow keys in a
      // radio group, Enter, Space) and the scanning preference make clicks with
      // detail 0: those are never blocked, so focus and choice stay together.
      if (e.detail === 0) return;
      const t = e.target as Element | null;
      if (!t?.closest?.(PRESSABLE)) return;
      // counting-by-tapping buttons are exempt: every press is meant
      if (t.closest('[data-tap-repeat]')) return;
      const target = pressTarget(t);
      // A click on a <label> is followed by the browser's own click on its input:
      // that is the same press, so let it through.
      const lab = lastLabel.current;
      if (t instanceof HTMLInputElement && lab && last.current !== null && e.timeStamp - last.current < 100 && (lab.control === t || lab.contains(t))) {
        lastLabel.current = null;
        return;
      }
      // only the SAME button is guarded; a different one always counts
      if (target === lastEl.current && shouldIgnorePress(last.current, e.timeStamp, ms)) {
        e.preventDefault();
        e.stopPropagation();
        hold(t.closest('label') ?? target ?? t, ms - (e.timeStamp - (last.current ?? e.timeStamp)));
        return;
      }
      last.current = e.timeStamp;
      lastEl.current = target;
      lastLabel.current = t instanceof HTMLInputElement ? null : t.closest('label');
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      release();
    };
  }, [ms]);

  return null;
}
