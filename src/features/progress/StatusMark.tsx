import { FROG, NEUTRAL } from '../../design/palette';

import { Zh } from '../../components/zhuyin/ZhuyinText';
import { SKILL_STATUS_LABELS, type SkillStatus } from '../../engine/assessment/skillStatus';

/**
 * Each status has its own SHAPE plus a text label, so it never relies on colour.
 * These describe the record, not the child.
 */
export function StatusShape({ status, size = 28 }: { status: SkillStatus; size?: number }) {
  const ink = NEUTRAL.ink;
  const green = FROG.body;
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" focusable="false" className="status-shape">
      {status === 'unexplored' && <circle cx={14} cy={14} r={11} fill="none" stroke={ink} strokeWidth={2} strokeDasharray="3 3" />}
      {status === 'emerging' && (
        <>
          <circle cx={14} cy={14} r={11} fill="#fff" stroke={ink} strokeWidth={2} />
          <path d="M14 3a11 11 0 0 1 0 22z" fill={green} stroke={ink} strokeWidth={2} />
        </>
      )}
      {status === 'practice' && (
        <>
          <circle cx={14} cy={14} r={11} fill="#fff" stroke={ink} strokeWidth={2} />
          <path d="M9 14h10M14 9v10" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
        </>
      )}
      {status === 'supported' && (
        <>
          <circle cx={14} cy={14} r={11} fill={green} stroke={ink} strokeWidth={2} />
          <circle cx={14} cy={14} r={4} fill="#fff" stroke={ink} strokeWidth={1.5} />
        </>
      )}
      {status === 'independent' && (
        <>
          <circle cx={14} cy={14} r={11} fill={green} stroke={ink} strokeWidth={2} />
          <path d="M8.5 14.5l3.5 3.5 7-8" fill="none" stroke={ink} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function StatusMark({ status }: { status: SkillStatus }) {
  return (
    <span className={`status-mark status-mark--${status}`}>
      <StatusShape status={status} />
      <Zh>{SKILL_STATUS_LABELS[status]}</Zh>
    </span>
  );
}

export const STATUS_ORDER: SkillStatus[] = ['unexplored', 'emerging', 'supported', 'practice', 'independent'];
