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

/**
 * What a key does while scanning.
 * keys mode: Space = next, Shift+Space = previous, Enter = select.
 * auto mode: items advance by themselves; Space or Enter = select.
 * Keys typed into a text field are never taken over.
 */
export function scanAction(mode: ScanMode, key: string, shift: boolean, typing: boolean): ScanAction {
  if (mode === 'off' || typing) return null;
  if (mode === 'auto') return key === ' ' || key === 'Enter' ? 'select' : null;
  if (key === ' ') return shift ? 'previous' : 'next';
  if (key === 'Enter') return 'select';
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
