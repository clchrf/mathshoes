// /theater/:episodeId — 小劇場. A short story the child moves frame by frame,
// with 想想看 pauses. Watching to the last frame logs the activity (same id as
// the episode); the frame and picks are saved in progress as `episode:<id>`.
// The episode's file is loaded the first time it is opened (PondShell's Suspense).
import { useCallback } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/accessibility/Button';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { useProgress } from '../progress/ProgressContext';
import { EpisodePlayer, type EpisodeSave } from './EpisodePlayer';
import { useLazyItem } from '../../app/lazyRegistry';
import { EPISODE_REGISTRY } from './episodes/registry';

export const episodeKey = (id: string) => `episode:${id}`;

export function TheaterPage() {
  const { episodeId = '' } = useParams();
  return <TheaterEpisode episodeId={episodeId} />;
}

/** The page body for one episode (also used by the studio preview). */
export function TheaterEpisode({ episodeId }: { episodeId: string }) {
  const navigate = useNavigate();
  const { progress, setGameState, recordSkills, logActivity } = useProgress();
  const episode = useLazyItem(EPISODE_REGISTRY, episodeId);
  const key = episodeKey(episodeId);
  const onSave = useCallback((s: EpisodeSave) => setGameState(key, s as unknown as Record<string, unknown>), [key, setGameState]);
  const onRecord = useCallback((skills: string[], fits: boolean) => recordSkills(skills, fits ? 'independent' : 'incorrect', `theater:${episodeId}`), [episodeId, recordSkills]);
  const onFinish = useCallback(() => logActivity(episodeId), [episodeId, logActivity]);
  const back = useCallback(() => navigate('/place/shop'), [navigate]);
  if (!episode) return <Navigate to="/place/shop" replace />;
  return (
    <main id="main" className="theater-page" data-episode={episode.id}>
      <header className="theater-page__head">
        <div className="theater-page__titles">
          <p className="theater-page__eyebrow">
            <Zh>{'小劇場'}</Zh>
          </p>
          <h1 className="theater-page__title">
            <Zh speak>{episode.title}</Zh>
          </h1>
        </div>
        <Button label="回到小鞋店" icon="arrow-left" variant="ghost" onClick={back} />
      </header>
      <EpisodePlayer
        key={episode.id}
        episode={episode}
        save={progress.games[key]?.state}
        onSave={onSave}
        onRecord={onRecord}
        onFinish={onFinish}
        onExit={back}
      />
    </main>
  );
}
