// 數鞋步道 board game on paper: a LINEAR number path (left → right, then the
// next row from the left, like the hundred chart), each square numbered.
// Ramani & Siegler (2008) and Siegler & Ramani (2009) found that playing a
// linear, numbered board game with an adult helped preschoolers' number
// knowledge, and that a circular board helped less (EVIDENCE.md #22, #23).
// They used physical boards with an adult; this sheet copies that shape and
// is not itself evaluated. The rules are cooperative: no race, no winner.
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Segmented } from '../../components/accessibility/Controls';
import { UiIcon } from '../../components/icons/UiIcon';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { usePersistentState } from '../toolbox/activityKit';
import { PrintShell } from './PrintShell';

export type BoardSize = 10 | 30 | 100;

const RULES: string[] = [
  '準備一顆骰子，用瓶蓋或剪下來的小青蛙當棋子，放在「起點」。',
  '大家輪流擲骰子，一起讓同一隻小青蛙往前走，不用比誰先到。',
  '一邊走，一邊念出踩到的數字：在 4 擲到 2，就說「五、六」。',
  '走到最後一格就完成了；點數比較多也沒關係，停在最後一格。',
  '讓孩子自己移動、自己念。念錯了，就指著格子一起再念一次。',
];

const EXTRA: Record<BoardSize, string> = {
  10: '年紀小的孩子，可以用寫著 1 和 2 的小紙片代替骰子。',
  30: '走到一排的最後一格，下一步就到下一排的最左邊。也可以沿著虛線剪開，接成一條長長的步道。',
  100: '一排十格，往下一格就是多十。想走快一點，可以擲兩顆骰子。',
};

/** Rows of ten, smallest first. */
function boardRows(size: BoardSize): number[][] {
  const rows: number[][] = [];
  for (let start = 1; start <= size; start += 10) rows.push(Array.from({ length: Math.min(10, size - start + 1) }, (_, i) => start + i));
  return rows;
}

function Board({ size }: { size: BoardSize }) {
  const rows = boardRows(size);
  return (
    <div className={`board board--${size}`} role="img" aria-label={`數鞋步道，從 1 到 ${size}`}>
      {rows.map((row, r) => (
        <div className={`board__row ${size === 30 ? 'board__row--cut' : ''}`} key={r}>
          {r === 0 ? (
            <span className="board__start">
              <Zh>起點</Zh>
            </span>
          ) : (
            <span className="board__wrap" aria-hidden="true">
              <UiIcon name="arrow-right" size={20} />
            </span>
          )}
          {row.map((v) => (
            <span key={v} className={`board__cell ${v % 10 === 0 ? 'is-ten' : v % 5 === 0 ? 'is-five' : ''} ${v === size ? 'is-end' : ''}`}>
              <span className="num">{v}</span>
            </span>
          ))}
        </div>
      ))}
      <p className="board__end">
        <Zh>{`${size} 是終點`}</Zh>
      </p>
    </div>
  );
}

export function BoardGameSheet() {
  const [opt, setOpt] = usePersistentState<{ size: BoardSize }>('print:board', { size: 30 });
  const size: BoardSize = opt.size === 10 || opt.size === 100 ? opt.size : 30;
  const landscape = size !== 100;
  return (
    <PrintShell
      title="數鞋步道桌遊"
      intro="一條一直線的數字步道，大人和孩子一起擲骰子、一起走、一起念數字。"
      orientation={landscape ? 'landscape' : 'portrait'}
      note={
        <p className="panel print-note">
          <Zh>
            為什麼是一直線：研究裡，學前孩子和大人一起玩「一直線、每格寫著數字」的棋盤遊戲，比數量和在數線上估一估都有進步；圓形的棋盤進步比較少（Ramani 和 Siegler，2008；Siegler 和 Ramani，2009）。原研究用的是實體棋盤、有大人陪玩。這張步道照這個樣子設計，本身還沒有被研究驗證。
          </Zh>
        </p>
      }
      options={
        <Segmented<BoardSize>
          legend="步道多長"
          value={size}
          onChange={(v) => setOpt({ size: v })}
          options={[
            { value: 10, label: '1 到 10', description: '大約 3～4 歲' },
            { value: 30, label: '1 到 30', description: '大約 4～6 歲' },
            { value: 100, label: '1 到 100', description: '大約 6～8 歲' },
          ]}
        />
      }
    >
      <div className={`board-sheet board-sheet--${size}`}>
        <div className="sheet-head">
          <div>
            <p className="sheet-title">
              <Zh>數鞋步道</Zh>
            </p>
            <p className="sheet-sub">
              <Zh>擲骰子，一步一步走，一邊走一邊念數字。</Zh>
            </p>
          </div>
          <div className="board-tokens" aria-hidden="true">
            <span className="board-token">
              <FrogMascot size={40} />
            </span>
            <span className="board-token">
              <FrogMascot size={40} />
            </span>
          </div>
        </div>
        <Board size={size} />
        <div className="board-rules">
          <p className="board-rules__title">
            <Zh>怎麼玩（給大人）</Zh>
          </p>
          <ol>
            {[...RULES, EXTRA[size]].map((t) => (
              <li key={t}>
                <Zh>{t}</Zh>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </PrintShell>
  );
}
