import { Button } from '../../../components/accessibility/Button';
import { Segmented, Stepper } from '../../../components/accessibility/Controls';
import { FrogSays } from '../../../components/branding/Brand';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { arriveClass, useArrivalFrom } from '../../../components/motion/useArrivals';
import { playChime } from '../../../components/speech/sfx';
import { ChoiceTask } from '../../learning/ChoiceTask';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { GOODS, basketWords, cheaperSide, compareHintAt, compareReason, compareRetryHint, eggFeedback, eggHintAt, newEggOrder, newPricePair, type MarketLevel, type PricePair, type Side } from '../marketLogic';
import { useTown } from '../townProgress';
import { EggBox, LooseEgg } from '../art';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { MARKET_FINDING } from '../../world/pieceFindings';

interface MarketState {
  level: MarketLevel;
  // eggs
  want: number;
  boxes: number;
  loose: number;
  /** what the child handed over with 交給客人 (eggs), or null */
  given: { boxes: number; loose: number } | null;
  // compare
  pair: PricePair;
  selected: Side | null;
  confirmed: Side | null;
  done: boolean;
  /** 0 = no hint yet, 1–5 = 五級提示 */
  hint: number;
  /** level-4 demo used (one box put in by the frog) */
  demoUsed: boolean;
}

/** 十位｜個位 picture help (hint level 3). */
function PlaceValue({ n, label }: { n: number; label: string }) {
  return (
    <table className="market-pv" aria-label={`${label}：十位 ${Math.floor(n / 10)}，個位 ${n % 10}`}>
      <thead>
        <tr>
          <th scope="col">
            <Zh>十位</Zh>
          </th>
          <th scope="col">
            <Zh>個位</Zh>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr className="num">
          <td>{Math.floor(n / 10)}</td>
          <td>{n % 10}</td>
        </tr>
      </tbody>
    </table>
  );
}

const fresh = (level: MarketLevel): MarketState => ({
  level,
  want: newEggOrder(),
  boxes: 0,
  loose: 0,
  given: null,
  pair: newPricePair(),
  selected: null,
  confirmed: null,
  done: false,
  hint: 0,
  demoUsed: false,
});

/**
 * 超市: two ways to help, chosen by the child.
 * - 拿雞蛋: a customer asks for 23 eggs; eggs come in boxes of 10 (a ten-frame
 *   in a box) and loose. Boxes and loose eggs ARE tens and ones.
 * - 比價錢: which of two price tags is cheaper? Look at the tens first.
 * Choose, then confirm (交給客人／確定); helping lights the shop up
 * (participation only). In short pieces (一小段): a clear end after a few customers.
 */
export default function Supermarket() {
  const { settings } = useSettings();
  const { helpOut } = useTown();
  const [s, setS] = usePersistentState<MarketState>('town:market', () => fresh('eggs'));
  // a box or an egg the child puts in arrives (.m-arrive)
  const newBoxes = useArrivalFrom(s.boxes);
  const newLoose = useArrivalFrom(s.loose);
  const piece = usePieces('town', 'market');

  const finish = (next: MarketState) => {
    if (!s.done) {
      helpOut('market');
      playChime(settings.soundEffects);
    }
    setS({ ...next, done: true });
  };

  const feedback = s.level === 'eggs' && s.given ? eggFeedback(s.want, s.given.boxes, s.given.loose) : null;
  const giveEggs = () => {
    const next = { ...s, given: { boxes: s.boxes, loose: s.loose } };
    if (eggFeedback(s.want, s.boxes, s.loose).status === 'exact') finish(next);
    else setS(next);
  };

  const answer = cheaperSide(s.pair);
  const goodsName = (i: number) => GOODS[i].name;

  if (piece.ended) return <PieceEnd piece={piece} finding={MARKET_FINDING[s.level]} />;
  return (
    <Stage label="超市" className="town-scene town-market">
      <Segmented<MarketLevel>
        scanGroup="tools"
        legend="今天想怎麼幫忙？"
        value={s.level}
        onChange={(level) => setS(fresh(level))}
        options={[
          { value: 'eggs', label: '拿雞蛋' },
          { value: 'compare', label: '比價錢' },
        ]}
      />

      {s.level === 'eggs' ? (
        <>
          <div className="town-counter">
            <div className="town-customer" key={s.want}>
              <FrogMascot size={76} mood={s.done ? 'happy' : 'listening'} className="town-customer__frog" />
              <div className="town-bubble">
                <Zh speak>{`我要買 ${s.want} 顆雞蛋。`}</Zh>
              </div>
            </div>
            <p className="market-note">
              <Zh>{'一盒雞蛋有 10 顆，也可以一顆一顆拿。'}</Zh>
            </p>
          </div>

          <div className="market-basket" role="img" aria-label={`籃子：${basketWords(s.boxes, s.loose)}`} data-speak={`籃子：${basketWords(s.boxes, s.loose)}`} data-speak-kind="content">
            <div className="market-basket__side">
              <span className="coin-tray__title">
                <Zh>一盒一盒</Zh>
              </span>
              <div className="market-basket__items">
                {Array.from({ length: s.boxes }, (_, i) => (
                  <EggBox key={i} className={arriveClass(i, newBoxes)} />
                ))}
              </div>
            </div>
            <div className="market-basket__side">
              <span className="coin-tray__title">
                <Zh>一顆一顆</Zh>
              </span>
              <div className="market-basket__items market-basket__items--loose">
                {Array.from({ length: s.loose }, (_, i) => (
                  <LooseEgg key={i} className={arriveClass(i, newLoose)} />
                ))}
              </div>
            </div>
          </div>

          {feedback ? (
            <FrogSays mood={feedback.status === 'exact' ? 'happy' : 'thinking'} size={56} live>
              {feedback.text}
            </FrogSays>
          ) : (
            <p className="widget__status">
              <Zh>{basketWords(s.boxes, s.loose)}</Zh>
            </p>
          )}

          {s.hint > 0 && !s.done && (
            <div className="town-hint" role="note">
              <Zh speak>{eggHintAt(s.want, s.hint)}</Zh>
              {s.hint >= 3 && <PlaceValue n={s.want} label={`${s.want}`} />}
            </div>
          )}

          {!s.done && (
            <div className="tool-controls tool-controls--pair">
              <Stepper label="盒子（一盒 10 顆）" value={s.boxes} min={0} max={5} onChange={(boxes) => setS({ ...s, boxes, given: null })} decreaseLabel="拿回一盒" increaseLabel="放一盒" size="lg" />
              <Stepper label="單顆雞蛋" value={s.loose} min={0} max={19} onChange={(loose) => setS({ ...s, loose, given: null })} decreaseLabel="拿回一顆" increaseLabel="放一顆" size="lg" />
            </div>
          )}
          <div className="tool-actions">
            {s.done ? (
              <Button label={piece.last ? '完成這一小段' : '下一位客人'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(s.level)))} />
            ) : (
              <>
                <Button label="提示" icon="hint" disabled={s.hint >= 5} onClick={() => setS({ ...s, hint: s.hint + 1 })} />
                {s.hint >= 4 && !s.demoUsed && s.boxes < Math.floor(s.want / 10) && (
                  <Button label="小青蛙放一盒" icon="eye" variant="ghost" onClick={() => setS({ ...s, boxes: s.boxes + 1, given: null, demoUsed: true })} />
                )}
                <Button label="全部拿回來" icon="undo" disabled={s.boxes === 0 && s.loose === 0} onClick={() => setS({ ...s, boxes: 0, loose: 0, given: null })} />
                <Button label="交給客人" receive icon="check" variant="primary" size="lg" disabled={(s.boxes === 0 && s.loose === 0) || s.given !== null} onClick={giveEggs} />
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="widget__status">
            <Zh speak>{'哪一邊比較便宜？'}</Zh>
          </p>
          <div className="market-tags">
            {(['left', 'right'] as const).map((side) => {
              const g = s.pair[side];
              return (
                <div key={side} className="market-tag" data-speak={`${side === 'left' ? '左邊' : '右邊'}：${goodsName(g.goods)}，${g.price} 元`} data-speak-kind="content">
                  <span className="market-tag__side">
                    <Zh>{side === 'left' ? '左邊' : '右邊'}</Zh>
                  </span>
                  <span className="market-tag__name">
                    <Zh>{goodsName(g.goods)}</Zh>
                  </span>
                  <span className="market-tag__price">
                    <span className="num">{g.price}</span> <Zh>元</Zh>
                  </span>
                </div>
              );
            })}
          </div>
          <ChoiceTask
            spec={{
              legend: '哪一邊比較便宜？',
              options: [
                { value: 'left', label: '左邊' },
                { value: 'same', label: '一樣貴' },
                { value: 'right', label: '右邊' },
              ],
              answer,
              correctFeedback: '',
              retryFeedback: '',
            }}
            selected={s.selected}
            confirmed={s.confirmed}
            locked={s.done}
            onSelect={(v) => setS({ ...s, selected: v as Side })}
            onUndo={() => setS({ ...s, selected: null, confirmed: null })}
            onConfirm={() => {
              const next = { ...s, confirmed: s.selected };
              if (s.selected === answer) finish(next);
              else setS(next);
            }}
          />
          {s.hint > 0 && !s.done && (
            <div className="town-hint" role="note">
              <Zh speak>{compareHintAt(s.pair, s.hint)}</Zh>
              {s.hint >= 3 && (
                <div className="market-pv-pair">
                  <PlaceValue n={s.pair.left.price} label="左邊" />
                  <PlaceValue n={s.pair.right.price} label="右邊" />
                </div>
              )}
            </div>
          )}
          {s.confirmed !== null && (
            <FrogSays mood={s.confirmed === answer ? 'happy' : 'thinking'} size={56} live>
              {s.confirmed === answer ? compareReason(s.pair) : compareRetryHint(s.pair)}
            </FrogSays>
          )}
          <div className="tool-actions">
            {s.done ? (
              <Button label={piece.last ? '完成這一小段' : '下一位客人'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(s.level)))} />
            ) : (
              <>
                <Button label="提示" icon="hint" disabled={s.hint >= 5} onClick={() => setS({ ...s, hint: s.hint + 1 })} />
                <Button label="換兩樣東西" icon="swap" onClick={() => setS(fresh(s.level))} />
              </>
            )}
          </div>
        </>
      )}
    </Stage>
  );
}
