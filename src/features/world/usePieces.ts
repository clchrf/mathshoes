// 一小段 for the town places and the older playground games (TODO 18). They
// run round after round (one customer, one bus, one dig…) with no end of
// their own; usePieces counts the rounds the child FINISHED and, after
// `pieceSize` of them (設定 › 學習方式, the same setting lessons use), the
// activity shows the same end as lessons (PieceEnd → ChunkEnd): one sentence
// of the math that was found, 休息一下｜動一動｜換一個｜再一小段.
//
// A round counts when the child moves on from it solved (a skipped or
// half-done round is not counted, and solving, undoing and solving the same
// round again counts once). The count is saved next to the activity's own
// state, so a reload shows the same stop. With 一小段一小段學 off nothing
// changes for the child: no count, no 完成這一小段, no end.
import { useCallback, useEffect, useRef } from 'react';
import { useSettings } from '../settings/SettingsContext';
import { useProgress } from '../progress/ProgressContext';
import { usePersistentState } from '../toolbox/activityKit';
import { activityFor, type Activity } from '../../world/activities';

/** What is saved: rounds finished in this piece, and whether its end is showing. */
export interface PieceCount {
  done: number;
  ended: boolean;
}
const START: PieceCount = { done: 0, ended: false };

export interface Pieces {
  /** the activity (for 換一個 and today's log) */
  activity: Activity | undefined;
  /** show the end of the piece instead of the activity */
  ended: boolean;
  /** solving the round on screen finishes the piece: its "next" button reads 完成這一小段 */
  last: boolean;
  /**
   * The child moves on to a new round. `start` sets up the new round (always
   * called, so it is ready behind the end); `completed` = the round being left
   * was solved.
   */
  next: (completed: boolean, start: () => void) => void;
  /** 再一小段: back to the activity, counting from zero again */
  more: () => void;
}

/** Where the count is saved: next to the activity's own state (town:bus → town:bus:piece). */
export const pieceKey = (kind: 'town' | 'classic', ref: string) => `${kind === 'town' ? 'town' : 'play'}:${ref}:piece`;

/**
 * @param kind 'town' (a 數鞋小鎮 place) or 'classic' (an older playground game)
 * @param ref  the place / game id, e.g. 'bus', 'applebox'
 * @param rounds a fixed number of rounds per piece for an activity whose round
 *   is already a short piece of its own (數字拼圖: one board of five pairs);
 *   otherwise the 設定 piece size (2, 3 or 5).
 */
export function usePieces(kind: 'town' | 'classic', ref: string, rounds?: number): Pieces {
  const { settings } = useSettings();
  const { logActivity } = useProgress();
  const [saved, setSaved] = usePersistentState<PieceCount>(pieceKey(kind, ref), START);
  const on = settings.shortPieces;
  const size = rounds ?? settings.pieceSize;
  const done = Math.max(0, Math.floor(saved.done));
  const ended = on && saved.ended === true;
  const activity = activityFor(kind, ref);

  const next = useCallback(
    (completed: boolean, start: () => void) => {
      start();
      if (!on || !completed) return;
      if (done + 1 >= size) {
        setSaved({ done: 0, ended: true });
        // like the end of a v2 game: today's route counts this activity as done
        if (activity) logActivity(activity.id);
      } else setSaved({ done: done + 1, ended: false });
    },
    [on, done, size, setSaved, activity, logActivity],
  );

  // After 再一小段, reading (and the scanning light) starts at the activity again.
  const resumed = useRef(false);
  const more = useCallback(() => {
    resumed.current = true;
    setSaved(START);
  }, [setSaved]);
  useEffect(() => {
    if (ended || !resumed.current) return;
    resumed.current = false;
    const stage = document.querySelector<HTMLElement>('main .activity-stage');
    if (!stage) return;
    if (!stage.hasAttribute('tabindex')) stage.setAttribute('tabindex', '-1');
    stage.focus({ preventScroll: true });
    // the stage is often taller than the screen: only bring its top back into view
    if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView?.({ block: 'start' });
  }, [ended]);

  return { activity, ended, last: on && done + 1 >= size, next, more };
}
