import type { ReactNode } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import './printables.css';

/**
 * One printable page: on screen a back link, a title, a short note, the
 * options and a 列印 button, then a paper preview. Only the paper prints.
 * The paper keeps the printable area's proportions (A4 minus margins) and
 * everything inside is sized in cqw, so what fits on screen fits on paper.
 */
export function PrintShell({
  title,
  intro,
  note,
  options,
  orientation = 'portrait',
  children,
}: {
  title: string;
  intro: string;
  /** an extra paragraph (e.g. why the board is a straight line) */
  note?: ReactNode;
  options?: ReactNode;
  orientation?: 'portrait' | 'landscape';
  children: ReactNode;
}) {
  return (
    <div className="print-page">
      <div className="no-print stack">
        <div>
          <LinkButton to="/grownups/print" label="回到列印" icon="arrow-left" variant="quiet" />
        </div>
        <h1>
          <Zh>{title}</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>{intro}</Zh>
        </p>
        {note}
        <div className="panel print-options">
          {options}
          <div className="row">
            <Button label="列印" icon="print" variant="primary" size="lg" onClick={() => window.print()} />
            <span className="muted">
              <Zh>{orientation === 'landscape' ? 'A4 橫印，黑白印也看得清楚。' : 'A4 直印，黑白印也看得清楚。'}</Zh>
            </span>
          </div>
        </div>
        <h2 className="gu-small-title">
          <Zh>預覽</Zh>
        </h2>
      </div>
      <div className={`print-paper print-paper--${orientation}`}>
        <div className={`print-sheet print-sheet--${orientation}`}>{children}</div>
      </div>
    </div>
  );
}
