// Pure helpers for counting beats (聽得到的數感): "咚、咚、咚" is three.
// Beats are evenly spaced; a slightly longer pause after every five makes
// 5 hearable, the same structure the ten-frame shows.

export const BEAT_GAP_MS = 700;
export const FIVE_PAUSE_MS = 400;
export const MAX_BEATS = 20;

function assertCount(n: number) {
  if (!Number.isInteger(n) || n < 0 || n > MAX_BEATS) throw new Error(`beat count must be an integer 0–${MAX_BEATS}, got ${n}`);
}

/** When each beat sounds, in ms from the start: 7 → 0, 700, …, 2800, then 3900 (pause after five) … */
export function beatTimes(count: number, gap = BEAT_GAP_MS, fivePause = FIVE_PAUSE_MS): number[] {
  assertCount(count);
  return Array.from({ length: count }, (_, i) => i * gap + Math.floor(i / 5) * fivePause);
}

/** Beats in groups of five for the picture: 7 → [5, 2]; 10 → [5, 5]; 0 → []. */
export function beatGroups(count: number): number[] {
  assertCount(count);
  const out: number[] = [];
  for (let left = count; left > 0; left -= 5) out.push(Math.min(5, left));
  return out;
}

/** Change a tapped count by one, staying within 0–max. */
export function stepBeats(n: number, delta: 1 | -1, max = MAX_BEATS): number {
  assertCount(n);
  return Math.min(max, Math.max(0, n + delta));
}
