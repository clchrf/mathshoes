import { useState } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { Segmented, Switch } from '../../components/accessibility/Controls';
import { generateWorksheet, nextSeed, type RegroupMode, type WorksheetOp, type WorksheetProblem } from '../../engine/math/worksheet';
import { loadJSON, saveJSON } from '../../engine/persistence/storage';
import './worksheet.css';

/**
 * 紙本直式學習單. Same place-value layout as the website's 直式運算板:
 * ones RIGHT, tens LEFT, one big square per digit. Deterministic from a seed.
 */
type Version = 'grid' | 'place' | 'carry' | 'borrow' | 'plain';

const VERSION_LABELS: Record<Version, string> = {
  grid: '大方格直式學習單',
  place: '位值提示版',
  carry: '進位提示版',
  borrow: '退位提示版',
  plain: '無數學提示版',
};
const VERSION_DESC: Record<Version, string> = {
  grid: '每個數字都有大方格，也有位值名稱和小格子',
  place: '上面寫著十位、個位',
  carry: '十位上面有進位格',
  borrow: '十位和個位上面有退位格',
  plain: '一樣的排法，沒有提示',
};

interface SheetOptions {
  op: WorksheetOp;
  regroup: RegroupMode;
  count: number;
  version: Version;
  answerKey: boolean;
  seed: number;
}

const DEFAULTS: SheetOptions = { op: '+', regroup: 'mixed', count: 6, version: 'grid', answerKey: false, seed: 2024 };

function sanitize(o: Partial<SheetOptions>): SheetOptions {
  const s = { ...DEFAULTS, ...o };
  if (s.op !== '+' && s.op !== '-') s.op = '+';
  if (!['with', 'without', 'mixed'].includes(s.regroup)) s.regroup = 'mixed';
  if (![4, 6, 8, 10, 12].includes(s.count)) s.count = 6;
  if (!(s.version in VERSION_LABELS)) s.version = 'grid';
  if (s.op === '+' && s.version === 'borrow') s.version = 'carry';
  if (s.op === '-' && s.version === 'carry') s.version = 'borrow';
  if (!Number.isInteger(s.seed) || s.seed < 0) s.seed = DEFAULTS.seed;
  return s;
}

function digits(n: number): [string, string] {
  return [n >= 10 ? String(Math.floor(n / 10) % 10) : '', String(n % 10)];
}

function Problem({ p, index, version, withAnswers }: { p: WorksheetProblem; index: number; version: Version; withAnswers: boolean }) {
  const showHead = version === 'grid' || version === 'place';
  const squares = version === 'grid';
  const carryBoxes = p.op === '+' && (version === 'grid' || version === 'carry');
  const borrowBoxes = p.op === '-' && (version === 'grid' || version === 'borrow');
  const [at, ao] = digits(p.a);
  const [bt, bo] = digits(p.b);
  const [rt, ro] = digits(p.answer);
  const sign = p.op === '+' ? '＋' : '－';
  const show = (v: string) => (withAnswers ? v : '');
  const cell = (v: string, kind: 'digit' | 'ans') => <span className={`ws-cell ws-cell--${kind} ${squares || kind === 'ans' ? 'is-square' : ''}`}>{v}</span>;
  const record = (v: string, on: boolean, tag?: string) =>
    on ? (
      <span className="ws-cell ws-cell--record is-square">
        {tag && <span className="ws-tag">{tag}</span>}
        {v}
      </span>
    ) : (
      <span className="ws-cell ws-cell--record" />
    );
  return (
    <li className="ws-problem" aria-label={`第${index + 1}題：${p.a}${sign}${p.b}`}>
      <span className="ws-problem__no num">({index + 1})</span>
      <div className="ws-grid">
        {showHead && (
          <>
            <span />
            <span className="ws-head">
              <Zh noZhuyin>十位</Zh>
            </span>
            <span className="ws-head">
              <Zh noZhuyin>個位</Zh>
            </span>
          </>
        )}
        {(carryBoxes || borrowBoxes || withAnswers) && (
          <>
            <span />
            {record(
              p.op === '+' ? show(p.carry ? String(p.carry) : '') : show(p.borrowedTens !== null ? String(p.borrowedTens) : ''),
              carryBoxes || borrowBoxes || (withAnswers && (p.op === '+' ? p.carry > 0 : p.borrowedTens !== null)),
            )}
            {record(p.op === '-' ? show(p.borrowedOnes !== null ? String(p.borrowedOnes) : '') : '', borrowBoxes || (withAnswers && p.borrowedOnes !== null), borrowBoxes ? '10＋' : undefined)}
          </>
        )}
        <span />
        {cell(at, 'digit')}
        {cell(ao, 'digit')}
        <span className="ws-sign">{sign}</span>
        {cell(bt, 'digit')}
        {cell(bo, 'digit')}
        <span className="ws-rule" />
        <span />
        {cell(show(rt), 'ans')}
        {cell(show(ro), 'ans')}
      </div>
    </li>
  );
}

function Sheet({ problems, opts, withAnswers }: { problems: WorksheetProblem[]; opts: SheetOptions; withAnswers: boolean }) {
  const title = `${opts.op === '+' ? '直式加法' : '直式減法'}學習單${withAnswers ? '：答案頁' : ''}`;
  return (
    <section className={`ws-sheet ${withAnswers ? 'ws-sheet--answers' : ''}`} aria-label={title}>
      <header className="ws-sheet__head">
        <h2 className="ws-sheet__title">
          <Zh>{title}</Zh>
        </h2>
        {!withAnswers && (
          <p className="ws-sheet__name">
            <Zh>名字</Zh>
            <span className="ws-line" />
            <Zh>日期</Zh>
            <span className="ws-line" />
          </p>
        )}
      </header>
      <ol className="ws-problems">
        {problems.map((p, i) => (
          <Problem key={`${p.a}${p.op}${p.b}${i}`} p={p} index={i} version={opts.version} withAnswers={withAnswers} />
        ))}
      </ol>
      <footer className="ws-sheet__foot">
        <Zh>{'可以一起用積木、數線、直式運算板或其他輔助工具，不需要放棄它們。'}</Zh>
        <span className="num"> mathshoes #{opts.seed}</span>
      </footer>
    </section>
  );
}

export function WorksheetPage() {
  const [opts, setOptsRaw] = useState<SheetOptions>(() => sanitize(loadJSON<Partial<SheetOptions>>('worksheet-options', DEFAULTS)));
  const setOpts = (patch: Partial<SheetOptions>) => {
    const next = sanitize({ ...opts, ...patch });
    setOptsRaw(next);
    saveJSON('worksheet-options', next);
  };
  const problems = generateWorksheet({ op: opts.op, regroup: opts.regroup, count: opts.count, seed: opts.seed });
  const regroupWord = opts.op === '+' ? '進位' : '退位';
  const versions: Version[] = opts.op === '+' ? ['grid', 'place', 'carry', 'plain'] : ['grid', 'place', 'borrow', 'plain'];

  return (
    <div className="worksheet-page">
      <div className="no-print stack">
        <div>
          <LinkButton to="/grownups/print" label="回到列印" icon="arrow-left" variant="quiet" />
        </div>
        <h1>
          <Zh>紙本直式學習單</Zh>
        </h1>
        <p>
          <Zh speak>選好題目，看下面的預覽，再按「列印」。學習單的排法和網站上的直式板一樣：個位在右邊，十位在左邊。</Zh>
        </p>
        <p className="panel panel--accent">
          <Zh speak>寫的時候可以一起用積木、數線、直式運算板或其他輔助工具，不需要放棄它們。字寫得大或小、整齊或不整齊都沒關係，大方格就是為了讓寫字輕鬆一點。</Zh>
        </p>

        <div className="ws-options panel">
          <Segmented
            legend="算法"
            options={[
              { value: '+', label: '加法' },
              { value: '-', label: '減法' },
            ]}
            value={opts.op}
            onChange={(op) => setOpts({ op: op as WorksheetOp })}
          />
          <Segmented
            legend={`要不要${regroupWord}`}
            options={[
              { value: 'with', label: `需要${regroupWord}` },
              { value: 'without', label: `不需要${regroupWord}` },
              { value: 'mixed', label: '混合' },
            ]}
            value={opts.regroup}
            onChange={(regroup) => setOpts({ regroup: regroup as RegroupMode })}
          />
          <Segmented
            legend="題數"
            options={[4, 6, 8, 10, 12].map((n) => ({ value: n, label: `${n} 題` }))}
            value={opts.count}
            onChange={(count) => setOpts({ count: Number(count) })}
          />
          <Segmented
            legend="版本"
            options={versions.map((v) => ({ value: v, label: VERSION_LABELS[v], description: VERSION_DESC[v] }))}
            value={opts.version}
            onChange={(version) => setOpts({ version: version as Version })}
          />
          <Switch label="附上答案頁" description="答案印在第二頁" checked={opts.answerKey} onChange={(answerKey) => setOpts({ answerKey })} />
          <div className="row">
            <Button label="換一組題目" icon="replay" onClick={() => setOpts({ seed: nextSeed(opts.seed) })} />
            <Button label="列印" icon="print" variant="primary" size="lg" onClick={() => window.print()} />
          </div>
        </div>

        <h2>
          <Zh>預覽</Zh>
        </h2>
      </div>

      <div className="ws-preview">
        <Sheet problems={problems} opts={opts} withAnswers={false} />
        {opts.answerKey && <Sheet problems={problems} opts={opts} withAnswers />}
      </div>
    </div>
  );
}
