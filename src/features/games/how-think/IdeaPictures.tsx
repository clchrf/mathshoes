// Pictures for 你怎麼想: the problem's objects, each friend's idea step by
// step, the child's own ten-frame workspace, and the "check" view that shows
// what a confirmed number means on the dots (consequence, not a buzzer).
//
// Every picture is built from the shared manipulatives (TenFrame, UnitShape,
// NumberPath), so 8 is always "a row of five and three" wherever it appears.
// Numbers in chips are HTML (num font), never text inside the SVG.
// Totals are only labelled when `done` (after the child confirmed).
import { TenFrame, UnitShape, pitchOf } from '../../../components/manipulatives';
import { NumberPath } from '../../../components/shoes/NumberPath';
import { FROG, NEUTRAL } from '../../../design/palette';
import { answerOf, hopsShown, parts, type HowThinkProblem, type StrategyId } from '../../../engine/math/howThink';

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

function Chip({ children, tone = 'plain' }: { children: string | number; tone?: 'plain' | 'ten' | 'ask' }) {
  return <span className={`ht-chip ht-chip--${tone} num`}>{children}</span>;
}

/** One ten-frame with an optional number chip under it. */
function Frame({ label, chipTone, ...counts }: { a: number; b?: number; ghost?: number; crossed?: number[]; counted?: number[]; highlightEmpty?: boolean; label?: string | number; chipTone?: 'plain' | 'ten' | 'ask' }) {
  return (
    <figure className="ht-frame">
      <TenFrame {...counts} />
      {label !== undefined && (
        <figcaption>
          <Chip tone={chipTone}>{label}</Chip>
        </figcaption>
      )}
    </figure>
  );
}

/** The problem as objects: a (solid) and b (hollow) on two frames; a teen as a full ten and its ones. */
export function ProblemObjects({ p }: { p: HowThinkProblem }) {
  if (p.op === '+') {
    return (
      <div className="ht-frames" data-picture="problem">
        <Frame a={p.a} label={p.a} />
        <Frame a={0} b={p.b} label={p.b} />
      </div>
    );
  }
  return (
    <div className="ht-frames" data-picture="problem">
      <Frame a={10} label={10} />
      <Frame a={p.a - 10} label={p.a - 10} />
    </div>
  );
}

/** Two rows that line up dot under dot: a on top, b below (near doubles). */
function DoubleRows({ p, pairs, extra }: { p: HowThinkProblem; pairs: boolean; extra: boolean }) {
  const d = 26;
  const pitch = pitchOf(d);
  const pad = 6;
  const x = (i: number) => pad + (i + 0.5) * pitch + (i >= 5 ? pitch * 0.5 : 0);
  const rowY = [pad + pitch * 0.5, pad + pitch * 1.9];
  const w = x(p.a - 1) + pitch * 0.5 + pad;
  const h = rowY[1] + pitch * 0.5 + pad;
  const { double } = parts(p);
  return (
    <div className="ht-rows" data-picture="double">
      <svg className="ht-rows__art" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" focusable="false">
        {pairs &&
          range(0, p.b).map((i) => (
            <line key={`l${i}`} x1={x(i)} y1={rowY[0]} x2={x(i)} y2={rowY[1]} stroke={NEUTRAL.grid} strokeWidth={3} strokeLinecap="round" />
          ))}
        {range(0, p.a).map((i) => (
          <UnitShape key={`t${i}`} cx={x(i)} cy={rowY[0]} d={d} variant="solid" />
        ))}
        {range(0, p.b).map((i) => (
          <UnitShape key={`b${i}`} cx={x(i)} cy={rowY[1]} d={d} variant="ring" />
        ))}
        {extra && <circle cx={x(p.a - 1)} cy={rowY[0]} r={d * 0.78} fill="none" stroke={FROG.deep} strokeWidth={3} strokeDasharray="6 5" data-part="extra" />}
      </svg>
      <div className="ht-rows__chips">
        {pairs && <Chip tone="ten">{`${p.b}＋${p.b}＝${double}`}</Chip>}
        {extra && <Chip tone="ask">＋1</Chip>}
      </div>
    </div>
  );
}

function pathRange(s: 'count-on' | 'count-back', p: HowThinkProblem): [number, number] {
  const ans = answerOf(p);
  // the answer is never the last stone (that would give it away)
  return s === 'count-on' ? [p.a, ans + 1 + (p.a % 2)] : [Math.max(0, ans - 1 - (p.a % 2)), p.a];
}

function Path({ s, p, hops, done }: { s: 'count-on' | 'count-back'; p: HowThinkProblem; hops: number; done?: boolean }) {
  const [from, to] = pathRange(s, p);
  const dir = s === 'count-on' ? 1 : -1;
  const n = done ? p.b : hops;
  const jumps = range(0, n).map((i) => ({ from: p.a + dir * i, to: p.a + dir * (i + 1) }));
  const at = p.a + dir * n;
  return (
    <div className="ht-path" data-picture={s}>
      <NumberPath from={from} to={to} stepPx={44} frogAt={at} current={at} jumps={jumps} title={`數鞋步道，從${from}到${to}`} />
    </div>
  );
}

/**
 * A friend's idea at step 0, 1 or 2 (the last asks a question). `done`
 * draws the finished picture after the child confirmed the matching answer.
 */
export function IdeaPicture({ s, p, step, done = false }: { s: StrategyId; p: HowThinkProblem; step: number; done?: boolean }) {
  const ans = answerOf(p);
  const { need, rest, ones, left, toTen } = parts(p);
  switch (s) {
    case 'make-ten':
      if (step === 0)
        return (
          <div className="ht-frames" data-picture="make-ten" data-step={0}>
            <Frame a={p.a} highlightEmpty label={p.a} />
            <Frame a={0} b={p.b} label={p.b} />
          </div>
        );
      return (
        <div className="ht-frames" data-picture="make-ten" data-step={step}>
          <Frame a={p.a} b={need} label={step >= 2 ? 10 : `${p.a}＋${need}`} chipTone={step >= 2 ? 'ten' : 'plain'} />
          <Frame a={0} b={rest} label={rest} />
          {done && (
            <p className="ht-total">
              <Chip tone="ask">{`10＋${rest}＝${ans}`}</Chip>
            </p>
          )}
        </div>
      );
    case 'double-plus-one':
      return <DoubleRows p={p} pairs={step >= 1} extra={step === 0 || step >= 2} />;
    case 'count-on':
    case 'count-back':
      return <Path s={s} p={p} hops={step === 0 ? 0 : hopsShown(p)} done={done} />;
    case 'take-from-ten': {
      const taken = step >= 1 ? range(10 - p.b, 10) : [];
      return (
        <div className="ht-frames" data-picture="take-from-ten" data-step={step}>
          <Frame a={10} crossed={taken} label={step >= 1 ? `10－${p.b}` : 10} chipTone={step >= 2 ? 'ten' : 'plain'} />
          <Frame a={ones} label={ones} />
          {done && (
            <p className="ht-total">
              <Chip tone="ask">{`${left}＋${ones}＝${ans}`}</Chip>
            </p>
          )}
        </div>
      );
    }
    case 'think-add':
      return (
        <div className="ht-frames" data-picture="think-add" data-step={step}>
          <Frame a={p.b} b={step >= 1 ? toTen : 0} highlightEmpty={step === 0} label={step >= 1 ? 10 : p.b} chipTone={step >= 1 ? 'ten' : 'plain'} />
          <Frame a={0} b={step >= 2 ? ones : 0} label={step >= 2 ? ones : undefined} />
          {(step >= 2 || done) && (
            <p className="ht-total">
              <Chip tone="ask">{done ? `${toTen}＋${ones}＝${ans}` : `${toTen}＋${ones}＝？`}</Chip>
            </p>
          )}
        </div>
      );
  }
}

/** The child's own way: a plain ten-frame workspace (move dots / take dots away). */
export function WorkspacePicture({ p, moved }: { p: HowThinkProblem; moved: number }) {
  if (p.op === '+') {
    return (
      <div className="ht-frames" data-picture="workspace">
        <Frame a={p.a} b={moved} label={p.a + moved} />
        <Frame a={0} b={p.b - moved} label={p.b - moved} />
      </div>
    );
  }
  return (
    <div className="ht-frames" data-picture="workspace">
      <Frame a={10} crossed={range(10 - Math.min(moved, 10), 10)} />
      <Frame a={p.a - 10} />
    </div>
  );
}

/** How far the workspace can move: fill the first frame / take b away. */
export const workspaceMax = (p: HowThinkProblem) => (p.op === '+' ? Math.min(p.b, 10 - p.a) : p.b);

/**
 * What a confirmed number means on the dots: tick that many in order. Too few
 * leaves dots without a tick; too many runs into dashed empty places (adding)
 * or onto dots that were taken away (subtracting).
 */
export function CheckPicture({ p, picked }: { p: HowThinkProblem; picked: number }) {
  const ans = answerOf(p);
  if (p.op === '+') {
    const counted = range(0, Math.min(picked, ans));
    const ghost = Math.max(0, picked - ans);
    return (
      <div className="ht-frames" data-picture="check">
        <TenFrame double a={p.a} b={p.b} ghost={ghost} counted={counted} />
      </div>
    );
  }
  return (
    <div className="ht-frames" data-picture="check">
      <TenFrame double a={p.a} crossed={range(ans, p.a)} counted={range(0, Math.min(picked, p.a))} />
    </div>
  );
}

export function checkText(p: HowThinkProblem, picked: number): string {
  const ans = answerOf(p);
  if (picked < ans) return `打勾打到${picked}，還有點點沒有打勾。`;
  if (p.op === '+') return `要打勾到${picked}，點點不夠，多了空格。`;
  return `打勾打到${picked}，勾到被拿走的了。`;
}
