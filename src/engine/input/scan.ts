// Pure helpers for the "一個按鍵也能玩" preference (step scanning): the
// choices on the page light up one at a time; one key moves on, another (or
// the same key in automatic mode) chooses. No DOM here — unit tested.

export type ScanMode = 'off' | 'keys' | 'auto';

/** Seconds per item in automatic mode. */
export const SCAN_SECONDS = { min: 1.5, max: 5, step: 0.5, default: 3 } as const;

/** The next item to light up, wrapping around; from "nothing lit" (-1) start at the first (or last going back). */
export function scanStep(current: number, count: number, dir: 1 | -1 = 1): number {
  if (count <= 0) return -1;
  if (current < 0 || current >= count) return dir === 1 ? 0 : count - 1;
  return (current + dir + count) % count;
}

export type ScanAction = 'next' | 'previous' | 'select' | null;

/** Which keys a switch interface sends. Every set has ONE key per action, so a
 *  two-switch interface (one key each) never needs a key combination. */
export type ScanKeys = 'space-enter' | 'digits' | 'arrows';
export const SCAN_KEY_SETS: Record<ScanKeys, { next: string; select: string; previous: string }> = {
  'space-enter': { next: ' ', select: 'Enter', previous: 'ArrowLeft' },
  digits: { next: '1', select: '2', previous: '3' },
  arrows: { next: 'ArrowRight', select: 'Enter', previous: 'ArrowLeft' },
};

/**
 * What a key does while scanning, for the chosen key set (default Space /
 * Enter, ← = previous).
 * keys mode: next / select / previous, one key each. Shift+Space also goes
 * back in the Space set (kept for people who learned it).
 * auto mode: items advance by themselves; the next or select key = select.
 * Keys typed into a text field are never taken over.
 */
export function scanAction(mode: ScanMode, key: string, shift: boolean, typing: boolean, keys: ScanKeys = 'space-enter'): ScanAction {
  if (mode === 'off' || typing) return null;
  const set = SCAN_KEY_SETS[keys] ?? SCAN_KEY_SETS['space-enter'];
  if (mode === 'auto') return key === set.next || key === set.select ? 'select' : null;
  if (key === set.next) return shift && key === ' ' ? 'previous' : 'next';
  if (key === set.select) return 'select';
  if (key === set.previous) return 'previous';
  return null;
}

/** Whether keys typed in this element belong to the element (text entry). */
export function isTypingTarget(tag: string, type: string | null, editable: boolean): boolean {
  if (editable) return true;
  const t = tag.toLowerCase();
  if (t === 'textarea' || t === 'select') return true;
  if (t !== 'input') return false;
  return !['button', 'checkbox', 'radio', 'range', 'submit', 'reset'].includes((type ?? 'text').toLowerCase());
}
