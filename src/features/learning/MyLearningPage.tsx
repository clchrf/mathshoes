import { Link } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { Icon } from '../../components/accessibility/Icon';
import { FrogSays } from '../../components/branding/Brand';
import { LESSONS, LESSON_BY_ID } from '../../curriculum/lessons';
import { STAGES } from '../../curriculum/skills/skills';
import type { Lesson } from '../../curriculum/types';
import { useProgress, type LessonProgress } from '../progress/ProgressContext';
import '../progress/pages.css';

function lessonState(lp: LessonProgress | undefined): { label: string; icon: 'check' | 'play' | null } {
  if (lp?.completed) return { label: '完成過', icon: 'check' };
  if (lp && (lp.stepIndex > 0 || lp.doneSteps.length > 0)) return { label: '進行中', icon: 'play' };
  return { label: '還沒開始', icon: null };
}

function LessonCard({ lesson, lp }: { lesson: Lesson; lp?: LessonProgress }) {
  const st = lessonState(lp);
  const total = lesson.instructionSteps.length;
  return (
    <Link to={`/learn/${lesson.id}`} className="tile lesson-tile" data-speak={`${lesson.title}，${st.label}`} data-speak-kind="ui">
      <span className="tile__title">
        <Zh>{lesson.title}</Zh>
      </span>
      <span className="sr-only">{lesson.description}</span>
      <span className={`lesson-tile__state ${st.icon ? 'is-' + st.icon : ''}`}>
        {st.icon && <Icon name={st.icon} size={18} />}
        <Zh>{st.icon === 'play' && lp ? `${st.label}（${Math.min(lp.stepIndex + 1, total)}／${total}）` : st.label}</Zh>
      </span>
    </Link>
  );
}

export function MyLearningPage() {
  const { progress } = useProgress();
  const inProgress = LESSONS.filter((l) => {
    const lp = progress.lessons[l.id];
    return lp && !lp.completed && (lp.stepIndex > 0 || lp.doneSteps.length > 0);
  }).sort((a, b) => (progress.lessons[b.id]?.updatedAt ?? 0) - (progress.lessons[a.id]?.updatedAt ?? 0));
  const current = inProgress[0];
  const recommended = (progress.assessment?.recommendedLessonIds ?? []).map((id) => LESSON_BY_ID[id]).filter(Boolean);
  const recent = progress.recent.filter((r) => r.kind !== 'lesson' || LESSON_BY_ID[r.id]).slice(0, 5);

  return (
    <main id="main" className="page stack-lg">
      <h1>
        <Zh>我的學習</Zh>
      </h1>

      {current ? (
        <section className="panel stack" aria-labelledby="continue-title">
          <h2 id="continue-title">
            <Zh>繼續上次的學習</Zh>
          </h2>
          <div className="row">
            <span className="continue-name">
              <Zh>{current.title}</Zh>
            </span>
            <LinkButton to={`/learn/${current.id}`} label="繼續" variant="primary" size="lg" iconAfter="arrow-right" />
          </div>
        </section>
      ) : (
        <FrogSays mood="default" size={64}>
          {'從哪裡開始都可以。不知道選哪個，就先去探險。'}
        </FrogSays>
      )}

      <section className="stack" aria-labelledby="rec-title">
        <h2 id="rec-title">
          <Zh>推薦給你</Zh>
        </h2>
        {recommended.length > 0 ? (
          <>
            {progress.assessment?.note && (
              <p className="muted">
                <Zh>{progress.assessment.note}</Zh>
              </p>
            )}
            <ul className="grid-cards list-plain">
              {recommended.map((l) => (
                <li key={l.id}>
                  <LessonCard lesson={l} lp={progress.lessons[l.id]} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="row">
            <p className="muted">
              <Zh>完成探險後，這裡會有推薦。</Zh>
            </p>
            <LinkButton to="/explore" label="去探險" icon="map" />
          </div>
        )}
      </section>

      <section className="row" aria-label="能力探索地圖">
        <LinkButton to="/map" label="看看能力探索地圖" icon="map" variant="secondary" />
      </section>

      {recent.length > 0 && (
        <section className="stack" aria-labelledby="recent-title">
          <h2 id="recent-title">
            <Zh>最近做過的</Zh>
          </h2>
          <ul className="recent-list list-plain">
            {recent.map((r) => (
              <li key={r.kind + r.id}>
                <Link to={r.path} data-speak={r.title} data-speak-kind="ui">
                  <Zh>{r.title}</Zh>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="stack" aria-labelledby="all-title">
        <h2 id="all-title">
          <Zh>全部課程</Zh>
        </h2>
        {STAGES.map((stage) => {
          const lessons = LESSONS.filter((l) => (l.skillIds[0] ?? '').startsWith(stage.id));
          if (!lessons.length) return null;
          // Strands start closed; one opens by itself when it holds the lesson in progress
          // or a recommended one, so the page is a short list of names, not a wall of cards.
          const holdsNow = lessons.some((l) => l.id === current?.id || recommended.some((r) => r.id === l.id));
          return (
            <details key={stage.id} className="lesson-strand" open={holdsNow || undefined}>
              <summary data-speak={stage.title} data-speak-kind="ui">
                <span className="num">{stage.id}</span> <Zh>{stage.title}</Zh>
              </summary>
              <ul className="grid-cards list-plain">
                {lessons.map((l) => (
                  <li key={l.id}>
                    <LessonCard lesson={l} lp={progress.lessons[l.id]} />
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </section>
    </main>
  );
}
