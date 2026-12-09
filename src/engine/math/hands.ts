// Pure helpers for the "two hands" representation (看得見的手指). Ten fingers,
// raised LEFT to RIGHT across both hands (the same order a ten-frame fills),
// so 5 is one whole hand and 10 is two whole hands. The child does not move
// their own fingers: the picture's fingers are raised with buttons.

export const FINGERS = 10;
export const HAND = 5;

function assertCount(n: number) {
  if (!Number.isInteger(n) || n < 0 || n > FINGERS) throw new Error(`finger count must be an integer 0–10, got ${n}`);
}

/** Which of the 10 fingers are up, left hand first: 7 → 5 true, 2 true, 3 false. */
export function fingersUp(n: number): boolean[] {
  assertCount(n);
  return Array.from({ length: FINGERS }, (_, i) => i < n);
}

/** How many fingers are up on each hand: 7 → { left: 5, right: 2 }. */
export function handsSplit(n: number): { left: number; right: number } {
  assertCount(n);
  return { left: Math.min(n, HAND), right: Math.max(0, n - HAND) };
}

/** Raise or fold one finger (±1) or a whole hand (±5), or null if that leaves 0–10. */
export function stepFingers(n: number, delta: 1 | -1 | 5 | -5): number | null {
  assertCount(n);
  const to = n + delta;
  return to < 0 || to > FINGERS ? null : to;
}

/**
 * The number said with hands, using 5 and 10 as anchors:
 * 0 → "沒有舉起手指", 3 → "3 根手指", 5 → "一整隻手", 7 → "一整隻手和 2 根手指",
 * 10 → "兩整隻手".
 */
export function handsWords(n: number): string {
  const { left, right } = handsSplit(n);
  if (n === 0) return '沒有舉起手指';
  if (n === FINGERS) return '兩整隻手';
  if (left < HAND) return `${left} 根手指`;
  return right === 0 ? '一整隻手' : `一整隻手和 ${right} 根手指`;
}

/** "7＝5＋2" (or just "3" under five, "10＝5＋5"). */
export function handsExpression(n: number): string {
  const { left, right } = handsSplit(n);
  if (n <= HAND && right === 0) return String(n);
  return `${n}＝${left}＋${right}`;
}

