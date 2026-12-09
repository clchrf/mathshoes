import { Button } from '../../../components/accessibility/Button';
import { Segmented, Switch } from '../../../components/accessibility/Controls';
import { NumberLine } from '../../../components/math/NumberLine';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { numberToChinese } from '../../../engine/math/numbers';
import { moveOnLine } from '../../../engine/math/operations';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'numberline',
  title: '數線',
  description: '讓小青蛙在數線上前後移動，看見數的大小和位置。',
  order: 60,
};

type Range = 10 | 20 | 100;
type Labels = 'all' | 'fives' | 'tens' | 'ends' | 'none';

interface LineState {
  max: Range;
  at: number;
  labels: Labels;
  showValue: boolean;
}
const INITIAL: LineState = { max: 10, at: 0, labels: 'all', showValue: true };

const LABEL_OPTIONS: Array<{ value: Labels; label: string }> = [
  { value: 'all', label: '每個數' },
  { value: 'fives', label: '每 5 個' },
  { value: 'tens', label: '每 10 個' },
  { value: 'ends', label: '只有頭尾' },
  { value: 'none', label: '不顯示' },
];

/** Which numbers get a written label. */
export function visibleLabels(max: number, labels: Labels): number[] {
  const all = Array.from({ length: max + 1 }, (_, i) => i);
  switch (labels) {
    case 'all':
      return max > 20 ? all.filter((v) => v % 10 === 0) : all;
    case 'fives':
      return all.filter((v) => v % 5 === 0);
    case 'tens':
      return all.filter((v) => v % 10 === 0);
    case 'ends':
      return [0, max];
    case 'none':
      return [];
  }
}

export default function Tool() {
  const [s, setS] = usePersistentState<LineState>('tool:numberline', INITIAL);
  const at = Math.min(s.at, s.max);
  const options = LABEL_OPTIONS.filter((o) => (s.max === 100 ? o.value !== 'all' : o.value !== 'tens' || s.max === 20));
  const labels = options.some((o) => o.value === s.labels) ? s.labels : options[0].value;
  const move = (d: number) => setS({ ...s, at: moveOnLine(at, d, 0, s.max) });
  const steps = s.max === 100 ? [-10, -1, 1, 10] : [-1, 1];

  return (
    <Stage label="數線">
      <Segmented
        legend="數線的範圍"
        options={[
          { value: 10 as Range, label: '0 到 10' },
          { value: 20 as Range, label: '0 到 20' },
          { value: 100 as Range, label: '0 到 100' },
        ]}
        value={s.max}
        onChange={(max) => setS({ ...s, max, at: Math.min(at, max) })}
      />
      <div className={`tool-line tool-line--${s.max}`}>
        <NumberLine min={0} max={s.max} frogAt={at} hideLabelsExcept={visibleLabels(s.max, labels)} label={`數線，從 0 到 ${s.max}`} />
      </div>
      {s.showValue ? (
        <p className="big-number" aria-live="polite" data-speak={`小青蛙在 ${at}`} data-speak-kind="content">
          <span className="num">{at}</span>
          <span className="big-number__word">
            <Zh>{numberToChinese(at)}</Zh>
          </span>
        </p>
      ) : (
        <p className="tool-summary">
          <Zh>小青蛙在哪個數？先想一想。</Zh>
        </p>
      )}
      <div className="move-buttons" role="group" aria-label="移動小青蛙">
        <div className="move-buttons__back">
          {steps
            .filter((d) => d < 0)
            .map((d) => (
              <Button key={d} label={`往左 ${-d}`} icon="arrow-left" size="lg" disabled={at + d < 0} onClick={() => move(d)} />
            ))}
        </div>
        <div className="move-buttons__forward">
          {steps
            .filter((d) => d > 0)
            .map((d) => (
              <Button key={d} label={`往右 ${d}`} iconAfter="arrow-right" size="lg" disabled={at + d > s.max} onClick={() => move(d)} />
            ))}
        </div>
      </div>
      <div className="tool-controls">
        <Segmented legend="數字標示" options={options} value={labels} onChange={(l) => setS({ ...s, labels: l })} />
        <Switch label="顯示小青蛙的位置" checked={s.showValue} onChange={(showValue) => setS({ ...s, showValue })} />
      </div>
      <ResetRow onReset={() => setS(INITIAL)} />
    </Stage>
  );
}
