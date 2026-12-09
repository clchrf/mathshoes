import { Zh } from '../../../components/zhuyin/ZhuyinText';
import HandsWidget from '../../learning/widgets/HandsWidget';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'hands',
  title: '兩隻手',
  description: '用按鈕舉起、放下畫裡的手指。5 是一整隻手，10 是兩整隻手，和十格板一起看。',
  order: 25,
};

type HandsToolState = Record<string, unknown> & { count: number };
const INITIAL: HandsToolState = { count: 0 };

export default function Tool() {
  const [s, setS] = usePersistentState<HandsToolState>('tool:hands', INITIAL);
  return (
    <Stage label="兩隻手">
      <p className="tool-summary">
        <Zh>{'不用動自己的手：按「舉起一根」，畫裡的手指就會舉起來。十格板也會跟著多一顆。'}</Zh>
      </p>
      <HandsWidget props={{}} state={s} setState={(next) => setS(next as HandsToolState)} hintLevel={0} mode="toolbox" />
      <ResetRow onReset={() => setS(INITIAL)} />
    </Stage>
  );
}
