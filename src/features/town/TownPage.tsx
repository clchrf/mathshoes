import { Navigate, useParams } from 'react-router-dom';
import { activityFor } from '../../world/activities';
import { ActivityHeader, ItemNotFound, useRecordRecent } from '../toolbox/activityKit';
import { DoneBar } from '../world/DoneBar';
import { exitFor, useFromToday } from '../world/worldNav';
import { PLACES } from './places';
import './town.css';

/** Other names of a town place (the world's activity list may use them). */
const ALIASES: Record<string, string> = { elevator: 'lift' };

/**
 * /town/:placeId — one place of 小鎮 (hosted by 藍鵲查查 in the world).
 * Everyday situations where the math happens; no score, timer or prize.
 * Back goes to 小鎮 (or 今天的冒險); 「我玩好了」 ends the visit.
 */
export function TownPage() {
  const { placeId = '' } = useParams();
  const fromToday = useFromToday();
  const place = PLACES.find((p) => p.id === placeId);
  const alias = place ? Object.keys(ALIASES).find((k) => ALIASES[k] === place.id) : undefined;
  const activity = place ? (activityFor('town', place.id) ?? (alias ? activityFor('town', alias) : undefined)) : undefined;
  const exit = activity || fromToday ? exitFor(activity, fromToday) : { to: '/place/town', label: '回到小鎮' };
  useRecordRecent('town', place?.id, place?.title, `/town/${placeId}`);

  if (ALIASES[placeId]) return <Navigate to={`/town/${ALIASES[placeId]}${fromToday ? '?from=today' : ''}`} replace />;
  return (
    <main id="main" className="page activity activity--town">
      {place ? (
        <>
          <ActivityHeader backTo={exit.to} backLabel={exit.label} title={place.title} purpose={place.purpose} foldPurpose />
          <place.Component key={place.id} />
          <DoneBar activity={activity} />
        </>
      ) : (
        <ItemNotFound backTo={exit.to} backLabel={exit.label} />
      )}
    </main>
  );
}
