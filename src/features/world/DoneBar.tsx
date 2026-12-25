// 「我做完了」 for town places and the older playground games, which have no
// end of their own: the child says when they are done (owner decision
// 2026-12-20: it records that the activity was done, never right/wrong). It logs the activity for today (so 今天的冒險 ticks the
// stop) and goes back to the day's route or to the activity's place.
// It sits in the page's top bar (ActivityHeader `done`), at the right, never
// below the activity: there a double tap on the activity's own last button
// (發車, 下一個…) could land on it when the page grows and end the visit.
// It shows once the child has done something in the activity during this
// visit (visitWork.ts): before that there is nothing to record, and 返回 at
// the left is the way out. Its place in the bar is kept (hidden, not removed),
// so nothing moves when it appears.
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/accessibility/Button';
import type { Activity } from '../../world/activities';
import { useProgress } from '../progress/ProgressContext';
import { useVisitWork } from './visitWork';
import { exitFor, useFromToday } from './worldNav';
import './world.css';

export function DoneBar({ activity }: { activity: Activity | undefined }) {
  // one visit per activity: another activity on the same page starts afresh
  return activity ? <DoneButton key={activity.id} activity={activity} /> : null;
}

function DoneButton({ activity }: { activity: Activity }) {
  const navigate = useNavigate();
  const fromToday = useFromToday();
  const { logActivity } = useProgress();
  const worked = useVisitWork(activity.id);
  const exit = exitFor(activity, fromToday);
  return (
    <span className="done-bar" data-ready={worked} inert={!worked} aria-hidden={worked ? undefined : true}>
      <Button
        label="我做完了"
        icon="check"
        settle="leave"
        tabIndex={worked ? undefined : -1}
        onClick={() => {
          if (!worked) return;
          logActivity(activity.id);
          navigate(exit.to);
        }}
      />
    </span>
  );
}
