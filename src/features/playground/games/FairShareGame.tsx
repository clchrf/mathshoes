import { Button } from '../../../components/accessibility/Button';
import { Segmented } from '../../../components/accessibility/Controls';
import { BallGroup } from '../../../components/math/BallGroup';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { FrogSays } from '../../../components/branding/Brand';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { playChime } from '../../../components/speech/sfx';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { FAIR_SHARE_FINDING } from '../../world/pieceFindings';
import { dealRound, describeShare, giveOne, isEqualShare, newCookieCount, remaining, shareFinished, takeBackOne, type ShareState } from './logic';

interface FairState extends ShareState {
  frogs: 2 | 3;
}
const fresh = (total: number, frogs: 2 | 3): FairState => ({ total, frogs, given: Array<number>(frogs).fill(0) });
const INITIAL = fresh(14, 3);
const FROG_NAMES = ['第一隻青蛙', '第二隻青蛙', '第三隻青蛙'];

/**
 * 公平分配: share cookies so every frog gets the same. Leftovers that can't
 * go round are fine — they are named, not hidden.
 */
export default function FairShareGame() {
  const { settings } = useSettings();
  const [raw, setS] = usePersistentState<FairState>('play:fairshare', INITIAL);
  const piece = usePieces('classic', 'fairshare');
  const s: FairState = raw.given.length === raw.frogs ? raw : fresh(raw.total, raw.frogs);
  const left = remaining(s);
  const finished = shareFinished(s);
  const fair = isEqualShare(s.given);

  const update = (next: ShareState) => {
    const n = { ...s, ...next };
    if (shareFinished(n) && !finished) playChime(settings.soundEffects);
    setS(n);
  };

  const message = finished
    ? describeShare(s)
    : s.given.every((g) => g === 0)
      ? `有 ${s.total} 片餅乾，要公平分給 ${s.frogs} 隻青蛙。`
      : fair
        ? `每隻青蛙都有 ${s.given[0]} 片，還剩 ${left} 片。`
        : `現在有的青蛙多、有的青蛙少，還剩 ${left} 片。`;

  if (piece.ended) return <PieceEnd piece={piece} finding={FAIR_SHARE_FINDING} />;
  return (
    <Stage label="公平分配" className="game game--share">
      <Segmented scanGroup="tools" legend="幾隻青蛙" options={[{ value: 2 as const, label: '2 隻' }, { value: 3 as const, label: '3 隻' }]} value={s.frogs} onChange={(frogs) => setS(fresh(s.total, frogs))} />

      <section className="share-pile" aria-label="還沒分的餅乾">
        <h2 className="pack-area__title">
          <Zh>{`還沒分的餅乾：${left} 片`}</Zh>
        </h2>
        <div className="tray share-pile__tray">
          {left === 0 ? (
            <span className="muted">
              <Zh>分完了</Zh>
            </span>
          ) : (
            <BallGroup count={left} kind="cookie" size={30} groupLabel={`${left} 片餅乾`} />
          )}
        </div>
      </section>

      <ul className="share-frogs list-plain">
        {s.given.map((g, i) => (
          <li key={i} className="share-frog">
            <FrogMascot size={56} mood={finished ? 'happy' : 'default'} className="is-decorative share-frog__art" />
            <span className="share-frog__name">
              <Zh>{FROG_NAMES[i]}</Zh>
            </span>
            <span className="share-frog__count" data-speak={g === 0 ? `${FROG_NAMES[i]}還沒有餅乾` : `${FROG_NAMES[i]}有 ${g} 片`} data-speak-kind="content">
              <span className="num">{g}</span> <Zh>片</Zh>
            </span>
            <div className="share-frog__plate">{g > 0 && <BallGroup count={g} kind="cookie" size={24} groupLabel={false} />}</div>
            <div className="share-frog__buttons">
              <Button label="拿回一片" icon="minus" iconOnly disabled={g < 1} onClick={() => update(takeBackOne(s, i))} speak={`從${FROG_NAMES[i]}拿回一片`} />
              <Button label="給一片" icon="plus" iconOnly disabled={left < 1} onClick={() => update(giveOne(s, i))} speak={`給${FROG_NAMES[i]}一片`} />
            </div>
          </li>
        ))}
      </ul>

      <FrogSays mood={finished ? 'happy' : 'thinking'} size={56} live>
        {message}
      </FrogSays>

      <div className="tool-actions">
        <Button label="每隻各給一片" icon="plus" variant="primary" size="lg" disabled={left < s.frogs} onClick={() => update(dealRound(s))} />
      </div>
      <div className="tool-actions">
        <Button label="全部收回" icon="undo" disabled={left === s.total} onClick={() => setS(fresh(s.total, s.frogs))} />
        {finished && (
          <Button label={piece.last ? '完成這一小段' : '新的一局'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(newCookieCount(), s.frogs)))} />
        )}
      </div>
      {!finished && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="新的一局" icon="replay" onClick={() => piece.next(false, () => setS(fresh(newCookieCount(), s.frogs)))} />
        </div>
      )}
    </Stage>
  );
}
