// Which hint marks the clock shows (ClockFace marks), by task, hint level and
// the child's turns. Kept apart from the picture so tests can check it alone.
//   five   hint 3: the minutes outside each numeral the long hand has passed
//          (5, 10 …) and a dashed ? at the one it points at; hint 4 rings the
//          last of them. Never the answer's number before it is found.
//   read   the same minutes (one-minute times: up to the numeral passed), and
//          the room between the short hand's two numerals shaded; hint 4 adds
//          the short hand where it was at the whole hour (dashed) and, for a
//          one-minute time, dots on the small ticks after the numeral passed.
//   set    hint 3: the minutes at every numeral and a dashed long hand where
//          the long hand should go (the target is the question).
// Once a time is read, the minutes up to the long hand stay (the counting).
import type { ClockMarks, ClockMinuteLabel } from '../../../components/manipulatives';
import { hourOf, minuteOf, type MinutesTask } from '../../../engine/math/clockMinutes';

/** The minutes at numerals 1 … n (5, 10, …). */
const fives = (n: number): ClockMinuteLabel[] => Array.from({ length: n }, (_, i) => ({ at: i + 1, text: String(5 * (i + 1)) }));
/** The small ticks after the numeral passed, up to the long hand. */
const ones = (m: number) => Array.from({ length: m % 5 }, (_, i) => 5 * Math.floor(m / 5) + i + 1);

export function minuteMarks(task: MinutesTask, hint: number, solved: boolean): ClockMarks {
  if (task.kind === 'set') return solved || hint < 3 ? {} : { minuteLabels: fives(11), ghostMinute: minuteOf(task.to) };
  const m = minuteOf(task.at);
  const k = Math.floor(m / 5);
  const onNumeral = m % 5 === 0;
  if (solved) return { minuteLabels: fives(k), tickDots: onNumeral ? [] : ones(m) };
  if (hint < 3) return {};
  const labels = onNumeral ? [...fives(k - 1), { at: k, text: '?' }] : fives(k);
  if (hint >= 4 && onNumeral && k > 1) labels[k - 2] = { ...labels[k - 2], ring: true };
  const marks: ClockMarks = { minuteLabels: labels };
  if (task.kind === 'read') {
    const h = hourOf(task.at);
    marks.sector = [h, h + 1];
    if (hint >= 4) {
      marks.ghostHour = h;
      if (!onNumeral) marks.tickDots = ones(m);
    }
  }
  return marks;
}
