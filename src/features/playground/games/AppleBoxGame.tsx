import { Button } from '../../../components/accessibility/Button';
import { Stepper } from '../../../components/accessibility/Controls';
import { BallGroup } from '../../../components/math/BallGroup';
import { TenBox } from '../../../components/math/BaseTen';
import { Equation } from '../../../components/math/Equation';
import { FrogSays } from '../../../components/branding/Brand';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { arriveClass, useArrivalFrom } from '../../../components/motion/useArrivals';
import { playChime } from '../../../components/speech/sfx';
import { packTens } from '../../../engine/math/operations';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { APPLE_BOX_FINDING } from '../../world/pieceFindings';
import { appleHintAt, checkPacking, describeTensOnes, newAppleCount, packOneBox, packingDone, unpackOneBox } from './logic';

interface AppleState {
  total: number;
  boxes: number;
  loose: number;
  ansBoxes: number;
  ansLoose: number;
  result: 'right' | 'again' | null;
  /** 0 = no hint yet, 1–5 = 五級提示 (after packing) */
  hint?: number;
}
const fresh = (total: number): AppleState => ({ total, boxes: 0, loose: total, ansBoxes: 0, ansLoose: 0, result: null, hint: 0 });
const INITIAL = fresh(34);

/**
 * 蘋果裝箱: pack loose apples ten at a time, then say how many boxes and
 * loose apples there are — "34 是 3 個十和 4 個一".
 */
export default function AppleBoxGame() {
  const { settings } = useSettings();
  const [s, setS] = usePersistentState<AppleState>('play:applebox', INITIAL);
  // 裝一箱: the new box arrives (.m-arrive)
  const newBoxes = useArrivalFrom(s.boxes);
  const piece = usePieces('classic', 'applebox');
  const done = packingDone(s);
  const size = settings.largeButtons ? 30 : 26;

  const confirm = () => {
    const ok = checkPacking(s.total, s.ansBoxes, s.ansLoose);
    if (ok) playChime(settings.soundEffects);
    setS({ ...s, result: ok ? 'right' : 'again' });
  };

  const p = packTens(s.total);
  const hint = s.hint ?? 0;
  const right = s.result === 'right';
  // "幾箱" is part of the question once packing is done: the heading and the picture
  // name say the number only while packing (it is the child's own action) or after answering
  const tellBoxes = !done || right;
  if (piece.ended) return <PieceEnd piece={piece} finding={APPLE_BOX_FINDING} />;
  return (
    <Stage label="蘋果裝箱" className="game game--apples">
      <p className="game-goal" data-speak={`一共有 ${s.total} 顆蘋果，一箱裝 10 顆`} data-speak-kind="content">
        <Zh>{`一共有 ${s.total} 顆蘋果，一箱裝 10 顆。`}</Zh>
      </p>
      <div className="pack-area">
        <section className="pack-area__side" aria-label="裝好的箱子">
          <h2 className="pack-area__title">
            <Zh>{tellBoxes ? `箱子：${s.boxes} 箱` : '裝好的箱子'}</Zh>
          </h2>
          <div className="pack-boxes" role="img" aria-label={tellBoxes ? `${s.boxes} 箱蘋果` : '裝好的箱子'}>
            {s.boxes === 0 ? (
              <span className="muted">
                <Zh>還沒有裝箱</Zh>
              </span>
            ) : (
              Array.from({ length: s.boxes }, (_, i) => (
                <span key={i} className={['pack-box', arriveClass(i, newBoxes)].filter(Boolean).join(' ')}>
                  <TenBox size={56} />
                  {/* level-3 help counts along by tens — never under the last box: that number is the child's */}
                  {done && !right && hint >= 3 && i < s.boxes - 1 && <span className="pack-box__ten num">{(i + 1) * 10}</span>}
                </span>
              ))
            )}
          </div>
        </section>
        <section className="pack-area__side" aria-label="還沒裝箱的蘋果">
          <h2 className="pack-area__title">
            <Zh>沒裝箱的蘋果</Zh>
          </h2>
          <div className="tray pack-loose">
            {s.loose === 0 ? (
              <span className="muted">
                <Zh>一顆也沒有</Zh>
              </span>
            ) : (
              <BallGroup count={s.loose} kind="apple" size={size} groupLabel={done && !right ? false : undefined} />
            )}
          </div>
        </section>
      </div>
      <div className="move-buttons">
        <div className="move-buttons__back">
          <Button label="拆開一箱" icon="unbox" disabled={s.boxes < 1} onClick={() => setS({ ...s, ...unpackOneBox(s), result: null })} />
        </div>
        <div className="move-buttons__forward">
          <Button label="裝一箱（10 顆）" icon="box" variant="primary" size="lg" disabled={done} onClick={() => setS({ ...s, ...packOneBox(s), result: null })} />
        </div>
      </div>

      {done && (
        <section className="game-answer" aria-label="回答">
          <FrogSays mood={s.result === 'right' ? 'happy' : 'thinking'} size={56} live>
            {s.result === 'right'
              ? `${describeTensOnes(s.total)}！`
              : s.result === 'again'
                ? '再數一數箱子和沒裝箱的蘋果，然後再確定一次。'
                : '裝不滿一箱了！一共有幾箱？還有幾顆沒裝箱？'}
          </FrogSays>
          {s.result === 'right' ? (
            <div className="math-card">
              <Equation text={`${s.total}＝${p.tens * 10}＋${p.ones}`} size="xl" />
            </div>
          ) : (
            <>
              <div className="tool-controls tool-controls--pair">
                <Stepper label="幾箱" value={s.ansBoxes} min={0} max={9} onChange={(ansBoxes) => setS({ ...s, ansBoxes, result: null })} decreaseLabel="少一箱" increaseLabel="多一箱" />
                <Stepper label="幾顆沒裝箱" value={s.ansLoose} min={0} max={9} onChange={(ansLoose) => setS({ ...s, ansLoose, result: null })} decreaseLabel="少一顆" increaseLabel="多一顆" />
              </div>
              {hint > 0 && (
                <p className="game-hint" role="note" aria-live="polite">
                  <Zh speak>{appleHintAt(s.total, hint)}</Zh>
                </p>
              )}
              <div className="tool-actions">
                <Button label="重新選" icon="reselect" onClick={() => setS({ ...s, ansBoxes: 0, ansLoose: 0, result: null })} />
                <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirm} />
              </div>
              <div className="tool-actions">
                <Button
                  label="提示"
                  icon="hint"
                  disabled={hint >= 5}
                  onClick={() => {
                    // the first press starts at the level chosen in 設定 (我想看圖像提示 → 3)
                    const next = hint === 0 ? Math.max(1, settings.hintStart) : hint + 1;
                    // level 4 fills in 幾箱 only when 幾顆 is still left for the child
                    const demo = next >= 4 && hint < 4 && p.ones > 0 ? { ansBoxes: p.tens, result: null } : {};
                    setS({ ...s, hint: next, ...demo });
                  }}
                />
              </div>
            </>
          )}
        </section>
      )}
      {/* after a right answer: the way on; before: a skip in its own row, far from 裝一箱 */}
      {right ? (
        <div className="tool-actions">
          <Button label={piece.last ? '完成這一小段' : '新的一局'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(newAppleCount())))} />
        </div>
      ) : (
        <div className="skip-row" data-scan-group="tools">
          <Button label="新的一局" icon="replay" onClick={() => piece.next(false, () => setS(fresh(newAppleCount())))} />
        </div>
      )}
    </Stage>
  );
}
