// The place-value mat for 聽數字裝箱: tens column LEFT (standing blue
// TenBars), ones column RIGHT (yellow UnitDots: place value), one floor line under both.
// Built from the manipulative assets (TenBar, UnitDot) laid out in HTML so it
// can reflow at 320px:
// - tens come in groups of five bars (the five inside the tens, like
//   PlaceValueMat's five-gap); on a narrow mat the second group wraps ABOVE
//   the first (stacked), so 7 tens reads "five and two" either way
// - ones sit on the floor, stacked: rows of five from the bottom up, each ten
//   of ones in its own block (ART_DIRECTION §9: ones sit on the bottom line)
// - when ten ones are on the mat, that ten is outlined (it can be packed)
// Digits appear under the columns only when `digits` is given (after 確定).
import type { CSSProperties, ReactNode } from 'react';
import { TenBar } from '../../../components/manipulatives/TenBar';
import { UnitDot } from '../../../components/manipulatives/UnitDot';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { piecesText } from '../../../engine/math/packTens';

export interface MatProps {
  tens: number;
  ones: number;
  size?: 'lg' | 'md' | 'sm';
  /** digits under the columns (after a confirm); null = hidden */
  digits?: { tens: string; ones: string } | null;
  /** hint: the spoken name split over the two columns, e.g. ['四十', '二'] */
  split?: [string, string] | null;
  /** hint: number the tens bars 1, 2, 3… */
  countMarks?: boolean;
  /** click-to-speak the pieces (off in "what number is this?" tasks) */
  speakable?: boolean;
  /** controls under each column (拿走｜加) */
  controls?: { tens: ReactNode; ones: ReactNode };
  /** the newest ten bar just packed (a one-shot highlight) */
  freshTen?: boolean;
  className?: string;
}

const chunks = (n: number, size: number) => Array.from({ length: Math.ceil(n / size) }, (_, i) => Math.min(size, n - i * size));

export function Mat({ tens, ones, size = 'lg', digits = null, split = null, countMarks = false, speakable = true, controls, freshTen = false, className }: MatProps) {
  const label = piecesText({ tens, ones });
  const style = { '--ten-groups': Math.max(1, Math.ceil(tens / 5)) } as CSSProperties;
  return (
    <div className={['pt-matbox', `pt-matbox--${size}`, className].filter(Boolean).join(' ')}>
      <figure
        className="pt-mat"
        style={style}
        role="group"
        aria-label={label}
        data-tens={tens}
        data-ones={ones}
        data-speak={speakable ? label : undefined}
        data-speak-kind={speakable ? 'content' : undefined}
      >
        <span className="pt-cell pt-head pt-c1" aria-hidden="true">
          <Zh>十位</Zh>
        </span>
        <span className="pt-cell pt-head pt-c3" aria-hidden="true">
          <Zh>個位</Zh>
        </span>
        <span className="pt-divider" aria-hidden="true" />

        {split && (
          <>
            <span className="pt-cell pt-split pt-c1" data-part="split-tens">
              {split[0] ? <Zh>{split[0]}</Zh> : null}
            </span>
            <span className="pt-cell pt-split pt-c3" data-part="split-ones">
              {split[1] ? <Zh>{split[1]}</Zh> : null}
            </span>
          </>
        )}

        <span className="pt-cell pt-body pt-tens pt-c1" aria-hidden="true">
          {chunks(tens, 5).map((count, g) => (
            <span key={g} className="pt-five">
              {Array.from({ length: count }, (_, i) => {
                const k = g * 5 + i;
                return (
                  <span key={k} className={`pt-bar${freshTen && k === tens - 1 ? ' pt-bar--fresh' : ''}`} data-ten={k + 1}>
                    <TenBar orientation="vertical" />
                    {countMarks && <span className="pt-mark num">{k + 1}</span>}
                  </span>
                );
              })}
            </span>
          ))}
        </span>
        <span className="pt-cell pt-body pt-ones pt-c3" aria-hidden="true">
          {chunks(ones, 10).map((count, c) => (
            <span key={c} className={`pt-ten-of-ones${c === 0 && ones >= 10 ? ' pt-ten-of-ones--full' : ''}`}>
              {Array.from({ length: count }, (_, i) => (
                <span key={i} className="pt-dot" data-one={c * 10 + i + 1} style={{ gridRow: i < 5 ? 2 : 1, gridColumn: (i % 5) + 1 }}>
                  <UnitDot tone="place" />
                </span>
              ))}
            </span>
          ))}
        </span>

        <span className="pt-cell pt-digit pt-c1 num" data-digit="tens" aria-hidden={digits ? undefined : true}>
          {digits?.tens ?? ''}
        </span>
        <span className="pt-cell pt-digit pt-c3 num" data-digit="ones" aria-hidden={digits ? undefined : true}>
          {digits?.ones ?? ''}
        </span>

        {controls && (
          <>
            <span className="pt-cell pt-ctrl pt-c1">{controls.tens}</span>
            <span className="pt-cell pt-ctrl pt-c3">{controls.ones}</span>
          </>
        )}
      </figure>
    </div>
  );
}
