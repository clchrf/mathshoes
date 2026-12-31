import { Button } from '../../../components/accessibility/Button';
import { Segmented } from '../../../components/accessibility/Controls';
import { FrogSays } from '../../../components/branding/Brand';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { TenFrame } from '../../../components/math/TenFrame';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { playChime } from '../../../components/speech/sfx';
import { ChoiceTask } from '../../learning/ChoiceTask';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { busFeedback, busHintAt, newTrip, tripLine, tripOptions, type BusLevel, type BusTrip } from '../busLogic';
import { useTown } from '../townProgress';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { BUS_FINDING } from '../../world/pieceFindings';
import './busStop.css';

interface BusState {
  level: BusLevel;
  trip: BusTrip;
  /** 看著數: riders moved on/off so far (0 … amount) */
  moved: number;
  selected: string | null;
  confirmed: string | null;
  done: boolean;
  /** the three options, fixed for this bus (their order is part of the question) */
  options: number[];
  /** 0 = no hint yet, 1–5 = 五級提示 */
  hint: number;
}
const fresh = (level: BusLevel): BusState => {
  const trip = newTrip();
  return { level, trip, moved: 0, selected: null, confirmed: null, done: false, options: tripOptions(trip), hint: 0 };
};

/**
 * The bus's 20 seats as two ten-frames. Riders who were already on are solid;
 * riders who just got on are hollow with a dot (the second group, not colour
 * alone). Before answering the labels never say the number (it is the
 * question); after answering they do.
 */
function Seats({ before, joined, tell }: { before: number; joined: number; tell: boolean }) {
  const frame = (from: number) => {
    const solid = Math.max(0, Math.min(10, before - from));
    const ring = Math.max(0, Math.min(10 - solid, before + joined - from - solid));
    return { solid, ring, total: solid + ring };
  };
  const front = frame(0);
  const back = frame(10);
  return (
    <div className="bus-seats">
      <TenFrame solid={front.solid} ring={front.ring} size={26} label={tell ? `前面坐了 ${front.total} 位` : '公車的座位（前面）'} />
      <TenFrame solid={back.solid} ring={back.ring} size={26} label={tell ? `後面坐了 ${back.total} 位` : '公車的座位（後面）'} />
    </div>
  );
}

/**
 * 公車站: riders get on (加入) or off (拿走) at a stop. 看著數: move the riders
 * one by one with buttons and count the seats; 先想再看: the windows are
 * closed, think first, then the windows open to check. Choose, then confirm.
 * Helping lights the bus stop up (participation only).
 */
export default function BusStop() {
  const { settings } = useSettings();
  const { helpOut } = useTown();
  const [saved, setS] = usePersistentState<BusState>('town:bus', () => fresh('watch'));
  const piece = usePieces('town', 'bus');
  const s: BusState = { ...saved, options: saved.options?.length ? saved.options : tripOptions(saved.trip), hint: saved.hint ?? 0 };
  const t = s.trip;
  const sign = t.change === 'on' ? 1 : -1;
  const riders = t.start + sign * s.moved;
  const watch = s.level === 'watch';
  const ready = !watch || s.moved === t.amount;
  const answer = String(t.start + sign * t.amount);
  const fb = s.confirmed !== null ? busFeedback(t, Number(s.confirmed)) : null;
  // 先想再看: the windows open after a right answer, or as the level-3 picture help
  const showSeats = watch || s.done || s.hint >= 3;
  const before = t.change === 'on' ? t.start : riders;
  const joined = t.change === 'on' ? riders - t.start : 0;

  if (piece.ended) return <PieceEnd piece={piece} finding={BUS_FINDING} />;
  return (
    <Stage label="公車站" className="town-scene town-bus">
      <Segmented<BusLevel>
        scanGroup="tools"
        legend="今天想怎麼幫忙？"
        value={s.level}
        // same bus, other way of looking: go back to 看著數 without a new question
        onChange={(level) => setS({ ...s, level, moved: 0, selected: null, confirmed: null, done: false })}
        options={[
          { value: 'watch', label: '看著數' },
          { value: 'think', label: '先想再看' },
        ]}
      />

      <div className="town-counter">
        <div className="town-customer" key={`${t.start}-${t.change}-${t.amount}`}>
          <FrogMascot size={76} mood={s.done ? 'happy' : 'listening'} className="town-customer__frog" />
          <div className="town-bubble">
            <Zh speak>{`公車來了！${tripLine(t)}`}</Zh>
          </div>
        </div>
      </div>

      <div className={`bus ${showSeats ? '' : 'bus--closed'}`}>
        {showSeats ? (
          <Seats before={s.done && t.change === 'on' ? t.start : s.done ? Number(answer) : before} joined={s.done && t.change === 'on' ? t.amount : joined} tell={s.done} />
        ) : (
          <div className="bus-windows">
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="bus-window" aria-hidden="true" />
            ))}
            <p className="bus-windows__text">
              <Zh speak>{'窗戶關起來了，先在心裡想一想。'}</Zh>
            </p>
          </div>
        )}
      </div>

      {watch && !s.done && (
        <>
          <p className="widget__status" aria-live="polite">
            <Zh speak>{`${t.change === 'on' ? '上來了' : '下去了'} ${s.moved} 位（要${t.change === 'on' ? '上來' : '下去'} ${t.amount} 位）`}</Zh>
          </p>
          <div className="nl-controls__row bus-moves">
            {t.change === 'on' ? (
              <>
                <Button label="請一位先下車" icon="minus" size="lg" disabled={s.moved === 0} onClick={() => setS({ ...s, moved: s.moved - 1, selected: null, confirmed: null })} />
                <Button label="上車一位" icon="plus" size="lg" variant="primary" disabled={s.moved >= t.amount} onClick={() => setS({ ...s, moved: s.moved + 1 })} />
              </>
            ) : (
              <>
                <Button label="下車一位" icon="minus" size="lg" variant="primary" disabled={s.moved >= t.amount} onClick={() => setS({ ...s, moved: s.moved + 1 })} />
                <Button label="請一位回到車上" icon="plus" size="lg" disabled={s.moved === 0} onClick={() => setS({ ...s, moved: s.moved - 1, selected: null, confirmed: null })} />
              </>
            )}
          </div>
        </>
      )}

      {ready && (
        <>
          <ChoiceTask
            spec={{
              legend: '現在車上有幾位？',
              options: s.options.map((n) => ({ value: String(n), label: String(n), numeric: true })),
              answer,
              correctFeedback: '',
              retryFeedback: '',
            }}
            selected={s.selected}
            confirmed={s.confirmed}
            locked={s.done}
            onSelect={(v) => setS({ ...s, selected: v })}
            onUndo={() => setS({ ...s, selected: null, confirmed: null })}
            onConfirm={() => {
              const next = { ...s, confirmed: s.selected };
              if (s.selected === answer) {
                if (!s.done) {
                  helpOut('bus');
                  playChime(settings.soundEffects);
                }
                setS({ ...next, done: true });
              } else setS(next);
            }}
          />
        </>
      )}

      {s.hint > 0 && !s.done && (
        <p className="town-hint" role="note">
          <Zh speak>{busHintAt(t, s.hint)}</Zh>
        </p>
      )}

      {fb && (
        <FrogSays mood={fb.right ? 'happy' : 'thinking'} size={56} live>
          {fb.text}
        </FrogSays>
      )}

      <div className="tool-actions">
        {s.done ? (
          <Button label={piece.last ? '完成這一小段' : '下一班公車'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(s.level)))} />
        ) : (
          <>
            <Button label="提示" icon="hint" disabled={s.hint >= 5} onClick={() => setS({ ...s, hint: s.hint + 1 })} />
            {s.hint >= 4 && watch && s.moved === 0 && (
              <Button label={t.change === 'on' ? '小青蛙請一位上車' : '小青蛙請一位下車'} icon="eye" variant="ghost" onClick={() => setS({ ...s, moved: 1 })} />
            )}
          </>
        )}
      </div>
      {/* skipping to a new one: its own row, away from the answer and 提示 */}
      {!s.done && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="換一班公車" icon="swap" onClick={() => setS(fresh(s.level))} />
        </div>
      )}
    </Stage>
  );
}
