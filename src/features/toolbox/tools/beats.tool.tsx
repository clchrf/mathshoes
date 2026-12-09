import { Segmented, Stepper } from '../../../components/accessibility/Controls';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import BeatsWidget from '../../learning/widgets/BeatsWidget';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'beats',
  title: '聽聲音數數',
  description: '聽「咚、咚、咚」數有幾下，也可以自己敲。每一下都會多一個圓點。',
  order: 15,
};

type BeatsToolState = Record<string, unknown> & { mode: 'listen' | 'tap'; count: number };
const INITIAL: BeatsToolState = { mode: 'listen', count: 3, plays: 0, taps: 0, earsOnly: false };

export default function Tool() {
  const [s, setS] = usePersistentState<BeatsToolState>('tool:beats', INITIAL);
  return (
    <Stage label="聽聲音數數">
      <Segmented
        legend="要怎麼玩"
        options={[
          { value: 'listen' as const, label: '聽一聽' },
          { value: 'tap' as const, label: '自己敲' },
        ]}
        value={s.mode}
        onChange={(mode) => setS({ ...s, mode })}
      />
      {s.mode === 'listen' && <Stepper label="要聽幾下" value={s.count} min={1} max={10} onChange={(count) => setS({ ...s, count, plays: 0 })} />}
      <p className="tool-summary">
        <Zh>{s.mode === 'listen' ? '按「聽一聽」，數一數聽到幾下。' : '按「咚」敲一下，十格板也會多一顆。'}</Zh>
      </p>
      <BeatsWidget props={{ mode: s.mode, count: s.count, max: 10 }} state={s} setState={(next) => setS(next as BeatsToolState)} hintLevel={0} mode="toolbox" />
      <ResetRow onReset={() => setS(INITIAL)} />
    </Stage>
  );
}
