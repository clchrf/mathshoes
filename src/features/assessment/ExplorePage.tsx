import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { ChoiceGroup, SpeakButton } from '../../components/accessibility/Controls';
import { FrogSays } from '../../components/branding/Brand';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { BallGroup } from '../../components/math/BallGroup';
import { TenFrame } from '../../components/math/TenFrame';
import { NumberLine } from '../../components/math/NumberLine';
import { TenBox } from '../../components/math/BaseTen';
import { Equation } from '../../components/math/Equation';
import { SpeechScope } from '../../components/speech/SpeechProvider';
import { DEMO_QUESTION, EXPLORE_BANK, type ExploreQuestion, type ExploreVisual } from '../../curriculum/questions/explore';
import { MAX_TASKS, nextLevel, pickQuestion, recommend } from '../../engine/assessment/explore';
import type { ObservationResult } from '../../engine/assessment/skillStatus';
import { LESSON_BY_ID } from '../../curriculum/lessons';
import { activityFor } from '../../world/activities';
import { useProgress } from '../progress/ProgressContext';
import { clearExploreRun, loadExploreRun, NEW_RUN, saveExploreRun, type ExploreRun } from './exploreRun';
import './explore.css';

const BY_ID: Record<string, ExploreQuestion> = Object.fromEntries([DEMO_QUESTION, ...EXPLORE_BANK].map((q) => [q.id, q]));

/** Draw the task picture. Never states the total (assessment scope). */
function Visual({ v, counted, onTap }: { v: ExploreVisual; counted: number[]; onTap: (i: number) => void }) {
  switch (v.kind) {
    case 'frogs':
      return (
        <div className="explore-frogs" aria-hidden="true">
          <FrogMascot size={96} mood="happy" />
          <FrogMascot size={96} mood="thinking" />
        </div>
      );
    case 'leaves':
      return (
        <div className="explore-pond">
          <BallGroup count={v.count} kind="leaf" arrangement="scatter" seed={v.seed} size={44} counted={counted} onTapItem={onTap} groupLabel={false} />
        </div>
      );
    case 'compare':
      return (
        <div className="explore-compare">
          <div className="explore-compare__side">
            <span className="tag">
              <Zh>左邊</Zh>
            </span>
            <BallGroup count={v.left} arrangement="column" size={v.leftSize} spacing={v.leftSpacing} groupLabel={false} />
          </div>
          <div className="explore-compare__side">
            <span className="tag">
              <Zh>右邊</Zh>
            </span>
            <BallGroup count={v.right} arrangement="column" size={v.rightSize} spacing={v.rightSpacing} groupLabel={false} />
          </div>
        </div>
      );
    case 'numberline':
      return <NumberLine max={v.max} frogAt={v.frogAt} target={v.target} label={`數線，從0到${v.max}，小青蛙在${v.frogAt}，荷葉在${v.target}`} />;
    case 'tenframe':
      return <TenFrame solid={v.filled} size={44} label="十格板" />;
    case 'boxes':
      return (
        <div className="explore-boxes" role="img" aria-label={`${v.tens}箱蘋果，每箱10顆，還有${v.ones}顆沒有裝箱`}>
          <div className="explore-boxes__tens">
            {Array.from({ length: v.tens }, (_, i) => (
              <TenBox key={i} size={64} />
            ))}
          </div>
          <BallGroup count={v.ones} kind="apple" arrangement="dice" size={34} groupLabel={false} />
        </div>
      );
    case 'equation':
      return (
        <div className="math-card">
          <Equation text={v.text} size="xl" />
        </div>
      );
  }
}

export function ExplorePage() {
  const navigate = useNavigate();
  const { recordSkills, setAssessment, addRecent } = useProgress();
  const [run, setRunState] = useState<ExploreRun>(() => loadExploreRun() ?? NEW_RUN);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const setRun = (next: ExploreRun) => {
    setRunState(next);
    if (next.phase === 'intro') clearExploreRun();
    else saveExploreRun(next);
  };

  // Move focus to the new task's heading so keyboard and screen-reader users start at the question.
  // Skip the very first render so the page doesn't open with a focus frame.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // Scroll explicitly: focus() alone does nothing when the heading already had focus (Safari
    // does not move focus to a tapped button), which left the new question off-screen.
    const h = headingRef.current;
    h?.focus({ preventScroll: true });
    h?.scrollIntoView?.({ block: 'nearest' });
  }, [run.phase, run.current]);

  const question = run.current ? BY_ID[run.current] : null;
  const isDemo = run.phase === 'demo';
  const taskNo = run.answers.length + 1;

  const start = () => {
    addRecent({ kind: 'explore', id: 'explore', title: '探險小任務', path: '/explore' });
    setAssessment({ status: 'in-progress', answers: [], recommendedLessonIds: [], updatedAt: Date.now() });
    setRun({ ...NEW_RUN, phase: 'demo', current: DEMO_QUESTION.id });
  };

  const skipAll = () => {
    clearExploreRun();
    setAssessment({ status: 'skipped', answers: [], recommendedLessonIds: [], updatedAt: Date.now() });
    navigate('/learn');
  };

  const goToQuestion = (base: ExploreRun, level: number) => {
    const q = pickQuestion(EXPLORE_BANK, level, base.used);
    if (!q || base.answers.length >= MAX_TASKS) {
      finish(base);
      return;
    }
    setRun({ ...base, phase: 'task', level, current: q.id, used: [...base.used, q.id], selected: null, misses: 0, hintShown: false, counted: [], settled: null });
  };

  const finish = (base: ExploreRun) => {
    const rec = recommend(base.answers);
    // a 試用中 lesson is never suggested (src/world/activities.ts)
    const lessonIds = rec.lessonIds.filter((id) => LESSON_BY_ID[id] && !activityFor('lesson', id)?.trial);
    for (const a of base.answers) recordSkills(a.skillIds, a.result, 'explore');
    setAssessment({ status: 'completed', answers: base.answers, recommendedLessonIds: lessonIds, note: rec.note, updatedAt: Date.now() });
    setRun({ ...base, phase: 'done', current: null, selected: null, settled: null });
  };

  const record = (base: ExploreRun, result: ObservationResult, settled: 'done' | 'later' | null) => {
    if (!question) return base;
    const answers = [...base.answers, { questionId: question.id, level: question.level, skillIds: question.skillIds, result }];
    return { ...base, answers, settled };
  };

  const confirm = () => {
    if (!question || run.selected === null) return;
    if (isDemo) {
      goToQuestion({ ...run, used: [] }, run.level);
      return;
    }
    if (run.selected === question.answer) {
      setRun(record(run, run.hintShown || run.misses > 0 ? 'supported' : 'independent', 'done'));
    } else if (run.misses === 0) {
      // One wrong answer is not "doesn't understand": look again, with a hint offered.
      setRun({ ...run, misses: 1, selected: null });
    } else {
      setRun(record(run, 'incorrect', 'later'));
    }
  };

  const skip = () => {
    if (!question) return;
    // A skip is "not enough information", never a wrong answer.
    const next = record(run, 'skipped', null);
    goToQuestion(next, nextLevel(run.level, 'skipped'));
  };

  const next = () => {
    const last = run.answers[run.answers.length - 1];
    goToQuestion(run, nextLevel(run.level, last?.result ?? 'skipped'));
  };

  const restart = () => setRun({ ...NEW_RUN, phase: 'intro' });

  // ---------- Intro ----------
  if (run.phase === 'intro') {
    return (
      <main id="main" className="page explore">
        <section className="panel stack explore-intro" aria-labelledby="explore-title">
          <FrogMascot size={150} mood="default" pose="wave" />
          <h1 id="explore-title" ref={headingRef} tabIndex={-1}>
            <Zh>一起去探險吧！</Zh>
          </h1>
          <p className="explore-intro__lead">
            <Zh speak>五個小任務，找到你的起點。</Zh>
          </p>
          <p className="explore-intro__notes">
            <Zh speak>沒有計時，不是考試。不知道，就按「我不確定」。</Zh>
          </p>
          <div className="explore-intro__actions">
            <Button label="我想直接開始學習" size="lg" onClick={skipAll} />
            <Button label="出發" variant="primary" size="xl" iconAfter="arrow-right" onClick={start} />
          </div>
          <p className="muted explore-intro__pond">
            <Zh speak>也可以先去池塘邊，玩數學遊戲、看小劇場。</Zh>
          </p>
          <LinkButton to="/" label="去池塘冒險" icon="map" />
        </section>
      </main>
    );
  }

  // ---------- Results ----------
  if (run.phase === 'done') {
    const rec = recommend(run.answers);
    const lessons = rec.lessonIds.filter((id) => !activityFor('lesson', id)?.trial).map((id) => LESSON_BY_ID[id]).filter(Boolean);
    return (
      <main id="main" className="page explore">
        <section className="panel stack explore-done" aria-labelledby="done-title">
          <FrogMascot size={150} mood="happy" pose="jump" />
          <h1 id="done-title" ref={headingRef} tabIndex={-1}>
            <Zh>探險完成！</Zh>
          </h1>
          <p className="explore-intro__lead">
            <Zh speak>我們找到一個適合你開始探索的地方囉！</Zh>
          </p>
          <p className="muted">
            <Zh speak>{rec.note}</Zh>
          </p>
        </section>
        <section className="stack" aria-labelledby="rec-title">
          <h2 id="rec-title">
            <Zh>可以從這裡開始</Zh>
          </h2>
          <ul className="grid-cards list-plain">
            {lessons.map((l) => (
              <li key={l.id}>
                <Link to={`/learn/${l.id}`} className="tile" data-speak={l.title} data-speak-kind="ui">
                  <span className="tile__title">
                    <Zh>{l.title}</Zh>
                  </span>
                  <span className="muted">
                    <Zh>{l.description}</Zh>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="explore-intro__actions">
            <Button label="再探險一次" icon="replay" onClick={restart} />
            <LinkButton to="/learn" label="我想自己選課程" variant="primary" iconAfter="arrow-right" />
            <LinkButton to="/" label="去池塘冒險" icon="map" />
          </div>
        </section>
      </main>
    );
  }

  // ---------- Demo and tasks ----------
  if (!question) {
    // Saved state pointed at a question that no longer exists: start over gently.
    return (
      <main id="main" className="page explore">
        <Button label="重新開始探險" variant="primary" onClick={restart} />
      </main>
    );
  }

  const spoken = question.speech ?? question.prompt;
  const legend = isDemo ? '選一隻青蛙' : question.prompt;
  return (
    <SpeechScope assessment={!isDemo}>
      <main id="main" className="page explore">
        <div className="explore-bar">
          <p className="explore-bar__count">
            {isDemo ? (
              <Zh>練習題（不算在五個任務裡）</Zh>
            ) : (
              <Zh>{`第 ${taskNo} 個任務，共 ${MAX_TASKS} 個`}</Zh>
            )}
          </p>
          {!isDemo && (
            <ol className="explore-dots list-plain" aria-hidden="true">
              {Array.from({ length: MAX_TASKS }, (_, i) => (
                <li key={i} className={i < run.answers.length ? 'is-done' : i === run.answers.length ? 'is-current' : ''} />
              ))}
            </ol>
          )}
          <LinkButton to="/" label="先休息一下" icon="pause" variant="ghost" />
        </div>

        <section className="panel stack explore-task" aria-labelledby="task-title">
          <div className="explore-task__prompt">
            <FrogMascot size={64} mood={run.misses > 0 ? 'thinking' : 'default'} />
            <h1 id="task-title" ref={headingRef} tabIndex={-1} className="explore-task__title">
              <Zh speak={spoken}>{question.prompt}</Zh>
            </h1>
            <SpeakButton text={spoken} label="聽題目" />
          </div>

          <div className="explore-task__visual">
            <Visual v={question.visual} counted={run.counted} onTap={(i) => setRun({ ...run, counted: run.counted.includes(i) ? run.counted.filter((x) => x !== i) : [...run.counted, i] })} />
          </div>

          {(run.hintShown || run.misses > 0) && run.settled === null && (
            <div className="hint-box" aria-live="polite">
              {run.misses > 0 && (
                <p>
                  <Zh speak>我們再看一次。</Zh>
                </p>
              )}
              <p>
                <Zh speak>{question.hint}</Zh>
              </p>
            </div>
          )}

          {run.settled === null ? (
            <>
              <ChoiceGroup
                legend={legend}
                options={question.options}
                selected={run.selected}
                onSelect={(v) => setRun({ ...run, selected: v })}
                columns={question.options.length}
              />
              <div className="explore-actions">
                <div className="explore-actions__left">
                  {!isDemo && <Button label="我不確定" icon="skip" variant="ghost" onClick={skip} />}
                  {!isDemo && !run.hintShown && run.misses === 0 && <Button label="提示" icon="hint" onClick={() => setRun({ ...run, hintShown: true })} />}
                </div>
                <div className="explore-actions__right">
                  <Button label="重新選" icon="reselect" variant="ghost" onClick={() => setRun({ ...run, selected: null })} disabled={run.selected === null} />
                  <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirm} disabled={run.selected === null} />
                </div>
              </div>
            </>
          ) : (
            <div className="stack" aria-live="polite">
              <FrogSays mood={run.settled === 'done' ? 'happy' : 'default'} size={64}>
                {run.settled === 'done' ? '完成了！謝謝你。' : '謝謝你！這題我們之後在課程裡再一起看。'}
              </FrogSays>
              <div className="explore-actions">
                <span />
                <div className="explore-actions__right">
                  <Button
                    label={run.answers.length >= MAX_TASKS ? '看看探險結果' : '下一個任務'}
                    variant="primary"
                    size="lg"
                    iconAfter="arrow-right"
                    onClick={next}
                  />
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </SpeechScope>
  );
}
