import { ColumnMath, createBoard, normalizeBoard, type ColumnBoardState } from '../../../components/math/ColumnMath';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'column',
  title: '直式運算板',
  description: '輸入兩個數，直式板自動把個位對個位、十位對十位排好；進位、退位和答案由你來寫，按「檢查」看看哪一欄要再看一次。',
  order: 90,
};

const INITIAL: ColumnBoardState = createBoard(null, null, '+', true);

/**
 * 工具模式: the child enters the two numbers, the board aligns them, the
 * child writes carries / borrows / answers. 檢查 only says which column to
 * look at again — it never fills in the computation.
 */
export default function ColumnTool() {
  const [raw, setRaw] = usePersistentState<ColumnBoardState>('tool:column', INITIAL);
  const board = normalizeBoard(raw, INITIAL);
  return (
    <div className="column-tool stack">
      <p className="muted">
        <Zh speak>不用手寫，也不用拖曳：先點格子再按數字，或先按數字再點格子都可以。鍵盤的數字鍵、方向鍵和刪除鍵也能用。</Zh>
      </p>
      <ColumnMath state={board} onChange={setRaw} mode="tool" label="直式運算板" />
    </div>
  );
}
