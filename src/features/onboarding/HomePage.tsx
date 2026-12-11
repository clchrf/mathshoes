// The child's home (BLUEPRINT §4.2): only three things. The frog, wearing
// its shoes, says one line (spoken on arrival when allowed, else a big 聽);
// one big 出發 (today's adventure; the very first time, a walk with the frog
// at /explore); and the places of the world. A place is chosen first (its
// name and its host's greeting), then entered with 進去 or a second tap.
// Wide screens show the world map with the places as buttons over it;
// phones get the same places as a two-column list of badges.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LinkButton } from '../../components/accessibility/Button';
import { PlaceBadge } from '../../components/scenes/PlaceBadge';
import { WorldMap } from '../../components/scenes/WorldMap';
import { WORLD_MAP_SPOTS, type PlaceId } from '../../components/scenes/places';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { HOME_PLACES, WORLD_PLACE_BY_ID } from '../../world/places';
import { dailyCap, dayTimeUp } from '../../world/journey';
import { useProgress } from '../progress/ProgressContext';
import { isFirstVisit } from './firstVisit';
import { useSettings } from '../settings/SettingsContext';
import { loadExploreRun } from '../assessment/exploreRun';
import { HostFigure, HostLine } from '../world/HostLine';
import { loadDayClock, loadJourneyDay } from '../world/dayStore';
import '../world/world.css';
import './home.css';

/** Reading order on the map: top row left → right, then the path, then the bottom row. */
const MAP_ORDER: PlaceId[] = ['night', 'shop', 'warehouse', 'path', 'garden', 'town'];
/** The list on phones: the five places, then the frog's shop. */
const LIST_ORDER: PlaceId[] = [...HOME_PLACES, 'shop'];

/** Tap area of each place on the map, in % of the map box (covers the drawing and its name). */
const HIT: Record<PlaceId, { w: number; h: number }> = {
  path: { w: 50, h: 16 },
  night: { w: 23, h: 26 },
  warehouse: { w: 23, h: 26 },
  garden: { w: 23, h: 24 },
  town: { w: 23, h: 24 },
  shop: { w: 17, h: 24 },
};
/** room for the name label under the drawing, in % of the map height */
const LABEL_H = 8;

export function HomePage() {
  const navigate = useNavigate();
  const { progress } = useProgress();
  const { settings } = useSettings();
  const [selected, setSelected] = useState<PlaceId | null>(null);
  const [now] = useState(() => Date.now());

  const run = loadExploreRun();
  const exploring = !!run && (run.phase === 'demo' || run.phase === 'task');
  const first = isFirstVisit(progress) || exploring;
  const ended = !!loadJourneyDay(now)?.endedAt;
  const timeUp = settings.breakReminder !== false && dayTimeUp(loadDayClock(), now, dailyCap(settings));
  const line = exploring
    ? '我們的步道還沒走完，繼續走吧！'
    : first
      ? '嗨！我是小青蛙。我們一起走一段步道，好嗎？'
      : timeUp || ended
        ? '今天先到這裡，明天見！'
        : '嗨！今天想去哪裡？按出發，我帶你走。';

  const choose = (id: PlaceId) => {
    if (selected === id) navigate(`/place/${id}`);
    else setSelected(id);
  };
  const chosen = selected ? WORLD_PLACE_BY_ID[selected] : null;

  return (
    <main id="main" className="home">
      <h1 className="sr-only">數鞋：學數學的一小步</h1>
      <div className="home__inner">
        <section className="home__hello" aria-label="小青蛙">
          <HostLine host="frog" text={line} pose="wave" shoes size={210} layout="stack" className="home__frog" />
          <LinkButton to={first ? '/explore' : '/today'} label="出發" iconAfter="arrow-right" variant="primary" size="xl" className="home__go" />
        </section>

        <section className="home__world" aria-labelledby="home-places-title">
          <h2 id="home-places-title" className="sr-only">
            想去哪裡？
          </h2>

          {/* wide screens: the map, with HTML buttons over each place */}
          <div className="home-map">
            <WorldMap width={640} className="home-map__art" />
            {MAP_ORDER.map((id) => {
              const spot = WORLD_MAP_SPOTS[id];
              const hit = HIT[id];
              const top = spot.y - hit.h / 2;
              const style = { left: `${spot.x - hit.w / 2}%`, top: `${top}%`, width: `${hit.w}%`, height: `${spot.below + LABEL_H - top}%` };
              const place = WORLD_PLACE_BY_ID[id];
              return (
                <button
                  key={id}
                  type="button"
                  className="home-map__spot"
                  style={style}
                  aria-pressed={selected === id}
                  onClick={() => choose(id)}
                  data-place={id}
                  data-speak={`${place.name}。${place.greeting}`}
                  data-speak-kind="content"
                >
                  <span className="home-map__label">
                    <Zh>{place.name}</Zh>
                  </span>
                </button>
              );
            })}
          </div>

          {/* phones: the same places as big badges */}
          <ul className="home-places list-plain">
            {LIST_ORDER.map((id) => {
              const place = WORLD_PLACE_BY_ID[id];
              return (
                <li key={id} className={selected === id ? 'home-places__item is-selected' : 'home-places__item'}>
                  <button
                    type="button"
                    className="home-places__pick"
                    aria-pressed={selected === id}
                    onClick={() => choose(id)}
                    data-place={id}
                    data-speak={`${place.name}。${place.greeting}`}
                    data-speak-kind="content"
                  >
                    <PlaceBadge place={id} size={112} />
                    <span className="home-places__name">
                      <Zh>{place.name}</Zh>
                    </span>
                  </button>
                  {selected === id && (
                    <div className="home-places__go">
                      <p className="home-places__greeting">
                        <Zh>{place.greeting}</Zh>
                      </p>
                      <LinkButton to={`/place/${id}`} label="進去" iconAfter="arrow-right" variant="primary" size="lg" block />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {chosen && (
            <div className="home-chosen" aria-live="polite">
              <span className="home-chosen__host" aria-hidden="true">
                <HostFigure host={chosen.host} mood="happy" size={72} />
              </span>
              <div className="home-chosen__text">
                <p className="home-chosen__name">
                  <Zh>{chosen.name}</Zh>
                </p>
                <p className="home-chosen__greeting">
                  <Zh speak>{chosen.greeting}</Zh>
                </p>
              </div>
              <LinkButton to={`/place/${chosen.id}`} label="進去" iconAfter="arrow-right" variant="primary" size="lg" className="home-chosen__go" />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
