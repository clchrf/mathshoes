import { Button } from '../../../components/accessibility/Button';
import { Segmented, Stepper } from '../../../components/accessibility/Controls';
import { FrogSays } from '../../../components/branding/Brand';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { arriveClass, useArrivalFrom } from '../../../components/motion/useArrivals';
import { playChime } from '../../../components/speech/sfx';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { Coin } from '../../playground/games/ShopGame';
import { describePayment } from '../../playground/games/logic';
import { MENU, breakfastHint, breakfastMessage, customerLine, newOrder, type BreakfastLevel, type Order } from '../townLogic';
import { useTown } from '../townProgress';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { BREAKFAST_FINDING } from '../../world/pieceFindings';
import '../../playground/playground.css';

interface ShopState {
  level: BreakfastLevel;
  order: Order;
  tens: number;
  ones: number;
  served: boolean;
  hint: boolean;
}
const fresh = (level: BreakfastLevel): ShopState => ({ level, order: newOrder(level), tens: 0, ones: 0, served: false, hint: false });

/**
 * 早餐店: the child is the clerk. Three ways to help, chosen by the child:
 * take payment for one item, for two items (adding), or give change
 * (counting up from the price). Every customer served lights up the shop.
 * In short pieces (一小段): after a few customers, a clear end (usePieces).
 */
export default function BreakfastShop() {
  const { settings } = useSettings();
  const { helpOut } = useTown();
  const [s, setS] = usePersistentState<ShopState>('town:breakfast', () => fresh('one'));
  // a coin the child puts down arrives (.m-arrive), as in 小小商店
  const newTens = useArrivalFrom(s.tens);
  const newOnes = useArrivalFrom(s.ones);
  const piece = usePieces('town', 'breakfast');
  const { text, status } = breakfastMessage(s.order, s.tens, s.ones);
  const isChange = s.order.level === 'change';

  const change = (patch: Partial<ShopState>) => {
    const next = { ...s, ...patch };
    const nextStatus = breakfastMessage(next.order, next.tens, next.ones).status;
    if (nextStatus === 'exact' && !s.served) {
      next.served = true;
      helpOut('breakfast');
      playChime(settings.soundEffects);
    }
    setS(next);
  };

  if (piece.ended) return <PieceEnd piece={piece} finding={BREAKFAST_FINDING[s.level]} />;
  return (
    <Stage label="早餐店" className="town-scene town-breakfast">
      <Segmented<BreakfastLevel>
        scanGroup="tools"
        legend="今天想怎麼幫忙？"
        value={s.level}
        onChange={(level) => setS(fresh(level))}
        options={[
          { value: 'one', label: '點一樣' },
          { value: 'two', label: '點兩樣' },
          { value: 'change', label: '幫忙找錢' },
        ]}
      />

      <div className="town-counter">
        <div key={`${s.order.items.join('-')}-${s.order.paidWith ?? 0}`} className="town-customer">
          <FrogMascot size={76} mood={s.served ? 'happy' : 'listening'} className="town-customer__frog" />
          <div className="town-bubble">
            <Zh speak>{customerLine(s.order)}</Zh>
          </div>
        </div>
        <ul className="town-receipt list-plain" aria-label="點的東西">
          {s.order.items.map((i) => (
            <li key={i} data-speak={`${MENU[i].name}，${MENU[i].price} 元`} data-speak-kind="content">
              <Zh>{MENU[i].name}</Zh>
              <span className="town-receipt__price">
                <span className="num">{MENU[i].price}</span> <Zh>元</Zh>
              </span>
            </li>
          ))}
          {isChange && (
            <li className="town-receipt__paid" data-speak={`客人給你 ${s.order.paidWith} 元`} data-speak-kind="content">
              <Zh>客人給你</Zh>
              <span className="town-bill">
                <span className="num">{s.order.paidWith}</span> <Zh>元</Zh>
              </span>
            </li>
          )}
        </ul>
      </div>

      <div className="coin-tray" role="img" aria-label={`${isChange ? '找給客人的錢：' : '付的錢：'}${describePayment(s.tens, s.ones)}`}>
        <div className="coin-tray__side">
          <span className="coin-tray__title">
            <Zh>十元</Zh>
          </span>
          <div className="coin-tray__coins">
            {Array.from({ length: s.tens }, (_, i) => (
              <Coin key={i} value={10} className={arriveClass(i, newTens)} />
            ))}
          </div>
        </div>
        <div className="coin-tray__side">
          <span className="coin-tray__title">
            <Zh>一元</Zh>
          </span>
          <div className="coin-tray__coins">
            {Array.from({ length: s.ones }, (_, i) => (
              <Coin key={i} value={1} className={arriveClass(i, newOnes)} />
            ))}
          </div>
        </div>
      </div>

      <FrogSays mood={status === 'exact' ? 'happy' : 'default'} size={56} live>
        {text}
      </FrogSays>

      {s.hint && !s.served && (
        <p className="town-hint" role="note">
          <Zh speak>{breakfastHint(s.order)}</Zh>
        </p>
      )}

      {!s.served && (
        <div className="tool-controls tool-controls--pair">
          <Stepper label="十元" value={s.tens} min={0} max={9} onChange={(tens) => change({ tens })} decreaseLabel="拿回一個十元" increaseLabel="放一個十元" decreaseDisplay="拿回 一個 十元" increaseDisplay="放 一個 十元" size="lg" />
          <Stepper label="一元" value={s.ones} min={0} max={20} onChange={(ones) => change({ ones })} decreaseLabel="拿回一個一元" increaseLabel="放一個一元" decreaseDisplay="拿回 一個 一元" increaseDisplay="放 一個 一元" size="lg" />
        </div>
      )}
      <div className="tool-actions">
        {s.served ? (
          <Button label={piece.last ? '完成這一小段' : '下一位客人'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, () => setS(fresh(s.level)))} />
        ) : (
          <>
            <Button label="提示" icon="hint" variant="secondary" disabled={s.hint} onClick={() => setS({ ...s, hint: true })} />
            <Button label="把錢拿回來" icon="undo" disabled={s.tens === 0 && s.ones === 0} onClick={() => setS({ ...s, tens: 0, ones: 0 })} />
          </>
        )}
      </div>
      {/* skipping to a new one: its own row, away from the answer and 提示 */}
      {!s.served && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="換一位客人" icon="swap" onClick={() => setS(fresh(s.level))} />
        </div>
      )}
    </Stage>
  );
}
