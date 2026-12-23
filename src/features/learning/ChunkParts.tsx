import type { Ref } from 'react';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { MoveBreak } from '../wellbeing/MoveBreak';

/**
 * 一小段的開頭：「這一小段要做 3 件事」and three small marks showing which
 * one we are on. Marks are filled / ringed / empty AND numbered — this is
 * where you are, not a score.
 */
export function ChunkStart({ length, within }: { length: number; within: number }) {
  return (
    <div className="chunk-start">
      <ol className="chunk-start__marks" aria-hidden="true">
        {Array.from({ length }, (_, i) => (
          <li key={i} className={i < within ? 'is-past' : i === within ? 'is-current' : ''}>
            <span className="num">{i + 1}</span>
          </li>
        ))}
      </ol>
      <span className="chunk-start__text">
        <Zh speak>{within === 0 ? `這一小段要做 ${length} 件事` : `第 ${within + 1} 件，共 ${length} 件`}</Zh>
      </span>
    </div>
  );
}

/**
 * 一小段的結尾: a clear stop, one sentence about the MATH that was found in
 * the steps the child finished (nothing is said when they were skipped — that
 * is not a finding), and three choices. 再一小段 (forward) is on the RIGHT,
 * 上一步 stays at the bottom left; nothing counts down.
 * Also the end of a piece in the town places and older playground games
 * (features/world/PieceEnd): there is no 上一步 there, and 換一個 goes back
 * to the activity's place instead of the lesson list.
 */
export function ChunkEnd({
  finding,
  onMore,
  onBack,
  onRest,
  isLastBeforeEnd = false,
  headingRef,
  switchTo = '/learn',
}: {
  finding: string | null;
  onMore: () => void;
  /** 上一步 (lessons); without it the bottom left stays empty */
  onBack?: () => void;
  onRest: () => void;
  isLastBeforeEnd?: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
  /** where 換一個 goes */
  switchTo?: string;
}) {
  return (
    <>
      <section className="chunk-end" aria-labelledby="chunk-end-title">
        <FrogMascot size={96} mood="happy" pose="stand" />
        <h2 id="chunk-end-title" ref={headingRef} tabIndex={-1}>
          <Zh speak>這一小段做完了</Zh>
        </h2>
        {finding && (
          <p className="chunk-end__finding">
            <Zh speak>{`剛剛你發現了：${finding}`}</Zh>
          </p>
        )}
        <p className="muted">
          <Zh speak>{isLastBeforeEnd ? '還有最後一小段。接下來想做什麼？' : '接下來想做什麼？'}</Zh>
        </p>
        <div className="chunk-end__choices">
          <Button label="休息一下" icon="pause" size="lg" onClick={onRest} />
          <MoveBreak />
          <LinkButton to={switchTo} label="換一個" icon="swap" size="lg" />
        </div>
      </section>
      {/* 再一小段 goes forward, so it sits where 下一步 always is: bottom right */}
      <nav className="lesson__nav" aria-label="步驟">
        {onBack ? <Button label="上一步" icon="arrow-left" onClick={onBack} size="lg" /> : <span aria-hidden="true" />}
        <span aria-hidden="true" />
        <Button label="再一小段" iconAfter="arrow-right" variant="primary" size="lg" onClick={onMore} />
      </nav>
    </>
  );
}
