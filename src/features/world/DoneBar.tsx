// 「我做完了」 for town places and the older playground games, which have no
// end of their own: the child says when they are done (owner decision
// 2026-12-20: it records that the activity was done, never right/wrong). It logs the activity for today (so 今天的冒險 ticks the
// stop) and goes back to the day's route or to the activity's place.
// Bottom right, where "forward" always is (CLAUDE.md §5).
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/accessibility/Button';
import type { Activity } from '../../world/activities';
import { useProgress } from '../progress/ProgressContext';
import { exitFor, useFromToday } from './worldNav';
import './world.css';

export function DoneBar({ activity }: { activity: Activity | undefined }) {
  const navigate = useNavigate();
  const fromToday = useFromToday();
  const { logActivity } = useProgress();
  if (!activity) return null;
  const exit = exitFor(activity, fromToday);
  return (
    <div className="done-bar">
      <Button
        label="我做完了"
        icon="check"
        size="lg"
        onClick={() => {
          logActivity(activity.id);
          navigate(exit.to);
        }}
      />
    </div>
  );
}
