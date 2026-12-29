// /today — 今天的冒險 (BLUEPRINT §4.3): a short route of stepping stones,
// warm-up → a new small step → you choose → today's finding. The frog
// stands on the stone we are at; tapping a stone shows it, and every stop
// has its own 出發. Stops tick off when their activity finished a piece
// today. After the day's suggested time the frog says goodbye for today —
// a gentle screen, never a lock (a grown-up can continue).
// Activities a grown-up chose (大人指定練習) are the first stones, called
// 練一練 like any other stop: the route never says who chose them.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { UiIcon } from '../../components/icons/UiIcon';
import { PlaceBadge } from '../../components/scenes/PlaceBadge';
import { TONE } from '../../components/scenes/sceneTones';
import { FROG, SCENE } from '../../design/palette';
import type { CastId } from '../../components/characters/cast';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { ACTIVITY_BY_ID, type Activity } from '../../world/activities';
import { sameAssigned } from '../../world/assigned';
import { WORLD_PLACE_BY_ID } from '../../world/places';
import { HOME_TASK_BY_ID, currentStop, dailyCap, dayTimeUp, endingFinding, homeTaskFor, planDay, stopDone, type HomeTask, type JourneyStop, type StopKind } from '../../world/journey';
import { useProgress } from '../progress/ProgressContext';
import { useSettings } from '../settings/SettingsContext';
import { ActivityPicture } from './ActivityPicture';
import { HostLine } from './HostLine';
import { loadAssigned } from './assignedStore';
import { availableActivities } from './available';
import { loadDayClock, loadJourneyDay, saveJourneyDay, type JourneyDay } from './dayStore';
import { activityHref } from './worldNav';
import './world.css';
import './today.css';

const ROUTE_COLORS = {
  '--stops': 4,
  '--route-water': SCENE.pond,
  '--route-stone': SCENE.path,
  '--route-stone-side': TONE.pathDeep,
  '--route-here': FROG.soft,
  '--route-here-side': FROG.body,
} as CSSProperties;

const STOP_LABEL: Record<StopKind, string> = {
  // a grown-up's pick: a calm name for what it is, not who chose it (PEDAGOGY.md §8.5)
  assigned: '練一練',
  warmup: '先暖身',
  main: '新的一步',
  choice: '你來選',
  ending: '今天的發現',
};
/** the same names with a space where a narrow stone may break the line (今天的／發現) */
const STOP_DISPLAY: Record<StopKind, string> = { ...STOP_LABEL, ending: '今天的 發現' };

function frogLine(stop: JourneyStop | undefined, index: number): string {
  switch (stop?.kind) {
    case 'assigned': {
      const a = ACTIVITY_BY_ID[stop.activityIds[0]];
      const where = a ? `去${WORLD_PLACE_BY_ID[a.placeId].name}` : '';
      return index === 0 ? `今天的冒險開始囉！我們先${where}練一練。` : `接下來${where}練一練。`;
    }
    case 'warmup':
      return '今天的冒險開始囉！我們先暖暖身。';
    case 'main': {
      const a = ACTIVITY_BY_ID[stop.activityIds[0]];
      return a ? `接下來去${WORLD_PLACE_BY_ID[a.placeId].name}，走新的一小步。` : '接下來，走新的一小步。';
    }
    case 'choice':
      return '換你選！你想去哪裡？';
    default:
      return '路走完了！來聽聽今天的發現。';
  }
}

export function TodayPage() {
  const { progress } = useProgress();
  const { settings } = useSettings();
  const [now] = useState(() => Date.now());
  const [day, setDay] = useState<JourneyDay>(() => {
    const plan = planDay({ now, activities: availableActivities(), skills: progress.skills, activityLog: progress.activityLog, assigned: loadAssigned() });
    const saved = loadJourneyDay(now);
    // the same day keeps its plan, unless a grown-up changed the picks since it was made
    // (then the route is planned again; the day's end and 再玩一下 stay as they were)
    if (saved && sameAssigned(saved.plan.assigned, plan.assigned)) return saved;
    return { plan, endedAt: saved?.endedAt ?? null, capOverride: saved?.capOverride ?? false };
  });
  useEffect(() => saveJourneyDay(day), [day]);

  const { plan } = day;
  const current = currentStop(plan, progress.activityLog, now, day.endedAt);
  const [viewing, setViewing] = useState(current);
  const ended = stopDone(plan.stops[plan.stops.length - 1], progress.activityLog, now, day.endedAt);
  const task = HOME_TASK_BY_ID[plan.homeTaskId] ?? homeTaskFor(plan.mainSkillId, now);
  const timeUp = settings.breakReminder !== false && !day.capOverride && !ended && dayTimeUp(loadDayClock(), now, dailyCap(settings));

  if (timeUp) {
    return (
      <main id="main" className="today">
        <div className="today__inner">
          <h1 className="sr-only">今天的冒險</h1>
          <section className="today-bye" aria-label="今天先到這裡">
            <HostLine host="frog" text="今天先到這裡，明天見！" mood="happy" pose="wave" size={168} layout="stack" />
            <HomeTaskCard task={task} />
            <div className="today-bye__actions">
              <LinkButton to="/" label="回到首頁" icon="home" variant="primary" size="lg" />
              <Button label="大人：再玩一下" variant="quiet" onClick={() => setDay({ ...day, capOverride: true })} />
            </div>
          </section>
        </div>
      </main>
    );
  }

  const stop = plan.stops[Math.min(viewing, plan.stops.length - 1)];
  return (
    <main id="main" className="today">
      <div className="today__inner">
        <h1 className="today__title">
          <Zh>今天的冒險</Zh>
        </h1>
        {!(ended && stop.kind === 'ending') && <HostLine host="frog" text={frogLine(plan.stops[current], current)} arrive="once" size={72} className="today__frog" />}

        <ol className="today-route list-plain" aria-label="今天的路線" style={ROUTE_COLORS}>
          {plan.stops.map((s, i) => {
            const done = stopDone(s, progress.activityLog, now, day.endedAt);
            const here = i === current;
            const names = s.activityIds.map((id) => ACTIVITY_BY_ID[id]?.name).filter(Boolean).join('、');
            const before = `第${i + 1}站：`;
            const after = `${names ? `，${names}` : ''}${done ? '，完成了' : ''}${here ? '，小青蛙在這裡' : ''}`;
            const name = `${before}${STOP_LABEL[s.kind]}${after}`;
            return (
              <li key={`${s.kind}-${i}`} className="today-stone" data-kind={s.kind} data-done={done || undefined} data-here={here || undefined}>
                <button type="button" className="today-stone__btn" aria-pressed={viewing === i} onClick={() => setViewing(i)} data-speak={name} data-speak-kind="ui">
                  <span className="today-stone__mark" aria-hidden="true">
                    <StopBadge stop={s} />
                    {done && (
                      <span className="today-stone__check">
                        <UiIcon name="check" size={18} />
                      </span>
                    )}
                  </span>
                  <span className="today-stone__ground" aria-hidden="true">
                    {here && <FrogMascot pose="stand" size={46} className="today-stone__frog" />}
                    <span className="today-stone__stone" />
                  </span>
                  {/* the name starts with the visible words (WCAG 2.5.3), the rest is for screen readers */}
                  <span className="sr-only">{before}</span>
                  <span className="today-stone__label">
                    <Zh words center>
                      {STOP_DISPLAY[s.kind]}
                    </Zh>
                  </span>
                  {after && <span className="sr-only">{after}</span>}
                </button>
              </li>
            );
          })}
        </ol>

        <StopCard
          key={viewing}
          stop={stop}
          index={viewing}
          isCurrent={viewing === current}
          done={stopDone(stop, progress.activityLog, now, day.endedAt)}
          finding={endingFinding(plan)}
          endingHost={WORLD_PLACE_BY_ID[plan.endingPlaceId].host}
          task={task}
          onEnd={() => setDay({ ...day, endedAt: Date.now() })}
        />
      </div>
    </main>
  );
}

function StopBadge({ stop }: { stop: JourneyStop }) {
  if (stop.kind === 'ending') {
    return (
      <span className="today-stone__home">
        <UiIcon name="home" size={30} />
      </span>
    );
  }
  const places = stop.activityIds.map((id) => ACTIVITY_BY_ID[id]?.placeId).filter(Boolean);
  if (places.length > 1) {
    return (
      <span className="today-stone__pair">
        {places.slice(0, 2).map((p, i) => (
          <PlaceBadge key={i} place={p} size={38} />
        ))}
      </span>
    );
  }
  return places[0] ? <PlaceBadge place={places[0]} size={56} /> : null;
}

function HomeTaskCard({ task }: { task: HomeTask }) {
  return (
    <aside className="home-task" aria-labelledby="home-task-title">
      <span className="home-task__icon" aria-hidden="true">
        <UiIcon name="home" size={30} />
      </span>
      <div className="home-task__body">
        <h2 id="home-task-title" className="home-task__title">
          <Zh>回家找一找</Zh>
        </h2>
        <p className="home-task__text">
          <Zh speak>{task.text}</Zh>
        </p>
      </div>
    </aside>
  );
}

function ActivityGo({ activity, primary }: { activity: Activity; primary: boolean }) {
  const place = WORLD_PLACE_BY_ID[activity.placeId];
  return (
    <>
      <div className="today-card__activity">
        <ActivityPicture activity={activity} className="today-card__picture" />
        <div className="today-card__about">
          <h3 className="today-card__name">
            <Zh>{activity.name}</Zh>
          </h3>
          <p className="today-card__place">
            <Zh>{place.name}</Zh>
          </p>
        </div>
      </div>
      <HostLine host={place.host} text={activity.invite} size={56} arrive={false} className="today-card__invite" />
      <div className="today-card__actions">
        <LinkButton to={activityHref(activity, true)} label="出發" iconAfter="arrow-right" variant={primary ? 'primary' : 'secondary'} size="xl" />
      </div>
    </>
  );
}

function StopCard({
  stop,
  index,
  isCurrent,
  done,
  finding,
  endingHost,
  task,
  onEnd,
}: {
  stop: JourneyStop;
  index: number;
  isCurrent: boolean;
  done: boolean;
  finding: string;
  endingHost: CastId;
  task: HomeTask;
  onEnd: () => void;
}) {
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string | null>(null);
  const options = useMemo(() => stop.activityIds.map((id) => ACTIVITY_BY_ID[id]).filter((a): a is Activity => !!a), [stop.activityIds]);
  const titleId = `today-stop-${index}`;

  if (stop.kind === 'ending' && done) {
    return (
      <section className="today-card today-card--ending" aria-labelledby={titleId}>
        <h2 id={titleId} className="sr-only">
          {STOP_LABEL.ending}
        </h2>
        <HostLine host={endingHost} text={finding} mood="happy" pose="jump" size={150} layout="stack" />
        <HomeTaskCard task={task} />
        <div className="today-card__actions">
          <LinkButton to="/" label="明天見" icon="home" variant="primary" size="xl" />
        </div>
      </section>
    );
  }

  return (
    <section className="today-card" aria-labelledby={titleId} data-kind={stop.kind}>
      <header className="today-card__head">
        <h2 id={titleId} className="today-card__title">
          <Zh>{STOP_LABEL[stop.kind]}</Zh>
        </h2>
        {done && (
          <span className="today-card__done">
            <UiIcon name="check" size={20} />
            <Zh>完成了</Zh>
          </span>
        )}
      </header>

      {(stop.kind === 'assigned' || stop.kind === 'warmup' || stop.kind === 'main') && options[0] && <ActivityGo activity={options[0]} primary={isCurrent && !done} />}

      {stop.kind === 'choice' && (
        <>
          <ul className="today-choice list-plain" aria-label="選一個">
            {options.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  className="today-choice__option"
                  aria-pressed={picked === a.id}
                  onClick={() => setPicked(a.id)}
                  data-speak={`${a.name}。${a.invite}`}
                  data-speak-kind="content"
                >
                  <ActivityPicture activity={a} />
                  <span className="today-choice__name">
                    <Zh>{a.name}</Zh>
                  </span>
                  <span className="today-choice__place">
                    <Zh>{WORLD_PLACE_BY_ID[a.placeId].name}</Zh>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {picked && ACTIVITY_BY_ID[picked] && (
            <HostLine host={WORLD_PLACE_BY_ID[ACTIVITY_BY_ID[picked].placeId].host} text={ACTIVITY_BY_ID[picked].invite} size={56} arrive={false} className="today-card__invite" live />
          )}
          <div className="today-card__actions">
            <Button
              label="出發"
              iconAfter="arrow-right"
              variant={isCurrent && !done ? 'primary' : 'secondary'}
              size="xl"
              disabled={!picked}
              onClick={() => picked && navigate(activityHref(ACTIVITY_BY_ID[picked], true))}
            />
          </div>
        </>
      )}

      {stop.kind === 'ending' && (
        <>
          <HostLine host={endingHost} text="今天的路走到這裡，一起來看看我們發現了什麼。" size={56} arrive={false} className="today-card__invite" />
          <div className="today-card__actions">
            <Button label="出發" iconAfter="arrow-right" variant={isCurrent ? 'primary' : 'secondary'} size="xl" onClick={onEnd} />
          </div>
        </>
      )}
    </section>
  );
}
