// 數鞋卡 1–10 to cut out. Every card is exactly n steps wide (one step = a
// tenth of the page width), so the cards work like number rods: a 3-card
// next to a 2-card is as long as the 5-card. Rows pair up to ten
// (10 | 9+1 | 8+2 | 7+3 | 6+4 | 5), which quietly shows the pairs that make ten.
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { NumberShoe, shoeLabel } from '../../components/shoes/NumberShoe';
import { PrintShell } from './PrintShell';

const SHOE_CARD_ROWS: number[][] = [[10], [9, 1], [8, 2], [7, 3], [6, 4], [5]];

export function ShoeCardsSheet() {
  return (
    <PrintShell
      title="數鞋卡"
      intro="一號鞋到十號鞋，鞋子的號碼就是它有幾步長。沿著虛線剪下來，可以排一排、比長短、玩接龍。"
      note={
        <ul className="panel print-note print-note--list">
          <li>
            <Zh>從短排到長：一號鞋、二號鞋……一直排到十號鞋。</Zh>
          </li>
          <li>
            <Zh>接龍：三號鞋和二號鞋接起來，和五號鞋一樣長。還有哪些接法？</Zh>
          </li>
          <li>
            <Zh>數一數鞋子上的圓點，和號碼對一對。印兩張，可以找出更多接法。</Zh>
          </li>
        </ul>
      }
    >
      <div className="shoe-sheet">
        <div className="sheet-head">
          <div>
            <p className="sheet-title">
              <Zh>數鞋卡</Zh>
            </p>
            <p className="sheet-sub">
              <Zh>沿著虛線剪下來。每一張的長度，就是它有幾步長。</Zh>
            </p>
          </div>
        </div>
        <div className="shoe-cards" role="list" aria-label="一號鞋到十號鞋">
          {SHOE_CARD_ROWS.map((row) => (
            <div className="shoe-cards__row" key={row.join('-')}>
              {row.map((n) => (
                <div className="shoe-card" role="listitem" key={n} style={{ width: `${n * 10}%` }} aria-label={shoeLabel(n)}>
                  <NumberShoe n={n} className="shoe-card__shoe" />
                  <span className="shoe-card__num num" aria-hidden="true">
                    {n}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </PrintShell>
  );
}
