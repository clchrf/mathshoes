// 聽數字裝箱 — Chinese number names → place value (BLUEPRINT §6 #4; host 黑熊包包).
// L0/L1 build: the bear says a number (聽 again on the stage; digits stay
//   hidden). The child builds it on the mat: tens LEFT, ones RIGHT, each with
//   拿走 (left) and 加 (right). Ten ones can be packed (十個一包起來), never
//   automatically; at L1+ a ten can be unpacked (拆開一包). 確定 shows the
//   digits under the mat; a mismatch shows and says what was built
//   (這樣是十二) and the child adjusts.
// L2 reverse: see a mat → which name (three, small → large, each with its own
//   聽); contrast pairs for the traps (十三／三十, 二十／十二, 二十三／三十二).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Icon } from '../../../components/accessibility/Icon';
import { SpeakButton } from '../../../components/accessibility/Controls';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeech } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed } from '../../settings/SettingsContext';
import {
  MAX_ONES,
  MAX_TENS,
  PACK_PIECE,
  canPack,
  canUnpack,
  checkBuild,
  countWord,
  numberName,
  pack,
  packSkills,
  packTaskAt,
  partsSentence,
  piecesText,
  splitName,
  splitNumber,
  unpack,
  type PackTask,
} from '../../../engine/math/packTens';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi } from '../types';
import { Mat } from './Mat';
import { freshPack, nextPackTask, readPack, type PackState } from './state';
import './packTens.css';

function promptFor(task: PackTask, s: PackState): string {
  if (s.solved) return s.finding;
  if (task.kind === 'build') return `幫我裝「${numberName(task.n)}」！`;
  if (task.kind === 'name') return '這裡是多少？聽一聽，選一個。';
  return `哪一邊是「${numberName(task.n)}」？`;
}

function buildHints(n: number): string[] {
  const { tens: t, ones: o } = splitNumber(n);
  const name = numberName(n);
  const [l, r] = splitName(n);
  const first =
    t === 1 ? [`仔細聽「${name}」：先聽到「十」。`, '「十」就是一包十，後面的數是幾個一。']
    : o === 0 ? [`仔細聽「${name}」：「十」的前面是什麼？`, '「十」前面的數，就是幾包十。']
    : [`仔細聽「${name}」：「十」的前面和後面，各是什麼？`, '「十」前面的數是幾包十，後面的數是幾個一。'];
  return [
    ...first,
    o === 0 ? `看：「${l}」放左邊，右邊沒有一。` : `看：「${l}」放左邊，「${r}」放右邊。`,
    o === 0 ? `我先放好${countWord(t)}包十。右邊要放一嗎？` : `我先放好${countWord(t)}包十。右邊要放幾個一？`,
    `${partsSentence(n)}按「確定」看看！`,
  ];
}

function nameHints(n: number): string[] {
  const { tens: t } = splitNumber(n);
  return [
    '先看左邊：有幾包十？',
    t === 1 ? '一包十，我們說「十」；再說有幾個一。' : '幾包十，就說「幾十」；再說有幾個一。',
    '看數字：一包一包數一數。',
    t === 1 ? '一包十，就是「十」。' : `${countWord(t)}包十，就是「${numberName(t * 10)}」。`,
    `${piecesText(splitNumber(n))}，就是${numberName(n)}。`,
  ];
}

function contrastHints(n: number): string[] {
  const { tens: t } = splitNumber(n);
  const name = numberName(n);
  return [
    `仔細聽「${name}」：「十」在前面還是後面？`,
    t === 1 ? '「十」在前面：只有一包十。' : '「十」前面的數，就是幾包十。',
    '看數字：兩邊各有幾包十？',
    `「${name}」有${countWord(t)}包十。`,
    `${partsSentence(n)}找找看，是哪一邊？`,
  ];
}

const digitsOf = (tens: number, ones: number) => ({ tens: tens > 0 ? String(tens) : '', ones: String(ones) });

export function PackTensGame(api: GameApi) {
  const { state, setState, level, record, say, finishPiece } = api;
  const s = useMemo(() => readPack(state, level), [state, level]);
  const task = packTaskAt(s.level, s.index);
  const motion = useMotionAllowed();
  const { say: speak } = useSpeech();
  const [freshTen, setFreshTen] = useState(false);

  const save = (next: PackState) => setState(next as unknown as Record<string, unknown>);
  const patch = (p: Partial<PackState>) => save({ ...s, ...p });

  // keyboard focus follows when a control disables or is replaced
  const focusSel = useRef<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sel = focusSel.current;
    focusSel.current = null;
    if (sel) stageRef.current?.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
  });

  // The bear says the task when the game opens (a microtask, so it comes
  // after the shell's greeting and the number is what the child hears).
  // Said once per mount; later lines are said by the actions themselves.
  const prompted = useRef(false);
  useEffect(() => {
    if (prompted.current) return;
    let live = true;
    queueMicrotask(() => {
      if (!live || prompted.current) return;
      prompted.current = true;
      say(promptFor(task, s), s.solved ? 'happy' : 'default');
    });
    return () => {
      live = false;
    };
  });

  const skills = packSkills(task);
  const done = (finding: string, extra: Partial<PackState>) => {
    record(skills, s.hinted ? 'supported' : 'independent');
    focusSel.current = '[data-next]';
    save({ ...s, ...extra, solved: true, units: s.units + 1, hint: 0, hinted: false, missed: false, finding });
  };
  const goNext = () => {
    setFreshTen(false);
    if (s.units >= PACK_PIECE) {
      save(freshPack(s.level, s.index + 1, level));
      finishPiece(s.finding);
      return;
    }
    const next = nextPackTask(s);
    save(next);
    say(promptFor(packTaskAt(next.level, next.index), next));
    focusSel.current = next.level < 2 ? '[data-control="tens-add"]' : 'input[type="radio"]';
  };
  const nextButton = s.solved && (
    <div className="pt-actions">
      <span />
      <Button label="下一個數" iconAfter="arrow-right" variant="primary" size="lg" onClick={goNext} data-next="" />
    </div>
  );

  /* ---------------------------------------------------------- build */
  if (task.kind === 'build') {
    const n = task.n;
    const built = { tens: s.tens, ones: s.ones };
    const showDigits = s.checkedTens === s.tens && s.checkedOnes === s.ones && s.ones <= 9;
    const empty = s.tens === 0 && s.ones === 0;

    const set = (tens: number, ones: number, extra: Partial<PackState> = {}) => {
      setFreshTen(false);
      patch({ tens, ones, ...extra });
    };
    const step = (place: 'tens' | 'ones', d: 1 | -1) => {
      if (s.solved) return;
      const max = place === 'tens' ? MAX_TENS : MAX_ONES;
      const v = Math.max(0, Math.min(max, s[place] + d));
      if ((d < 0 && v === 0) || (d > 0 && v === max)) focusSel.current = `[data-control="${place}-${d < 0 ? 'add' : 'take'}"]`;
      set(place === 'tens' ? v : s.tens, place === 'ones' ? v : s.ones);
    };
    const doPack = () => {
      if (s.solved || !canPack(built)) return;
      const b = pack(built);
      if (!s.packed) record(['E1'], s.hinted ? 'supported' : 'independent');
      say('十個一包起來，變成一包十！', 'happy');
      if (!canPack(b)) focusSel.current = '[data-control="ones-add"]';
      patch({ ...b, packed: true });
      setFreshTen(motion);
    };
    const doUnpack = () => {
      if (s.solved || !canUnpack(built)) return;
      say('拆開一包十，變成十個一。');
      const b = unpack(built);
      set(b.tens, b.ones);
    };
    const confirm = () => {
      if (s.solved || empty) return;
      const c = checkBuild(built, n);
      const checked = { checkedTens: s.tens, checkedOnes: s.ones };
      if (c.done) {
        const finding = partsSentence(n);
        say(finding, 'happy');
        done(finding, checked);
        return;
      }
      if (c.equal) {
        say('數量對了！十個一包起來吧。', 'thinking');
        patch(checked);
        return;
      }
      if (!s.missed) record(skills, 'incorrect');
      const tail = c.canonical ? `我們要裝${numberName(n)}。` : '十個一可以包起來喔。';
      say(`這樣是${numberName(c.value)}。${tail}`, 'thinking');
      patch({ ...checked, missed: true });
    };
    const onHint = (next: number) => {
      speak(buildHints(n)[next - 1], 'content');
      const { tens: t, ones: o } = splitNumber(n);
      const p: Partial<PackState> = { hint: next, hinted: true };
      if (next === 4) p.tens = t;
      if (next === 5) Object.assign(p, { tens: t, ones: o });
      setFreshTen(false);
      patch(p);
    };

    const pair = (place: 'tens' | 'ones', takeLabel: string, addLabel: string) => (
      <span className="pt-stepper" role="group" aria-label={place === 'tens' ? '十位' : '個位'}>
        <Button label={takeLabel} icon="minus" iconOnly size="lg" onClick={() => step(place, -1)} disabled={s.solved || s[place] === 0} data-control={`${place}-take`} />
        <Button label={addLabel} icon="plus" iconOnly size="lg" onClick={() => step(place, 1)} disabled={s.solved || s[place] === (place === 'tens' ? MAX_TENS : MAX_ONES)} data-control={`${place}-add`} />
      </span>
    );

    return (
      <div className="pt" ref={stageRef} data-level={s.level} data-task="build">
        <div className="pt-listen">
          <SpeakButton text={numberName(n)} label="聽數字" size="lg" />
        </div>
        <Mat
          tens={s.tens}
          ones={s.ones}
          size={s.level === 0 ? 'lg' : 'md'}
          digits={showDigits ? digitsOf(s.tens, s.ones) : null}
          split={s.hint >= 3 && !s.solved ? splitName(n) : null}
          freshTen={freshTen}
          controls={s.solved ? undefined : { tens: pair('tens', '拿走一包十', '加一包十'), ones: pair('ones', '拿走一個一', '加一個一') }}
        />
        {!s.solved && (canPack(built) || s.level >= 1) && (
          <div className="pt-exchange">
            {s.level >= 1 ? <Button label="拆開一包" icon="unbox" size="lg" onClick={doUnpack} disabled={!canUnpack(built)} /> : <span />}
            {canPack(built) && <Button label="十個一包起來" icon="box" variant="primary" size="lg" onClick={doPack} data-control="pack" />}
          </div>
        )}
        {s.solved ? (
          nextButton
        ) : (
          <div className="pt-actions">
            <HintHand hints={buildHints(n)} level={s.hint} onLevel={onHint} />
            <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirm} disabled={empty || (s.checkedTens === s.tens && s.checkedOnes === s.ones)} />
          </div>
        )}
      </div>
    );
  }

  /* ---------------------------------------------------------- name: mat → which name */
  if (task.kind === 'name') {
    const n = task.n;
    const chosenWrong = s.confirmed !== null && s.confirmed !== n && s.pick === s.confirmed ? s.confirmed : null;
    const select = (v: number) => !s.solved && patch({ pick: v });
    const confirm = () => {
      if (s.solved || s.pick === null) return;
      if (s.pick === n) {
        const finding = partsSentence(n);
        say(`${piecesText(splitNumber(n))}，就是${numberName(n)}。`, 'happy');
        done(finding, { confirmed: n });
        return;
      }
      if (!s.missed) record(skills, 'incorrect');
      say(`${partsSentence(s.pick)}再數數看這裡有幾包十？`, 'thinking');
      focusSel.current = '[data-speak="重新選"]';
      patch({ confirmed: s.pick, missed: true });
    };
    const onHint = (next: number) => {
      speak(nameHints(n)[next - 1], 'content');
      patch({ hint: next, hinted: true, ...(next === 5 ? { pick: n } : {}) });
    };
    const fb = (v: number) => (s.confirmed === v && s.pick === v ? (v === n ? '答對了' : '再想想') : '已選');
    const { tens, ones } = splitNumber(n);
    return (
      <div className="pt" ref={stageRef} data-level={s.level} data-task="name">
        <div className="pt-compare">
          <Mat tens={tens} ones={ones} size="md" speakable={false} digits={s.solved ? digitsOf(tens, ones) : null} countMarks={s.hint >= 3 && !s.solved} />
          {chosenWrong !== null && (
            <div className="pt-chosen">
              <p className="pt-chosen__title">
                <Zh>{`${numberName(chosenWrong)}長這樣`}</Zh>
              </p>
              <Mat {...splitNumber(chosenWrong)} size="sm" digits={digitsOf(splitNumber(chosenWrong).tens, splitNumber(chosenWrong).ones)} />
            </div>
          )}
        </div>
        <fieldset className="pt-names" disabled={s.solved}>
          <legend className="sr-only">這裡是多少？</legend>
          <div className="pt-names__grid">
            {task.options.map((v) => {
              const name = numberName(v);
              const sel = s.pick === v;
              return (
                <div key={v} className="pt-name">
                  <label className={`choice ${sel ? 'is-selected' : ''}`} data-speak={name} data-speak-kind="content">
                    <input type="radio" className="sr-only" name="pt-name" value={v} checked={sel} onChange={() => select(v)} />
                    <span className="choice__label pt-name__label">
                      <Zh>{name}</Zh>
                    </span>
                    {sel && (
                      <span className="choice__mark">
                        <Icon name="check" size={18} />
                        <Zh>{fb(v)}</Zh>
                      </span>
                    )}
                  </label>
                  <SpeakButton text={name} label={`聽${name}`} iconOnly size="lg" />
                </div>
              );
            })}
          </div>
        </fieldset>
        {s.solved ? (
          nextButton
        ) : (
          <>
            <div className="pt-actions">
              <Button label="重新選" icon="reselect" variant="ghost" onClick={() => patch({ pick: null })} disabled={s.pick === null} />
              <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirm} disabled={s.pick === null || s.pick === s.confirmed} />
            </div>
            <HintHand hints={nameHints(n)} level={s.hint} onLevel={onHint} />
          </>
        )}
      </div>
    );
  }

  /* ---------------------------------------------------------- contrast: name → which mat */
  const n = task.n;
  const [a, b] = task.options;
  const other = a === n ? b : a;
  const confirm = () => {
    if (s.solved || s.pick === null) return;
    if (s.pick === n) {
      const finding = `${partsSentence(n)}${partsSentence(other)}`;
      say(finding, 'happy');
      done(finding, { confirmed: n });
      return;
    }
    if (!s.missed) record(skills, 'incorrect');
    say(`這邊是${numberName(s.pick)}：${piecesText(splitNumber(s.pick))}。`, 'thinking');
    focusSel.current = '[data-speak="重新選"]';
    patch({ confirmed: s.pick, missed: true });
  };
  const onHint = (next: number) => {
    speak(contrastHints(n)[next - 1], 'content');
    patch({ hint: next, hinted: true, ...(next === 5 ? { pick: n } : {}) });
  };
  const showDigitsOf = (v: number) => s.solved || (s.confirmed === v && s.pick === v);
  const option = (v: number, side: string) => {
    const p = splitNumber(v);
    return {
      value: String(v),
      label: side,
      visual: <Mat tens={p.tens} ones={p.ones} size="sm" speakable={false} digits={showDigitsOf(v) ? digitsOf(p.tens, p.ones) : null} countMarks={s.hint >= 3 && !s.solved} />,
    };
  };
  return (
    <div className="pt" ref={stageRef} data-level={s.level} data-task="contrast">
      <div className="pt-listen">
        <SpeakButton text={numberName(n)} label="聽數字" size="lg" />
      </div>
      <div className="pt-pair">
        <PickAndConfirm
          legend={`哪一邊是${numberName(n)}？`}
          options={[option(a, '左邊'), option(b, '右邊')]}
          selected={s.pick === null ? null : String(s.pick)}
          confirmed={s.confirmed === null ? null : String(s.confirmed)}
          correct={s.confirmed === null ? null : s.confirmed === n}
          onSelect={(v) => !s.solved && patch({ pick: Number(v) })}
          onConfirm={confirm}
          onReset={() => patch({ pick: null })}
          locked={s.solved}
          columns={2}
        />
      </div>
      {s.solved ? nextButton : <HintHand hints={contrastHints(n)} level={s.hint} onLevel={onHint} />}
    </div>
  );
}
