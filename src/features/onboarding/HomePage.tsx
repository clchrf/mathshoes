import { Link } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { Icon, type IconName } from '../../components/accessibility/Icon';
import { FrogSays } from '../../components/branding/Brand';
import { BallGroup } from '../../components/math/BallGroup';
import { Equation } from '../../components/math/Equation';
import { useProgress } from '../progress/ProgressContext';
import { LESSON_BY_ID } from '../../curriculum/lessons';
import { PreferenceChips } from '../settings/PreferenceChips';
import { loadExploreRun } from '../assessment/exploreRun';
import './home.css';

const DOORS: Array<{ to: string; title: string; text: string; icon: IconName }> = [
  { to: '/learn', title: '我的學習', text: '繼續上次的學習，看看推薦的課程。', icon: 'map' },
  { to: '/lab', title: '數學實驗室', text: '自由操作圓球、數線和積木，沒有分數。', icon: 'lab' },
  { to: '/play', title: '數學遊樂場', text: '跳格子、裝箱子、開商店，玩著玩著就懂了。', icon: 'play-area' },
  { to: '/tools', title: '數學工具箱', text: '十格板、數線、直式運算板，隨時拿來用。', icon: 'tools' },
];

export function HomePage() {
  const { progress } = useProgress();
  const run = loadExploreRun();
  const exploring = run && run.phase !== 'intro' && run.phase !== 'done';
  const lastLesson = progress.recent.find((r) => r.kind === 'lesson' && LESSON_BY_ID[r.id] && !progress.lessons[r.id]?.completed);
  const returning = !!progress.assessment || progress.recent.length > 0;

  return (
    <main id="main" className="page home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="stack">
          <h1 id="hero-title" className="hero__title">
            <Zh>學數學的一小步</Zh>
          </h1>
          <p className="hero__lead">
            <Zh speak>數學不只有一種學法。用看的、用聽的、用自己的速度，一起來探索。</Zh>
          </p>
          <div className="hero__actions">
            {exploring ? (
              <LinkButton to="/explore" label="繼續探險" variant="primary" size="xl" iconAfter="arrow-right" />
            ) : (
              <LinkButton to="/explore" label="出發去探險" variant="primary" size="xl" iconAfter="arrow-right" />
            )}
            <LinkButton to="/learn" label="我想直接開始學習" size="xl" />
          </div>
          {lastLesson && (
            <Link to={lastLesson.path} className="continue-card" data-speak={`繼續學習：${lastLesson.title}`} data-speak-kind="ui">
              <Icon name="play" />
              <span>
                <span className="continue-card__label">
                  <Zh>繼續上次的學習</Zh>
                </span>
                <span className="continue-card__title">
                  <Zh>{lastLesson.title}</Zh>
                </span>
              </span>
            </Link>
          )}
        </div>

        {/* A real, speakable example in the brand style: 7 = 3 + 4 */}
        <figure className="hero__example" aria-label="七可以分成三和四">
          <div className="math-card">
            <Equation text="7 = 3 + 4" size="xl" />
          </div>
          <div className="hero__trays">
            <span className="tray">
              <BallGroup count={3} size={40} />
            </span>
            <span className="tray">
              <BallGroup count={4} size={40} />
            </span>
          </div>
        </figure>
      </section>

      {!returning && (
        <section className="panel stack home__welcome" aria-labelledby="welcome-title">
          <h2 id="welcome-title" className="sr-only">
            歡迎
          </h2>
          <FrogSays mood="default" size={116} pose="wave">
            {'嗨！我是小青蛙。我們準備了五個小任務，來找到適合你的學習起點。也可以先選一選你喜歡的學習方式。'}
          </FrogSays>
        </section>
      )}

      <section className="stack" aria-labelledby="prefs-title">
        <h2 id="prefs-title">
          <Zh>選一選你喜歡的學習方式</Zh>
        </h2>
        <PreferenceChips />
      </section>

      <section className="stack" aria-labelledby="doors-title">
        <h2 id="doors-title">
          <Zh>想去哪裡？</Zh>
        </h2>
        <ul className="grid-cards list-plain">
          {DOORS.map((d) => (
            <li key={d.to}>
              <Link to={d.to} className="tile" data-speak={d.title} data-speak-kind="ui">
                <span className="tile__icon">
                  <Icon name={d.icon} size={28} />
                </span>
                <span className="tile__title">
                  <Zh>{d.title}</Zh>
                </span>
                <span className="muted">
                  <Zh>{d.text}</Zh>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
