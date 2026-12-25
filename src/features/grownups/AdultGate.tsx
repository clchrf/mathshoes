import { useCallback, useEffect, useState } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { GATE_LENGTH, challengeWords, makeChallenge, pressDigit } from './gate';
import './grownups.css';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * 大人確認. The three number words are shown WITHOUT zhuyin and are never read
 * aloud (that would give the answer to a child who cannot read yet); the
 * keypad buttons are silent too. Digits run small → large, left → right, in
 * two rows of five. A wrong order shows a calm note and a new set of words.
 */
export function AdultGate({ onPass, back }: { onPass: () => void; back?: { label: string; onClick: () => void } }) {
  const [challenge, setChallenge] = useState<number[]>(() => makeChallenge());
  const [entered, setEntered] = useState<number[]>([]);
  const [wrong, setWrong] = useState(false);
  const press = useCallback(
    (digit: number) => {
      const step = pressDigit(challenge, entered, digit);
      if (step.kind === 'more') {
        setEntered(step.entered);
        setWrong(false);
      } else if (step.kind === 'pass') {
        onPass();
      } else {
        setEntered([]);
        setChallenge(makeChallenge(Math.random, challenge));
        setWrong(true);
      }
    },
    [challenge, entered, onPass],
  );

  // A physical keyboard works too: the number keys type the digits.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !/^[0-9]$/.test(e.key)) return;
      e.preventDefault();
      press(Number(e.key));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [press]);

  return (
    <main id="main" className="page gu-gate">
      <section className="gu-gate__card" aria-labelledby="gate-title">
        <FrogMascot size={64} />
        <h1 id="gate-title">
          <Zh>大人確認</Zh>
        </h1>
        <p className="gu-gate__lead">
          <Zh>這裡是給大人看的地方。請照順序按下這三個數字：</Zh>
        </p>
        <p className="gu-gate__words" data-gate-words="">
          <Zh noZhuyin>{challengeWords(challenge)}</Zh>
        </p>
        <div className="gu-gate__slots" aria-hidden="true">
          {Array.from({ length: GATE_LENGTH }, (_, i) => (
            <span key={i} className={`gu-gate__slot ${i < entered.length ? 'is-filled' : ''}`}>
              {i < entered.length ? <span className="num">{entered[i]}</span> : null}
            </span>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          {entered.length ? `已經按了 ${entered.length} 個數字，還有 ${GATE_LENGTH - entered.length} 個。` : ''}
        </p>
        {wrong && (
          <p className="gu-gate__note" role="status">
            <Zh>順序不太對。換了一組新的字，請再試一次。</Zh>
          </p>
        )}
        <div className="gu-keypad" role="group" aria-label="數字鍵">
          {DIGITS.map((d) => (
            <Button key={d} label={String(d)} speak={false} className="gu-keypad__key" onClick={() => press(d)} />
          ))}
        </div>
        <Button label="重新輸入" icon="undo" variant="ghost" speak={false} disabled={entered.length === 0} onClick={() => setEntered([])} />
      </section>
      {/* going back sits at the bottom left (like 上一步), after the keypad, so
          the first Tab or scan stop is the task, not the way out */}
      <div className="gu-gate__back">
        {back ? (
          <Button label={back.label} icon="arrow-left" variant="quiet" onClick={back.onClick} />
        ) : (
          <LinkButton to="/" label="回到孩子的世界" icon="arrow-left" variant="quiet" />
        )}
      </div>
    </main>
  );
}
