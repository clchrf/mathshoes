// 一題一頁, printed (/grownups/one-page/print): one problem per A4 page (or
// two), big type with zhuyin (it follows the site's 注音 setting, like the
// other printables), the four steps as empty boxes to tick with a pencil,
// and a large blank space to draw and calculate in.
import { useState } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { Segmented } from '../../components/accessibility/Controls';
import { childProblems, loadSet, problemLines } from './store';
import { STEPS } from './steps';
import '../grownups/grownups.css';
import '../printables/printables.css';
import './onepage.css';

type PerPage = 1 | 2;

export function OnePagePrint() {
  const [problems] = useState(() => childProblems(loadSet()));
  const [perPage, setPerPage] = useState<PerPage>(1);

  if (!problems.length) {
    return (
      <div className="panel stack">
        <h1>
          <Zh>印出來</Zh>
        </h1>
        <p>
          <Zh>還沒有題目。先在「一題一頁」貼上學習單的題目，再回來印。</Zh>
        </p>
        <div>
          <LinkButton to="/grownups/one-page" label="回到一題一頁" icon="arrow-left" variant="primary" />
        </div>
      </div>
    );
  }

  const papers: Array<Array<{ text: string; n: number }>> = [];
  problems.forEach((text, i) => {
    if (i % perPage === 0) papers.push([]);
    papers[papers.length - 1].push({ text, n: i + 1 });
  });

  return (
    <div className="op-print">
      <div className="no-print stack">
        <div>
          <LinkButton to="/grownups/one-page" label="回到一題一頁" icon="arrow-left" variant="quiet" />
        </div>
        <h1>
          <Zh>印出來：一題一頁</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>每一題都是大字，旁邊有四個小方格（讀題、圈數字、算、檢查），下面留了畫一畫、算一算的空白。</Zh>
        </p>
        <div className="panel print-options">
          <Segmented
            legend="一頁印幾題"
            options={[
              { value: 1, label: '一頁一題' },
              { value: 2, label: '一頁兩題' },
            ]}
            value={perPage}
            onChange={(v) => setPerPage(v)}
          />
          <div className="row">
            <Button label="列印" icon="print" variant="primary" size="lg" onClick={() => window.print()} />
            <span className="muted">
              <Zh>A4 直印，黑白印也看得清楚。注音跟著網站的注音設定。</Zh>
            </span>
          </div>
        </div>
        <h2 className="gu-small-title">
          <Zh>預覽</Zh>
        </h2>
      </div>
      <div className="op-papers">
        {papers.map((sheet, k) => (
          <div key={k} className={`op-paper op-paper--${perPage}`}>
            <div className="op-paper__inner">
              {sheet.map(({ text, n }) => (
                <ProblemSheet key={n} text={text} n={n} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProblemSheet({ text, n }: { text: string; n: number }) {
  return (
    <section className="op-sheet" aria-label={`第 ${n} 題`}>
      <p className="op-sheet__no">
        <Zh>{`第 ${n} 題`}</Zh>
      </p>
      <div className="op-sheet__text">
        {problemLines(text).map((line, i) =>
          line ? (
            <p key={i}>
              <Zh>{line}</Zh>
            </p>
          ) : (
            <span key={i} className="op-card__gap" aria-hidden="true" />
          ),
        )}
      </div>
      <ol className="op-sheet__steps list-plain">
        {STEPS.map((s) => (
          <li key={s}>
            <span className="op-sheet__box" aria-hidden="true" />
            <Zh>{s}</Zh>
          </li>
        ))}
      </ol>
      <div className="op-sheet__space">
        <span className="op-sheet__space-label">
          <Zh>畫一畫、算一算</Zh>
        </span>
      </div>
    </section>
  );
}
