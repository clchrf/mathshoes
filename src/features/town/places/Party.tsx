import { Button } from '../../../components/accessibility/Button';
import { Segmented } from '../../../components/accessibility/Controls';
import { FrogSays } from '../../../components/branding/Brand';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { arriveClass, useArrivalFrom } from '../../../components/motion/useArrivals';
import { playChime } from '../../../components/speech/sfx';
import { ChoiceTask } from '../../learning/ChoiceTask';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import {
  afterRounds,
  balloonHelpUpTo,
  balloonHintAt,
  balloonOptions,
  balloonSentence,
  balloonTotal,
  canDeal,
  eachOptions,
  newBalloons,
  newShare,
  shareEach,
  shareHintAt,
  shareSentence,
  skipCount,
  type BalloonTask,
  type PartyLevel,
  type ShareTask,
} from '../partyLogic';
import { useTown } from '../townProgress';
import { Balloon, Candy } from '../art';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { PARTY_FINDING } from '../../world/pieceFindings';
import './party.css';

interface PartyState {
  level: PartyLevel;
  share: ShareTask;
  rounds: number;
  balloons: BalloonTask;
  selected: string | null;
  confirmed: string | null;
  done: boolean;
  hint: number;
  /** the three options, fixed for this party (their order is part of the question) */
  options?: number[];
}
const fresh = (level: PartyLevel): PartyState => {
  const share = newShare();
  const balloons = newBalloons();
  return { level, share, rounds: 0, balloons, selected: null, confirmed: null, done: false, hint: 0, options: level === 'share' ? eachOptions(share) : balloonOptions(balloons) };
};

/**
 * 生日派對: two ways to help, chosen by the child.
 * - 分糖果: deal the candies one round at a time (one to each friend) until a
 *   round cannot go all the way round; how many does each friend get?
 * - 發氣球: every friend holds 2 (or 5) balloons; count them by groups.
 * Choose, then confirm; helping makes the party livelier (participation only).
 */
export default function Party() {
  const { settings } = useSettings();
  const { helpOut } = useTown();
  const [saved, setS] = usePersistentState<PartyState>('town:party', () => fresh('share'));
  const piece = usePieces('town', 'party');
  // Saved state is merged over a fresh party, so options may belong to another
  // task: keep them only if they still hold this task's answer.
  const answer0 = saved.level === 'share' ? shareEach(saved.share) : balloonTotal(saved.balloons);
  const s: PartyState = saved.options?.includes(answer0)
    ? saved
    : { ...saved, options: saved.level === 'share' ? eachOptions(saved.share, () => 0.5) : balloonOptions(saved.balloons, () => 0.5) };
  const share = s.level === 'share';
  const t = s.share;
  const b = s.balloons;
  const { each, bag } = afterRounds(t, s.rounds);
  // 發一圈: the new candy on every plate arrives (.m-arrive), as in 裝一裝分一分
  const newCandy = useArrivalFrom(each);
  const dealing = share && canDeal(t, s.rounds);
  const answer = share ? String(shareEach(t)) : String(balloonTotal(b));
  const options = s.options ?? [];

  const confirm = () => {
    const next = { ...s, confirmed: s.selected };
    if (s.selected === answer) {
      if (!s.done) {
        helpOut('party');
        playChime(settings.soundEffects);
      }
      setS({ ...next, done: true });
    } else setS(next);
  };

  if (piece.ended) return <PieceEnd piece={piece} finding={PARTY_FINDING[s.level]} />;
  return (
    <Stage label="生日派對" className="town-scene town-party">
      <Segmented<PartyLevel>
        scanGroup="tools"
        legend="今天想怎麼幫忙？"
        value={s.level}
        onChange={(level) => setS(fresh(level))}
        options={[
          { value: 'share', label: '分糖果' },
          { value: 'balloons', label: '發氣球' },
        ]}
      />

      <div className="town-counter">
        <div className="town-customer" key={share ? `${t.friends}-${t.candies}` : `${b.friends}-${b.per}`}>
          <FrogMascot size={76} mood={s.done ? 'happy' : 'listening'} className="town-customer__frog" />
          <div className="town-bubble">
            <Zh speak>
              {share
                ? `袋子裡有 ${t.candies} 顆糖果，要平均分給 ${t.friends} 個朋友。`
                : `${b.friends} 個朋友，每個人拿 ${b.per} 個氣球。`}
            </Zh>
          </div>
        </div>
      </div>

      {share ? (
        <>
          <div className="party-bag" data-speak={`袋子裡還有 ${bag} 顆`} data-speak-kind="content">
            <span className="coin-tray__title">
              <Zh>{`袋子裡還有 ${bag} 顆`}</Zh>
            </span>
            <div className="party-bag__items" aria-hidden="true">
              {Array.from({ length: bag }, (_, i) => (
                <Candy key={i} />
              ))}
            </div>
          </div>
          <ul className="party-friends list-plain" aria-label="朋友的盤子">
            {Array.from({ length: t.friends }, (_, f) => (
              <li key={f} className="party-friend">
                <FrogMascot size={44} mood={s.done ? 'happy' : 'default'} />
                <div className="party-plate" aria-label={s.done ? `第 ${f + 1} 個朋友的盤子：有 ${each} 顆` : `第 ${f + 1} 個朋友的盤子`} role="img">
                  {Array.from({ length: each }, (_, i) => (
                    <Candy key={i} className={arriveClass(i, newCandy)} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {!s.done && (
            <div className="tool-actions">
              <Button label="收回一圈" icon="minus" disabled={s.rounds === 0} onClick={() => setS({ ...s, rounds: s.rounds - 1, selected: null, confirmed: null })} />
              <Button label="發一圈（每人一顆）" icon="plus" variant="primary" size="lg" disabled={!dealing} onClick={() => setS({ ...s, rounds: s.rounds + 1 })} />
            </div>
          )}
          {!dealing && !s.done && (
            <p className="widget__status">
              <Zh speak>{'袋子裡的糖果不夠再發一圈了。'}</Zh>
            </p>
          )}
        </>
      ) : (
        <ul className="party-friends list-plain" aria-label="拿著氣球的朋友">
          {Array.from({ length: b.friends }, (_, f) => (
            <li key={f} className="party-friend" aria-label={`第 ${f + 1} 個朋友，拿 ${b.per} 個氣球`}>
              <div className="party-balloons" aria-hidden="true">
                {Array.from({ length: b.per }, (_, i) => (
                  <Balloon key={i} />
                ))}
              </div>
              <FrogMascot size={44} mood={s.done ? 'happy' : 'default'} />
              {/* level-3/4 help counts along (never to the last friend: that number is the child's) */}
              {(s.done || f < balloonHelpUpTo(b, s.hint)) && (
                <span className="party-count num" data-speak={String((f + 1) * b.per)} data-speak-kind="content">
                  {skipCount(b.per, f + 1)[f]}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {(!share || !dealing) && (
        <ChoiceTask
          spec={{
            legend: share ? '每個朋友分到幾顆？' : '一共有幾個氣球？',
            options: options.map((n) => ({ value: String(n), label: String(n), numeric: true })),
            answer,
            correctFeedback: '',
            retryFeedback: '',
          }}
          selected={s.selected}
          confirmed={s.confirmed}
          locked={s.done}
          onSelect={(v) => setS({ ...s, selected: v })}
          onUndo={() => setS({ ...s, selected: null, confirmed: null })}
          onConfirm={confirm}
        />
      )}

      {s.hint > 0 && !s.done && (
        <p className="town-hint" role="note">
          <Zh speak>{share ? shareHintAt(t, s.hint, s.rounds) : balloonHintAt(b, s.hint)}</Zh>
        </p>
      )}

      {s.confirmed !== null && (
        <FrogSays mood={s.confirmed === answer ? 'happy' : 'thinking'} size={56} live>
          {s.confirmed === answer
            ? share
              ? shareSentence(t)
              : balloonSentence(b)
            : share
              ? '再看一次：數一數其中一個朋友的盤子。'
              : `再數一次：${b.per === 2 ? '兩個兩個' : '五個五個'}數，數到最後一個朋友。`}
        </FrogSays>
      )}

      <div className="tool-actions">
        {s.done ? (
          <Button label={piece.last ? '完成這一小段' : '下一個派對'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(s.level)))} />
        ) : (
          <>
            <Button label="提示" icon="hint" disabled={s.hint >= 5} onClick={() => setS({ ...s, hint: s.hint + 1 })} />
            {s.hint >= 4 && share && s.rounds === 0 && <Button label="小青蛙發一圈" icon="eye" variant="ghost" onClick={() => setS({ ...s, rounds: 1 })} />}
          </>
        )}
      </div>
      {/* skipping to a new one: its own row, away from the answer and 提示 */}
      {!s.done && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="換一個派對" icon="swap" onClick={() => setS(fresh(s.level))} />
        </div>
      )}
    </Stage>
  );
}
