// 指定今天的冒險 (家長角落 › assign, 大人指定練習): a grown-up chooses up to
// three activities that come first in the child's 今天的冒險, every day, until
// they change it or press 清除指定 (e.g. to follow what school teaches this
// week). The whole corner is behind 大人確認. Each activity is a checkbox card
// (keyboard, one-key scanning and large buttons work; nothing to drag), in a
// group per place of the child's world, with its plain purpose line. 試用中
// activities are listed but cannot be chosen yet, with the reason.
import { useId, useMemo, useState } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button } from '../../components/accessibility/Button';
import { Icon } from '../../components/accessibility/Icon';
import { PlaceBadge } from '../../components/scenes/PlaceBadge';
import { TRIAL_NOTE, type Activity } from '../../world/activities';
import { MAX_ASSIGNED, canAssign, pickAssigned, purposeLine } from '../../world/assigned';
import { WORLD_PLACES, WORLD_PLACE_BY_ID, type WorldPlace } from '../../world/places';
import { availableActivities } from '../world/available';
import { clearAssigned, loadAssigned, saveAssigned } from '../world/assignedStore';
import './grownups.css';
import './assign.css';

const TRIAL_REASON = '還沒有人審過數學和注音，審好以後才能指定。';
const FULL_REASON = `已經選了 ${MAX_ASSIGNED} 個，先取消一個才能換。`;

function PickCard({ activity, order, full, onToggle }: { activity: Activity; order: number; full: boolean; onToggle: () => void }) {
  const base = useId();
  const on = order > 0;
  const trial = !canAssign(activity);
  const disabled = trial || (full && !on);
  const why = trial ? TRIAL_REASON : disabled ? FULL_REASON : null;
  const ids = { name: `${base}-name`, order: `${base}-order`, purpose: `${base}-purpose`, why: `${base}-why` };
  const described = [on && ids.order, ids.purpose, trial && ids.why].filter(Boolean).join(' ');
  const cls = ['as-pick', on ? 'is-on' : '', disabled ? 'is-off' : ''].filter(Boolean).join(' ');
  return (
    <li>
      {/* a tap on a card that cannot be chosen says why (the input gets no click, the label does) */}
      <label className={cls} data-activity={activity.id} data-speak={why ? `${activity.name}。${why}` : activity.name} data-speak-kind="ui">
        <input type="checkbox" className="sr-only" checked={on} disabled={disabled} onChange={onToggle} aria-labelledby={ids.name} aria-describedby={described} />
        <span className="as-pick__box" aria-hidden="true">
          {on && <Icon name="check" size={24} />}
        </span>
        <span className="as-pick__text">
          <span className="as-pick__head">
            <Zh id={ids.name} className="as-pick__name">
              {activity.name}
            </Zh>
            {on && (
              <span className="as-pick__tag as-pick__tag--order">
                <Zh id={ids.order}>{`排第 ${order} 個`}</Zh>
              </span>
            )}
            {trial && (
              <span className="as-pick__tag">
                <Zh>{TRIAL_NOTE}</Zh>
              </span>
            )}
          </span>
          <Zh id={ids.purpose} className="as-pick__purpose">
            {purposeLine(activity.purpose)}
          </Zh>
          {trial && (
            <Zh id={ids.why} className="as-pick__why">
              {TRIAL_REASON}
            </Zh>
          )}
        </span>
      </label>
    </li>
  );
}

function PlaceGroup({ place, activities, ids, full, open, onToggle }: { place: WorldPlace; activities: Activity[]; ids: string[]; full: boolean; open: boolean; onToggle: (a: Activity) => void }) {
  // initial state only: after that the grown-up opens and closes it
  const [initiallyOpen] = useState(open);
  const chosenHere = activities.filter((a) => ids.includes(a.id)).length;
  const count = `${activities.length} 個活動${chosenHere ? `，選了 ${chosenHere} 個` : ''}`;
  return (
    <details id={`assign-${place.id}`} className="gu-strand as-place" open={initiallyOpen} data-scan-block={place.name}>
      <summary className="gu-strand__summary" data-speak={`${place.name}。${count}`} data-speak-kind="ui">
        <PlaceBadge place={place.id} size={48} className="as-place__badge" />
        <span className="gu-strand__heading">
          <h3 className="as-place__name">
            <Zh>{place.name}</Zh>
          </h3>
          {/* two short pieces that each stay whole when the line wraps */}
          <span className="gu-strand__counts">
            <Zh>{`${activities.length} 個活動`}</Zh>
            {chosenHere > 0 && (
              <>
                <span className="gu-strand__sep" aria-hidden="true">
                  ·
                </span>
                <span className="sr-only">，</span>
                <Zh>{`選了 ${chosenHere} 個`}</Zh>
              </>
            )}
          </span>
        </span>
      </summary>
      <div className="gu-strand__body">
        <fieldset className="as-place__set">
          <legend className="sr-only">{`${place.name}的活動`}</legend>
          <ul className="as-picks list-plain">
            {activities.map((a) => (
              <PickCard key={a.id} activity={a} order={ids.indexOf(a.id) + 1} full={full} onToggle={() => onToggle(a)} />
            ))}
          </ul>
        </fieldset>
      </div>
    </details>
  );
}

export function AssignPage() {
  const activities = useMemo(() => availableActivities(), []);
  // picks that no longer count (removed, or 試用中 now) are left out quietly
  const [ids, setIds] = useState<string[]>(() => pickAssigned(loadAssigned(), activities).map((a) => a.id));
  const [said, setSaid] = useState('');
  const [openAt] = useState(() => new Set(ids.map((id) => activities.find((a) => a.id === id)?.placeId)));
  const byId = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);
  const chosen = ids.map((id) => byId.get(id)).filter((a): a is Activity => !!a);
  const full = ids.length >= MAX_ASSIGNED;

  const change = (next: string[], message: string) => {
    setIds(next);
    saveAssigned(next);
    setSaid(message);
  };
  const toggle = (a: Activity) => {
    if (ids.includes(a.id)) change(ids.filter((id) => id !== a.id), `取消了「${a.name}」。`);
    else if (!full && canAssign(a)) change([...ids, a.id], `「${a.name}」排第 ${ids.length + 1} 個。`);
  };
  const clear = () => {
    setIds([]);
    clearAssigned();
    setSaid('已經清除指定。今天的冒險照平常安排。');
  };

  // reviewed ones first in each place, 試用中 after (as a place lists them)
  const groups = WORLD_PLACES.map((place) => ({
    place,
    list: activities.filter((a) => a.placeId === place.id).sort((x, y) => Number(!!x.trial) - Number(!!y.trial)),
  })).filter((g) => g.list.length);

  return (
    <div className="stack-lg gu-assign">
      <div className="gu-intro">
        <h1>
          <Zh>指定今天的冒險</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>{`學校這週在教什麼，可以讓孩子先練什麼。選 1～${MAX_ASSIGNED} 個活動，孩子的「今天的冒險」每天都會先走這幾站，其他照平常安排，一天的長度不變。指定會一直留著，直到在這裡改掉，或按「清除指定」。`}</Zh>
        </p>
        <p className="muted">
          <Zh>孩子不會被要求一定要做。路線上這幾站叫「練一練」，不會說是大人指定的；選 1 或 2 個時，路線後面還有「你來選」。首頁的每個地點都隨時可以進去。這些活動的紀錄和平常完全一樣。</Zh>
        </p>
      </div>

      <section className="panel as-now" aria-labelledby="as-now-title">
        <h2 id="as-now-title">
          <Zh>現在指定的活動</Zh>
        </h2>
        {chosen.length ? (
          <ol className="as-now__list list-plain">
            {chosen.map((a, i) => (
              <li key={a.id} className="as-now__item">
                <span className="as-now__n num">{i + 1}</span>
                <span className="as-now__name">
                  <Zh>{a.name}</Zh>
                </span>
                <span className="as-now__place muted">
                  <Zh>{WORLD_PLACE_BY_ID[a.placeId].name}</Zh>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p>
            <Zh>還沒有指定。今天的冒險照平常安排。</Zh>
          </p>
        )}
        <p className="muted">
          <Zh>{full ? `已經選滿 ${MAX_ASSIGNED} 個。想換一個，先取消一個。` : `最多選 ${MAX_ASSIGNED} 個，照選的順序排在最前面。`}</Zh>
        </p>
        <p className="as-now__said" role="status">
          {said && <Zh>{said}</Zh>}
        </p>
        <div className="row">
          <Button label="清除指定" icon="close" variant="ghost" disabled={!chosen.length} disabledSpeak="還沒有指定。" onClick={clear} />
        </div>
      </section>

      <section className="stack" aria-labelledby="as-pick-title">
        <h2 id="as-pick-title">
          <Zh>選活動</Zh>
        </h2>
        <p className="muted">
          <Zh>{`照孩子世界裡的地點分好，按一下選取，再按一下取消。「${TRIAL_NOTE}」的活動${TRIAL_REASON}`}</Zh>
        </p>
        <div className="gu-strands">
          {groups.map(({ place, list }) => (
            <PlaceGroup key={place.id} place={place} activities={list} ids={ids} full={full} open={openAt.has(place.id)} onToggle={toggle} />
          ))}
        </div>
      </section>
    </div>
  );
}
