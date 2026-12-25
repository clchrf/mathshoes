// The picture of 零錢包: play coins (the shared Coin: true size ratios, a
// numeral on every coin, so meaning is never metal colour alone) laid out
// as HTML so they wrap on a phone.
//
//   count    one purse; hint 3 sorts the coins big → small and puts each
//            coin's value under it as dots (a 1 is one dot, a 5 a row of five,
//            a 10 a ten-frame); hint 4 numbers the first coins with running
//            totals (10、15 …), hint 5 and the answer all of them
//   trade    one coin, an arrow, and a tray: empty until hint 4 (one coin)
//            and the answer (all of them, coming in once)
//   purses   two purses, 左邊 and 右邊; 換一換 swaps a group for one bigger
//            coin (the new coin comes in once); hint 3 dots, hint 4 counts
//            the left purse, hint 5 both
//   pay      a price tag and the tray the child fills; hint 3 draws the price
//            as tens and ones
//   change   the price tag, what the customer gave (a 50 元 coin or a play
//            100 元 bill) and the tray for the change; hint 3 the steps up
//            from the price (35 → 40 → 50)
//
// The whole picture is one image for assistive technology: its name lists
// the coins by kind and never a total (boardLabel). Numerals other than the
// coins' own appear only from hint 4 (a part) and at hint 5 / the answer.
import type { CSSProperties, ReactNode } from 'react';
import { BaseTenNumber, Coin, PlayBill, TenFrame, UnitDot } from '../../../components/manipulatives';
import { Icon } from '../../../components/accessibility/Icon';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { countUpPath, exchanged, itemName, runningTotals, sortDown, type CoinKind, type PurseTask } from '../../../engine/math/coinPurse';

/** Diameter of the 50 元 coin; the others scale down from it (Coin's true ratios). */
const COIN = 54;

/** A coin's value as dots: one dot, a row of five, a ten-frame. */
function ValueDots({ value }: { value: CoinKind }) {
  if (value === 1) return <UnitDot size={9} />;
  if (value === 5) return <TenFrame kind="five" a={5} unit={7} />;
  if (value === 10) return <TenFrame a={10} unit={7} />;
  return null;
}

interface CoinItem {
  value: CoinKind;
  /** running total under it (hint 4/5, the answer) */
  run?: number;
  dots?: boolean;
  /** comes in once (motion allowed) */
  fresh?: boolean;
  /** stagger for a group coming in together */
  order?: number;
}

function Coins({ items, part }: { items: CoinItem[]; part: string }) {
  return (
    <ul className="cp-coins" data-part={part}>
      {items.map((c, i) => (
        <li key={i} className={`cp-coin${c.fresh ? ' cp-in' : ''}`} data-coin-item={c.value} style={c.order !== undefined ? ({ '--i': c.order } as CSSProperties) : undefined}>
          <Coin value={c.value} size={COIN} />
          {c.dots && (
            <span className="cp-coin__dots" data-part="value-dots">
              <ValueDots value={c.value} />
            </span>
          )}
          {c.run !== undefined && (
            <span className="cp-coin__run num" data-part="run">
              {c.run}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Running totals for the first `upTo` coins. */
const withRuns = (coins: CoinKind[], upTo: number, extra: Partial<CoinItem> = {}): CoinItem[] => {
  const run = runningTotals(coins);
  return coins.map((value, i) => ({ value, run: i < upTo ? run[i] : undefined, ...extra }));
};

function PriceTag({ name, price }: { name: string; price: number }) {
  return (
    <span className="cp-tag" data-part="tag">
      <Zh>{name}</Zh>
      <span className="cp-tag__price">
        <span className="num">{price}</span> <Zh>元</Zh>
      </span>
    </span>
  );
}

export interface PurseBoardProps {
  task: PurseTask;
  hint: number;
  solved: boolean;
  /** purses: presses of 換一換 */
  swaps: number;
  /** pay / change: the coins laid, in order */
  tray: CoinKind[];
  /** coins may come in with one quiet movement */
  animate: boolean;
  label: string;
}

function board(p: PurseBoardProps): ReactNode {
  const { task: t, hint, solved, animate } = p;
  switch (t.kind) {
    case 'count': {
      const sorted = hint >= 3 || solved;
      const coins = sorted ? sortDown(t.coins) : t.coins;
      const upTo = solved || hint >= 5 ? coins.length : hint >= 4 ? Math.max(1, Math.min(coins.length - 1, Math.ceil(coins.length / 2))) : 0;
      return (
        <div className="cp-purse" data-part="purse">
          <Coins part="purse-coins" items={withRuns(coins, upTo, { dots: hint >= 3 && !solved })} />
        </div>
      );
    }
    case 'trade': {
      const runs = runningTotals(Array.from({ length: t.answer }, () => t.to));
      const tray: CoinItem[] = solved
        ? runs.map((run, i) => ({ value: t.to, run, fresh: animate, order: i }))
        : hint >= 4
          ? [{ value: t.to }]
          : [];
      return (
        <div className="cp-trade">
          <Coins part="from" items={[{ value: t.from, dots: hint >= 3 && !solved }]} />
          <span className="cp-trade__arrow">
            <Icon name="arrow-right" size={32} />
          </span>
          <div className={`cp-tray${tray.length ? '' : ' cp-tray--empty'}`} data-part="tray">
            <Coins part="tray-coins" items={tray} />
          </div>
        </div>
      );
    }
    case 'purses': {
      const e = exchanged(t, p.swaps);
      const side = (coins: CoinKind[], which: 'left' | 'right', upTo: number) => (
        <div className="cp-side" data-side={which}>
          <span className="cp-side__name">
            <Zh>{which === 'left' ? '左邊' : '右邊'}</Zh>
          </span>
          <div className="cp-purse" data-part="purse">
            <Coins part={`${which}-coins`} items={withRuns(coins, upTo, { dots: hint >= 3 && !solved }).map((c, i) => ({ ...c, fresh: animate && e.fresh?.side === which && e.fresh.index === i }))} />
          </div>
        </div>
      );
      const all = solved || hint >= 5;
      return (
        <div className="cp-two">
          {side(e.left, 'left', all || hint >= 4 ? e.left.length : 0)}
          {side(e.right, 'right', all ? e.right.length : 0)}
        </div>
      );
    }
    case 'pay': {
      return (
        <div className="cp-shop">
          <div className="cp-shop__top">
            <PriceTag name={itemName(t.item)} price={t.price} />
            {hint >= 3 && !solved && (
              <span className="cp-shop__picture" data-part="price-picture">
                {t.price >= 10 ? <BaseTenNumber value={t.price} unit={12} /> : <TenFrame a={5} b={t.price - 5} unit={14} />}
              </span>
            )}
          </div>
          <Tray coins={p.tray} animate={animate && !solved} runs={solved ? sortDown(p.tray) : null} />
        </div>
      );
    }
    case 'change': {
      const path = countUpPath(t.price, t.paid);
      return (
        <div className="cp-shop">
          <div className="cp-shop__top">
            <PriceTag name={itemName(t.item)} price={t.price} />
            <span className="cp-paid" data-part="paid">
              <Zh>客人給你</Zh>
              {t.paid === 100 ? <PlayBill height={44} className="cp-bill" /> : <Coin value={50} size={COIN} />}
            </span>
          </div>
          {hint >= 3 && !solved && (
            <ol className="cp-ladder" data-part="ladder">
              {path.map((n, i) => (
                <li key={n}>
                  {i > 0 && <Icon name="arrow-right" size={20} />}
                  <span className="num">{n}</span>
                </li>
              ))}
            </ol>
          )}
          <Tray coins={p.tray} animate={animate && !solved} runs={null} from={solved ? t.price : undefined} />
        </div>
      );
    }
  }
}

/** The tray the child fills. Solved: pay shows totals big → small; change counts up from the price small → large. */
function Tray({ coins, animate, runs, from }: { coins: CoinKind[]; animate: boolean; runs: CoinKind[] | null; from?: number }) {
  let items: CoinItem[];
  if (runs) items = withRuns(runs, runs.length);
  else if (from !== undefined) {
    const up = [...coins].sort((a, b) => a - b);
    const run = runningTotals(up, from);
    items = up.map((value, i) => ({ value, run: run[i] }));
  } else items = coins.map((value, i) => ({ value, fresh: animate && i === coins.length - 1 }));
  return (
    <div className={`cp-tray${coins.length ? '' : ' cp-tray--empty'}`} data-part="tray">
      <Coins part="tray-coins" items={items} />
    </div>
  );
}

export function PurseBoard(props: PurseBoardProps) {
  return (
    <div className="cp-board" role="img" aria-label={props.label} data-speak={props.label} data-speak-kind="content" data-kind={props.task.kind}>
      {board(props)}
    </div>
  );
}
