// The picture of 寫成除法: the basket of 裝一裝、分一分 (its Basket and Frogs,
// read only), bags that keep two rows of five ready, the equations, and on
// rung 2 the flower bed of 乘法花圃 for hint 3 (its FlowerBed, read only).
// Construction:
//   basket  every thing on its own, in fives; hint 3 rings them d by d (what
//           is outside every ring is left). As tall as the full basket.
//   frogs   one frog head each (lively={false}) with a plate, one thing per round.
//   bags    a fixed grid of two rows of five places, so packing, a wrong
//           answer's extra bag and the board finishing after a right answer
//           never move the page. Only bags the child packed are drawn. After
//           a wrong 確定 with one bag too many, the last bag is drawn short:
//           what is left in it and dashed empty places (shape, not colour).
//   equations  numbers and signs as text; a blank is a dashed box with 「?」
//           that keeps its width when the number goes in.
// No hanzi inside an SVG; words are HTML through <Zh>. Nothing is told by
// colour alone (rings and empty places are dashed, the words say what happened).
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { pictureLabel, quotientOf, remainderOf, type DivTask, type Equation } from '../../../engine/math/writeDivision';
import type { PackTask } from '../../../engine/math/packShare';
import { Basket, Frogs, ThingIcon } from '../pack-and-share/PackBoard';
import { FlowerBed } from '../times-tables/TimesBoard';

/** The frogs of 裝一裝、分一分 read a PackTask: the same frogs, the same plates. */
const asShare = (t: DivTask): PackTask => ({ kind: 'deal', mode: 'share', ask: 'each', thing: t.thing, unit: t.d, total: t.total, options: [] });

/** The bags packed so far (two rows of five places), and the short last bag after a wrong 確定. */
function Bags({ t, steps, over, fromStep }: { t: DivTask; steps: number; over: boolean; fromStep: number | null }) {
  const n = Math.max(0, Math.min(steps, quotientOf(t)));
  const r = remainderOf(t);
  const body = (have: number, empty: number) => (
    <span className="pk-bag__body wd-bag__body" data-per={t.d}>
      {Array.from({ length: have }, (_, i) => (
        <span key={i} className="pk-item">
          <ThingIcon thing={t.thing} size={14} />
        </span>
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <span key={`e${i}`} className="wd-empty" data-empty="" />
      ))}
    </span>
  );
  return (
    <ul className="wd-bags" data-bags={n} data-short={over ? 'true' : 'false'} aria-hidden="true" style={{ ['--bag-rows' as string]: Math.ceil(t.d / 3) }}>
      {Array.from({ length: n }, (_, k) => (
        <li key={k} className="pk-bag wd-bag" data-bag={k} data-new={fromStep !== null && k >= fromStep ? '' : undefined}>
          {body(t.d, 0)}
        </li>
      ))}
      {over && (
        <li className="pk-bag wd-bag wd-bag--short" data-bag={n} data-short="">
          {body(r, t.d - r)}
        </li>
      )}
    </ul>
  );
}

/** The basket with the frogs (平分) or the bags (分裝); the basket alone for a story. */
export function DivisionPicture({ t, steps, over, hint, solved, label, fromStep }: { t: DivTask; steps: number; over: boolean; hint: number; solved: boolean; label: string; fromStep: number | null }) {
  const s = Math.max(0, Math.min(steps, quotientOf(t)));
  const story = t.kind === 'story';
  // one bag too many: what was left went into that last bag, so the basket is empty
  const count = story ? t.total : t.total - s * t.d - (over ? remainderOf(t) : 0);
  const ring = hint >= 3 || (solved && !story) ? t.d : null;
  return (
    <figure className="pk-pic wd-pic" data-kind={t.kind} data-speak={label} data-speak-kind="content">
      <Basket thing={t.thing} count={count} ring={ring} rows={Math.ceil(t.total / 10)} />
      {!story && <div className="pk-out">{t.kind === 'share' ? <Frogs t={asShare(t)} steps={s} fromStep={fromStep} /> : <Bags t={t} steps={s} over={over} fromStep={fromStep} />}</div>}
      {/* the words under the picture stay the same when found (the found line says the rest), so nothing moves */}
      <figcaption className="pk-pic__caption wd-pic__caption">
        <Zh>{pictureLabel(t)}</Zh>
      </figcaption>
    </figure>
  );
}

/** One equation: numbers and signs, blanks as dashed boxes (「?」 until found). */
function EquationLine({ e, solved }: { e: Equation; solved: boolean }) {
  return (
    <p className="wd-eq num" data-speak={e.speak} data-speak-kind="content">
      {e.parts.map((p, i) =>
        typeof p === 'string' ? (
          <span key={i} className="wd-eq__part">
            {p}
          </span>
        ) : (
          <span key={i} className={`wd-eq__blank${solved ? ' is-filled' : ''}`} data-blank="">
            {solved ? p.blank : '?'}
          </span>
        ),
      )}
    </p>
  );
}

/** The equations under a lead line (寫成除法：); on rung 2 division and multiplication side by side. */
export function Equations({ lead, list, solved, note, pair }: { lead: string; list: Equation[]; solved: boolean; note?: string; pair: boolean }) {
  return (
    <div className={`wd-eqs${pair ? ' wd-eqs--pair' : ''}`} data-count={list.length}>
      <p className="wd-eqs__lead">
        <Zh speak>{lead}</Zh>
      </p>
      <div className="wd-eqs__row">
        {list.map((e, i) => (
          <EquationLine key={i} e={e} solved={solved} />
        ))}
      </div>
      {note && (
        <p className="wd-eqs__note">
          <Zh speak>{note}</Zh>
        </p>
      )}
    </div>
  );
}

/** Rung 2, hint 3: the rows of 乘法花圃 with the running totals at the row ends. */
export function DivisionBed({ per, rows, totals, srText }: { per: number; rows: number; totals: Array<number | '?'>; srText: string }) {
  return <FlowerBed a={per} b={rows} strategy="skip" marks totals={totals} label={`乘法花圃：每排 ${per} 朵。`} srText={srText} />;
}
