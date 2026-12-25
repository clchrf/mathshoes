import { FROG, NEUTRAL } from '../../../design/palette';

import { Button } from '../../../components/accessibility/Button';
import { Segmented } from '../../../components/accessibility/Controls';
import { FrogSays } from '../../../components/branding/Brand';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { playChime } from '../../../components/speech/sfx';
import { ChoiceTask } from '../../learning/ChoiceTask';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import {
  GROUND,
  TOP_FLOOR,
  floorsOnTheWay,
  liftHintAt,
  moveLift,
  newRide,
  rideEnd,
  rideFeedback,
  rideLine,
  rideOptions,
  type LiftLevel,
  type Ride,
} from '../elevatorLogic';
import { useTown } from '../townProgress';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { LIFT_FINDING } from '../../world/pieceFindings';
import './elevator.css';

interface LiftState {
  level: LiftLevel;
  ride: Ride;
  /** where the lift is now (開電梯: moved by the child; 想一想: the start, then the stop once answered) */
  at: number;
  selected: string | null;
  confirmed: string | null;
  done: boolean;
  /** 0 = no hint yet, 1–5 = 五級提示 */
  hint: number;
  /** the three options for 想一想, fixed for this ride (their order is part of the question) */
  options: number[];
}
const fresh = (level: LiftLevel): LiftState => {
  const ride = newRide();
  return { level, ride, at: ride.from, selected: null, confirmed: null, done: false, hint: 0, options: rideOptions(ride) };
};

/** "7＋3＝10": the ride so far, written as you go (開電梯). */
function soFar(from: number, at: number): string {
  const d = at - from;
  return d === 0 ? `${from}` : `${from}${d > 0 ? '＋' : '－'}${Math.abs(d)}＝${at}`;
}

/** The lift car: a green box with two doors. */
function LiftCar() {
  return (
    <svg className="lift-car" viewBox="0 0 44 22" aria-hidden="true" focusable="false">
      <rect x={1.5} y={1.5} width={41} height={19} rx={3} fill={FROG.body} stroke={NEUTRAL.ink} strokeWidth={2.5} />
      <path d="M22 4V18" stroke={NEUTRAL.ink} strokeWidth={2} />
    </svg>
  );
}

/**
 * The building as a VERTICAL number line: 20 樓 at the top, 1 樓 at the bottom.
 * The lift is a box with two doors (a shape, not colour alone); the start floor
 * has a dashed frame; level-3 help puts a dot on the floors on the way (never
 * on the stop).
 */
function Shaft({ ride, at, marks }: { ride: Ride; at: number; marks: number[] }) {
  const floors = Array.from({ length: TOP_FLOOR - GROUND + 1 }, (_, i) => TOP_FLOOR - i);
  return (
    <div className="lift-shaft" role="img" aria-label={`大樓有 1 到 ${TOP_FLOOR} 樓。電梯現在在 ${at} 樓，從 ${ride.from} 樓出發。`} data-speak={`電梯在 ${at} 樓`} data-speak-kind="content">
      {floors.map((f) => {
        const here = f === at;
        const start = f === ride.from;
        const mark = marks.includes(f);
        return (
          <div key={f} className={`lift-floor${here ? ' is-here' : ''}${start ? ' is-start' : ''}`} aria-hidden="true">
            <span className="lift-floor__num num">{f}</span>
            <span className="lift-floor__cell">
              {here ? <LiftCar /> : mark ? <span className="lift-dot" /> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * 電梯: the floors are a vertical number line — up is adding, down is
 * subtracting. Two ways to help, chosen by the child:
 * - 開電梯: move the lift one floor at a time and stop at the right floor; the
 *   expression grows as you go.
 * - 想一想: where will it stop? Think first, then see the lift go there.
 * Choose, then confirm; helping makes the town livelier (participation only).
 */
export default function Elevator() {
  const { settings } = useSettings();
  const { helpOut } = useTown();
  const [saved, setS] = usePersistentState<LiftState>('town:lift', () => fresh('drive'));
  const piece = usePieces('town', 'lift');
  const r = saved.ride;
  const end = rideEnd(r);
  // saved state is merged over a fresh ride: keep options only if they hold this ride's answer
  const s: LiftState = saved.options?.includes(end) ? saved : { ...saved, options: rideOptions(r, () => 0.5) };
  const drive = s.level === 'drive';
  const up = r.by > 0;
  const step = up ? 1 : -1;
  // level-3 help marks the way (never the stop); once answered, the whole way stays marked
  const marks = s.done || s.hint >= 3 ? floorsOnTheWay(r) : [];
  const fb = s.confirmed !== null ? rideFeedback(r, Number(s.confirmed)) : null;

  const finish = (chosen: number, extra: Partial<LiftState> = {}) => {
    const right = chosen === end;
    if (right && !s.done) {
      helpOut('lift');
      playChime(settings.soundEffects);
    }
    setS({ ...s, ...extra, confirmed: String(chosen), done: right || s.done, at: right ? end : extra.at ?? s.at });
  };

  const move = (d: 1 | -1) => {
    const to = moveLift(s.at, d);
    if (to !== null) setS({ ...s, at: to, confirmed: null });
  };

  if (piece.ended) return <PieceEnd piece={piece} finding={LIFT_FINDING} />;
  return (
    <Stage label="電梯" className="town-scene town-lift">
      <Segmented<LiftLevel>
        scanGroup="tools"
        legend="今天想怎麼幫忙？"
        value={s.level}
        onChange={(level) => setS(fresh(level))}
        options={[
          { value: 'drive', label: '開電梯' },
          { value: 'think', label: '想一想' },
        ]}
      />

      <div className="town-counter">
        <div className="town-customer" key={`${r.from}${r.by}`}>
          <FrogMascot size={76} mood={s.done ? 'happy' : 'listening'} className="town-customer__frog" />
          <div className="town-bubble">
            <Zh speak>{drive ? `${rideLine(r)}請幫我把電梯開到那一樓。` : `${rideLine(r)}電梯會停在幾樓？`}</Zh>
          </div>
        </div>
      </div>

      <div className="lift-layout">
        <Shaft ride={r} at={s.at} marks={marks} />

        <div className="lift-panel">
          {drive ? (
            <>
              <p className="lift-sofar" aria-live="polite" data-speak={soFar(r.from, s.at)} data-speak-kind="content">
                <span className="num">{soFar(r.from, s.at)}</span>
                <span className="sr-only">{`。電梯在 ${s.at} 樓`}</span>
              </p>
              {!s.done && (
                <>
                  <div className="tool-actions lift-moves">
                    <Button label="往下一層" icon="minus" size="lg" disabled={s.at <= GROUND} onClick={() => move(-1)} />
                    <Button label="往上一層" icon="plus" size="lg" disabled={s.at >= TOP_FLOOR} onClick={() => move(1)} />
                  </div>
                  <div className="tool-actions">
                    <Button label="從頭再開" icon="undo" disabled={s.at === r.from} onClick={() => setS({ ...s, at: r.from, confirmed: null })} />
                    <Button label="停在這裡" receive icon="check" variant="primary" disabled={s.at === r.from} onClick={() => finish(s.at)} />
                  </div>
                </>
              )}
            </>
          ) : (
            <ChoiceTask
              spec={{
                legend: '電梯會停在幾樓？',
                options: s.options.map((n) => ({ value: String(n), label: String(n), numeric: true })),
                answer: String(end),
                correctFeedback: '',
                retryFeedback: '',
              }}
              selected={s.selected}
              confirmed={s.confirmed}
              locked={s.done}
              onSelect={(v) => setS({ ...s, selected: v })}
              onUndo={() => setS({ ...s, selected: null, confirmed: null })}
              onConfirm={() => s.selected !== null && finish(Number(s.selected))}
            />
          )}
        </div>
      </div>

      {s.hint > 0 && !s.done && (
        <p className="town-hint" role="note">
          <Zh speak>{liftHintAt(r, s.hint)}</Zh>
        </p>
      )}

      {fb && (
        <FrogSays mood={fb.right ? 'happy' : 'thinking'} size={56} live>
          {fb.text}
        </FrogSays>
      )}

      <div className="tool-actions">
        {s.done ? (
          <Button label={piece.last ? '完成這一小段' : '下一位客人'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(s.level)))} />
        ) : (
          <>
            <Button label="提示" icon="hint" disabled={s.hint >= 5} onClick={() => setS({ ...s, hint: s.hint + 1 })} />
            {drive && s.hint >= 4 && s.at === r.from && (
              <Button label="小青蛙開一層" icon="eye" variant="ghost" onClick={() => setS({ ...s, at: r.from + step, confirmed: null })} />
            )}
          </>
        )}
      </div>
      {/* skipping to a new one: its own row, away from the answer and 提示 */}
      {!s.done && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="換一位客人" icon="swap" onClick={() => setS(fresh(s.level))} />
        </div>
      )}
    </Stage>
  );
}
