import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LESSONS, LESSON_BY_ID } from '../../curriculum/lessons';
import { PHASE_LABELS, type Hint, type Lesson, type LessonStep } from '../../curriculum/types';
import { useProgress, EMPTY_LESSON, type WidgetState } from '../progress/ProgressContext';
import { useMotionAllowed, useSettings } from '../settings/SettingsContext';
import { playEnter, scrollBehavior } from '../../components/motion/motionTokens';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { playChime } from '../../components/speech/sfx';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { SpeakButton } from '../../components/accessibility/Controls';
import { FrogSays } from '../../components/branding/Brand';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { getWidget } from './widgets/registry';
import { hasExplainer, loadExplainer } from './explainers/registry';
import { LazyExplainerPlayer } from './explainers/LazyExplainerPlayer';
import { Preparing } from '../../app/Preparing';
import { hasGoal, isGoalMet, readChoice, stateKeyFor } from './lessonEngine';
import { ChoiceTask } from './ChoiceTask';
import { ZhuyinToggle } from '../settings/ZhuyinToggle';
import { chunkFinding, chunkOf, endsChunk, pieceStarts } from '../../engine/learning/chunks';
import { ChunkEnd, ChunkStart } from './ChunkParts';
import { activityFor } from '../../world/activities';

const HINT_TITLES: Record<number, string> = {
  1: '提醒觀察',
  2: '提示策略',
  3: '圖像輔助',
  4: '示範一部分',
  5: '完整說明',
};

function hintFor(step: LessonStep, lesson: Lesson, level: number): Hint | null {
  if (level < 1) return null;
  const pool = step.hints?.length ? step.hints : lesson.hints;
  const candidates = pool.filter((h) => h.level <= level).sort((a, b) => b.level - a.level);
  return candidates[0] ?? null;
}

export function LessonPage() {
  const { lessonId = '' } = useParams();
  const lesson = LESSON_BY_ID[lessonId];
  if (!lesson) {
    return (
      <main id="main" className="page">
        <FrogSays mood="thinking">找不到這個課程。</FrogSays>
        <LinkButton to="/learn" label="回到我的學習" icon="arrow-left" />
      </main>
    );
  }
  return <LessonRunner key={lesson.id} lesson={lesson} />;
}

function LessonRunner({ lesson }: { lesson: Lesson }) {
  const navigate = useNavigate();
  const { progress, updateLesson, recordSkills, resetLesson, addRecent, logActivity } = useProgress();
  const { settings } = useSettings();
  const { stop, say } = useSpeech();
  const lp = progress.lessons[lesson.id] ?? EMPTY_LESSON;
  const steps = lesson.instructionSteps;
  const starts = useMemo(() => pieceStarts(steps.length, lesson.pieces, settings.pieceSize), [steps.length, lesson.pieces, settings.pieceSize]);
  const index = Math.min(Math.max(0, lp.stepIndex), steps.length - 1);
  const step = steps[index];
  const key = stateKeyFor(step);
  const widgetState = lp.widgetState[key];
  const choiceKey = `choice:${step.id}`;
  const choiceState = lp.widgetState[choiceKey];
  const merged = useMemo(() => ({ ...widgetState, ...choiceState }), [widgetState, choiceState]);
  const met = isGoalMet(step, merged);
  const hintLevel = lp.hintLevels[step.id] ?? 0;
  const done = lp.doneSteps.includes(step.id);
  const [askSkip, setAskSkip] = useState(false);
  const [paused, setPaused] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; mood: 'happy' | 'thinking' } | null>(null);
  const [explainerOpen, setExplainerOpen] = useState(false);
  // 一小段一小段: after the last step of a piece, a clear stop with a choice.
  // Saved with the lesson (reload / leave and come back shows the same stop).
  const pieceEnd = settings.shortPieces && !!lp.atPieceEnd;
  const pieceHeadingRef = useRef<HTMLHeadingElement>(null);
  const motion = useMotionAllowed();
  useEffect(() => {
    if (pieceEnd) {
      pieceHeadingRef.current?.focus({ preventScroll: true });
      pieceHeadingRef.current?.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior(motion) });
    }
    // only when the stop arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieceEnd]);
  // An explainer marked explainerAfter is a summary: only after the goal is met.
  const explainer = step.explainer && (!step.explainerAfter || met || done) && hasExplainer(step.explainer) ? step.explainer : undefined;
  // Its file loads while the button is shown, so pressing it rarely waits.
  useEffect(() => {
    if (explainer) loadExplainer(explainer).catch(() => {});
  }, [explainer]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    addRecent({ kind: 'lesson', id: lesson.id, title: lesson.title, path: `/learn/${lesson.id}` });
  }, [lesson.id, lesson.title, addRecent]);

  // New step: reset transient UI and move focus to the task text.
  useEffect(() => {
    setAskSkip(false);
    setFeedback(null);
    setExplainerOpen(false);
    // Scroll explicitly: focus() alone does nothing when the heading already had focus.
    // It glides when motion is allowed (and jumps when it is not, WCAG 2.3.3).
    const h = headingRef.current;
    h?.focus({ preventScroll: true });
    h?.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior(motion) });
    // a new step's activity rises in once, like a new task in a game (the question rises with its own key)
    if (!firstStep.current) playEnter(stageRef.current, 'change');
    firstStep.current = false;
    // only on a new step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, lp.completed]);

  // New feedback / hint / skip question below the stage: only if it is off-screen, bring it into view.
  const hintText = hintFor(step, lesson, hintLevel)?.text;
  useEffect(() => {
    if (feedback || askSkip || hintText) feedbackRef.current?.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior(motion) });
    // only when one of them changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback, askSkip, hintText]);

  // New feedback or a new hint is read once, as the games do, when the speech
  // preference reads content (點什麼都念, 只念題目和教材); never on arrival or reload.
  // It runs after the press's own label (click-to-speak runs first), so it replaces it.
  const heard = useRef({ step: step.id, hint: hintText, feedback: feedback?.text });
  useEffect(() => {
    const prev = heard.current;
    heard.current = { step: step.id, hint: hintText, feedback: feedback?.text };
    if (prev.step !== step.id) return;
    if (feedback?.text && feedback.text !== prev.feedback) say(feedback.text, 'content');
    else if (hintText && hintText !== prev.hint) say(hintText, 'content');
  }, [step.id, hintText, feedback?.text, say]);

  const setWidgetState = useCallback(
    (next: WidgetState) => updateLesson(lesson.id, (p) => ({ ...p, widgetState: { ...p.widgetState, [key]: next } })),
    [updateLesson, lesson.id, key],
  );
  const setChoice = useCallback(
    (next: WidgetState) => updateLesson(lesson.id, (p) => ({ ...p, widgetState: { ...p.widgetState, [choiceKey]: next } })),
    [updateLesson, lesson.id, choiceKey],
  );

  // Steps answered wrong at least once on this visit (see the record below).
  const wrongSteps = useRef(new Set<string>());

  // Goal reached → record once, celebrate quietly.
  useEffect(() => {
    if (!hasGoal(step) || !met || done) return;
    updateLesson(lesson.id, (p) => ({ ...p, doneSteps: [...new Set([...p.doneSteps, step.id])] }));
    // right only after a wrong 確定 on this step: recorded, but not counted toward a game's next rung
    if (step.skillIds?.length) recordSkills(step.skillIds, hintLevel > 0 ? 'supported' : 'independent', `lesson:${lesson.id}`, !wrongSteps.current.has(step.id));
    setFeedback({ text: step.doneFeedback ?? step.choice?.correctFeedback ?? '完成了！', mood: 'happy' });
    playChime(settings.soundEffects);
  }, [met, done, step, hintLevel, lesson.id, recordSkills, updateLesson, settings.soundEffects]);

  const goTo = (i: number) => {
    stop();
    updateLesson(lesson.id, (p) => ({ ...p, stepIndex: i, atPieceEnd: false }));
  };

  const next = (force = false) => {
    if (!force && hasGoal(step) && step.required && !met) {
      setAskSkip(true);
      return;
    }
    if (force && hasGoal(step) && !met && step.skillIds?.length) recordSkills(step.skillIds, 'skipped', `lesson:${lesson.id}`);
    if (index === steps.length - 1) {
      stop();
      updateLesson(lesson.id, (p) => ({ ...p, completed: true }));
      // a lesson on the pond map counts for 今天的冒險 once it is finished
      const act = activityFor('lesson', lesson.id);
      if (act) logActivity(act.id);
    } else if (settings.shortPieces && endsChunk(index, steps.length, starts)) {
      stop();
      setAskSkip(false);
      updateLesson(lesson.id, (p) => ({ ...p, stepIndex: index + 1, atPieceEnd: true }));
    } else goTo(index + 1);
  };

  const showHint = () => {
    const nextLevel = hintLevel === 0 ? settings.hintStart : Math.min(5, hintLevel + 1);
    updateLesson(lesson.id, (p) => ({ ...p, hintLevels: { ...p.hintLevels, [step.id]: nextLevel } }));
    setAskSkip(false);
    setFeedback(null);
  };

  const openPause = () => {
    stop();
    setPaused(true);
    dialogRef.current?.showModal?.();
  };
  const closePause = () => {
    dialogRef.current?.close?.();
    setPaused(false);
  };

  const confirmChoice = () => {
    const c = readChoice(choiceState);
    if (!step.choice || c.selected === null) return;
    setChoice({ __choiceSelected: c.selected, __choiceConfirmed: c.selected });
    if (c.selected !== step.choice.answer) {
      if (step.skillIds?.length) recordSkills(step.skillIds, 'incorrect', `lesson:${lesson.id}`);
      wrongSteps.current.add(step.id);
      setFeedback({ text: step.choice.retryFeedback, mood: 'thinking' });
    }
  };

  if (lp.completed) {
    const nextLesson = LESSONS.find((l) => l.order > lesson.order && !progress.lessons[l.id]?.completed);
    return (
      <main id="main" className="page lesson-complete">
        <h1 ref={headingRef} tabIndex={-1}>
          <Zh>{`${lesson.title}：完成了！`}</Zh>
        </h1>
        <FrogSays mood="happy" size={120} pose="jump">
          {'你完成了這個學習活動。我們一起探索了：'}
        </FrogSays>
        <ul className="objective-list">
          {lesson.learningObjectives.map((o) => (
            <li key={o}>
              <Zh speak>{o}</Zh>
            </li>
          ))}
        </ul>
        <div className="row">
          {nextLesson && <LinkButton to={`/learn/${nextLesson.id}`} label={`下一個：${nextLesson.title}`} variant="primary" iconAfter="arrow-right" size="lg" />}
          {lesson.printable && <LinkButton to={lesson.printable.to} label={lesson.printable.label} icon="print" />}
          <LinkButton to="/learn" label="回到我的學習" icon="home" />
          <Button label="從頭再做一次" icon="replay" variant="ghost" onClick={() => resetLesson(lesson.id)} />
        </div>
      </main>
    );
  }

  const Widget = step.widget ? getWidget(step.widget.type) : undefined;
  // At a piece end, stepIndex already points at the next step: the finished piece is the one before it.
  const piece = chunkOf(pieceEnd ? Math.max(0, index - 1) : index, steps.length, starts);
  const pieceSteps = steps.slice(piece.start, piece.start + piece.length);
  const pieceFinding = chunkFinding(pieceSteps.map((st) => ({ done: lp.doneSteps.includes(st.id), finding: st.finding, feedback: st.doneFeedback ?? st.choice?.correctFeedback })));
  const hint = hintFor(step, lesson, hintLevel);
  const c = readChoice(choiceState);
  const speechText = step.speech ?? step.prompt;
  // at a piece end the lesson already points at the next step; everything that says "where we are" shows the step just finished
  const shownIndex = pieceEnd ? index - 1 : index;
  const showPieceMarks = settings.shortPieces && !pieceEnd && piece.chunks > 1;

  return (
    <main id="main" className="lesson" data-phase={step.phase}>
      {/* One row of tools: 返回 (left) | title | 注音, 暫停 (right). 聽題目 sits beside the question. */}
      <div className="lesson__bar" data-scan-group="tools">
        <LinkButton to="/learn" label="返回" icon="arrow-left" variant="ghost" className="lesson__back" />
        <h1 className="lesson__title">
          <Zh>{lesson.title}</Zh>
        </h1>
        <div className="lesson__tools">
          <ZhuyinToggle />
          <Button label="暫停" icon="pause" onClick={openPause} />
        </div>
      </div>

      {/* ONE progress display: the piece marks when learning in short pieces, otherwise the step count and dots.
          At a piece end the lesson already points at the NEXT step: show the step just finished. */}
      <div
        className="lesson__progress"
        aria-label={`第${shownIndex + 1}步，共${steps.length}步${pieceEnd ? '' : `，${PHASE_LABELS[step.phase]}`}`}
      >
        {showPieceMarks ? (
          <>
            <span className="lesson__count num sr-only">
              {shownIndex + 1}／{steps.length}
            </span>
            <ChunkStart length={piece.length} within={piece.within} />
          </>
        ) : (
          <>
            <span className="lesson__count num" aria-hidden="true">
              {shownIndex + 1}／{steps.length}
            </span>
            <ol className="lesson__dots" aria-hidden="true">
              {steps.map((s, i) => (
                <li key={s.id} className={i < shownIndex ? 'is-past' : i === shownIndex ? 'is-current' : ''} />
              ))}
            </ol>
          </>
        )}
      </div>

      {!settings.stepByStep && (
        <nav className="lesson__overview" aria-label="全部步驟">
          <ol>
            {steps.map((s, i) => (
              <li key={s.id}>
                <button type="button" className={`overview-step ${i === shownIndex ? 'is-current' : ''}`} aria-current={i === shownIndex ? 'step' : undefined} onClick={() => goTo(i)} data-speak={s.prompt} data-speak-kind="content">
                  <span className="num">{i + 1}</span>
                  <Zh>{PHASE_LABELS[s.phase]}</Zh>
                  {lp.doneSteps.includes(s.id) && <span className="overview-step__done"><Zh>完成</Zh></span>}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {pieceEnd ? (
        <ChunkEnd
          headingRef={pieceHeadingRef}
          finding={pieceFinding}
          isLastBeforeEnd={piece.chunk === piece.chunks - 2}
          onMore={() => updateLesson(lesson.id, (p) => ({ ...p, atPieceEnd: false }))}
          onBack={() => goTo(index - 1)}
          onRest={openPause}
        />
      ) : (
      <>
      <section className="lesson__task" aria-labelledby="task-heading">
        {/* key: a new step replays the prompt's entrance */}
        <div className="lesson__prompt" key={step.id}>
          <FrogMascot size={64} mood={hint ? 'hint' : met && hasGoal(step) ? 'happy' : 'default'} className="lesson__frog" />
          <div className="lesson__bubble">
            <h2 id="task-heading" ref={headingRef} tabIndex={-1} className="lesson__prompt-text">
              <Zh speak={speechText}>{step.prompt}</Zh>
            </h2>
            <div className="lesson__listen">
              <SpeakButton text={speechText} label="聽題目" />
            </div>
          </div>
        </div>

        {explainer && (
          <div className="lesson__explainer">
            {explainerOpen ? (
              <Suspense fallback={<Preparing />}>
                <LazyExplainerPlayer id={explainer} onClose={() => setExplainerOpen(false)} />
              </Suspense>
            ) : (
              <Button label="看動畫說明" icon="play" variant="secondary" onClick={() => setExplainerOpen(true)} />
            )}
          </div>
        )}

        <div className="lesson__stage" ref={stageRef}>
          {/* key: a new step always starts a fresh widget (timers, sounds and local UI never carry over) */}
          {step.widget && Widget && (
            <Widget key={step.id} props={step.widget.props ?? {}} state={widgetState} setState={setWidgetState} hintLevel={hintLevel} mode="lesson" />
          )}
          {step.widget && !Widget && (
            <p className="muted">
              <Zh>這個活動還在準備中。</Zh>
            </p>
          )}
          {step.choice && (
            <ChoiceTask
              spec={step.choice}
              selected={c.selected}
              confirmed={c.confirmed}
              locked={met}
              onSelect={(v) => setChoice({ __choiceSelected: v, __choiceConfirmed: c.confirmed })}
              onConfirm={confirmChoice}
              onUndo={() => {
                setChoice({ __choiceSelected: null, __choiceConfirmed: null });
                setFeedback(null);
              }}
            />
          )}
        </div>

        {/* Below the stage on purpose: hints and feedback appearing must never push the choices the child is pointing at. */}
        <div className="lesson__feedback" aria-live="polite" ref={feedbackRef}>
          {hint && (
            <div className="hint-box">
              <span className="hint-box__level">
                <Zh>{`提示 ${hint.level}：${HINT_TITLES[hint.level]}`}</Zh>
              </span>
              <Zh speak>{hint.text}</Zh>
            </div>
          )}
          {feedback && (
            <div className={`feedback-box feedback-box--${feedback.mood}`}>
              <FrogMascot size={40} mood={feedback.mood} />
              <Zh speak>{feedback.text}</Zh>
            </div>
          )}
          {askSkip && (
            <div className="feedback-box feedback-box--thinking">
              <Zh speak>這一步還沒完成。要先看提示，還是先跳過？</Zh>
              <div className="row">
                <Button label="看提示" icon="hint" onClick={showHint} />
                <Button label="先跳過" icon="skip" variant="ghost" onClick={() => next(true)} />
              </div>
            </div>
          )}
        </div>
      </section>

      <nav className="lesson__nav" aria-label="步驟">
        <Button label="上一步" icon="arrow-left" onClick={() => goTo(index - 1)} disabled={index === 0} size="lg" />
        <Button
          label="提示"
          icon="hint"
          onClick={showHint}
          disabled={hintLevel >= 5}
          size="lg"
          variant="ghost"
          // the last hint: focus goes to it (the button turns off)
          focusFallback={() => feedbackRef.current?.querySelector<HTMLElement>('.hint-box')}
        />
        <Button label={index === steps.length - 1 ? '完成' : '下一步'} iconAfter="arrow-right" variant={hasGoal(step) && !met && !done ? 'secondary' : 'primary'} onClick={() => next()} size="lg" />
      </nav>
      </>
      )}

      <dialog ref={dialogRef} className="pause-dialog" onClose={() => setPaused(false)} aria-labelledby="pause-title">
        {paused && (
          <div className="stack">
            <FrogMascot size={110} mood="default" pose="stand" />
            <h2 id="pause-title">
              <Zh>休息一下</Zh>
            </h2>
            <p>
              <Zh speak>你的學習已經保存好了。準備好了，就回來繼續。</Zh>
            </p>
            <div className="row">
              <Button label="繼續學習" icon="play" variant="primary" size="lg" onClick={closePause} autoFocus />
              <Button
                label="回到我的學習"
                icon="home"
                onClick={() => {
                  closePause();
                  navigate('/learn');
                }}
              />
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}
