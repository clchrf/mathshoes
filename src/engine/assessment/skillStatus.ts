// Skill observation records. These describe what happened, never what the
// child "is". Accessibility support (zhuyin, speech, big buttons, alternative
// input) is NOT recorded here and never lowers anything.

export interface SkillObservation {
  /** completed without a math hint */
  independent: number;
  /** completed after a math hint */
  supported: number;
  /** confirmed an answer that did not match */
  incorrect: number;
  /** skipped — treated as "not enough information", never as wrong */
  skipped: number;
  lastAt?: number;
}

export type ObservationResult = 'independent' | 'supported' | 'incorrect' | 'skipped';

export type SkillStatus = 'unexplored' | 'emerging' | 'practice' | 'supported' | 'independent';

export const SKILL_STATUS_LABELS: Record<SkillStatus, string> = {
  unexplored: '尚未探索',
  emerging: '初步理解',
  practice: '需要更多練習',
  supported: '在提示下完成',
  independent: '有多次獨立完成的紀錄',
};

export const EMPTY_OBSERVATION: SkillObservation = { independent: 0, supported: 0, incorrect: 0, skipped: 0 };

export function addObservation(obs: SkillObservation | undefined, result: ObservationResult, at = Date.now()): SkillObservation {
  const o = { ...EMPTY_OBSERVATION, ...obs };
  o[result] += 1;
  o.lastAt = at;
  return o;
}

/**
 * One right answer ≠ mastery; one wrong answer ≠ not understanding.
 * Status only summarises the record, conservatively.
 */
export function skillStatus(obs: SkillObservation | undefined): SkillStatus {
  if (!obs) return 'unexplored';
  const { independent, supported, incorrect } = obs;
  const successes = independent + supported;
  if (successes === 0 && incorrect === 0) return 'unexplored'; // only skips = not enough data
  if (independent >= 2 && independent >= incorrect) return 'independent';
  if (incorrect > successes) return 'practice';
  if (independent >= 1) return 'emerging';
  if (supported >= 1) return 'supported';
  return 'practice';
}
