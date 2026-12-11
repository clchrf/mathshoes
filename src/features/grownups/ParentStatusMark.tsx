import { Zh } from '../../components/zhuyin/ZhuyinText';
import { FROG, NEUTRAL } from '../../design/palette';
import { PARENT_STATUS_LABELS, type ParentStatus } from './guide';

/**
 * Each state has its own SHAPE plus a text label (never colour alone):
 * 還沒玩到 = dashed ring, 正在學 = half-filled circle, 已經能自己做 = full circle with a check.
 */
export function ParentStatusShape({ status, size = 22 }: { status: ParentStatus; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="gu-status__shape">
      {status === 'none' && <circle cx={12} cy={12} r={9} fill="none" stroke={NEUTRAL.grid} strokeWidth={2} strokeDasharray="3 3.2" />}
      {status === 'learning' && (
        <>
          <circle cx={12} cy={12} r={9} fill={NEUTRAL.surface} stroke={NEUTRAL.ink} strokeWidth={2} />
          <path d="M12 3a9 9 0 0 0 0 18z" fill={FROG.body} stroke={NEUTRAL.ink} strokeWidth={2} strokeLinejoin="round" />
        </>
      )}
      {status === 'can' && (
        <>
          <circle cx={12} cy={12} r={9} fill={FROG.body} stroke={NEUTRAL.ink} strokeWidth={2} />
          <path d="M7.6 12.4l3 3 5.8-6.6" fill="none" stroke={NEUTRAL.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function ParentStatusMark({ status, detail }: { status: ParentStatus; detail?: string | null }) {
  return (
    <span className={`gu-status gu-status--${status}`}>
      <ParentStatusShape status={status} />
      <span className="gu-status__text">
        <Zh>{PARENT_STATUS_LABELS[status]}</Zh>
        {detail && (
          <span className="gu-status__detail">
            <Zh>{detail}</Zh>
          </span>
        )}
      </span>
    </span>
  );
}
