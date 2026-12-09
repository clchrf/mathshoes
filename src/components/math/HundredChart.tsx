import { cellPosition, chartPath, type ChartMove } from '../../engine/math/hundredChart';
import { FrogMascot } from '../branding/FrogMascot';
import { Zh } from '../zhuyin/ZhuyinText';
import './hundredChart.css';

export interface HundredChartProps {
  /** where the path starts */
  start: number;
  /** moves made so far (each ±1 or ±10) */
  moves: readonly ChartMove[];
  /** a cell to reach (ringed), or null */
  target?: number | null;
  /** cells to outline as a plan (hint), not yet visited */
  planned?: readonly number[];
  /** draw the line through the visited cells (default true) */
  showPath?: boolean;
  /** accessible name of the chart */
  label?: string;
}

const CELLS = Array.from({ length: 100 }, (_, i) => i + 1);

/**
 * 百數表: 1–100 in rows of ten. One frog piece; the cells it has stood on keep
 * a dot and a line joins them, so the child does not have to remember the
 * path. Purely visual + list semantics: cells are NOT buttons (no precise
 * tapping); the piece is moved with the big buttons of the widget/tool.
 */
export function HundredChart({ start, moves, target = null, planned = [], showPath = true, label = '百數表，從 1 到 100' }: HundredChartProps) {
  const path = chartPath(start, moves);
  const at = path[path.length - 1];
  const visited = new Set(path);
  const plannedSet = new Set(planned);
  // The line goes through the visited-cell dots (lower right of each cell), not
  // across the numbers. A ±1 step that wraps to the next/previous row is drawn
  // as a short line out of the row end and into the next row start, so it
  // never looks like one big jump across the row.
  const dot = (n: number) => {
    const { row, col } = cellPosition(n);
    return { x: col * 10 + 7.5, y: row * 10 + 7.5 };
  };
  const segments: string[] = [];
  for (let i = 1; i < path.length; i++) {
    const a = dot(path[i - 1]);
    const b = dot(path[i]);
    const step = path[i] - path[i - 1];
    if (Math.abs(step) === 1 && a.y !== b.y) {
      const outX = step > 0 ? 100 : 0;
      const inX = step > 0 ? 0 : 100;
      segments.push(`M${a.x} ${a.y}H${outX}`, `M${inX} ${b.y}H${b.x}`);
    } else {
      segments.push(`M${a.x} ${a.y}L${b.x} ${b.y}`);
    }
  }

  return (
    <div className="hc">
      <div className="hc__board">
        <ol className="hc__grid" aria-label={label}>
          {CELLS.map((n) => {
            const cls = ['hc__cell', 'num'];
            if (n === at) cls.push('is-here');
            else if (visited.has(n)) cls.push('is-visited');
            if (n === start && moves.length > 0) cls.push('is-start');
            if (n === target) cls.push('is-target');
            if (plannedSet.has(n) && !visited.has(n)) cls.push('is-planned');
            if (n % 10 === 0) cls.push('is-row-end');
            const notes = [n === at ? '小青蛙在這裡' : '', n === start && moves.length > 0 ? '起點' : '', n === target ? '目標' : '', visited.has(n) && n !== at ? '走過' : ''].filter(Boolean);
            return (
              <li key={n} className={cls.join(' ')} aria-current={n === at ? 'location' : undefined} data-speak={notes.length ? `${n}，${notes.join('，')}` : String(n)} data-speak-kind="content">
                <span className="hc__num">{n}</span>
                {notes.length > 0 && <span className="sr-only">{`，${notes.join('，')}`}</span>}
                {n === at && (
                  <span className="hc__frog" aria-hidden="true">
                    <FrogMascot size={16} />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {showPath && path.length > 1 && (
          <svg className="hc__path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={segments.join('')} vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
      <ul className="hc__legend" aria-label="百數表上的記號">
        <li>
          <span className="hc__key hc__key--here" aria-hidden="true" />
          <Zh>小青蛙現在的位置</Zh>
        </li>
        {moves.length > 0 && (
          <>
            <li>
              <span className="hc__key hc__key--start" aria-hidden="true" />
              <Zh>起點</Zh>
            </li>
            <li>
              <span className="hc__key hc__key--visited" aria-hidden="true" />
              <Zh>走過的格子</Zh>
            </li>
          </>
        )}
        {target !== null && (
          <li>
            <span className="hc__key hc__key--target" aria-hidden="true" />
            <Zh>要去的格子</Zh>
          </li>
        )}
      </ul>
    </div>
  );
}
