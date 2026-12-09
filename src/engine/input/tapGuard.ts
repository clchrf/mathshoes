// Pure helper for the 誤觸保護 preference: ignore a second press that comes
// too soon after the last accepted press (e.g. a hand that bounces), so one
// intended press counts once. Off by default; the time is adjustable.

export const TAP_GUARD_MS = { min: 300, max: 1500, step: 100, default: 600 } as const;

/**
 * Whether a press at `now` should be ignored because the previous accepted
 * press was less than `windowMs` ago. 0 (or less) turns the guard off.
 */
export function shouldIgnorePress(lastAccepted: number | null, now: number, windowMs: number): boolean {
  if (windowMs <= 0 || lastAccepted === null) return false;
  const since = now - lastAccepted;
  return since >= 0 && since < windowMs;
}
