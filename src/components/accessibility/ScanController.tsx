import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../../features/settings/SettingsContext';
import { useSpeech, type SpeakKind } from '../speech/SpeechProvider';
import { Zh } from '../zhuyin/ZhuyinText';
import { isTypingTarget, scanAction, scanStep } from '../../engine/input/scan';

const ITEMS = 'button, a[href], input:not([type="hidden"]), select, textarea, [tabindex="0"]';
/** A group the light visits as one stop first (分組掃描); choosing it goes inside. */
const BLOCK = '[data-scan-block]';
/** In automatic mode, stop after this many rounds with no key press (no endless lighting / talking). */
const AUTO_ROUNDS = 2;

function usable(el: HTMLElement): boolean {
  if (el.matches(':disabled')) return false;
  if (el.closest('[inert], [aria-hidden="true"]')) return false;
  const box = el.closest('label') ?? el;
  return box.getClientRects().length > 0;
}

/** The stop that stands for a block: a <details>'s <summary>, else the block itself. */
function handleOf(block: HTMLElement): HTMLElement {
  const summary = block.matches('details') ? block.querySelector<HTMLElement>(':scope > summary') : null;
  if (summary) return summary;
  if (!block.hasAttribute('tabindex')) block.setAttribute('tabindex', '-1');
  return block;
}
/** The block a stop stands for, if it is one. */
function blockOf(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  if (el.matches(BLOCK)) return el;
  if (el.matches('summary') && el.parentElement?.matches(BLOCK)) return el.parentElement;
  return null;
}

/**
 * What can be chosen right now, in scanning order: inside an open dialog if
 * there is one; inside the block the child went into (its items, then
 * 離開這一組); otherwise the page content first — each [data-scan-block] as
 * ONE stop — the page's tool bar ([data-scan-group="tools"], e.g.
 * 返回・注音・暫停) after it, and the site header (選單、注音、朗讀) last — so
 * the light starts on the task, a long page (學習設定) takes a few stops
 * instead of forty, and a child with one key can still reach the menu.
 */
function scanItems(inside: HTMLElement | null): HTMLElement[] {
  const dialog = document.querySelector<HTMLElement>('dialog[open]');
  if (dialog) return [...dialog.querySelectorAll<HTMLElement>(ITEMS)].filter(usable);
  if (inside && inside.isConnected) {
    const own = [...inside.querySelectorAll<HTMLElement>(ITEMS)].filter((el) => usable(el) && !el.matches(':scope > summary'));
    const exit = document.querySelector<HTMLElement>('[data-scan-exit]');
    return exit ? [...own, exit] : own;
  }
  const main = document.querySelector<HTMLElement>('main');
  const header = document.querySelector<HTMLElement>('.site-header');
  const inMain: HTMLElement[] = [];
  if (main) {
    // a block is one stop only when going in saves presses: a <details> (its
    // items are hidden while it is closed) or two or more usable items
    const active = new Set(
      [...main.querySelectorAll<HTMLElement>(BLOCK)].filter(
        (b) =>
          !b.parentElement?.closest(BLOCK) &&
          b.getClientRects().length > 0 &&
          !b.closest('[inert], [aria-hidden="true"]') &&
          (b.matches('details') || [...b.querySelectorAll<HTMLElement>(ITEMS)].filter(usable).length >= 2),
      ),
    );
    for (const el of main.querySelectorAll<HTMLElement>(`${ITEMS}, ${BLOCK}`)) {
      if (active.has(el)) inMain.push(handleOf(el));
      else if (el.matches(BLOCK)) continue;
      else if ([...active].some((b) => b.contains(el))) continue; // reached by going in
      else if (usable(el)) inMain.push(el);
    }
  }
  const isTool = (el: HTMLElement) => !!el.closest('[data-scan-group="tools"]');
  const head = header ? [...header.querySelectorAll<HTMLElement>(ITEMS)].filter(usable) : [];
  return [...inMain.filter((el) => !isTool(el)), ...inMain.filter(isTool), ...head];
}

/** Where a fresh scan starts: the first control in a lesson's task area or a
 *  game's stage ([data-scan-start] can mark another), past 聽題目／聽 and
 *  看動畫說明; else the top. */
function startIndex(items: HTMLElement[]): number {
  const stage = items.findIndex((el) => !!el.closest('.lesson__stage, .game-shell__stage, [data-scan-start]'));
  return stage >= 0 ? stage : items.length ? 0 : -1;
}

/** The element that shows the light: a radio's/checkbox's label, a whole block, otherwise the element. */
const lightOf = (el: HTMLElement) => blockOf(el) ?? (el.matches('input[type="radio"], input[type="checkbox"]') ? (el.closest('label') ?? el) : el);

/** Visible words without the zhuyin layout (which is aria-hidden). */
function plainText(el: Element): string {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let out = '';
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (!n.parentElement?.closest('[aria-hidden="true"]')) out += n.textContent;
  return out.replace(/\s+/g, ' ').trim();
}

function nameOf(el: HTMLElement): { text: string; kind: SpeakKind } {
  const block = blockOf(el);
  if (block) {
    const title = el.getAttribute('data-speak') ?? block.getAttribute('data-scan-block') ?? plainText(el);
    return { text: `${title}，這一組`, kind: 'ui' };
  }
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
  const [inBlock, setInBlock] = useState(false);
  const leave = useRef<() => void>(() => {});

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
    let inside: HTMLElement | null = null;
    const items = () => scanItems(inside);
    const enter = (block: HTMLElement) => {
      if (block instanceof HTMLDetailsElement) block.open = true;
      inside = block;
      setInBlock(true);
      // the 離開這一組 button renders on the next frame: light the first item now
      const first = scanItems(block)[0];
      show(first ?? null, true);
    };
    leave.current = () => {
      const block = inside;
      inside = null;
      setInBlock(false);
      show(block && block.isConnected ? handleOf(block) : null, true);
    };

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
      // keep it clear of the fixed 上一步｜提示｜下一步 bar and of 離開這一組
      for (const bar of document.querySelectorAll<HTMLElement>('.lesson__nav, [data-scan-exit]')) {
        if (getComputedStyle(bar).position !== 'fixed' || bar.contains(box) || bar === box) continue;
        const a = box.getBoundingClientRect();
        const b = bar.getBoundingClientRect();
        const sideBySide = a.right <= b.left || a.left >= b.right;
        const overlap = a.bottom - b.top;
        if (!sideBySide && overlap > 0) window.scrollBy(0, overlap + 16);
      }
      if (speak) {
        const { text, kind } = nameOf(el);
        if (text) say(text, kind);
      }
    };
    const move = (dir: 1 | -1) => {
      if (inside && !inside.isConnected) {
        inside = null;
        setInBlock(false);
      }
      const list = items();
      const at = cur && list.includes(cur) ? list.indexOf(cur) : -1;
      // The lit thing turned itself off (確定 after an answer) but is still on
      // the page: go on from where it was, never back to the top.
      if (at < 0 && cur?.isConnected && list.length) {
        const here = cur;
        const later = list.findIndex((el) => here.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
        const next = dir === 1 ? Math.max(0, later) : (later < 0 ? list.length : later) - 1;
        show(list[(next + list.length) % list.length], true);
        return;
      }
      // From "nothing lit" (a new question), start on the answers, not on
      // 聽題目／聽／看動畫說明: fewer presses per answer (each press costs effort).
      const first = at < 0 && dir === 1 && !inside ? startIndex(list) : -1;
      const next = first >= 0 ? first : scanStep(at, list.length, dir);
      show(next >= 0 ? list[next] : null, true);
    };
    const schedule = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
      if (mode !== 'auto' || stopped) return;
      timer = window.setTimeout(() => {
        if (document.hidden) return schedule();
        quietSteps++;
        if (quietSteps > AUTO_ROUNDS * Math.max(1, items().length)) {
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
      const list = items();
      if (!cur || !list.includes(cur)) {
        move(1);
        return;
      }
      const picked = cur;
      const block = !inside ? blockOf(picked) : null;
      if (block) {
        enter(block);
        return;
      }
      picked.click();
      // the light never stays on something that just turned itself off (確定
      // after an answer): it goes out, and the next press goes on from there
      if (cur === picked && !usable(picked)) box?.removeAttribute('data-scan-current');
      // 先選取再確定 stays, but after picking an answer the light goes straight
      // to the enabled 確定 after it (one press to confirm, or 'next' to keep looking).
      if (picked.matches('input[type="radio"]')) {
        window.setTimeout(() => {
          const now = items();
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
      // focus that leaves the block (Tab, mouse) leaves it for the light too
      if (inside && !inside.contains(t) && !t.matches('[data-scan-exit]')) {
        inside = null;
        setInBlock(false);
      }
      if (items().includes(t)) show(t, false);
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
      setInBlock(false);
    };
  }, [mode, settings.scanSeconds, settings.scanKeys, say]);

  return (
    <>
      {inBlock && mode !== 'off' && (
        <button type="button" className="btn btn--secondary btn--md scan-exit" data-scan-exit="" data-speak="離開這一組" data-speak-kind="ui" onClick={() => leave.current()}>
          <Zh>離開這一組</Zh>
        </button>
      )}
      {resting && (
        <p className="scan-rest" role="status">
          <Zh speak>{'亮光先停下來了。按一下按鍵，就再開始。'}</Zh>
        </p>
      )}
    </>
  );
}
