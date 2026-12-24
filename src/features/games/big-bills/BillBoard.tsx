// The picture of 皮夾: play bills (PlayBill: the numeral printed large, a
// 500 longer than a 100, a 1000 longer still) and the play coins of 零錢包,
// laid out as HTML so they wrap on a phone.
//
//   count    one wallet; hint 3 sorts the money big → small and draws each
//            piece's value under it with the place-value pieces (a 100 元 is
//            a hundred-square, a 10 元 a ten-bar, a 1 元 a unit); hint 4 puts
//            running totals under the first pieces, hint 5 and the answer
//            under all of them
//   trade    one bill, an arrow, and a tray: empty until hint 4 (one piece)
//            and the answer (all of them, coming in once); hint 3 draws the
//            bill's hundreds
//   purses   two wallets, 左邊 and 右邊; 換一換 swaps a group for one bigger
//            piece (it comes in once); hint 3 the hundreds, hint 4 counts the
//            left wallet, hint 5 both
//   pay      a price tag and the tray the child fills; hint 3 draws the price
//            as hundred-squares (five to a row) and ten-bars
//   change   the price tag, the customer's bill (500 or 1000 元) and the tray
//            for the change; hint 3 the steps up from the price (380 → 400 →
//            500 → 1000)
//
// The whole picture is one image for assistive technology: its name lists
// the money by kind and never a total (boardLabel). Numerals other than the
// money's own appear only from hint 4 (a part) and at hint 5 / the answer.
import type { CSSProperties, ReactNode } from 'react';
import { Coin, HundredSquareShape, PlayBill, TenBarShape, UnitShape } from '../../../components/manipulatives';
import { Icon } from '../../../components/accessibility/Icon';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { countPart, countUpPath, exchanged, isBill, itemName, type BillTask, type Money } from '../../../engine/math/bigBills';
import { runningTotals, sortDown, sortUp } from '../../../engine/math/coinPurse';

/** Sizes: the 50 元 coin's diameter and a bill's height (a bill is about twice as long). */
const SIZE = { big: { coin: 44, bill: 40 }, small: { coin: 36, bill: 30 } } as const;
type Size = keyof typeof SIZE;

/** One piece of money: a coin (true size ratios) or a play bill. */
export function MoneyPiece({ value, size = 'big' }: { value: Money; size?: Size }) {
  return isBill(value) ? <PlayBill value={value} height={SIZE[size].bill} /> : <Coin value={value} size={SIZE[size].coin} />;
}

/** A value as the site's place-value pieces: hundred-squares (five to a row), ten-bars, units. */
function ValuePicture({ value, p = 2.8 }: { value: number; p?: number }) {
  const pad = 2;
  const sq = 10 * p;
  const gap = Math.round(p * 1.5);
  const h = Math.floor(value / 100);
  const t = Math.floor((value % 100) / 10);
  const o = value % 10;
  const shapes: ReactNode[] = [];
  const rows = Math.max(1, Math.ceil(h / 5));
  for (let i = 0; i < h; i++) shapes.push(<HundredSquareShape key={`h${i}`} p={p} ox={pad + (i % 5) * (sq + gap)} oy={pad + Math.floor(i / 5) * (sq + gap)} />);
  let x = pad + (h ? Math.min(5, h) * (sq + gap) : 0);
  for (let i = 0; i < t; i++) {
    shapes.push(<TenBarShape key={`t${i}`} p={p} ox={x} oy={pad} />);
    x += p + Math.round(p);
  }
  if (t) x += 1;
  const d = Math.round(p * 3.2);
  for (let i = 0; i < o; i++) {
    shapes.push(<UnitShape key={`o${i}`} cx={x + d / 2} cy={pad + d / 2} d={d} />);
    x += d + 2;
  }
  const width = Math.max(x, pad * 2 + 1) + pad;
  const height = pad * 2 + (h ? rows * sq + (rows - 1) * gap : t ? sq : d);
  return (
    <svg width={Math.round(width)} height={Math.round(height)} viewBox={`0 0 ${Math.round(width)} ${Math.round(height)}`} aria-hidden="true" focusable="false">
      {shapes}
    </svg>
  );
}

interface Item {
  value: Money;
  /** running total under it (hint 4/5, the answer) */
  run?: number;
  /** its value as place-value pieces (hint 3); a number is the pieces' pitch */
  pieces?: boolean | number;
  /** comes in once (motion allowed) */
  fresh?: boolean;
  /** stagger for a group coming in together */
  order?: number;
}

function Pieces({ items, part, size = 'big' }: { items: Item[]; part: string; size?: Size }) {
  return (
    <ul className={`bb-money bb-money--${size}`} data-part={part}>
      {items.map((c, i) => (
        <li key={i} className={`bb-piece${c.fresh ? ' bb-in' : ''}`} data-money-item={c.value} style={c.order !== undefined ? ({ '--i': c.order } as CSSProperties) : undefined}>
          <MoneyPiece value={c.value} size={size} />
          {c.pieces && (
            <span className="bb-piece__value" data-part="value-pieces">
              <ValuePicture value={c.value} p={typeof c.pieces === 'number' ? c.pieces : undefined} />
            </span>
          )}
          {c.run !== undefined && (
            <span className="bb-piece__run num" data-part="run">
              {c.run}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Running totals for the first `upTo` pieces. */
const withRuns = (money: Money[], upTo: number, extra: Partial<Item> = {}): Item[] => {
  const run = runningTotals(money);
  return money.map((value, i) => ({ value, run: i < upTo ? run[i] : undefined, ...extra }));
};

function PriceTag({ name, price }: { name: string; price: number }) {
  return (
    <span className="bb-tag" data-part="tag">
      <Zh>{name}</Zh>
      <span className="bb-tag__price">
        <span className="num">{price}</span> <Zh>元</Zh>
      </span>
    </span>
  );
}

export interface BillBoardProps {
  task: BillTask;
  hint: number;
  solved: boolean;
  /** purses: presses of 換一換 */
  swaps: number;
  /** pay / change: the money laid, in order */
  tray: Money[];
  /** pieces may come in with one quiet movement */
  animate: boolean;
  label: string;
}

function board(p: BillBoardProps): ReactNode {
  const { task: t, hint, solved, animate } = p;
  switch (t.kind) {
    case 'count': {
      const sorted = hint >= 3 || solved;
      const money = sorted ? sortDown(t.money) : t.money;
      const upTo = solved || hint >= 5 ? money.length : hint >= 4 ? countPart(t.money) : 0;
      return (
        <div className="bb-wallet" data-part="wallet">
          <Pieces part="wallet-money" items={withRuns(money, upTo, { pieces: hint >= 3 && !solved })} />
        </div>
      );
    }
    case 'trade': {
      const runs = runningTotals(Array.from({ length: t.answer }, () => t.to));
      const tray: Item[] = solved ? runs.map((run, i) => ({ value: t.to, run, fresh: animate, order: i })) : hint >= 4 ? [{ value: t.to }] : [];
      return (
        <div className="bb-trade">
          {/* one bill alone: its hundred-squares drawn larger, so the ten bars in each show */}
          <Pieces part="from" items={[{ value: t.from, pieces: hint >= 3 && !solved ? 4 : false }]} />
          <span className="bb-trade__arrow">
            <Icon name="arrow-right" size={32} />
          </span>
          <div className={`bb-tray${tray.length ? '' : ' bb-tray--empty'}`} data-part="tray">
            <Pieces part="tray-money" items={tray} />
          </div>
        </div>
      );
    }
    case 'purses': {
      const e = exchanged(t, p.swaps);
      const side = (money: Money[], which: 'left' | 'right', upTo: number) => (
        <div className="bb-side" data-side={which}>
          <span className="bb-side__name">
            <Zh>{which === 'left' ? '左邊' : '右邊'}</Zh>
          </span>
          <div className="bb-wallet" data-part="wallet">
            <Pieces
              part={`${which}-money`}
              size="small"
              items={withRuns(money, upTo, { pieces: hint >= 3 && !solved }).map((c, i) => ({ ...c, fresh: animate && e.fresh?.side === which && e.fresh.index === i }))}
            />
          </div>
        </div>
      );
      const all = solved || hint >= 5;
      return (
        <div className="bb-two">
          {side(e.left, 'left', all || hint >= 4 ? e.left.length : 0)}
          {side(e.right, 'right', all ? e.right.length : 0)}
        </div>
      );
    }
    case 'pay':
      return (
        <div className="bb-shop">
          <div className="bb-shop__top">
            <PriceTag name={itemName(t.item)} price={t.price} />
            {hint >= 3 && !solved && (
              <span className="bb-shop__picture" data-part="price-picture">
                <ValuePicture value={t.price} p={4} />
              </span>
            )}
          </div>
          <Tray money={p.tray} animate={animate && !solved} runs={solved ? sortDown(p.tray) : null} />
        </div>
      );
    case 'change': {
      const path = countUpPath(t.price, t.paid);
      return (
        <div className="bb-shop">
          <div className="bb-shop__top">
            <PriceTag name={itemName(t.item)} price={t.price} />
            <span className="bb-paid" data-part="paid">
              <Zh>客人給你</Zh>
              <PlayBill value={t.paid} height={SIZE.big.bill} />
            </span>
          </div>
          {hint >= 3 && !solved && (
            <ol className="bb-ladder" data-part="ladder">
              {path.map((n, i) => (
                <li key={n}>
                  {i > 0 && <Icon name="arrow-right" size={20} />}
                  <span className="num">{n}</span>
                </li>
              ))}
            </ol>
          )}
          <Tray money={p.tray} animate={animate && !solved} runs={null} from={solved ? t.price : undefined} />
        </div>
      );
    }
  }
}

/** The tray the child fills. Solved: pay shows totals big → small; change counts up from the price small → large. */
function Tray({ money, animate, runs, from }: { money: Money[]; animate: boolean; runs: Money[] | null; from?: number }) {
  let items: Item[];
  if (runs) items = withRuns(runs, runs.length);
  else if (from !== undefined) {
    const up = sortUp(money);
    const run = runningTotals(up, from);
    items = up.map((value, i) => ({ value, run: run[i] }));
  } else items = money.map((value, i) => ({ value, fresh: animate && i === money.length - 1 }));
  return (
    <div className={`bb-tray${money.length ? '' : ' bb-tray--empty'}`} data-part="tray">
      <Pieces part="tray-money" items={items} />
    </div>
  );
}

export function BillBoard(props: BillBoardProps) {
  return (
    <div className="bb-board" role="img" aria-label={props.label} data-speak={props.label} data-speak-kind="content" data-kind={props.task.kind}>
      {board(props)}
    </div>
  );
}
