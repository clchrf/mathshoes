import { useEffect, useRef } from 'react';
import { useSettings } from '../../features/settings/SettingsContext';
import { shouldIgnorePress } from '../../engine/input/tapGuard';
import { screenChangedAt, settleIgnores, SETTLE_MS, type SettleRole, type SettleWindow } from '../../engine/input/settle';

const PRESSABLE = 'button, a[href], input, label, select, summary, [role="button"], [role="switch"], [role="radio"]';

/**
 * Two guards on every press, in one listener on the window in the CAPTURE
 * phase (before click-to-speak and before the page's own handlers), so a press
 * they swallow does nothing at all — no action, no speech.
 *
 * 1. 不跳走 (always on; engine/input/settle.ts): a double tap, or a tap that
 *    lands just as the screen changes, never leaves the activity, ends it,
 *    starts it over or skips ahead (下一個 twice, 提示 twice, 我做完了 or
 *    回到… where 下一個 just was). Only touch and pen presses and the second
 *    click of a double click are looked at, only near the last press and only
 *    for SETTLE_MS; ordinary buttons (answers, counting, 咚) never wait.
 *
 * 2. 誤觸保護 (preference, off by default): a second press that comes sooner
 *    than the chosen time after the last one is ignored, so a hand that
 *    bounces does not press twice. The guard is per BUTTON: a press on the
 *    same button as the last one, too soon after it, is ignored; a press on a
 *    different button always counts (so counting taps like 咚 or 往前 1 stay
 *    fast, and moving between buttons is not slowed down). A bounce onto the
 *    NEIGHBOURING button is therefore not caught by it (1. catches it when
 *    that button would leave or skip).
 *    Buttons marked data-tap-repeat (the 咚 button: pressing it many times IS
 *    the activity) are never guarded.
 *
 * Keyboard (arrow keys in a radio group, Enter, Space) and the scanning
 * preference make clicks with detail 0: those are never blocked, so focus and
 * choice stay together. Tested with simulated clicks only — not with real users.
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

/** What a press on `el` does, for 不跳走: marked in the code, or a link or the site's own header and footer. */
function roleOf(el: Element): SettleRole {
  const marked = el.closest('[data-settle]');
  if (marked) {
    const v = marked.getAttribute('data-settle');
    return v === 'advance' || v === 'leave' ? v : 'none';
  }
  if (el.closest('a[href]')) return 'leave';
  if (el.closest('.site-header, .site-footer')) return 'leave';
  return 'none';
}

interface Pressed extends SettleWindow {
  node: Element;
  left: number;
  top: number;
}

/** The control the last press was on is gone, turned off or has moved: the screen changed under the finger. */
function screenMoved(p: Pressed): boolean {
  const n = p.node as HTMLButtonElement;
  if (!n.isConnected || n.disabled) return true;
  const r = n.getBoundingClientRect();
  return Math.abs(r.left - p.left) > 4 || Math.abs(r.top - p.top) > 4;
}

export function TapGuard() {
  const { settings } = useSettings();
  const ms = settings.tapGuard ? settings.tapGuardMs : 0;
  const guardMs = useRef(ms);
  useEffect(() => {
    guardMs.current = ms;
  }, [ms]);

  useEffect(() => {
    // 誤觸保護: kept across changes of the time, so pressing 長一點 twice quickly is still guarded.
    let last: number | null = null;
    let lastLabel: HTMLLabelElement | null = null;
    let lastEl: Element | null = null;
    // 不跳走
    let pressed: Pressed | null = null;
    let pressedEvent: Event | null = null;
    let pointerType = '';
    // when the finger (or button) last came up: the event's own time, which on a
    // busy phone is earlier than when its click gets handled
    let upAt: number | null = null;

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
    const swallow = (e: MouseEvent, el: Element, wait: number) => {
      e.preventDefault();
      e.stopPropagation();
      hold(el, wait);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerType = e.pointerType;
      upAt = null;
    };
    const onPointerUp = (e: PointerEvent) => {
      upAt = e.timeStamp;
    };
    const onClick = (e: MouseEvent) => {
      // keyboard and switch scanning: never blocked
      if (e.detail === 0) return;
      const t = e.target as Element | null;
      if (!t?.closest?.(PRESSABLE)) return;
      const target = pressTarget(t);
      if (!target) return;
      // A click on a <label> is followed by the browser's own click on its input:
      // that is the same press, so let it through.
      const lab = lastLabel;
      if (t instanceof HTMLInputElement && lab && last !== null && e.timeStamp - last < 100 && (lab.control === t || lab.contains(t))) {
        lastLabel = null;
        return;
      }
      const shown = t.closest('label') ?? target;

      // 1. 不跳走
      const now = performance.now();
      const lifted = upAt;
      upAt = null;
      // When this press happened: the finger's lift if we saw it, or the click's
      // own time stamp (Chrome stamps a tap's click with the finger's time),
      // whichever is earlier. On a busy phone both taps of a double tap can
      // arrive before the first click is handled, so the lift we saw may be the
      // second finger's, and the second click then has no lift of its own.
      const own = e.timeStamp > 0 && e.timeStamp <= now ? e.timeStamp : now;
      const tapped = lifted !== null && lifted <= now ? Math.min(lifted, own) : own;
      const kind = (e as PointerEvent).pointerType || pointerType;
      const press = { at: now, el: target, role: roleOf(target), x: e.clientX, y: e.clientY, guardable: kind === 'touch' || kind === 'pen' || e.detail >= 2 };
      const changed = screenChangedAt();
      const screen: SettleWindow | null = changed === null ? null : { at: changed, el: null, role: 'none', x: null, y: null };
      // measured from when the last press had done its work to when this finger came up
      const again = pressed ? { ...press, at: Math.max(tapped, pressed.at) } : press;
      if (settleIgnores(screen, press, true) || (pressed && settleIgnores(pressed, again, screenMoved(pressed)))) {
        swallow(e, shown, SETTLE_MS - (now - (pressed?.at ?? now)));
        return;
      }

      // 2. 誤觸保護 (counting-by-tapping buttons are exempt: every press is meant)
      const gms = guardMs.current;
      if (gms > 0 && !t.closest('[data-tap-repeat]') && target === lastEl && shouldIgnorePress(last, e.timeStamp, gms)) {
        swallow(e, shown, gms - (e.timeStamp - (last ?? e.timeStamp)));
        return;
      }

      const r = target.getBoundingClientRect();
      pressed = { ...press, node: target, left: r.left, top: r.top };
      pressedEvent = e;
      last = e.timeStamp;
      lastEl = target;
      lastLabel = t instanceof HTMLInputElement ? null : t.closest('label');
    };
    // The wait starts when the press has done its work — the new screen is
    // drawn while the click is handled — not when it began: on a slow phone
    // drawing the end of a piece can take longer than the wait itself, and a
    // second tap made meanwhile is still the same double tap.
    const onClickDone = (e: MouseEvent) => {
      if (pressed && e === pressedEvent) pressed.at = performance.now();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('click', onClick, true);
    window.addEventListener('click', onClickDone);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('click', onClickDone);
      release();
    };
  }, []);

  return null;
}
