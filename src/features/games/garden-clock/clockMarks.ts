// Which hint marks the clock shows (ClockFace marks), by task, hint level and
// the child's turns. Kept apart from the picture so tests can check it alone.
import type { ClockJump, ClockMarks } from '../../../components/manipulatives';
import { hourOf, isHalf, type HoursTask, type ReadTask, type SetTask } from '../../../engine/math/gardenClock';

/** Hint marks on the clock for a task at `hint` (none once solved, except the numbered jumps). */
export function clockMarks(task: ReadTask | SetTask | HoursTask, hint: number, turns: number, solved: boolean): ClockMarks {
  if (task.kind === 'read') {
    if (solved) return {};
    const h = hourOf(task.at);
    if (isHalf(task.at)) return { sector: hint >= 3 ? [h, h + 1] : null, ghostHour: hint >= 4 ? h : null };
    return { hourHalo: hint >= 3, pointer: hint >= 4 };
  }
  if (task.kind === 'set') return { ringNumber: !solved && hint >= 3 ? task.to : null };
  const jumps: ClockJump[] = [];
  for (let k = 0; k < turns; k++) jumps.push({ from: task.from + k, label: solved ? k + 1 : hint >= 4 && k === 0 ? 1 : undefined });
  if (!solved && hint >= 3) for (let k = turns; k < task.answer; k++) jumps.push({ from: task.from + k, planned: true });
  return { jumps };
}
