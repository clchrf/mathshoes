// /place/:placeId — one place of the world: its backdrop, its ONE host with
// a greeting (spoken on arrival), and its activities as big cards. The best
// next activities come first (journey.rankActivities); at most six show,
// the rest wait behind 更多. Nothing is ever locked.
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { SceneBackdrop } from '../../components/scenes/SceneBackdrop';
import { DARK_BACKDROPS, type PlaceId } from '../../components/scenes/places';
import { WORLD_PLACE_BY_ID, type WorldPlace } from '../../world/places';
import { activitiesIn } from '../../world/activities';
import { rankActivities } from '../../world/journey';
import { useProgress } from '../progress/ProgressContext';
import { NotFoundPage } from '../../app/NotFoundPage';
import { ActivityTiles } from './ActivityTiles';
import { HostLine } from './HostLine';
import { isAvailable } from './available';
import { backdropOf } from './worldNav';
import './world.css';

export function PlacePage() {
  const { placeId = '' } = useParams();
  const place = WORLD_PLACE_BY_ID[placeId as PlaceId] as WorldPlace | undefined;
  if (!place) return <NotFoundPage />;
  return <PlaceView key={place.id} place={place} />;
}

function PlaceView({ place }: { place: WorldPlace }) {
  const { progress } = useProgress();
  const [now] = useState(() => Date.now());
  const activities = useMemo(
    () => rankActivities({ now, activities: activitiesIn(place.id).filter(isAvailable), skills: progress.skills, activityLog: progress.activityLog }),
    [now, place.id, progress.skills, progress.activityLog],
  );
  const backdrop = backdropOf(place.id);
  return (
    <main id="main" className={`place place--${place.id}`} data-place={place.id}>
      <section className="place__scene" aria-labelledby="place-title">
        <SceneBackdrop scene={backdrop} className="place__backdrop">
          <div className="place__hero" data-tone={DARK_BACKDROPS.has(backdrop) ? 'dark' : 'light'}>
            <h1 id="place-title" className="place__title">
              <Zh>{place.name}</Zh>
            </h1>
            <HostLine host={place.host} text={place.greeting} arrive="once" pose="wave" size={150} shoes={place.host === 'frog'} className="place__host" />
          </div>
        </SceneBackdrop>
      </section>
      <section className="place__activities" aria-labelledby="place-activities">
        <h2 id="place-activities" className="sr-only">{`${place.name}的活動`}</h2>
        {activities.length ? (
          <ActivityTiles activities={activities} label={`${place.name}的活動`} />
        ) : (
          <p className="place__empty">
            <Zh speak>這裡的活動還在準備中。</Zh>
          </p>
        )}
      </section>
    </main>
  );
}
