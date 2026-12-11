import type { Ref } from 'react';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { Zh } from '../../components/zhuyin/ZhuyinText';

/**
 * 一小段的開頭: three small marks showing which one we are on, on the same row
 * as the step count. Marks are filled / ringed / empty AND numbered — this is
 * where you are, not a score. The sentence (「這一小段要做 3 件事」) is not printed:
 * the numbered marks already show it, and one line less keeps the question
 * near the top. Tapping the marks says it; screen readers get it as text.
 */
export function ChunkStart({ length, within }: { length: number; within: number }) {
  const text = within === 0 ? `這一小段要做 ${length} 件事` : `第 ${within + 1} 件，共 ${length} 件`;
  return (
    <div className="chunk-start" data-speak={text} data-speak-kind="ui">
      <ol className="chunk-start__marks" aria-hidden="true">
        {Array.from({ length }, (_, i) => (
          <li key={i} className={i < within ? 'is-past' : i === within ? 'is-current' : ''}>
            <span className="num">{i + 1}</span>
          </li>
        ))}
      </ol>
      <span className="sr-only">{text}</span>
    </div>
  );
}

/**
 * 一小段的結尾: a clear stop, one sentence about the MATH that was found in
 * the steps the child finished (nothing is said when they were skipped — that
 * is not a finding), and three choices. 再一小段 (forward) is on the RIGHT,
 * 上一步 stays at the bottom left; nothing counts down.
 */
export function ChunkEnd({
  finding,
  onMore,
  onBack,
  onRest,
  isLastBeforeEnd,
  headingRef,
  changeTo,
}: {
  finding: string | null;
  onMore: () => void;
  onBack: () => void;
  onRest: () => void;
  isLastBeforeEnd: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
  /** where 換一個 goes: the activity's place (or 今天的冒險) */
  changeTo: string;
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
          <LinkButton to={changeTo} label="換一個" icon="swap" size="lg" />
        </div>
      </section>
      {/* 再一小段 goes forward, so it sits where 下一步 always is: bottom right */}
      <nav className="lesson__nav" aria-label="步驟">
        <Button label="上一步" icon="arrow-left" onClick={onBack} size="lg" />
        <span aria-hidden="true" />
        <Button label="再一小段" iconAfter="arrow-right" variant="primary" size="lg" onClick={onMore} />
      </nav>
    </>
  );
}
