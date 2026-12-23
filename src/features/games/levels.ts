// Which rung a game opens on. A rung moves up once its skill was answered
// right STEP_UP times — right answers after a hint count too (owner decisions
// 2026-12-22 and 2026-12-23) — and stays (or goes back) while the skill's
// record says it needs more practice. One right answer is not mastery.
import type { GameDef } from './types';

/** Right answers (with or without a hint) needed before the next rung. */
export const STEP_UP = 2;

/** A skill record's right answers: done alone plus done after a hint (what GameShell passes as rightOf). */
export const rightAnswers = (obs: { independent?: number; supported?: number } | undefined): number => (obs?.independent ?? 0) + (obs?.supported ?? 0);

/**
 * GameDef.pickLevel for a ladder whose rung k + 1 opens once `gates[k]` is
 * ready (gates[0] is observed on rung 0, gates[1] on rung 1, …). The highest
 * ready gate wins, so a child who shows the later skills starts there.
 */
export function stepUpLevel(gates: string[]): NonNullable<GameDef['pickLevel']> {
  return (statusOf, rightOf) => {
    const ready = (id: string) => (rightOf?.(id) ?? 0) >= STEP_UP && statusOf(id) !== 'practice';
    for (let k = gates.length - 1; k >= 0; k--) if (ready(gates[k])) return k + 1;
    return 0;
  };
}
