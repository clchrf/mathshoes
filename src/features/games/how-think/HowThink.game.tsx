// 你怎麼想 — several friends' ways of thinking about one sum (BLUEPRINT §6 #10,
// host 藍鵲查查 in the town). Rhythm of one task:
//   look   the sum as objects + the friends whose idea fits these numbers
//   idea   one friend's idea as a 3-step picture the child steps through
//   answer the child keeps the idea they like (or 我有別的想法 → a plain
//          ten-frame workspace) and picks the result: select → 確定, 重新選
//   solved the finding praises the strategy; 下一題
// A confirmed number that does not match ticks that many dots, so the child
// sees what it means (no buzzer). Ideas never state the final answer.
import { useEffect, useRef } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { CAST_BY_ID } from '../../../components/characters/cast';
import { useSpeech } from '../../../components/speech/SpeechProvider';
import {
  HOW_THINK_LEVELS,
  STRATEGIES,
  TASKS_PER_PIECE,
  answerOf,
  clampLevel,
  equationText,
  findingFor,
  hintsFor,
  ideaSteps,
  ideaTeaser,
  optionsFor,
  pickHowThinkLevel,
  pieceFinding,
  problemAt,
  questionText,
  skillsFor,
  strategiesFor,
  type ChosenWay,
  type StrategyId,
} from '../../../engine/math/howThink';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import { CheckPicture, IdeaPicture, ProblemObjects, WorkspacePicture, checkText, workspaceMax } from './IdeaPictures';
import './howThink.css';

type Phase = 'look' | 'idea' | 'answer' | 'solved';

export interface HowThinkState {
  v: 1;
  level: number;
  /** position in the rung's fixed problem list */
  seq: number;
  /** tasks solved in this short piece */
  done: number;
  /** ways the child chose in this piece (for the piece finding) */
  ways: ChosenWay[];
  phase: Phase;
  /** the idea being viewed */
  idea: StrategyId | null;
  step: number;
  /** ideas already viewed (a check on their card) */
  seen: StrategyId[];
  /** the way kept for answering */
  chosen: ChosenWay | null;
  selected: string | null;
  confirmed: string | null;
  correct: boolean | null;
  /** a non-matching number was confirmed in this task */
  missed: boolean;
  hint: number;
  /** own-way workspace: dots moved / taken away */
  moved: number;
}

const fresh = (level: number, seq: number, done = 0, ways: ChosenWay[] = []): HowThinkState => ({
  v: 1,
  level: clampLevel(level),
  seq,
  done,
  ways,
  phase: 'look',
  idea: null,
  step: 0,
  seen: [],
  chosen: null,
  selected: null,
  confirmed: null,
  correct: null,
  missed: false,
  hint: 0,
  moved: 0,
});

/** Read a saved state defensively (older or foreign saves start fresh). */
export function readState(raw: Record<string, unknown> | undefined, level: number): HowThinkState {
  if (raw && raw.v === 1 && typeof raw.seq === 'number' && typeof raw.phase === 'string') return raw as unknown as HowThinkState;
  return fresh(level, 0);
}

const lookLine = (q: string) => `${q.replace('＝？', '')}，你怎麼想？`;

function FriendHead({ s, mood = 'default', size = 56 }: { s: StrategyId; mood?: 'default' | 'thinking' | 'hint' | 'happy'; size?: number }) {
  const c = CAST_BY_ID[STRATEGIES[s].friend];
  return <c.Component mood={mood} size={size} />;
}

function HowThink({ state, setState, level, record, say, finishPiece }: GameApi) {
  const st = readState(state, level);
  const p = problemAt(st.level, st.seq);
  const ans = answerOf(p);
  const ideas = strategiesFor(p);
  const { say: speak } = useSpeech();
  const set = (patch: Partial<HowThinkState>) => setState({ ...st, ...patch } as unknown as Record<string, unknown>);

  // Persist the first state so a reload resumes the same problem.
  const saved = useRef(false);
  useEffect(() => {
    if (saved.current) return;
    saved.current = true;
    if (!state) setState(st as unknown as Record<string, unknown>);
    if (st.phase === 'look') say(lookLine(questionText(p)), 'thinking');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openIdea = (s: StrategyId) => {
    const steps = ideaSteps(s, p);
    set({ phase: 'idea', idea: s, step: 0, seen: st.seen.includes(s) ? st.seen : [...st.seen, s] });
    speak(steps[0].text, 'content');
  };
  const goStep = (step: number) => {
    if (!st.idea) return;
    const steps = ideaSteps(st.idea, p);
    const k = Math.max(0, Math.min(steps.length - 1, step));
    set({ step: k });
    speak(steps[k].text, 'content');
  };
  const backToFriends = () => {
    set({ phase: 'look', idea: null, step: 0, chosen: null, selected: null, confirmed: null, correct: null, hint: 0, moved: 0 });
    say(lookLine(questionText(p)), 'thinking');
  };
  const keep = (way: ChosenWay) => {
    set({ phase: 'answer', chosen: way, idea: null, selected: null, confirmed: null, correct: null, hint: 0, moved: 0 });
    say(way === 'own' ? `用你自己的方法想想看，${questionText(p).replace('＝？', '')}是多少？` : `用${STRATEGIES[way].name}的方法，${questionText(p).replace('＝？', '')}是多少？`, 'thinking');
  };

  const confirm = () => {
    if (st.selected === null || !st.chosen) return;
    const ok = Number(st.selected) === ans;
    if (ok) {
      const result = st.hint > 0 || st.missed ? 'supported' : 'independent';
      record(skillsFor(p), result);
      // the top line shows the finished sum; the finding is read aloud and shown by the friend
      say(equationText(p), 'happy');
      speak(findingFor(st.chosen, p), 'content');
      set({ confirmed: st.selected, correct: true, phase: 'solved', ways: [...st.ways, st.chosen] });
    } else {
      // record a non-match once per task; the stage shows what the number means
      if (!st.missed) record(skillsFor(p), 'incorrect');
      say('看看打勾的點點。', 'hint');
      speak(checkText(p, Number(st.selected)), 'content');
      set({ confirmed: st.selected, correct: false, missed: true });
    }
  };

  const next = () => {
    const done = st.done + 1;
    if (done >= TASKS_PER_PIECE) {
      // the next piece starts on the next problem, ready in state before finishing
      setState(fresh(st.level, st.seq + 1) as unknown as Record<string, unknown>);
      finishPiece(pieceFinding(st.ways));
      return;
    }
    const n = fresh(st.level, st.seq + 1, done, st.ways);
    setState(n as unknown as Record<string, unknown>);
    say(lookLine(questionText(problemAt(n.level, n.seq))), 'thinking');
  };

  const q = questionText(p);

  /* ---------------------------------------------------------------- look */
  if (st.phase === 'look') {
    return (
      <div className="ht" data-phase="look">
        <div className="ht-problem">
          <p className="ht-eq num" data-speak={q} data-speak-kind="content">
            {q}
          </p>
          <ProblemObjects p={p} />
        </div>
        <h2 className="ht-ask">
          <Zh speak>{'點一個朋友，聽聽他的想法。'}</Zh>
        </h2>
        <ul className="ht-friends" role="list">
          {ideas.map((s) => {
            const c = CAST_BY_ID[STRATEGIES[s].friend];
            const seen = st.seen.includes(s);
            return (
              <li key={s}>
                <button
                  type="button"
                  className={`ht-friend ${seen ? 'is-seen' : ''}`}
                  onClick={() => openIdea(s)}
                  data-speak={`${c.name}：${STRATEGIES[s].name}`}
                  data-speak-kind="ui"
                  data-idea={s}
                >
                  <FriendHead s={s} />
                  <span className="ht-friend__text">
                    <span className="ht-friend__name">
                      <Zh>{STRATEGIES[s].name}</Zh>
                    </span>
                    <span className="ht-friend__teaser">
                      <Zh>{`${c.name}：${ideaTeaser(s, p)}`}</Zh>
                    </span>
                  </span>
                  {seen && (
                    <span className="ht-friend__seen">
                      <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" focusable="false">
                        <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <Zh>{'聽過了'}</Zh>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" className="ht-friend ht-friend--own" onClick={() => keep('own')} data-speak="我有別的想法" data-speak-kind="ui" data-idea="own">
              <span className="ht-friend__own-mark" aria-hidden="true">
                <svg viewBox="0 0 48 48" width={40} height={40} focusable="false">
                  <circle cx={24} cy={24} r={20} fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="5 5" />
                  <path d="M24 15v18M15 24h18" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" />
                </svg>
              </span>
              <span className="ht-friend__text">
                <span className="ht-friend__name">
                  <Zh>{'我有別的想法'}</Zh>
                </span>
                <span className="ht-friend__teaser">
                  <Zh>{'用十格板自己想'}</Zh>
                </span>
              </span>
            </button>
          </li>
        </ul>
      </div>
    );
  }

  /* ---------------------------------------------------------------- idea */
  if (st.phase === 'idea' && st.idea) {
    const s = st.idea;
    const steps = ideaSteps(s, p);
    const k = Math.min(st.step, steps.length - 1);
    const c = CAST_BY_ID[STRATEGIES[s].friend];
    const last = k === steps.length - 1;
    return (
      <div className="ht" data-phase="idea" data-idea={s}>
        <div className="ht-idea__head">
          <h2 className="ht-idea__title">
            <Zh>{`${c.name}的想法：${STRATEGIES[s].name}`}</Zh>
          </h2>
          <span className="ht-eq ht-eq--small num">{q}</span>
        </div>
        <div className="ht-idea__picture">
          <IdeaPicture s={s} p={p} step={k} />
        </div>
        <div className="ht-say">
          <FriendHead s={s} mood={last ? 'hint' : 'thinking'} size={64} />
          <p className="ht-say__bubble" aria-live="polite">
            <Zh speak>{steps[k].text}</Zh>
            {steps[k].eq && <span className="ht-say__eq num">{steps[k].eq}</span>}
          </p>
        </div>
        <ol className="ht-steps" aria-label={`第${k + 1}步，共${steps.length}步`}>
          {steps.map((_, i) => (
            <li key={i} className={i === k ? 'is-current' : i < k ? 'is-past' : ''} aria-hidden="true" />
          ))}
        </ol>
        <div className="ht-nav">
          {k === 0 ? (
            <Button label="回到大家的想法" icon="arrow-left" onClick={backToFriends} />
          ) : (
            <Button label="上一步" icon="arrow-left" onClick={() => goStep(k - 1)} />
          )}
          {last ? (
            <Button label="用這個想法" iconAfter="check" variant="primary" size="lg" onClick={() => keep(s)} />
          ) : (
            <Button label="下一步" iconAfter="arrow-right" variant="primary" size="lg" onClick={() => goStep(k + 1)} />
          )}
        </div>
        {last && (
          <div className="ht-nav ht-nav--aside">
            <Button label="聽聽別人的想法" icon="swap" variant="ghost" onClick={backToFriends} />
          </div>
        )}
      </div>
    );
  }

  /* -------------------------------------------------------- answer/solved */
  const way = st.chosen ?? 'own';
  const solved = st.phase === 'solved';
  const hints = hintsFor(way, p);
  const max = workspaceMax(p);
  // hint 3 (picture) on the own way: the workspace shows the first idea's move
  const moved = way === 'own' && st.hint >= 3 && st.moved === 0 ? max : st.moved;
  const showCheck = !solved && st.correct === false && st.confirmed !== null;
  const options = optionsFor(p).map((n) => ({ value: String(n), label: String(n), numeric: true }));
  return (
    <div className="ht" data-phase={st.phase}>
      <div className="ht-idea__head">
        <h2 className="ht-idea__title">
          {way === 'own' ? <Zh>{'我的想法'}</Zh> : <Zh>{`用${STRATEGIES[way].name}的方法`}</Zh>}
        </h2>
        <p className="ht-eq num" data-speak={solved ? equationText(p) : q} data-speak-kind="content">
          {solved ? equationText(p) : q}
        </p>
      </div>
      <div className="ht-idea__picture">
        {showCheck ? (
          <CheckPicture p={p} picked={Number(st.confirmed)} />
        ) : way === 'own' ? (
          <WorkspacePicture p={p} moved={moved} />
        ) : (
          <IdeaPicture s={way} p={p} step={2} done={solved} />
        )}
      </div>
      {showCheck && (
        <p className="ht-check" aria-live="polite">
          <Zh speak>{checkText(p, Number(st.confirmed))}</Zh>
        </p>
      )}
      {way === 'own' && !solved && !showCheck && (
        <div className="ht-work" role="group" aria-label={p.op === '+' ? '移動點點' : '拿走點點'}>
          <Button
            label={p.op === '+' ? '移回去' : '放回去'}
            icon="minus"
            onClick={() => set({ moved: Math.max(0, moved - 1) })}
            disabled={moved <= 0}
          />
          <Button
            label={p.op === '+' ? '移一個過去' : '拿走一個'}
            icon="plus"
            onClick={() => set({ moved: Math.min(max, moved + 1) })}
            disabled={moved >= max}
          />
        </div>
      )}
      {solved ? (
        <>
          <div className="ht-say ht-say--found">
            {way === 'own' ? <CAST_BY_ID.magpie.Component mood="happy" size={64} /> : <FriendHead s={way} mood="happy" size={64} />}
            <p className="ht-say__bubble">
              <Zh speak>{findingFor(way, p)}</Zh>
            </p>
          </div>
          <div className="ht-nav ht-nav--end">
            <Button label="下一題" iconAfter="arrow-right" variant="primary" size="lg" onClick={next} />
          </div>
        </>
      ) : (
        <>
          <PickAndConfirm
            legend={`${q.replace('＝？', '')}是多少？`}
            options={options}
            selected={st.selected}
            confirmed={st.confirmed}
            correct={st.correct}
            onSelect={(v) => set({ selected: v })}
            onConfirm={confirm}
            onReset={() => set({ selected: null })}
            columns={4}
          />
          <div className="ht-foot">
            <Button label="換一個想法" icon="arrow-left" variant="ghost" onClick={backToFriends} />
            <HintHand hints={hints} level={st.hint} onLevel={(h) => set({ hint: h })} />
          </div>
        </>
      )}
    </div>
  );
}

export const game: GameDef = {
  id: 'how-think',
  Component: HowThink,
  levels: HOW_THINK_LEVELS,
  pickLevel: (statusOf) => pickHowThinkLevel(statusOf),
};
