// Adaptive "five small missions" (探索小任務). This is a learning-navigation aid,
// NOT a validated test: it only suggests a starting point. Rules:
// - at most MAX_TASKS counted tasks; a demo task before them is not counted
// - success → try the next level; confirmed mismatch → step down; skip → step
//   down gently but is recorded as "skipped" (not enough data), never as wrong
// - no scores, no ranking, no speed measurement
import type { ObservationResult } from './skillStatus';

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 6;
export const START_LEVEL = 2;
export const MAX_TASKS = 5;

export interface ExploreAnswer {
  questionId: string;
  level: number;
  skillIds: string[];
  result: ObservationResult;
}

export interface LevelQuestion {
  id: string;
  level: number;
}

export function nextLevel(current: number, result: ObservationResult): number {
  if (result === 'independent' || result === 'supported') return Math.min(MAX_LEVEL, current + 1);
  return Math.max(MIN_LEVEL, current - 1);
}

/** First unused question at `level`; otherwise the nearest level that still has one. */
export function pickQuestion<Q extends LevelQuestion>(bank: Q[], level: number, usedIds: string[]): Q | null {
  const unused = bank.filter((q) => !usedIds.includes(q.id));
  if (!unused.length) return null;
  for (let d = 0; d <= MAX_LEVEL; d++) {
    for (const l of d === 0 ? [level] : [level - d, level + d]) {
      const q = unused.find((x) => x.level === l);
      if (q) return q;
    }
  }
  return unused[0];
}

export const LEVEL_LESSONS: Record<number, string[]> = {
  1: ['balls-explore', 'dot-cards'],
  2: ['compare', 'conservation'],
  3: ['number-line-frog', 'part-whole'],
  4: ['make-ten', 'part-whole'],
  5: ['base-ten', 'make-ten'],
  6: ['column-add', 'base-ten'],
  7: ['column-sub', 'column-add'],
};

export interface Recommendation {
  /** 1–7: where to start (7 = beyond the explored range) */
  targetLevel: number;
  lessonIds: string[];
  /** child-friendly note */
  note: string;
  enoughData: boolean;
}

const isSuccess = (r: ObservationResult) => r === 'independent' || r === 'supported';

export function recommend(answers: ExploreAnswer[]): Recommendation {
  const informative = answers.filter((a) => a.result !== 'skipped');
  if (!informative.length) {
    return {
      targetLevel: 1,
      lessonIds: LEVEL_LESSONS[1],
      note: '這次的資料還不夠多，我們可以從認識數量開始，也可以自己挑想玩的課程。',
      enoughData: false,
    };
  }
  const successes = informative.filter((a) => isSuccess(a.result)).map((a) => a.level);
  const mismatches = informative.filter((a) => a.result === 'incorrect').map((a) => a.level);
  const highestSuccess = successes.length ? Math.max(...successes) : 0;
  const lowestMismatch = mismatches.length ? Math.min(...mismatches) : null;
  let target: number;
  if (lowestMismatch !== null && lowestMismatch <= highestSuccess + 1) target = lowestMismatch;
  else if (lowestMismatch !== null && highestSuccess === 0) target = lowestMismatch;
  else target = Math.min(MAX_LEVEL + 1, highestSuccess + 1);
  return {
    targetLevel: target,
    lessonIds: LEVEL_LESSONS[target],
    note: '這只是一個開始的地方，不是成績。你隨時可以選別的課程。',
    enoughData: informative.length >= 3,
  };
}
