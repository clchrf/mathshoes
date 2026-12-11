import type { Showcase } from '../../app/studio/showcase';
import { Zh } from '../zhuyin/ZhuyinText';
import { CAST_MEMBERS, type CastMember } from './cast';
import { Pangolin } from './Pangolin';
import { CHARACTER_MOODS, CHARACTER_POSES, type CharacterMood, type CharacterPose } from './types';
import './characters.showcase.css';

const MOOD_LABEL: Record<CharacterMood, string> = {
  default: '平常',
  thinking: '想一想',
  hint: '提示',
  happy: '開心',
  listening: '聽',
  stuck: '卡住',
  breathe: '深呼吸',
};
const POSE_LABEL: Record<CharacterPose, string> = {
  stand: '站',
  wave: '揮手',
  jump: '跳',
  point: '指',
  sit: '坐',
};

/** px per world unit for the line-up: every full body shares the same units */
const LINEUP_SCALE = 0.86;

function Lineup() {
  return (
    <div className="cast-lineup" data-part="lineup">
      {CAST_MEMBERS.map((c) => (
        <figure key={c.id}>
          <c.Component pose="stand" size={c.bodyBox[2] * LINEUP_SCALE} title={`${c.species}${c.name}`} />
          <figcaption>
            <Zh>{c.name}</Zh>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Card({ c }: { c: CastMember }) {
  return (
    <article className="cast-card" aria-labelledby={`cast-${c.id}`}>
      <h3 id={`cast-${c.id}`}>
        <Zh>{`${c.species}「${c.name}」`}</Zh>
      </h3>
      <dl className="cast-facts">
        <dt>
          <Zh>{'口訣'}</Zh>
        </dt>
        <dd>
          <Zh>{c.mantra}</Zh>
        </dd>
        <dt>
          <Zh>{'個性'}</Zh>
        </dt>
        <dd>
          <Zh>{c.personality}</Zh>
        </dd>
        <dt>
          <Zh>{'成長點'}</Zh>
        </dt>
        <dd>
          <Zh>{c.growth}</Zh>
        </dd>
        <dt>
          <Zh>{'主場'}</Zh>
        </dt>
        <dd>
          <Zh>{c.home}</Zh>
        </dd>
      </dl>
      <div className="studio-grid" style={{ ['--studio-cell' as string]: '120px' }}>
        {CHARACTER_MOODS.map((m) => (
          <figure key={m} className="studio-cell">
            <c.Component mood={m} size={96} />
            <figcaption>
              <Zh>{MOOD_LABEL[m]}</Zh>
              <span className="cast-eng">{m}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="studio-grid" style={{ ['--studio-cell' as string]: '200px' }}>
        {CHARACTER_POSES.map((p) => (
          <figure key={p} className="studio-cell studio-cell--white">
            <c.Component pose={p} mood={p === 'jump' || p === 'wave' ? 'happy' : p === 'point' ? 'hint' : 'default'} size={200} />
            <figcaption>
              <Zh>{POSE_LABEL[p]}</Zh>
              <span className="cast-eng">{c.poses.includes(p) ? p : `${p} → ${p === 'sit' ? 'stand' : 'wave'}`}</span>
            </figcaption>
          </figure>
        ))}
        {c.id === 'pangolin' &&
          (['default', 'breathe'] as CharacterMood[]).map((m) => (
            <figure key={m} className="studio-cell studio-cell--white">
              <Pangolin curled mood={m} size={200} />
              <figcaption>
                <Zh>{`捲成球・${MOOD_LABEL[m]}`}</Zh>
                <span className="cast-eng">curled</span>
              </figcaption>
            </figure>
          ))}
      </div>
    </article>
  );
}

function Sizes() {
  return (
    <div className="studio-grid" style={{ ['--studio-cell' as string]: '420px' }}>
      {CAST_MEMBERS.map((c) => (
        <figure key={c.id} className="studio-cell studio-cell--white">
          <div className="cast-sizes">
            <c.Component size={48} />
            <c.Component size={96} mood="happy" />
            <c.Component pose="stand" size={240} />
          </div>
          <figcaption>
            <Zh>{c.name}</Zh> <span className="cast-eng">48 / 96 / 240</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Silhouettes() {
  return (
    <div className="cast-silhouette studio-row" data-part="silhouettes">
      {CAST_MEMBERS.map((c) => (
        <c.Component key={`b-${c.id}`} pose="stand" size={c.bodyBox[2] * 0.6} />
      ))}
      {CAST_MEMBERS.map((c) => (
        <c.Component key={`h-${c.id}`} size={64} />
      ))}
    </div>
  );
}

function CharactersShowcase() {
  return (
    <>
      <p className="studio-note">
        <Zh>{'全體角色站在同一條地面上，身高照比例。'}</Zh>
      </p>
      <Lineup />
      {CAST_MEMBERS.map((c) => (
        <Card key={c.id} c={c} />
      ))}
      <h3>
        <Zh>{'大小'}</Zh>
      </h3>
      <Sizes />
      <h3>
        <Zh>{'剪影'}</Zh>
      </h3>
      <Silhouettes />
    </>
  );
}

export const showcase: Showcase = {
  id: 'characters',
  title: '角色',
  order: 10,
  Component: CharactersShowcase,
};
