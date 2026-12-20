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
  /** local days (YYYY-MM-DD) with an independent success; 'legacy' = before days were kept */
  indDays?: string[];
  /** activities (e.g. lesson:make-ten, game:pack-tens) with an independent success */
  indContexts?: string[];
}

export type ObservationResult = 'independent' | 'supported' | 'incorrect' | 'skipped';

export type SkillStatus = 'unexplored' | 'emerging' | 'practice' | 'supported' | 'independent';

export const SKILL_STATUS_LABELS: Record<SkillStatus, string> = {
  unexplored: '尚未探索',
  emerging: '初步理解',
  practice: '需要更多練習',
  supported: '在提示下完成',
  independent: '在不同天、不同活動都獨立完成過',
};

export const EMPTY_OBSERVATION: SkillObservation = { independent: 0, supported: 0, incorrect: 0, skipped: 0 };

/** How many distinct days / activities are kept per skill (enough for the rule below). */
const KEEP = 12;

export function dayKey(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDistinct(list: string[], item: string): string[] {
  return list.includes(item) ? list : [...list, item].slice(-KEEP);
}

/**
 * @param context where it happened (lesson:<id>, game:<id>, theater:<id>, explore) —
 *   a different activity shows the idea in a different situation or representation
 */
export function addObservation(obs: SkillObservation | undefined, result: ObservationResult, at = Date.now(), context = 'other'): SkillObservation {
  const o: SkillObservation = { ...EMPTY_OBSERVATION, ...obs };
  if (result === 'independent') {
    // records from before days were kept: their earlier successes count as one unknown day and activity
    const legacy = o.indDays === undefined && o.independent > 0 ? ['legacy'] : [];
    o.indDays = addDistinct(o.indDays ?? legacy, dayKey(at));
    o.indContexts = addDistinct(o.indContexts ?? legacy, context);
  }
  o[result] += 1;
  o.lastAt = at;
  return o;
}

/**
 * One right answer ≠ mastery; one wrong answer ≠ not understanding.
 * Status only summarises the record, conservatively. 'independent' needs
 * independent successes on two different days AND in two different
 * activities (owner decision 2026-12-20: remembered later, and not tied to
 * one picture). Records saved before days were kept use the older rule
 * until a new success arrives.
 */
export function skillStatus(obs: SkillObservation | undefined): SkillStatus {
  if (!obs) return 'unexplored';
  const { independent, supported, incorrect } = obs;
  const successes = independent + supported;
  if (successes === 0 && incorrect === 0) return 'unexplored'; // only skips = not enough data
  const spread = obs.indDays === undefined || ((obs.indDays.length ?? 0) >= 2 && (obs.indContexts?.length ?? 0) >= 2);
  if (independent >= 2 && independent >= incorrect && spread) return 'independent';
  if (incorrect > successes) return 'practice';
  if (independent >= 1) return 'emerging';
  if (supported >= 1) return 'supported';
  return 'practice';
}
