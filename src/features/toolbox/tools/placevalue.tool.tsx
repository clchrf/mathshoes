import { Stepper } from '../../../components/accessibility/Controls';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { fromPlaceValue, numberToChinese } from '../../../engine/math/numbers';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'placevalue',
  title: '位值表',
  description: '在百位、十位、個位放數字，看看組成的數怎麼念。',
  order: 80,
};

interface PlaceState {
  hundreds: number;
  tens: number;
  ones: number;
}
const INITIAL: PlaceState = { hundreds: 0, tens: 3, ones: 4 };

/** Left → right: 百位｜十位｜個位 (ones always on the RIGHT). */
const PLACES: Array<{ key: keyof PlaceState; name: string; unit: string }> = [
  { key: 'hundreds', name: '百位', unit: '百' },
  { key: 'tens', name: '十位', unit: '十' },
  { key: 'ones', name: '個位', unit: '一' },
];

export default function Tool() {
  const [s, setS] = usePersistentState<PlaceState>('tool:placevalue', INITIAL);
  const n = fromPlaceValue(s.tens, s.ones, s.hundreds);
  const reading = numberToChinese(n);
  const parts = `${s.hundreds} 個百、${s.tens} 個十、${s.ones} 個一`;

  return (
    <Stage label="位值表">
      <table className="pv-table">
        <caption className="sr-only">位值表</caption>
        <thead>
          <tr>
            {PLACES.map((p) => (
              <th key={p.key} scope="col">
                <Zh>{p.name}</Zh>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {PLACES.map((p) => (
              <td key={p.key} className="num" data-speak={`${p.name} ${s[p.key]}`} data-speak-kind="content">
                {s[p.key]}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div className="pv-result" aria-live="polite">
        <p className="big-number" data-speak={String(n)} data-speak-kind="content">
          <span className="num">{n}</span>
        </p>
        <p className="pv-reading" data-speak={reading} data-speak-kind="content">
          <span className="muted">
            <Zh>念作</Zh>
          </span>{' '}
          <Zh>{reading}</Zh>
        </p>
        <p className="tool-summary">
          <Zh>{`${parts}，是 ${n}`}</Zh>
        </p>
      </div>
      <div className="pv-steppers">
        {PLACES.map((p) => (
          <Stepper
            key={p.key}
            label={p.name}
            value={s[p.key]}
            min={0}
            max={9}
            onChange={(v) => setS({ ...s, [p.key]: v })}
            decreaseLabel={`${p.name}少一`}
            increaseLabel={`${p.name}多一`}
          />
        ))}
      </div>
      <ResetRow onReset={() => setS(INITIAL)} />
    </Stage>
  );
}
