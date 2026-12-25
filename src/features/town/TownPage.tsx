import { Navigate, useParams } from 'react-router-dom';
import { ActivityExit, ActivityHeader, ItemNotFound, useRecordRecent } from '../toolbox/activityKit';
import { activityFor } from '../../world/activities';
import { exitFor, useFromToday } from '../world/worldNav';
import { DoneBar } from '../world/DoneBar';
import { PLACES } from './places';
import './town.css';

/**
 * A 數鞋小鎮 place (bus stop, shoe cabinet…). The town's front door is now the
 * 小鎮 place on the pond map (/place/town), so /town redirects there and
 * 返回 goes back to it (or to 今天的冒險 when the child came from there).
 */
export function TownPage() {
  const { placeId } = useParams();
  const place = placeId ? PLACES.find((p) => p.id === placeId) : undefined;
  const back = exitFor(activityFor('town', placeId ?? '') ?? activityFor('town', 'bus'), useFromToday());
  useRecordRecent('town', place?.id, place?.title, `/town/${placeId ?? ''}`);

  if (!placeId) return <Navigate to="/place/town" replace />;
  return (
    <main id="main" className="page activity activity--town">
      {place ? (
        <>
          <ActivityHeader title={place.title} purpose={place.purpose} done={<DoneBar activity={activityFor('town', place.id)} />} />
          {/* its own file, loaded on first use: the whole page waits for it (app/Layout.tsx), so nothing jumps */}
          <place.Component key={place.id} />
          <ActivityExit backTo={back.to} backLabel={back.label} />
        </>
      ) : (
        <ItemNotFound backTo={back.to} backLabel={back.label} />
      )}
    </main>
  );
}
