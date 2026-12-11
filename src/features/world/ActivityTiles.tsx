// The doors of a place: one big card per activity (picture + name). First
// tap chooses it (reads the host's invitation and shows it), 進去 enters —
// choose, then confirm (CLAUDE.md §5). Nothing is ever locked; the first
// cards are the best next ones, the rest wait behind 更多.
import { useState } from 'react';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import type { Activity } from '../../world/activities';
import { ActivityPicture } from './ActivityPicture';
import { activityHref } from './worldNav';

export function ActivityTiles({ activities, max = 6, label, tone }: { activities: Activity[]; max?: number; label: string; tone?: 'light' | 'dark' }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? activities : activities.slice(0, max);
  const hidden = activities.length - shown.length;
  return (
    <div className="activity-tiles" data-tone={tone}>
      <ul className="activity-tiles__grid list-plain" aria-label={label}>
        {shown.map((a) => {
          const on = selected === a.id;
          return (
            <li key={a.id} className={on ? 'activity-tile is-selected' : 'activity-tile'} data-activity={a.id}>
              <button
                type="button"
                className="activity-tile__pick"
                aria-pressed={on}
                onClick={() => setSelected(a.id)}
                data-speak={`${a.name}。${a.invite}`}
                data-speak-kind="content"
              >
                <ActivityPicture activity={a} />
                <span className="activity-tile__name">
                  <Zh>{a.name}</Zh>
                </span>
              </button>
              {on && (
                <div className="activity-tile__go">
                  <p className="activity-tile__invite">
                    <Zh>{a.invite}</Zh>
                  </p>
                  <LinkButton to={activityHref(a)} label="進去" iconAfter="arrow-right" variant="primary" size="lg" block />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <div className="activity-tiles__more">
          <Button label="更多" icon="plus" size="lg" onClick={() => setShowAll(true)} />
        </div>
      )}
    </div>
  );
}
