import { Button } from '../../../components/accessibility/Button';
import { Switch } from '../../../components/accessibility/Controls';
import { Icon } from '../../../components/accessibility/Icon';
import { TenFrame } from '../../../components/math/TenFrame';
import { BallGroup } from '../../../components/math/BallGroup';
import { Equation } from '../../../components/math/Equation';
import { FrogSays } from '../../../components/branding/Brand';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { playChime } from '../../../components/speech/sfx';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { MAKE_TEN_FINDING } from '../../world/pieceFindings';
import { makesTen, pairExpression, tenPairs, TEN_CARDS } from './logic';

interface PairState {
  /** selected card indexes (at most two) */
  selected: number[];
  /** found pairs of card indexes */
  found: Array<[number, number]>;
  /** last checked pair that was not ten, to name its sum */
  miss: [number, number] | null;
  frameHelp: boolean;
}
const INITIAL: PairState = { selected: [], found: [], miss: null, frameHelp: false };
const PAIR_COUNT = tenPairs().length;

/**
 * 數字拼圖（湊十配對）: choose two cards that make ten (select → 確定).
 * Cards stay in fixed order, small → large, left → right.
 * One board (five pairs) is already a short piece of its own, so in short
 * pieces (一小段) every finished board ends with the piece end.
 */
export default function MakeTenGame() {
  const { settings } = useSettings();
  const [s, setS] = usePersistentState<PairState>('play:maketen', INITIAL);
  const piece = usePieces('classic', 'maketen', 1);
  const used = new Set(s.found.flat());
  const sel = s.selected.map((i) => TEN_CARDS[i]);
  const allFound = s.found.length === PAIR_COUNT;
  const extra = sel.length === 2 ? Math.max(0, sel[0] + sel[1] - 10) : 0;

  const toggle = (i: number) => {
    if (used.has(i)) return;
    if (s.selected.includes(i)) setS({ ...s, selected: s.selected.filter((x) => x !== i), miss: null });
    else if (s.selected.length < 2) setS({ ...s, selected: [...s.selected, i], miss: null });
  };

  const confirm = () => {
    if (s.selected.length !== 2) return;
    const [a, b] = s.selected;
    if (makesTen(TEN_CARDS[a], TEN_CARDS[b])) {
      playChime(settings.soundEffects);
      setS({ ...s, found: [...s.found, [Math.min(a, b), Math.max(a, b)]], selected: [], miss: null });
    } else {
      setS({ ...s, selected: [], miss: [a, b] });
    }
  };

  const last = s.found[s.found.length - 1];
  const message = allFound
    ? '全部配好了！每一對合起來都是 10。'
    : s.miss
      ? `${pairExpression(TEN_CARDS[s.miss[0]], TEN_CARDS[s.miss[1]])}，不是 10，再找找看。`
      : s.selected.length === 2
        ? '選好兩張了，按「確定」看看。'
        : last && s.selected.length === 0
          ? `${pairExpression(TEN_CARDS[last[0]], TEN_CARDS[last[1]])}，剛好 10！`
          : '選兩張合起來是 10 的數字卡。';

  if (piece.ended) return <PieceEnd piece={piece} finding={MAKE_TEN_FINDING} />;
  return (
    <Stage label="數字拼圖" className="game game--pairs">
      <div className="num-cards" role="group" aria-label="數字卡">
        {TEN_CARDS.map((n, i) => {
          const isUsed = used.has(i);
          const isSel = s.selected.includes(i);
          return (
            <button
              key={i}
              type="button"
              className={`num-card ${isSel ? 'is-selected' : ''} ${isUsed ? 'is-used' : ''}`}
              aria-pressed={isSel}
              disabled={isUsed}
              aria-label={`${n}${isUsed ? '，已配對' : isSel ? '，已選' : ''}`}
              data-speak={`${n}`}
              data-speak-kind="content"
              onClick={() => toggle(i)}
            >
              <span className="num-card__n num">{n}</span>
              {isSel && (
                <span className="num-card__mark">
                  <Icon name="check" size={16} />
                  <Zh noZhuyin>已選</Zh>
                </span>
              )}
              {isUsed && (
                <span className="num-card__mark">
                  <Zh noZhuyin>配好了</Zh>
                </span>
              )}
            </button>
          );
        })}
      </div>

      <FrogSays mood={allFound || (last && !s.miss && s.selected.length === 0) ? 'happy' : 'default'} size={56} live>
        {message}
      </FrogSays>

      {s.frameHelp && sel.length > 0 && (
        <div className="tool-canvas frame-help">
          <TenFrame solid={sel[0]} ring={Math.min(sel[1] ?? 0, 10 - sel[0])} label={sel.length === 2 ? `${sel[0]} 和 ${sel[1]} 放進十格板` : `${sel[0]} 放進十格板`} />
          {extra > 0 && (
            <div className="frame-help__extra">
              <BallGroup count={extra} ringCount={extra} size={30} groupLabel={`放不下的 ${extra} 顆`} />
              <Zh>{`十格板滿了，還多 ${extra} 顆`}</Zh>
            </div>
          )}
        </div>
      )}

      <div className="tool-actions">
        <Button label="重新選" icon="reselect" disabled={s.selected.length === 0} onClick={() => setS({ ...s, selected: [], miss: null })} />
        <Button label="確定" icon="check" variant="primary" size="lg" disabled={s.selected.length !== 2} onClick={confirm} />
      </div>

      <Switch label="用十格板幫忙" checked={s.frameHelp} onChange={(frameHelp) => setS({ ...s, frameHelp })} />

      <section className="found-pairs" aria-label="找到的配對">
        <h2 className="pack-area__title">
          <Zh>{`找到的配對：${s.found.length} 對`}</Zh>
        </h2>
        {s.found.length > 0 && (
          <ul className="list-plain found-pairs__list">
            {s.found.map(([a, b], k) => (
              <li key={k} className="math-card found-pairs__item">
                <Equation text={pairExpression(TEN_CARDS[a], TEN_CARDS[b])} size="md" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="tool-actions">
        {allFound && piece.last ? (
          <Button label="完成這一小段" iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS({ ...INITIAL, frameHelp: s.frameHelp }))} />
        ) : (
          <Button label="再玩一次" icon="replay" onClick={() => piece.next(allFound, () => setS({ ...INITIAL, frameHelp: s.frameHelp }))} />
        )}
      </div>
    </Stage>
  );
}
