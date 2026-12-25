import { BallGroup, type Arrangement } from '../../../components/math/BallGroup';
import { Segmented, Stepper, Switch } from '../../../components/accessibility/Controls';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { numberToChinese } from '../../../engine/math/numbers';
import { useSettings } from '../../settings/SettingsContext';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'dotcards',
  title: '點數卡',
  description: '換不同的排法看同一個數，練習一眼看出有幾個。',
  order: 10,
};

const PATTERNS: Array<{ value: Arrangement; label: string }> = [
  { value: 'dice', label: '骰子排法' },
  { value: 'frame', label: '五個一排' },
  { value: 'pairs', label: '兩個一組' },
  { value: 'line', label: '排一排' },
  { value: 'scatter', label: '散開' },
];

interface DotState {
  n: number;
  pattern: Arrangement;
  showNumeral: boolean;
}
const INITIAL: DotState = { n: 5, pattern: 'dice', showNumeral: true };

export default function Tool() {
  const [s, setS] = usePersistentState<DotState>('tool:dotcards', INITIAL);
  const { settings } = useSettings();
  const size = settings.largeButtons ? 48 : 40;
  return (
    <Stage label="點數卡">
      <Segmented legend="排法" options={PATTERNS} value={s.pattern} onChange={(pattern) => setS({ ...s, pattern })} />
      <div className="tool-dotcard">
        <BallGroup count={s.n} arrangement={s.pattern} size={size} seed={s.n * 13 + 5} />
      </div>
      {s.showNumeral && (
        <p className="big-number" data-speak={String(s.n)} data-speak-kind="content">
          <span className="num">{s.n}</span>
          <span className="big-number__word">
            <Zh>{numberToChinese(s.n)}</Zh>
          </span>
        </p>
      )}
      <div className="tool-controls">
        <Stepper label="點的數量" value={s.n} min={1} max={10} onChange={(n) => setS({ ...s, n })} decreaseLabel="少一個" increaseLabel="多一個" size="lg" />
        <Switch label="顯示數字" checked={s.showNumeral} onChange={(showNumeral) => setS({ ...s, showNumeral })} />
      </div>
      <ResetRow onReset={() => setS(INITIAL)} />
    </Stage>
  );
}
