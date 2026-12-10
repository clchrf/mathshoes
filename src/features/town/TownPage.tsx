import { Link, useParams } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { FrogSays } from '../../components/branding/Brand';
import { ActivityHeader, ItemNotFound, useRecordRecent } from '../toolbox/activityKit';
import { Building } from './art';
import { useTownPreview } from './townPreviews';
import { COMING_SOON, PLACES } from './places';
import { LIGHT_LABELS, lightLevel } from './townLogic';
import { useTown } from './townProgress';
import './town.css';

const BACK = { backTo: '/town', backLabel: '回到小鎮' };

/**
 * 數鞋小鎮: everyday places where the math happens. Helping out lights the
 * shops up (participation, not correctness); there is no score, timer or prize.
 */
export function TownPage() {
  const { placeId } = useParams();
  const place = placeId ? PLACES.find((p) => p.id === placeId) : undefined;
  useRecordRecent('town', place?.id, place?.title, `/town/${placeId ?? ''}`);

  if (!placeId) return <TownMap />;
  return (
    <main id="main" className="page activity activity--town">
      {place ? (
        <>
          <ActivityHeader {...BACK} title={place.title} purpose={place.purpose} />
          <place.Component key={place.id} />
        </>
      ) : (
        <ItemNotFound {...BACK} />
      )}
    </main>
  );
}

function PlaceTile({ place: p, level }: { place: (typeof PLACES)[number]; level: number }) {
  const { tileProps, preview } = useTownPreview(p.building, level);
  return (
    <Link className="town-place town-place--preview" to={`/town/${p.id}`} data-speak={`${p.title}。${p.purpose}。${LIGHT_LABELS[level]}`} data-speak-kind="ui" {...tileProps}>
      {preview}
      <span className="town-place__title">
        <Zh>{p.title}</Zh>
      </span>
      <span className="town-place__desc">
        <Zh>{p.purpose}</Zh>
      </span>
      <span className="town-place__meta">
        <span className="tag">
          <Zh>{p.tag}</Zh>
        </span>
        <span className="town-place__mood">
          <Zh>{LIGHT_LABELS[level]}</Zh>
        </span>
      </span>
    </Link>
  );
}

function TownMap() {
  const { helps } = useTown();
  const anyHelp = Object.values(helps).some((n) => n > 0);
  return (
    <main id="main" className="page activity activity--town">
      <header className="town-head">
        <h1>
          <Zh>數鞋小鎮</Zh>
        </h1>
        <FrogSays mood="default" size={104} pose="wave">
          {anyHelp ? '歡迎回來！今天想去哪裡幫忙？' : '歡迎來到數鞋小鎮！鎮上的人需要你幫忙，用數學解決生活裡的小事。你幫忙越多，小鎮就越熱鬧。'}
        </FrogSays>
      </header>

      <ul className="town-street list-plain" aria-label="小鎮上的地方">
        {PLACES.map((p) => {
          const level = lightLevel(helps[p.id] ?? 0);
          return (
            <li key={p.id}>
              <PlaceTile place={p} level={level} />
            </li>
          );
        })}
        {COMING_SOON.length > 0 && (
          <li>
            <div className="town-place town-place--lot" data-speak={`還在蓋的地方：${COMING_SOON.join('、')}`} data-speak-kind="ui">
              <Building kind="lot" level={0} />
              <span className="town-place__title">
                <Zh>還在蓋</Zh>
              </span>
              <span className="town-place__desc">
                <Zh>{`以後會有：${COMING_SOON.join('、')}。`}</Zh>
              </span>
            </div>
          </li>
        )}
      </ul>
    </main>
  );
}
