import { Button } from '../../../components/accessibility/Button';
import { Stepper } from '../../../components/accessibility/Controls';
import { BallGroup } from '../../../components/math/BallGroup';
import { TenBox } from '../../../components/math/BaseTen';
import { Equation } from '../../../components/math/Equation';
import { FrogSays } from '../../../components/branding/Brand';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { playChime } from '../../../components/speech/sfx';
import { packTens } from '../../../engine/math/operations';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { checkPacking, describeTensOnes, newAppleCount, packOneBox, packingDone, unpackOneBox } from './logic';

interface AppleState {
  total: number;
  boxes: number;
  loose: number;
  ansBoxes: number;
  ansLoose: number;
  result: 'right' | 'again' | null;
}
const fresh = (total: number): AppleState => ({ total, boxes: 0, loose: total, ansBoxes: 0, ansLoose: 0, result: null });
const INITIAL = fresh(34);

/**
 * 蘋果裝箱: pack loose apples ten at a time, then say how many boxes and
 * loose apples there are — "34 是 3 個十和 4 個一".
 */
export default function AppleBoxGame() {
  const { settings } = useSettings();
  const [s, setS] = usePersistentState<AppleState>('play:applebox', INITIAL);
  const done = packingDone(s);
  const size = settings.largeButtons ? 30 : 26;

  const confirm = () => {
    const ok = checkPacking(s.total, s.ansBoxes, s.ansLoose);
    if (ok) playChime(settings.soundEffects);
    setS({ ...s, result: ok ? 'right' : 'again' });
  };

  const p = packTens(s.total);
  return (
    <Stage label="蘋果裝箱" className="game game--apples">
      <p className="game-goal" data-speak={`一共有 ${s.total} 顆蘋果，一箱裝 10 顆`} data-speak-kind="content">
        <Zh>{`一共有 ${s.total} 顆蘋果，一箱裝 10 顆。`}</Zh>
      </p>
      <div className="pack-area">
        <section className="pack-area__side" aria-label="裝好的箱子">
          <h2 className="pack-area__title">
            <Zh>{`箱子：${s.boxes} 箱`}</Zh>
          </h2>
          <div className="pack-boxes" role="img" aria-label={`${s.boxes} 箱蘋果`}>
            {s.boxes === 0 ? (
              <span className="muted">
                <Zh>還沒有裝箱</Zh>
              </span>
            ) : (
              Array.from({ length: s.boxes }, (_, i) => <TenBox key={i} size={56} />)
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
              <BallGroup count={s.loose} kind="apple" size={size} groupLabel={done ? undefined : false} />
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
              <div className="tool-actions">
                <Button label="重新選" icon="reselect" onClick={() => setS({ ...s, ansBoxes: 0, ansLoose: 0, result: null })} />
                <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirm} />
              </div>
            </>
          )}
        </section>
      )}
      <div className="tool-actions">
        <Button label="新的一局" icon="replay" onClick={() => setS(fresh(newAppleCount()))} />
      </div>
    </Stage>
  );
}
