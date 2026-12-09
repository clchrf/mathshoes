import { Button } from '../../../components/accessibility/Button';
import { Segmented } from '../../../components/accessibility/Controls';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'numberrods',
  title: '數字積木',
  description: '把 1 到 10 的數字積木排成兩排，比比看哪一排長，也看看怎麼組成一個數。',
  order: 40,
};

/** Each row holds at most this many units so it fits the track. */
export const ROD_ROW_MAX = 20;
const ROW_NAMES = ['上排', '下排'] as const;

interface RodState {
  rows: [number[], number[]];
  active: 0 | 1;
}
const INITIAL: RodState = { rows: [[3, 4], [7]], active: 0 };

const sum = (r: number[]) => r.reduce((a, b) => a + b, 0);

/** A number rod: n unit segments in one bar, with its numeral. */
function Rod({ n }: { n: number }) {
  return (
    <span className="rod" style={{ width: `${(n / ROD_ROW_MAX) * 100}%` }} role="img" aria-label={`${n} 的積木`} data-speak={`${n}`} data-speak-kind="content">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="rod__unit" aria-hidden="true" />
      ))}
      <span className="rod__num num" aria-hidden="true">
        {n}
      </span>
    </span>
  );
}

export default function Tool() {
  const [s, setS] = usePersistentState<RodState>('tool:numberrods', INITIAL);
  const rows = s.rows;
  const activeRow = rows[s.active];
  const room = ROD_ROW_MAX - sum(activeRow);

  const setRow = (i: 0 | 1, row: number[]) => {
    const next: [number[], number[]] = [rows[0], rows[1]];
    next[i] = row;
    setS({ ...s, rows: next });
  };

  const a = sum(rows[0]);
  const b = sum(rows[1]);
  const compare = a === 0 && b === 0 ? '' : a === b ? `上排 ${a}，下排 ${b}，一樣長。` : `上排 ${a}，下排 ${b}，${a > b ? '上排' : '下排'}比較長。`;

  return (
    <Stage label="數字積木">
      <Segmented
        legend="積木要放到"
        options={ROW_NAMES.map((name, i) => ({ value: i as 0 | 1, label: name }))}
        value={s.active}
        onChange={(active) => setS({ ...s, active })}
      />
      <div className="rod-picker" role="group" aria-label="選一根數字積木">
        {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="btn rod-pick"
            disabled={n > room}
            aria-label={`把 ${n} 的積木放到${ROW_NAMES[s.active]}`}
            data-speak={`${n}`}
            data-speak-kind="ui"
            onClick={() => setRow(s.active, [...activeRow, n])}
          >
            <span className="rod-pick__bar" aria-hidden="true">
              {Array.from({ length: n }, (_, i) => (
                <span key={i} />
              ))}
            </span>
            <span className="num">{n}</span>
          </button>
        ))}
      </div>

      <div className="rod-rows">
        {rows.map((row, i) => (
          <div key={i} className={`rod-row ${s.active === i ? 'is-active' : ''}`}>
            <div className="rod-row__head">
              <span className="rod-row__name">
                <Zh>{ROW_NAMES[i]}</Zh>
                {s.active === i && (
                  <span className="tag">
                    <Zh>放在這裡</Zh>
                  </span>
                )}
              </span>
              <Button label="拿走最後一根" icon="undo" variant="quiet" disabled={row.length === 0} onClick={() => setRow(i as 0 | 1, row.slice(0, -1))} />
            </div>
            <div className="rod-track">
              {row.length === 0 ? (
                <span className="rod-track__empty">
                  <Zh>這一排還是空的</Zh>
                </span>
              ) : (
                row.map((n, k) => <Rod key={k} n={n} />)
              )}
            </div>
            {row.length > 0 && <Equation text={row.length > 1 ? `${row.join('＋')}＝${sum(row)}` : `${sum(row)}`} size="md" />}
          </div>
        ))}
        <div className="rod-scale num" aria-hidden="true">
          {[0, 5, 10, 15, 20].map((v) => (
            <span key={v} style={{ left: `${(v / ROD_ROW_MAX) * 100}%` }}>
              {v}
            </span>
          ))}
        </div>
      </div>
      {compare && (
        <p className="tool-summary" aria-live="polite" data-speak={compare} data-speak-kind="content">
          <Zh>{compare}</Zh>
        </p>
      )}
      <ResetRow onReset={() => setS({ rows: [[], []], active: 0 })} label="全部清空" />
    </Stage>
  );
}
