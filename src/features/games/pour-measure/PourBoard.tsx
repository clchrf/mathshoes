// The stage of 倒一倒: what each task shows, from its state (PourMeasure.game.tsx
// owns the state). Every picture keeps its room for the whole task: what a
// wrong answer, a hint or a button adds appears in room kept for it, so the
// question and 確定 below never move (e2e/core-interaction.spec.ts).
import type { ReactNode } from 'react';
import { MeasuringCup } from '../../../components/math/MeasuringCup';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import {
  BIG_CUP,
  MAX_CUPS,
  SHAPE_NAME,
  cupsFor,
  cupsOf,
  lineBelow,
  secondCup,
  workCups,
  type AddTask,
  type PourTaskAny,
  type SubTask,
  type Vessel,
} from '../../../engine/math/pourMeasure';
import { addCompound, amountText, parseCompoundKey, subCompound, toSmall, type Compound } from '../../../engine/math/units';
import { CupPic, LitreBottle, VesselPic } from './Vessels';

export interface PourView {
  task: PourTaskAny;
  /** what the task's buttons did (PourState.work) */
  work: number;
  /** the hint level shown (0 once solved) */
  hint: number;
  solved: boolean;
  /** the confirmed option still on the screen after a wrong answer, or null */
  chosen: string | null;
  zoom: boolean;
  animate: boolean;
}

const hidden = (show: boolean) => (show ? undefined : 'pm-hidden');
const cls = (...names: Array<string | false | null | undefined>) => names.filter(Boolean).join(' ');

/** A container with its side and name under it. */
function Spot({ side, name, children }: { side: 'left' | 'right' | null; name: string; children: ReactNode }) {
  return (
    <div className="pm-spot" data-side={side ?? undefined}>
      <div className="pm-spot__pic">{children}</div>
      <p className="pm-spot__name">
        {side && <Zh>{side === 'left' ? '左邊' : '右邊'}</Zh>}
        <Zh>{name}</Zh>
      </p>
    </div>
  );
}

/** Cups in a row are drawn smaller than the containers (both sizes to one scale). */
const ROW_SCALE = 0.55;

/** A row of cups (one per cup poured), in fives, with room for `room` cups. */
function CupRow({ label, size, count, room, pairWith, hide = false }: { label: string; size: 'small' | 'big'; count: number; room: number; pairWith?: number; hide?: boolean }) {
  const fives = Array.from({ length: Math.ceil(room / 5) }, (_, f) => Array.from({ length: Math.min(5, room - f * 5) }, (_, j) => f * 5 + j));
  return (
    <div className={cls('pm-row', hide && 'pm-hidden')} data-row={label} data-count={count} data-size={size}>
      <p className="pm-row__label">
        <Zh>{label}</Zh>
        <Zh>{size === 'small' ? '小杯子' : '大杯子'}</Zh>
      </p>
      <div className="pm-row__cups">
        {fives.map((five, f) => (
          <span key={f} className="pm-row__five" data-some={five[0] < count ? 'true' : undefined}>
            {five.map((i) => (
              <span key={i} className={cls('pm-row__slot', i >= count && 'pm-hidden')} data-pair={pairWith !== undefined && i < Math.min(count, pairWith) ? 'true' : undefined}>
                <CupPic size={size} scale={ROW_SCALE} />
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 一個大杯子 ＝ 兩個小杯子 (hint 3 of rung 1). */
function CupKey({ show }: { show: boolean }) {
  return (
    <div className={cls('pm-key', hidden(show))} data-key="cups">
      <CupPic size="big" scale={0.8} />
      <span className="pm-key__sign" aria-hidden="true">
        ＝
      </span>
      {Array.from({ length: BIG_CUP }, (_, i) => (
        <CupPic key={i} size="small" scale={0.8} />
      ))}
    </div>
  );
}

/** The amount in a 1 公升 cup, written under it: 「700」 over 「毫升」 (a blank when empty or not shown). */
function CupTag({ ml, show }: { ml: number; show: boolean }) {
  const on = show && ml > 0;
  return (
    <span className={cls('pm-tag', !on && 'pm-hidden')}>
      <span className="pm-tag__n num">{ml > 0 ? ml : 0}</span>
      <Zh>{'毫升'}</Zh>
    </span>
  );
}

/** Some 1 公升 measuring cups in a row, each with its tag. */
function Cups({ cups, tags, animate, label }: { cups: number[]; tags: boolean; animate: boolean; label?: string }) {
  return (
    <div className="pm-cups" data-cups={cups.join(',')}>
      {label !== undefined && <p className="pm-cups__label">{label ? <Zh>{label}</Zh> : '\u00a0'}</p>}
      <div className="pm-cups__row">
        {cups.map((ml, i) => (
          <span key={i} className="pm-cups__one">
            <MeasuringCup capacity={1000} amount={ml} size="xs" labels="none" unit={false} animate={animate} />
            <CupTag ml={ml} show={tags} />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Room for 「你選的」 cups: the most cups any option would fill. */
const chosenRoom = (options: string[]) => Math.max(1, ...options.map((k) => cupsFor(parseCompoundKey(k) ?? { big: 0, small: 0 }).length));

/** 「你選的」: the chosen amount, written and in small 1 公升 cups, in room kept for the most any option needs. */
function ChosenCups({ chosen, options, animate }: { chosen: Compound | null; options: string[]; animate: boolean }) {
  const room = chosenRoom(options);
  const cups = chosen ? cupsFor(chosen) : [];
  return (
    <div className={cls('pm-chosen', !chosen && 'pm-hidden')} data-chosen={chosen ? toSmall(chosen) : undefined}>
      <p className="pm-chosen__label">
        <Zh>{'你選的'}</Zh>
        <Zh>{chosen ? amountText(chosen) : '0 毫升'}</Zh>
      </p>
      <div className="pm-cups__row">
        {Array.from({ length: room }, (_, i) => (
          <span key={i} className={cls('pm-cups__one', i >= cups.length && 'pm-hidden')}>
            <MeasuringCup capacity={1000} amount={cups[i] ?? 0} size="xs" labels="none" unit={false} animate={animate} />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ rungs 0–1 */

function PourPair({ task, work, hint, animate }: PourView & { task: Extract<PourTaskAny, { kind: 'pour' }> }) {
  const { left, right } = task;
  const poured = work > 0;
  return (
    <div className="pm-pair">
      <Spot side="left" name={SHAPE_NAME[left.shape]}>
        <VesselPic vessel={left} fill={poured ? 0 : 1} animate={animate} />
      </Spot>
      <Spot side="right" name={SHAPE_NAME[right.shape]}>
        <VesselPic vessel={right} fill={poured ? Math.min(left.cap, right.cap) / right.cap : 0} spill={poured && left.cap > right.cap} rim={hint >= 3} animate={animate} />
      </Spot>
    </div>
  );
}

function CountBoard({ task, work, hint, animate }: PourView & { task: Extract<PourTaskAny, { kind: 'count' }> }) {
  const v = task.vessel;
  return (
    <>
      <div className="pm-pair">
        <Spot side={null} name={SHAPE_NAME[v.shape]}>
          <VesselPic vessel={v} fill={Math.min(work, v.cap) / v.cap} animate={animate} />
        </Spot>
        <Spot side={null} name="小杯子">
          <CupPic size="small" />
        </Spot>
      </div>
      <div className={cls('pm-rows', hint >= 3 && 'pm-rows--fives')}>
        <CupRow label="倒了" size="small" count={work} room={MAX_CUPS + 1} />
      </div>
    </>
  );
}

function CupsBoard({ task, hint }: PourView & { task: Extract<PourTaskAny, { kind: 'cups' }> }) {
  const room = MAX_CUPS;
  return (
    <>
      <div className="pm-pair">
        <Spot side="left" name={SHAPE_NAME[task.left.shape]}>
          <VesselPic vessel={task.left} fill={1} />
        </Spot>
        <Spot side="right" name={SHAPE_NAME[task.right.shape]}>
          <VesselPic vessel={task.right} fill={1} />
        </Spot>
      </div>
      <div className={cls('pm-rows', hint >= 3 && 'pm-rows--pair')}>
        <CupRow label="左邊" size="small" count={task.left.cap} room={room} pairWith={hint >= 3 ? task.right.cap : undefined} />
        <CupRow label="右邊" size="small" count={task.right.cap} room={room} pairWith={hint >= 3 ? task.left.cap : undefined} />
      </div>
    </>
  );
}

function BigCupBoard({ task, work, hint, animate }: PourView & { task: Extract<PourTaskAny, { kind: 'big-cup' }> }) {
  const v = task.vessel;
  const second = secondCup(task);
  const full = cupsOf(v, second);
  return (
    <>
      <div className="pm-pair">
        <Spot side="left" name={SHAPE_NAME[v.shape]}>
          <VesselPic vessel={v} fill={1} />
        </Spot>
        <Spot side="right" name={SHAPE_NAME[v.shape]}>
          <VesselPic vessel={v} fill={Math.min(work, full) / full} animate={animate} />
        </Spot>
      </div>
      <div className="pm-rows">
        <CupRow label="左邊" size={task.first} count={cupsOf(v, task.first)} room={task.first === 'small' ? MAX_CUPS : MAX_CUPS / BIG_CUP} />
        <CupRow label="右邊" size={second} count={work} room={second === 'small' ? MAX_CUPS : MAX_CUPS / BIG_CUP} />
      </div>
      <CupKey show={hint >= 3} />
    </>
  );
}

function MixedBoard({ task, work, hint }: PourView & { task: Extract<PourTaskAny, { kind: 'mixed' }> }) {
  const big: Vessel = task.bigSide === 'left' ? task.left : task.right;
  const sideOf = (s: 'left' | 'right') => (s === 'left' ? '左邊' : '右邊');
  return (
    <>
      <div className="pm-pair">
        <Spot side="left" name={SHAPE_NAME[task.left.shape]}>
          <VesselPic vessel={task.left} fill={1} />
        </Spot>
        <Spot side="right" name={SHAPE_NAME[task.right.shape]}>
          <VesselPic vessel={task.right} fill={1} />
        </Spot>
      </div>
      <div className="pm-rows">
        {(['left', 'right'] as const).map((s) => {
          const v = s === 'left' ? task.left : task.right;
          const isBig = s === task.bigSide;
          return <CupRow key={s} label={sideOf(s)} size={isBig ? 'big' : 'small'} count={isBig ? v.cap / BIG_CUP : v.cap} room={isBig ? MAX_CUPS / BIG_CUP : MAX_CUPS} />;
        })}
        {/* the big side measured again with the small cup (button, hint 4, or after a confirm) */}
        <CupRow label={sideOf(task.bigSide)} size="small" count={big.cap} room={MAX_CUPS} hide={work === 0} />
      </div>
      <CupKey show={hint >= 3} />
    </>
  );
}

/* ---------------------------------------------------------------- rung 2 */

/** A measuring cup with what it is above it, and room for 「你選的」 beside it. */
function CupSpot({ caption, children, hide = false }: { caption: string; children: ReactNode; hide?: boolean }) {
  return (
    <div className={cls('pm-cupspot', caption && 'pm-cupspot--chosen', hide && 'pm-hidden')}>
      <p className="pm-cupspot__caption">{caption ? <Zh>{caption}</Zh> : '\u00a0'}</p>
      {children}
    </div>
  );
}

function ReadBoard({ task, hint, chosen, zoom, animate }: PourView & { task: Extract<PourTaskAny, { kind: 'read' }> }) {
  const mark = hint >= 3 ? lineBelow(task.cup, task.ml).below : null;
  const pick = chosen ? parseCompoundKey(chosen) : null;
  return (
    <div className="pm-measure">
      <CupSpot caption="">
        <MeasuringCup capacity={task.cup} amount={task.ml} zoom={zoom} mark={mark} animate={animate} />
      </CupSpot>
      <CupSpot caption="你選的" hide={!pick}>
        <MeasuringCup capacity={task.cup} amount={pick ? toSmall(pick) : 0} zoom={zoom} animate={animate} />
      </CupSpot>
    </div>
  );
}

function LitreBoard({ work, hint, chosen, zoom, animate }: PourView) {
  const pick = chosen ? parseCompoundKey(chosen) : null;
  return (
    <div className="pm-measure pm-measure--three">
      <div className="pm-cupspot pm-cupspot--bottle">
        <p className="pm-cupspot__caption">{'\u00a0'}</p>
        <LitreBottle fill={work ? 0 : 1} animate={animate} />
        <p className="pm-spot__name">
          <Zh>{'1 公升'}</Zh>
        </p>
      </div>
      <CupSpot caption="">
        <MeasuringCup capacity={1000} amount={work ? 1000 : 0} zoom={zoom} mark={hint >= 3 ? 900 : null} animate={animate} />
      </CupSpot>
      <CupSpot caption="你選的" hide={!pick}>
        <MeasuringCup capacity={1000} amount={pick ? toSmall(pick) : 0} zoom={zoom} animate={animate} />
      </CupSpot>
    </div>
  );
}

/* ---------------------------------------------------------------- rung 3 */

function ConvertBoard({ task, hint, solved, chosen, animate }: PourView & { task: Extract<PourTaskAny, { kind: 'convert' }> }) {
  // what each bottle or cup holds: from hint 3, and once it is found
  const tags = hint >= 3 || solved;
  const pick = chosen ? parseCompoundKey(chosen) : null;
  return (
    <>
      {task.whole ? (
        <div className="pm-bottles" data-bottles={task.from.big}>
          {Array.from({ length: task.from.big }, (_, i) => (
            <span key={i} className="pm-bottles__one">
              <LitreBottle fill={1} />
              <CupTag ml={1000} show={tags} />
            </span>
          ))}
        </div>
      ) : (
        <Cups cups={cupsFor(task.from)} tags={tags} animate={animate} />
      )}
      <ChosenCups chosen={pick} options={task.options} animate={animate} />
    </>
  );
}

/** The 直式 of an add or subtract task: 公升 over 公升, 毫升 over 毫升, a blank row for the result. */
function ColumnTable({ task, hint, solved, chosen }: { task: AddTask | SubTask; hint: number; solved: boolean; chosen: Compound | null }) {
  const result: Compound | null = solved ? (task.kind === 'add' ? addCompound(task.a, task.b).sum : subCompound(task.a, task.b)!.difference) : chosen;
  const cell = (n: number | null, show = true) => (n === null || !show ? '\u00a0' : String(n));
  return (
    <table className={cls('pm-column', hint >= 3 && 'pm-column--small')} data-op={task.kind} data-solved={solved ? 'true' : undefined}>
      <caption className="sr-only">
        <Zh>{'直式'}</Zh>
      </caption>
      <thead>
        <tr>
          <td className="pm-column__op" />
          <th scope="col">
            <Zh>{'公升'}</Zh>
          </th>
          <th scope="col" className="pm-column__ml">
            <Zh>{'毫升'}</Zh>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="pm-column__op" />
          <td className="num">{task.a.big}</td>
          <td className="num pm-column__ml">{task.a.small}</td>
        </tr>
        <tr className="pm-column__under">
          <td className="pm-column__op num" aria-label={task.kind === 'add' ? '加' : '減'}>
            {task.kind === 'add' ? '＋' : '－'}
          </td>
          <td className="num">{cell(task.b.big || null)}</td>
          <td className="num pm-column__ml">{task.b.small}</td>
        </tr>
        <tr className="pm-column__result" data-result={result ? `${result.big}:${result.small}` : ''}>
          <td className="pm-column__op">
            <span className={hidden(!solved && !!chosen)}>
              <Zh>{'你選的'}</Zh>
            </span>
          </td>
          <td className="num">{cell(result ? result.big : null, !!result && result.big > 0)}</td>
          <td className="num pm-column__ml">{cell(result ? result.small : null, !!result && (result.small > 0 || result.big === 0))}</td>
        </tr>
      </tbody>
    </table>
  );
}

function AddSubCups({ task, work, animate }: { task: AddTask | SubTask; work: number; animate: boolean }) {
  const { left, right } = workCups(task, work > 0);
  if (task.kind === 'add')
    return (
      <div className="pm-groups">
        <Cups cups={left} tags animate={animate} label="左邊" />
        <Cups cups={right} tags animate={animate} label="右邊" />
      </div>
    );
  const out = cupsFor(task.b);
  return (
    <div className="pm-groups">
      <Cups cups={left} tags animate={animate} label="量杯" />
      <div className={cls('pm-groups__out', work === 0 && 'pm-hidden')}>
        <Cups cups={out} tags animate={animate} label="倒出的水" />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- board */

/** The stage's picture, by task kind (aria-hidden parts; the game names it). */
export function PourPicture(view: PourView) {
  const { task } = view;
  switch (task.kind) {
    case 'pour':
      return <PourPair {...view} task={task} />;
    case 'count':
      return <CountBoard {...view} task={task} />;
    case 'cups':
      return <CupsBoard {...view} task={task} />;
    case 'big-cup':
      return <BigCupBoard {...view} task={task} />;
    case 'mixed':
      return <MixedBoard {...view} task={task} />;
    case 'read':
      return <ReadBoard {...view} task={task} />;
    case 'litre':
      return <LitreBoard {...view} />;
    case 'convert':
      return <ConvertBoard {...view} task={task} />;
    case 'add':
    case 'sub': {
      const pick = view.chosen ? parseCompoundKey(view.chosen) : null;
      return (
        <>
          <AddSubCups task={task} work={view.work} animate={view.animate} />
          <ChosenCups chosen={pick} options={task.options} animate={view.animate} />
        </>
      );
    }
  }
}

/** The 直式 (rung 3 adding and subtracting): a real table, outside the picture, so it can be read cell by cell. */
export function PourColumn({ task, hint, solved, chosen }: PourView) {
  if (task.kind !== 'add' && task.kind !== 'sub') return null;
  return <ColumnTable task={task} hint={hint} solved={solved} chosen={chosen ? parseCompoundKey(chosen) : null} />;
}
