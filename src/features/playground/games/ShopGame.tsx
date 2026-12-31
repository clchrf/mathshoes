import { FROG, NEUTRAL } from '../../../design/palette';

import { Button } from '../../../components/accessibility/Button';
import { Stepper } from '../../../components/accessibility/Controls';
import { FrogSays } from '../../../components/branding/Brand';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { arriveClass, useArrivalFrom } from '../../../components/motion/useArrivals';
import { playChime } from '../../../components/speech/sfx';
import { useSettings } from '../../settings/SettingsContext';
import { Stage, usePersistentState } from '../../toolbox/activityKit';
import { describePayment, paymentStatus, shopDemoTens, shopHintAt } from './logic';
import { SHOP_ITEMS } from './shopItems';
import { usePieces } from '../../world/usePieces';
import { PieceEnd } from '../../world/PieceEnd';
import { SHOP_FINDING } from '../../world/pieceFindings';

/** Simple flat coin: a circle with its value. 10 is bigger and has a double ring. */
export function Coin({ value, size, className }: { value: 10 | 1; size?: number; className?: string }) {
  const d = size ?? (value === 10 ? 52 : 40);
  return (
    <svg className={`coin coin--${value}${className ? ` ${className}` : ''}`} width={d} height={d} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx={20} cy={20} r={18} fill={value === 10 ? FROG.soft : NEUTRAL.surface} stroke={NEUTRAL.ink} strokeWidth={2.5} />
      {value === 10 && <circle cx={20} cy={20} r={14} fill="none" stroke={NEUTRAL.ink} strokeWidth={1.5} />}
      <text x={20} y={value === 10 ? 25 : 26} textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight={800} fontSize={value === 10 ? 13 : 16} fill={NEUTRAL.ink}>
        {value}
      </text>
    </svg>
  );
}

interface ShopState {
  item: number;
  tens: number;
  ones: number;
  /** 0 = no hint yet, 1–5 = 五級提示 */
  hint?: number;
}
const INITIAL: ShopState = { item: 2, tens: 0, ones: 0, hint: 0 };

/**
 * 小小商店: pay an exact price with 10-元 and 1-元 coins (tens LEFT, ones
 * RIGHT). The feedback names what was paid: 2 個十元和 7 個一元，一共 27 元.
 */
export default function ShopGame() {
  const { settings } = useSettings();
  const [s, setS] = usePersistentState<ShopState>('play:shop', INITIAL);
  // a coin the child puts down arrives (.m-arrive); coins already there do not move
  const newTens = useArrivalFrom(s.tens);
  const newOnes = useArrivalFrom(s.ones);
  const piece = usePieces('classic', 'shop');
  const item = SHOP_ITEMS[s.item % SHOP_ITEMS.length];
  const status = paymentStatus(item.price, s.tens, s.ones);
  const paid = describePayment(s.tens, s.ones);

  const change = (patch: Partial<ShopState>) => {
    const next = { ...s, ...patch };
    if (paymentStatus(item.price, next.tens, next.ones) === 'exact' && status !== 'exact') playChime(settings.soundEffects);
    setS(next);
  };

  const hint = s.hint ?? 0;
  const showHint = () => {
    // the first press starts at the level chosen in 設定; level 4 puts in ten-元 coins only
    const next = hint === 0 ? Math.max(1, settings.hintStart) : hint + 1;
    const demo = next >= 4 && hint < 4 ? (item.price < 10 ? { tens: 0, ones: Math.min(1, item.price - 1) } : { tens: shopDemoTens(item.price), ones: 0 }) : {};
    setS({ ...s, ...demo, hint: next });
  };

  const message =
    s.tens === 0 && s.ones === 0
      ? `${item.name}要 ${item.price} 元。放進十元和一元，剛好付 ${item.price} 元。`
      : status === 'exact'
        ? `${paid}。剛好 ${item.price} 元！`
        : status === 'short'
          ? `${paid}。還不夠 ${item.price} 元。`
          : `${paid}。比 ${item.price} 元多了。`;

  const nextItem = () => setS({ item: (s.item + 1) % SHOP_ITEMS.length, tens: 0, ones: 0, hint: 0 });
  if (piece.ended) return <PieceEnd piece={piece} finding={SHOP_FINDING} />;
  return (
    <Stage label="小小商店" className="game game--shop">
      <div className="shop-item" data-speak={`${item.name}，${item.price} 元`} data-speak-kind="content">
        <span className="shop-item__name">
          <Zh>{item.name}</Zh>
        </span>
        <span className="shop-item__price">
          <span className="num">{item.price}</span> <Zh>元</Zh>
        </span>
      </div>

      <div className="coin-tray" role="img" aria-label={paid}>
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
        {message}
      </FrogSays>

      <div className="tool-controls tool-controls--pair">
        <Stepper label="十元" value={s.tens} min={0} max={9} onChange={(tens) => change({ tens })} decreaseLabel="拿回一個十元" increaseLabel="放一個十元" decreaseDisplay="拿回 一個 十元" increaseDisplay="放 一個 十元" size="lg" />
        <Stepper label="一元" value={s.ones} min={0} max={20} onChange={(ones) => change({ ones })} decreaseLabel="拿回一個一元" increaseLabel="放一個一元" decreaseDisplay="拿回 一個 一元" increaseDisplay="放 一個 一元" size="lg" />
      </div>
      {hint > 0 && status !== 'exact' && (
        <p className="game-hint" role="note" aria-live="polite">
          <Zh speak>{shopHintAt(item.price, hint)}</Zh>
        </p>
      )}
      <div className="tool-actions">
        {status !== 'exact' && <Button label="提示" icon="hint" disabled={hint >= 5} onClick={showHint} />}
        <Button label="把錢拿回來" icon="undo" disabled={s.tens === 0 && s.ones === 0} onClick={() => setS({ ...s, tens: 0, ones: 0 })} />
        {status === 'exact' && (
          <Button label={piece.last ? '完成這一小段' : '換一樣東西'} iconAfter="arrow-right" variant="primary" size="lg" onClick={() => piece.next(true, nextItem)} />
        )}
      </div>
      {status !== 'exact' && (
        <div className="skip-row" data-scan-group="tools">
          <Button label="換一樣東西" icon="swap" onClick={() => piece.next(false, nextItem)} />
        </div>
      )}
    </Stage>
  );
}
