// When the button that has keyboard focus turns itself off (確定 after an
// answer, 重新選 after clearing, the last 提示, − at the smallest value…),
// the browser drops focus to the page itself: a keyboard or switch user is
// sent back to the top. Focus goes instead to the nearest thing that makes
// sense to do next, without scrolling the page (WCAG 2.4.3).

const CONTROL = 'button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

function usable(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if ((el as HTMLButtonElement).disabled || el.matches(':disabled') || el.closest('fieldset:disabled')) return false;
  if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  // laid out (jsdom lays nothing out: there, everything counts as shown)
  return el.getClientRects().length > 0 || !el.isConnected || isJsdom();
}

const isJsdom = () => typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);

/** A radio stands for its group: the checked one, or the first. */
function groupEntry(el: HTMLElement): HTMLElement {
  if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) return el;
  const form = el.form ?? el.ownerDocument;
  const group = [...form.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter((r) => r.name === el.name && usable(r));
  return group.find((r) => r.checked) ?? group[0] ?? el;
}

/** The usable controls inside `root`, in page order, without `skip`. */
function controlsIn(root: Element, skip: Element): HTMLElement[] {
  return [...root.querySelectorAll(CONTROL)].filter((c) => c !== skip && !skip.contains(c) && usable(c)) as HTMLElement[];
}

/** The nearest usable control around `from`: the closest earlier one first, then the closest later one. */
function nearestAround(root: Element, from: Element): HTMLElement | null {
  const all = controlsIn(root, from);
  const before = all.filter((c) => from.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_PRECEDING);
  const after = all.filter((c) => from.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
  return before[before.length - 1] ?? after[0] ?? null;
}

/** Where focus should go when `from` turns itself off. */
export function rescueTarget(from: HTMLElement, fallback?: () => HTMLElement | null | undefined): HTMLElement | null {
  const own = fallback?.();
  if (own) return own;
  // 1. a neighbour in the same row (確定 → 重新選; − → +)
  const parent = from.parentElement;
  if (parent) {
    const near = nearestAround(parent, from);
    if (near) return groupEntry(near);
  }
  // 2. within the task: the answers, if they can still be picked (重新選 → the options)
  const task = from.closest('[data-focus-scope], .pick-confirm, .choice-task, section, main') ?? from.ownerDocument.body;
  const radio = controlsIn(task, from).find((c) => c instanceof HTMLInputElement && c.type === 'radio');
  if (radio) return groupEntry(radio);
  // 3. the way on (確定 after the right answer → 下一個, or a lesson's 下一步)
  const page = from.closest('main') ?? from.ownerDocument.body;
  const forward = controlsIn(page, from).find((c) => c.classList.contains('btn--primary'));
  if (forward) return forward;
  const stage = from.closest('section, main') ?? from.ownerDocument.body;
  // 4. the nearest control around, looking further and further out
  for (let box = parent?.parentElement ?? null; box && box !== from.ownerDocument.documentElement; box = box.parentElement) {
    const near = nearestAround(box, from);
    if (near) return groupEntry(near);
    if (box.matches('main, dialog')) break;
  }
  // 5. the task's heading
  const heading = stage.querySelector<HTMLElement>('[data-task-ask], h2, h1');
  if (heading) {
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    return heading;
  }
  return null;
}

/** Move focus off `from` (which just turned itself off) to somewhere sensible, without scrolling. */
export function rescueFocus(from: HTMLElement, fallback?: () => HTMLElement | null | undefined): HTMLElement | null {
  const target = rescueTarget(from, fallback);
  if (!target) return null;
  if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  return target;
}
