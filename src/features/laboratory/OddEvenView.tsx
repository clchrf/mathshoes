import { Stepper, Switch } from '../../components/accessibility/Controls';
import { BallGroup } from '../../components/math/BallGroup';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { isEven } from '../../engine/math/numbers';
import { usePersistentState } from '../toolbox/activityKit';

interface OddEvenState {
  count: number;
  /** every amount the child has tried, for their own comparison */
  tried: number[];
  showNote: boolean;
}
export const ODD_EVEN_INITIAL: OddEvenState = { count: 5, tried: [5], showNote: false };

/** Split n into pairs and (maybe) one ball without a partner. */
export function pairUp(n: number): { pairs: number; single: number } {
  return { pairs: Math.floor(n / 2), single: n % 2 };
}

/**
 * Odd/even pairing view: balls are put two by two into small trays. Either
 * every ball has a partner (偶數) or exactly one is left alone (奇數).
 */
export function OddEvenView({ storageKey }: { storageKey: string }) {
  const [s, setS] = usePersistentState<OddEvenState>(storageKey, ODD_EVEN_INITIAL);
  const { pairs, single } = pairUp(s.count);
  const even = isEven(s.count);
  const desc = s.count === 0 ? '一顆也沒有。' : single ? `${s.count} 顆排成 ${pairs} 對，還有 1 顆沒有伴。` : `${s.count} 顆排成 ${pairs} 對，每一顆都有伴。`;

  const setCount = (count: number) => {
    const tried = count > 0 && !s.tried.includes(count) ? [...s.tried, count].sort((a, b) => a - b) : s.tried;
    setS({ ...s, count, tried });
  };

  const withPartner = s.tried.filter((n) => isEven(n));
  const alone = s.tried.filter((n) => !isEven(n));

  return (
    <div className="oddeven">
      <div className="oddeven__canvas" role="img" aria-label={desc} data-speak={desc} data-speak-kind="content">
        {s.count === 0 ? (
          <span className="empty-note">
            <Zh>一顆也沒有。</Zh>
          </span>
        ) : (
          <>
            {Array.from({ length: pairs }, (_, i) => (
              <span key={i} className="tray oddeven__pair">
                <BallGroup count={2} arrangement="pairs" size={34} groupLabel={false} />
              </span>
            ))}
            {single > 0 && (
              <span className="tray oddeven__single">
                <BallGroup count={1} size={34} groupLabel={false} />
                <span className="oddeven__alone">
                  <Zh noZhuyin>沒有伴</Zh>
                </span>
              </span>
            )}
          </>
        )}
      </div>
      <p className="tool-summary" aria-live="polite">
        <Zh>{desc}</Zh>
      </p>
      <Stepper label="圓球的數量" value={s.count} min={0} max={20} onChange={setCount} decreaseLabel="拿走一顆" increaseLabel="放進一顆" size="lg" />
      <Switch label="顯示我試過的數" checked={s.showNote} onChange={(showNote) => setS({ ...s, showNote })} />
      {s.showNote && (
        <div className="oddeven__notes">
          <div className="oddeven__note">
            <h2 className="oddeven__note-title">
              <Zh>每一顆都有伴（偶數）</Zh>
            </h2>
            <p className="num">{withPartner.length ? withPartner.join('、') : '—'}</p>
          </div>
          <div className="oddeven__note">
            <h2 className="oddeven__note-title">
              <Zh>多出一顆（奇數）</Zh>
            </h2>
            <p className="num">{alone.length ? alone.join('、') : '—'}</p>
          </div>
          {s.count > 0 && (
            <p className="muted">
              <Zh>{`現在的 ${s.count} 是${even ? '偶數' : '奇數'}。`}</Zh>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
