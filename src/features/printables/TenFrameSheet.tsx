// 十格板 sheet: empty frames to fill with beans, bottle caps or coins. Large
// cells fit a ten-dollar coin; small ones fit beans. Black-and-white friendly:
// the frame lines are the only ink (the line between the two rows of five is the heaviest).
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Segmented } from '../../components/accessibility/Controls';
import { TenFrame } from '../../components/manipulatives/TenFrame';
import { usePersistentState } from '../toolbox/activityKit';
import { PrintShell } from './PrintShell';

type FrameKindOption = 'ten' | 'five';
type CellSize = 'large' | 'small';

/** How many frames fit one A4 page. */
const FRAMES_PER_PAGE: Record<FrameKindOption, Record<CellSize, number>> = {
  ten: { large: 3, small: 10 },
  five: { large: 5, small: 12 },
};

export function TenFrameSheet() {
  const [opt, setOpt] = usePersistentState<{ kind: FrameKindOption; size: CellSize }>('print:frames', { kind: 'ten', size: 'large' });
  const kind: FrameKindOption = opt.kind === 'five' ? 'five' : 'ten';
  const size: CellSize = opt.size === 'small' ? 'small' : 'large';
  const count = FRAMES_PER_PAGE[kind][size];
  const name = kind === 'ten' ? '十格板' : '五格板';
  return (
    <PrintShell
      title="十格板"
      intro="放豆子、瓶蓋或硬幣在格子裡，一起看出五和十：一排五格，兩排就是十。"
      note={
        <ul className="panel print-note print-note--list">
          <li>
            <Zh>從左上開始，一格放一個，第一排放滿了再放第二排。</Zh>
          </li>
          <li>
            <Zh>放了七個，問：「還差幾個就滿了？」</Zh>
          </li>
          <li>
            <Zh>兩張十格板放在一起，就可以算到二十。</Zh>
          </li>
        </ul>
      }
      options={
        <>
          <Segmented<FrameKindOption>
            legend="哪一種"
            value={kind}
            onChange={(v) => setOpt({ kind: v, size })}
            options={[
              { value: 'ten', label: '十格板', description: '兩排，一排五格' },
              { value: 'five', label: '五格板', description: '一排五格，給剛開始的孩子' },
            ]}
          />
          <Segmented<CellSize>
            legend="格子大小"
            value={size}
            onChange={(v) => setOpt({ kind, size: v })}
            options={[
              { value: 'large', label: '大格子', description: '放得下瓶蓋和十元硬幣' },
              { value: 'small', label: '小格子', description: '放豆子剛剛好' },
            ]}
          />
        </>
      }
    >
      <div className={`frame-sheet frame-sheet--${kind} frame-sheet--${size}`}>
        <div className="sheet-head">
          <div>
            <p className="sheet-title">
              <Zh>{name}</Zh>
            </p>
            <p className="sheet-sub">
              <Zh>從左上開始，一格放一個。</Zh>
            </p>
          </div>
        </div>
        <div className="frame-grid" role="img" aria-label={`${count} 個空白的${name}`}>
          {Array.from({ length: count }, (_, i) => (
            <div className="frame-grid__item" key={i}>
              <TenFrame a={0} kind={kind} unit={28} className="frame-grid__frame" />
            </div>
          ))}
        </div>
      </div>
    </PrintShell>
  );
}
