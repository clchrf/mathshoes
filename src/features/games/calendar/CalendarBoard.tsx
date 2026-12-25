// The pictures of 月曆: a strip of day cards (rung 0) and a sample month page
// (rungs 1–3). Both are material the child reads, like a clock's numerals:
// the day numbers and the weekday header show, but no name, speech text or
// mark ever says which day is 明天／昨天, which day is circled, or the answer
// (src/engine/math/calendar.ts). The marks are shapes (rings, dashed boxes,
// dots), never colour alone, and they are aria-hidden.
import type { ReactNode } from 'react';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { NEUTRAL } from '../../../design/palette';
import {
  STRIP_LABEL,
  WEEKDAY_CHARS,
  cardWords,
  dayWord,
  monthGrid,
  monthWord,
  pageLabel,
  stripCards,
  weekdayWord,
  type NearTask,
  type PageMarks,
  type SampleMonth,
  type Weekday,
} from '../../../engine/math/calendar';

/** The frog sticker on the pretend 今天 (a small head; it only breathes and blinks). */
export function TodaySticker({ size = 26 }: { size?: number }) {
  return (
    <span className="cal-sticker" aria-hidden="true">
      <FrogMascot mood="default" size={size} lively={false} />
    </span>
  );
}

/** A day card's face: the weekday on top (星期／三 may break into two lines), then the day. */
export function cardFace(c: { day: number; wd: Weekday; today: boolean }, tag?: string): { top: ReactNode; day: ReactNode; foot: ReactNode } {
  return {
    top: (
      <span className="cal-day__wd">
        <Zh words center>{`星期 ${WEEKDAY_CHARS[c.wd]}`}</Zh>
      </span>
    ),
    day: (
      <span className="cal-day__num">
        <span className="num">{c.day}</span>
        <Zh>{'日'}</Zh>
      </span>
    ),
    foot: c.today ? (
      <span className="cal-day__tag" data-today="true">
        <TodaySticker size={22} />
        <Zh>{'今天'}</Zh>
      </span>
    ) : tag ? (
      <span className="cal-day__tag" data-found={tag}>
        <Zh>{tag}</Zh>
      </span>
    ) : null,
  };
}

/** Under the strip (hint 3): an arrow of time, 比較早 on the left, 比較晚 on the right. */
export function TimeArrow() {
  return (
    <div className="cal-arrow" data-mark="time-arrow">
      <span className="cal-arrow__end">
        <Zh>{'比較早'}</Zh>
      </span>
      <span className="cal-arrow__line" />
      <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" focusable="false">
        <path d="M2 2 L14 8 L2 14" fill="none" stroke={NEUTRAL.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="cal-arrow__end">
        <Zh>{'比較晚'}</Zh>
      </span>
    </div>
  );
}

/** Rung 0's strip (not the card question, whose cards are the answer options). */
export function DayStrip({ task, solved }: { task: NearTask; solved: boolean }) {
  const cards = stripCards(task);
  const tagOf = (i: number) => (solved && i === task.at - 1 ? '昨天' : solved && i === task.at + 1 ? '明天' : undefined);
  return (
    <ol className="cal-strip" aria-label={STRIP_LABEL}>
      {cards.map((c, i) => {
        const face = cardFace(c, tagOf(i));
        const words = cardWords(c, tagOf(i));
        return (
          <li key={i} className={`cal-day${c.today ? ' cal-day--today' : ''}`} data-card={i} data-speak={words} data-speak-kind="content">
            <span className="sr-only">{words}</span>
            <span className="cal-day__face" aria-hidden="true">
              {face.top}
              {face.day}
              {face.foot}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * The month page: a real table (caption, a header cell per weekday, a cell
 * per day) that a screen reader can walk. The circled day, the hint marks and
 * the dots are shapes only; only the frog's day says 今天 (it is given).
 */
export function MonthPage({ cal, marks }: { cal: SampleMonth; marks: PageMarks }) {
  const grid = monthGrid(cal);
  return (
    <div className="cal-page">
      <table className="cal-month" data-rows={grid.length}>
        <caption className="cal-month__caption">
          <span className="cal-month__title" data-mark={marks.title ? 'title' : undefined} data-speak={monthWord(cal.month)} data-speak-kind="content">
            <span className="num">{cal.month}</span>
            <Zh>{'月'}</Zh>
          </span>
          <span className="cal-month__sample">
            <Zh>{'示範月曆'}</Zh>
          </span>
          <span className="sr-only">{pageLabel(cal)}</span>
        </caption>
        <thead>
          <tr>
            {WEEKDAY_CHARS.map((ch, w) => (
              <th key={w} scope="col" abbr={weekdayWord(w)} data-wd={w} data-col={marks.col === w ? 'true' : undefined} data-speak={weekdayWord(w)} data-speak-kind="content">
                <span aria-hidden="true">
                  <Zh>{ch}</Zh>
                </span>
                <span className="sr-only">{weekdayWord(w)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((row, r) => (
            <tr key={r}>
              {row.map((d, w) => {
                // the lit column runs from its header down to row `colRow`
                const col = marks.col === w && r <= marks.colRow ? (r === marks.colRow ? 'end' : 'true') : undefined;
                return d === null ? (
                  <td key={w} className="cal-cell cal-cell--empty" data-col={col} />
                ) : (
                  <td
                    key={w}
                    className="cal-cell"
                    data-day={d}
                    data-col={col}
                    data-ring={marks.ring === d ? 'true' : undefined}
                    data-focus={marks.focus === d ? 'true' : undefined}
                    data-today={marks.today === d ? 'true' : undefined}
                    data-speak={marks.today === d ? `${dayWord(d)}，今天` : dayWord(d)}
                    data-speak-kind="content"
                  >
                    <span className="cal-cell__num num">{d}</span>
                    {marks.today === d && (
                      <>
                        <TodaySticker size={20} />
                        <span className="sr-only">今天</span>
                      </>
                    )}
                    {marks.dots.includes(d) && <span className="cal-cell__dot" data-dot="true" aria-hidden="true" />}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {marks.today !== null && (
        <p className="cal-page__legend">
          <TodaySticker size={22} />
          <Zh>{'青蛙貼紙：今天'}</Zh>
        </p>
      )}
    </div>
  );
}
