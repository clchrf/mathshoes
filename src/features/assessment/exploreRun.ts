// The in-progress exploration, saved after every change so a child can pause,
// leave, reload and continue exactly where they were.
import { loadJSON, removeKey, saveJSON } from '../../engine/persistence/storage';
import { START_LEVEL, type ExploreAnswer } from '../../engine/assessment/explore';

export type ExplorePhase = 'intro' | 'demo' | 'task' | 'done';

export interface ExploreRun {
  phase: ExplorePhase;
  level: number;
  /** ids of questions already shown */
  used: string[];
  answers: ExploreAnswer[];
  /** id of the question on screen ('demo' during the demo) */
  current: string | null;
  selected: string | null;
  /** wrong confirms on the current question */
  misses: number;
  hintShown: boolean;
  /** items the child tapped to count (one-to-one correspondence aid) */
  counted: number[];
  /** after the current question is settled, waiting for 下一個 */
  settled: 'done' | 'later' | null;
}

const KEY = 'explore-run';

export const NEW_RUN: ExploreRun = {
  phase: 'intro',
  level: START_LEVEL,
  used: [],
  answers: [],
  current: null,
  selected: null,
  misses: 0,
  hintShown: false,
  counted: [],
  settled: null,
};

export function loadExploreRun(): ExploreRun | null {
  const r = loadJSON<ExploreRun | null>(KEY, null);
  if (!r || typeof r !== 'object' || !Array.isArray(r.answers)) return null;
  return { ...NEW_RUN, ...r };
}

export function saveExploreRun(r: ExploreRun): void {
  saveJSON(KEY, r);
}

export function clearExploreRun(): void {
  removeKey(KEY);
}
