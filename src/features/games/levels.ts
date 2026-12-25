// Which rung a game opens on. A rung moves up once its skill was answered
// right STEP_UP times on the task's first 確定 — right answers after a hint
// count too (owner decisions 2026-12-22 and 2026-12-23), right answers after a
// wrong try do not, so guessing until it is right never moves a child up
// (owner decision 2026-12-25) — and stays (or goes back) while the skill's
// record says it needs more practice. One right answer is not mastery.
import type { GameDef } from './types';
import { firstTryAnswers } from '../../engine/assessment/skillStatus';

/** Right answers on the first 確定 (with or without a hint) needed before the next rung. */
export const STEP_UP = 2;

/** What GameShell passes as rightOf: right answers on a task's first 確定, with or without a hint. */
export const rightAnswers = (obs: { independent?: number; supported?: number; firstTry?: number } | undefined): number => firstTryAnswers(obs);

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
