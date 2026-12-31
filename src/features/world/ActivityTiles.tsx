// The doors of a place: one big card per activity (picture + name). First
// tap chooses it (reads the host's invitation and shows it), 進去 enters —
// choose, then confirm (CLAUDE.md §5). Nothing is ever locked; the first
// cards are the best next ones, the rest wait behind 更多.
import { useState } from 'react';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import type { Activity } from '../../world/activities';
import { ActivityPicture } from './ActivityPicture';
import { tileNameWords } from './tileNames';
import { activityHref } from './worldNav';
import { LIGHT_LABELS, lightLevel } from '../town/townLogic';
import { useTown } from '../town/townProgress';

export function ActivityTiles({ activities, max = 6, label, tone }: { activities: Activity[]; max?: number; label: string; tone?: 'light' | 'dark' }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? activities : activities.slice(0, max);
  const hidden = activities.length - shown.length;
  const { helps } = useTown();
  // a town shop the child has helped at says so (開門了、有客人了…); one that
  // hasn't says nothing — no "not yet" labels on the map (CLAUDE.md §7.1-10)
  const moodOf = (a: Activity) => {
    const level = a.kind === 'town' ? lightLevel(helps[a.ref] ?? 0) : 0;
    return level > 0 ? LIGHT_LABELS[level] : null;
  };
  return (
    <div className="world-tiles" data-tone={tone}>
      <ul className="world-tiles__grid list-plain" aria-label={label}>
        {shown.map((a) => {
          const on = selected === a.id;
          const mood = moodOf(a);
          return (
            <li key={a.id} className={on ? 'world-tile is-selected' : 'world-tile'} data-activity={a.id}>
              <button
                type="button"
                className="world-tile__pick"
                aria-pressed={on}
                onClick={() => setSelected(a.id)}
                data-speak={mood ? `${a.name}，${mood}。${a.invite}` : `${a.name}。${a.invite}`}
                data-speak-kind="content"
              >
                <ActivityPicture activity={a} />
                <span className="world-tile__name">
                  <Zh words center>
                    {tileNameWords(a.name)}
                  </Zh>
                </span>
                {mood && (
                  <span className="world-tile__mood">
                    <Zh>{mood}</Zh>
                  </span>
                )}
              </button>
              {on && (
                <div className="world-tile__go">
                  <p className="world-tile__invite">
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
        <div className="world-tiles__more">
          <Button label="更多" icon="plus" size="lg" onClick={() => setShowAll(true)} />
        </div>
      )}
    </div>
  );
}
