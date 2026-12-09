import { Item } from '../../components/math/Item';
import { Button } from '../../components/accessibility/Button';
import { Segmented } from '../../components/accessibility/Controls';
import { Equation } from '../../components/math/Equation';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { useSettings } from '../settings/SettingsContext';
import { ResetRow, Stage, usePersistentState } from './activityKit';

export type Cell = 'empty' | 'solid' | 'ring';

interface FrameState {
  cells: Cell[];
  /** what a tap on an empty cell puts in */
  brush: 'solid' | 'ring';
  [k: string]: unknown;
}

export function frameCounts(cells: Cell[]) {
  const solid = cells.filter((c) => c === 'solid').length;
  const ring = cells.filter((c) => c === 'ring').length;
  return { solid, ring, filled: solid + ring, empty: cells.length - solid - ring };
}

const CELL_WORD: Record<Cell, string> = { empty: '空格', solid: '實心圓球', ring: '空心圓球' };

/**
 * Five-frame / ten-frame with free filling: tap a cell to put a ball in
 * (solid or ring style — told apart by shape, not only colour), tap again
 * to take it out. Buttons fill or clear everything.
 */
export function FrameTool({ cells: size, storageKey }: { cells: 5 | 10; storageKey: string }) {
  const initial: FrameState = { cells: Array<Cell>(size).fill('empty'), brush: 'solid' };
  const [s, setS] = usePersistentState<FrameState>(storageKey, initial);
  const { settings } = useSettings();
  const cells = s.cells.length === size ? s.cells : initial.cells;
  const ball = settings.largeButtons ? 48 : 40;
  const c = frameCounts(cells);
  const name = size === 10 ? '十格板' : '五格板';

  const tap = (i: number) => setS({ ...s, cells: cells.map((v, k) => (k === i ? (v === 'empty' ? s.brush : 'empty') : v)) });
  const fill = () => setS({ ...s, cells: cells.map((v) => (v === 'empty' ? s.brush : v)) });
  const clear = () => setS({ ...s, cells: initial.cells });

  const summary =
    c.ring > 0
      ? `實心 ${c.solid} 個，空心 ${c.ring} 個，一共 ${c.filled} 個，還有 ${c.empty} 格是空的`
      : `放了 ${c.filled} 個，還有 ${c.empty} 格是空的`;

  return (
    <Stage label={name}>
      <Segmented
        legend="點一下空格，放進"
        options={[
          { value: 'solid', label: '實心圓球' },
          { value: 'ring', label: '空心圓球' },
        ]}
        value={s.brush}
        onChange={(brush) => setS({ ...s, brush })}
      />
      <div className={`ten-frame ten-frame--${size} frame-tool`} role="group" aria-label={name}>
        {cells.map((v, i) => (
          <button
            key={i}
            type="button"
            className="ten-frame__cell frame-tool__cell"
            aria-label={`第 ${i + 1} 格，${CELL_WORD[v]}`}
            data-speak={CELL_WORD[v]}
            data-speak-kind="content"
            onClick={() => tap(i)}
          >
            {v !== 'empty' && <Item kind="ball" variant={v} size={ball} />}
          </button>
        ))}
      </div>
      <p className="tool-summary" aria-live="polite" data-speak={summary} data-speak-kind="content">
        <Zh>{summary}</Zh>
      </p>
      {c.ring > 0 && c.solid > 0 && (
        <div className="math-card">
          <Equation text={`${c.solid}＋${c.ring}＝${c.filled}`} size="lg" />
        </div>
      )}
      <div className="tool-actions">
        <Button label="全部清空" icon="minus" onClick={clear} disabled={c.filled === 0} />
        <Button label="全部填滿" icon="plus" variant="primary" onClick={fill} disabled={c.empty === 0} />
      </div>
      <ResetRow onReset={() => setS(initial)} />
    </Stage>
  );
}
