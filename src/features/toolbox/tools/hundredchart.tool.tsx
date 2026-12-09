import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import HundredChartWidget from '../../learning/widgets/HundredChartWidget';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'hundredchart',
  title: '百數表',
  description: '1 到 100 排成十排。小青蛙一次走 1 格或 10 格，往下一排就是多 10。',
  order: 65,
};

type ChartToolState = Record<string, unknown> & { start: number; moves: number[]; position?: number };
const INITIAL: ChartToolState = { start: 1, moves: [] };

export default function Tool() {
  const [s, setS] = usePersistentState<ChartToolState>('tool:hundredchart', INITIAL);
  const position = typeof s.position === 'number' ? s.position : s.start;

  return (
    <Stage label="百數表">
      <p className="tool-summary">
        <Zh>{'用按鈕讓小青蛙走：往前 1 是右邊一格，往前 10 是下面一格。走過的格子會留下記號。'}</Zh>
      </p>
      <HundredChartWidget props={{ start: 1 }} state={s} setState={(next) => setS(next as ChartToolState)} hintLevel={0} mode="toolbox" />
      <div className="activity-reset">
        <Button label="從這裡重新開始" icon="play" variant="secondary" disabled={s.moves.length === 0} onClick={() => setS({ start: position, moves: [], position })} />
      </div>
      <ResetRow label="回到 1" onReset={() => setS(INITIAL)} />
    </Stage>
  );
}
