import { useEffect, useState } from 'react';
import { useSettings } from '../../features/settings/SettingsContext';
import { useSpeech, type SpeakKind } from '../speech/SpeechProvider';
import { Zh } from '../zhuyin/ZhuyinText';
import { isTypingTarget, scanAction, scanStep } from '../../engine/input/scan';

const ITEMS = 'button, a[href], input:not([type="hidden"]), select, textarea, [tabindex="0"]';
/** In automatic mode, stop after this many rounds with no key press (no endless lighting / talking). */
const AUTO_ROUNDS = 2;

function usable(el: HTMLElement): boolean {
  if (el.matches(':disabled')) return false;
  if (el.closest('[inert], [aria-hidden="true"]')) return false;
  const box = el.closest('label') ?? el;
  return box.getClientRects().length > 0;
}

/**
 * What can be chosen right now, in scanning order: inside an open dialog if
 * there is one; otherwise the page content first, the page's tool bar
 * ([data-scan-group="tools"], e.g. 返回・注音・暫停) after it, and the site
 * header (選單、注音、朗讀) last — so the light starts on the task, and a child
 * with one key can still reach the menu and settings.
 */
function scanItems(): HTMLElement[] {
  const dialog = document.querySelector<HTMLElement>('dialog[open]');
  if (dialog) return [...dialog.querySelectorAll<HTMLElement>(ITEMS)].filter(usable);
  const main = document.querySelector<HTMLElement>('main');
  const header = document.querySelector<HTMLElement>('.site-header');
  const inMain = main ? [...main.querySelectorAll<HTMLElement>(ITEMS)].filter(usable) : [];
  const isTool = (el: HTMLElement) => !!el.closest('[data-scan-group="tools"]');
  const head = header ? [...header.querySelectorAll<HTMLElement>(ITEMS)].filter(usable) : [];
  return [...inMain.filter((el) => !isTool(el)), ...inMain.filter(isTool), ...head];
}

/** Where a fresh scan starts: the first control in a lesson's task area
 *  ([data-scan-start] can mark another), past 聽題目／看動畫說明; else the top. */
function startIndex(items: HTMLElement[]): number {
  const stage = items.findIndex((el) => !!el.closest('.lesson__stage, [data-scan-start]'));
  return stage >= 0 ? stage : items.length ? 0 : -1;
}

/** The element that shows the light: a radio's/checkbox's label, otherwise the element. */
const lightOf = (el: HTMLElement) => (el.matches('input[type="radio"], input[type="checkbox"]') ? (el.closest('label') ?? el) : el);

/** Visible words without the zhuyin layout (which is aria-hidden). */
function plainText(el: Element): string {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let out = '';
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (!n.parentElement?.closest('[aria-hidden="true"]')) out += n.textContent;
  return out.replace(/\s+/g, ' ').trim();
}

function nameOf(el: HTMLElement): { text: string; kind: SpeakKind } {
  const box = lightOf(el);
  const kind = ((box.getAttribute('data-speak-kind') ?? el.getAttribute('data-speak-kind')) as SpeakKind | null) ?? 'ui';
  if (el.matches('input[type="checkbox"]')) {
    // a switch's data-speak says the state AFTER a click; lighting it is not a click
    const label = (box.getAttribute('data-speak') ?? plainText(box)).split('，')[0];
    return { text: `${label}，目前${(el as HTMLInputElement).checked ? '開' : '關'}`, kind };
  }
  const text = box.getAttribute('data-speak') ?? el.getAttribute('data-speak') ?? el.getAttribute('aria-label') ?? plainText(box);
  return { text, kind };
}

/**
 * 一個按鍵也能玩 (step scanning). With the preference on, the choices light up
 * one at a time with a thick frame and are read aloud (following the speech
 * setting). keys (default set): Space = next, ← (or Shift+Space) = back,
 * Enter = choose; adults can pick 1/2/3 or →/Enter/← instead, one key per
 * action. A new question starts on the answers; after an answer is picked the
 * light jumps to 確定. auto: the light moves by itself every few seconds; the
 * next or choose key chooses; after two
 * quiet rounds it stops until a key is pressed. Choosing is a normal click, so
 * 先選取再確定 and 重新選 still apply. Tested with a keyboard only — not with
 * switch hardware or real users.
 */
export function ScanController() {
  const { settings } = useSettings();
  const { say } = useSpeech();
  const mode = settings.scanMode;
  const [resting, setResting] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    if (mode === 'off') {
      delete html.dataset.scan;
      return;
    }
    html.dataset.scan = mode;
    let cur: HTMLElement | null = null;
    let box: HTMLElement | null = null;
    let quietSteps = 0;
    let timer: number | undefined;
    let stopped = false;
    let selfFocus = false;

    const show = (el: HTMLElement | null, speak: boolean) => {
      box?.removeAttribute('data-scan-current');
      cur = el;
      box = el ? lightOf(el) : null;
      if (!el || !box) return;
      box.setAttribute('data-scan-current', '');
      if (document.activeElement !== el) {
        selfFocus = true;
        el.focus({ preventScroll: true });
        selfFocus = false;
      }
      box.scrollIntoView?.({ block: 'nearest' });
      // keep it clear of the fixed 上一步｜提示｜下一步 bar
      const bar = document.querySelector('.lesson__nav');
      if (bar && getComputedStyle(bar).position === 'fixed') {
        const overlap = box.getBoundingClientRect().bottom - bar.getBoundingClientRect().top;
        if (overlap > 0 && !bar.contains(box)) window.scrollBy(0, overlap + 16);
      }
      if (speak) {
        const { text, kind } = nameOf(el);
        if (text) say(text, kind);
      }
    };
    const move = (dir: 1 | -1) => {
      const items = scanItems();
      const at = cur && items.includes(cur) ? items.indexOf(cur) : -1;
      // From "nothing lit" (a new question), start on the answers, not on
      // 聽題目／看動畫說明: fewer presses per answer (each press costs effort).
      const first = at < 0 && dir === 1 ? startIndex(items) : -1;
      const next = first >= 0 ? first : scanStep(at, items.length, dir);
      show(next >= 0 ? items[next] : null, true);
    };
    const schedule = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
      if (mode !== 'auto' || stopped) return;
      timer = window.setTimeout(() => {
        if (document.hidden) return schedule();
        quietSteps++;
        if (quietSteps > AUTO_ROUNDS * Math.max(1, scanItems().length)) {
          stopped = true;
          show(null, false);
          setResting(true);
          return;
        }
        move(1);
        schedule();
      }, settings.scanSeconds * 1000);
    };
    const choose = () => {
      const items = scanItems();
      if (!cur || !items.includes(cur)) {
        move(1);
        return;
      }
      const picked = cur;
      picked.click();
      // 先選取再確定 stays, but after picking an answer the light goes straight
      // to the enabled 確定 after it (one press to confirm, or 'next' to keep looking).
      if (picked.matches('input[type="radio"]')) {
        window.setTimeout(() => {
          const now = scanItems();
          const from = now.indexOf(picked);
          const confirm = from >= 0 ? now.slice(from + 1).find((el) => el.matches('.btn--primary')) : undefined;
          if (confirm && cur === picked) show(confirm, true);
        }, 0);
      }
    };

    // The light follows real focus: if focus moves to something choosable (Tab,
    // mouse, a dialog's autofocus) the light goes there; if it moves somewhere
    // else (e.g. the new step's heading) the light is cleared, so Enter never
    // chooses something that is not lit.
    const onFocus = (e: FocusEvent) => {
      if (selfFocus) return;
      const t = e.target as HTMLElement;
      if (scanItems().includes(t)) show(t, false);
      else show(null, false);
    };

    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = isTypingTarget(t.tagName ?? '', t.getAttribute?.('type') ?? null, t.isContentEditable ?? false);
      const action = scanAction(mode, e.key, e.shiftKey, typing, settings.scanKeys);
      if (!action || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (e.repeat) return; // holding a key down never repeats a choice
      quietSteps = 0;
      if (stopped) {
        // after a rest, the first press only starts the light again
        stopped = false;
        setResting(false);
        move(1);
        schedule();
        return;
      }
      if (action === 'next') move(1);
      else if (action === 'previous') move(-1);
      else choose();
      schedule(); // a full wait after every press
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('focusin', onFocus, true);
    schedule();
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocus, true);
      if (timer !== undefined) window.clearTimeout(timer);
      box?.removeAttribute('data-scan-current');
      delete html.dataset.scan;
      setResting(false);
    };
  }, [mode, settings.scanSeconds, settings.scanKeys, say]);

  if (!resting) return null;
  return (
    <p className="scan-rest" role="status">
      <Zh speak>{'亮光先停下來了。按一下按鍵，就再開始。'}</Zh>
    </p>
  );
}
