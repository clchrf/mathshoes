// 一題一頁, the child's screen (/one-page): one problem at a time, in big
// type with zhuyin, read aloud on request. The problems are exactly the
// grown-up's text. Nothing the child does here is recorded: the four step
// boxes live only in this screen's memory; only which problem is open (and
// the 圈數字 preference) is kept, so a refresh stays on the same problem.
// There is no count of how many problems are left, no timer and no score.
import { useEffect, useRef, useState } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { Icon } from '../../components/accessibility/Icon';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { childProblems, loadPlace, loadSet, problemLines, problemSpeech, savePlace, type OnePagePlace } from './store';
import { STEPS } from './steps';
import './onepage.css';

export function OnePageChild() {
  const [problems] = useState(() => childProblems(loadSet()));
  const [place, setPlace] = useState<OnePagePlace>(() => {
    const p = loadPlace();
    return { ...p, index: Math.min(p.index, problems.length) };
  });
  // which step boxes are ticked, per problem; memory only (never saved)
  const [ticks, setTicks] = useState<Record<number, boolean[]>>({});
  const titleRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (problems.length) savePlace(place);
  }, [place, problems.length]);
  // After 上一題／下一題 the reading starts again at the new title.
  useEffect(() => {
    if (moved.current) titleRef.current?.focus();
  }, [place.index]);

  if (!problems.length) return <NoProblems />;

  const go = (index: number) => {
    moved.current = true;
    setPlace((p) => ({ ...p, index }));
  };
  const { index } = place;

  if (index >= problems.length) {
    return (
      <main id="main" className="page op-child">
        <div className="op-done">
          <FrogMascot size={88} mood="happy" />
          <h1 ref={titleRef} tabIndex={-1}>
            <Zh>這份題目看完了</Zh>
          </h1>
          <p className="op-done__note">
            <Zh>可以把紙上畫的、算的，拿給大人看一看。</Zh>
          </p>
        </div>
        <nav className="op-nav" aria-label="換一題">
          <Button label="上一題" icon="arrow-left" size="lg" onClick={() => go(problems.length - 1)} />
          <Button label="從第 1 題開始" icon="replay" variant="primary" size="lg" onClick={() => go(0)} />
        </nav>
      </main>
    );
  }

  const text = problems[index];
  const step = ticks[index] ?? STEPS.map(() => false);
  const toggleStep = (k: number) => setTicks((t) => ({ ...t, [index]: step.map((on, j) => (j === k ? !on : on)) }));
  const last = index === problems.length - 1;

  return (
    <main id="main" className="page op-child">
      <h1 ref={titleRef} tabIndex={-1} id="op-title" className="op-child__title">
        <Zh>{`第 ${index + 1} 題`}</Zh>
      </h1>
      <ProblemCard text={text} circle={place.circle} />
      <div className="op-tools">
        <ListenButton text={text} />
        <Button
          label="幫我把數字圈起來"
          size="lg"
          className="op-toggle"
          aria-pressed={place.circle}
          extra={
            <span className="toggle-state" aria-hidden="true">
              <Zh>{place.circle ? '開' : '關'}</Zh>
            </span>
          }
          onClick={() => setPlace((p) => ({ ...p, circle: !p.circle }))}
        />
      </div>
      <fieldset className="op-steps" data-scan-block="一步一步來">
        <legend className="op-steps__legend">
          <Zh>一步一步來</Zh>
        </legend>
        <ol className="op-steps__list">
          {STEPS.map((s, k) => (
            <li key={s}>
              <label className={`op-step ${step[k] ? 'is-on' : ''}`} data-speak={s} data-speak-kind="ui">
                <input type="checkbox" className="sr-only" checked={step[k]} onChange={() => toggleStep(k)} />
                <span className="op-step__box" aria-hidden="true">
                  {step[k] && <Icon name="check" size={28} />}
                </span>
                <Zh>{s}</Zh>
              </label>
            </li>
          ))}
        </ol>
      </fieldset>
      <p className="op-paper-note">
        <Zh>可以在紙上畫一畫、算一算。</Zh>
      </p>
      <nav className="op-nav" aria-label="換一題">
        <Button label="上一題" icon="arrow-left" size="lg" disabled={index === 0} onClick={() => go(index - 1)} />
        {last ? (
          <Button label="看完了" iconAfter="check" variant="primary" size="lg" onClick={() => go(problems.length)} />
        ) : (
          <Button label="下一題" iconAfter="arrow-right" variant="primary" size="lg" onClick={() => go(index + 1)} />
        )}
      </nav>
    </main>
  );
}

/** The problem, line by line, big, with zhuyin; a tap reads it (click-to-speak). */
function ProblemCard({ text, circle }: { text: string; circle: boolean }) {
  return (
    <section className="op-card" aria-labelledby="op-title" data-speak={problemSpeech(text)} data-speak-kind="content" data-problem="">
      {problemLines(text).map((line, i) =>
        line ? (
          <p key={i} className="op-card__line">
            <Zh markNumbers={circle}>{line}</Zh>
          </p>
        ) : (
          <span key={i} className="op-card__gap" aria-hidden="true" />
        ),
      )}
    </section>
  );
}

/** 聽題目: reads the problem through the site's one speech manager. Hidden when speech is off. */
function ListenButton({ text }: { text: string }) {
  const { say, mode, snapshot } = useSpeech();
  if (mode === 'off' || snapshot.support === 'unsupported') return null;
  return (
    <Button
      label="聽題目"
      icon="speaker"
      size="lg"
      speak={false}
      onClick={() => say(problemSpeech(text), 'manual', document.querySelector('[data-problem]'))}
    />
  );
}

function NoProblems() {
  return (
    <main id="main" className="page op-child">
      <div className="op-done">
        <FrogMascot size={88} />
        <h1>
          <Zh>一題一頁</Zh>
        </h1>
        <p className="op-done__note">
          <Zh>這裡還沒有題目。</Zh>
        </p>
        <p className="muted">
          <Zh>請大人到家長角落的「一題一頁」，把學習單的題目放進來。</Zh>
        </p>
        <LinkButton to="/grownups/one-page" label="給大人：放進題目" iconAfter="arrow-right" variant="secondary" />
      </div>
    </main>
  );
}
