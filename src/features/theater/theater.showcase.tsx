// Studio preview of the 小劇場 (/studio/theater), for checking the art and the
// player before the /theater route is mounted.
//   ?ep=<id>            the full page for one episode (player + saves)
//   ?ep=<id>&frame=4&picks=p-sock:shoe   start the player at a frame (no saving)
//   ?sheet=<id>&picks=…  every frame of an episode on one contact sheet
import { useSearchParams } from 'react-router-dom';
import type { Showcase } from '../../app/studio/showcase';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { EpisodePlayer } from './EpisodePlayer';
import { EPISODES, SEASON_ONE } from './episodes/registry';
import { StageSvg } from './stage/Stage';
import { TheaterEpisode } from './TheaterPage';
import { speakerOf, textOf } from './types';
import { CAST_BY_ID } from '../../components/characters/cast';
import './theater.css';

const noop = () => {};

function parsePicks(raw: string | null): Record<string, string> {
  if (!raw) return {};
  return Object.fromEntries(raw.split(',').map((kv) => kv.split(':') as [string, string]));
}

function Sheet({ id, picks }: { id: string; picks: Record<string, string> }) {
  const ep = EPISODES[id];
  if (!ep) return null;
  const ctx = { picks };
  return (
    <div className="theater-sheet" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
      {ep.frames.map((f, i) => (
        <div key={f.id} style={{ display: 'grid', gap: 6, alignContent: 'start' }} data-frame={f.id}>
          <div className="theater-screen" style={{ borderRadius: 16, width: '100%' }}>
            <StageSvg set={f.set} label={textOf(f.caption, ctx)}>
              {f.scene(ctx)}
            </StageSvg>
          </div>
          <p style={{ fontSize: 14, lineHeight: 1.5, margin: 0 }}>
            <strong className="num">{i + 1}</strong> {f.pause ? '◆ ' : ''}
            <Zh noZhuyin>{`${CAST_BY_ID[speakerOf(f, ctx)].name}：${textOf(f.caption, ctx)}`}</Zh>
          </p>
        </div>
      ))}
    </div>
  );
}

function TheaterShowcase() {
  const [params] = useSearchParams();
  const sheet = params.get('sheet');
  const ep = params.get('ep') ?? SEASON_ONE.find((id) => EPISODES[id]) ?? '';
  const frame = params.get('frame');
  const picks = parsePicks(params.get('picks'));
  if (sheet) return <Sheet id={sheet} picks={picks} />;
  if (frame !== null && EPISODES[ep]) {
    return (
      <div className="theater-page">
        <EpisodePlayer
          episode={EPISODES[ep]}
          save={{ v: 1, frame: Number(frame), picks, recorded: [], finished: false }}
          onSave={noop}
          onRecord={noop}
          onFinish={noop}
          onExit={noop}
        />
      </div>
    );
  }
  return <TheaterEpisode episodeId={ep} />;
}

export const showcase: Showcase = { id: 'theater', title: '小劇場', order: 80, Component: TheaterShowcase };
