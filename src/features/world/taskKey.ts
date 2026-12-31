// Which task a v2 game is on, read from its saved state, so the GameShell can
// tell "a new task appeared" from "the child changed something in this task"
// without every game reporting it (ARCHITECTURE_V2 §3: the shell owns the
// frame). Games keep their place in a few common fields: `done` (tasks finished
// in this piece) with `task`, `index` (position in a fixed list), or `seq`.
// A board that never changes task (走步道: one continuous path) has none of
// them, so the shell treats it as one long task.

/** The fields that move only when the child goes on to another task. */
const POSITION_KEYS = ['level', 'done', 'index', 'seq'] as const;

/** A string that changes exactly when the game shows another task ('' before anything is saved). */
export function taskKeyOf(state: Record<string, unknown> | undefined): string {
  if (!state) return '';
  const parts = POSITION_KEYS.map((k) => (typeof state[k] === 'number' ? String(state[k]) : ''));
  let task = '';
  if (state.task !== undefined) {
    try {
      task = JSON.stringify(state.task);
    } catch {
      task = '';
    }
  }
  return `${parts.join(':')}|${task}`;
}
