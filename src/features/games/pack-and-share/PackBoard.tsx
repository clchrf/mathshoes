// The picture of 裝一裝、分一分: a basket of strawberries or cookies, and
// either the frogs with their plates (平分) or the bags packed so far (分裝).
// Construction:
//   basket  every thing drawn on its own with an ink outline so it can be
//           counted; in rows of five (two fives a row) — never grouped by the
//           share or the bag, which would give the answer's structure away.
//           Hint 3 (and after the answer): the things are ringed with dashed
//           rings, one ring per round or bag; what is outside every ring is
//           what is left. Things leave the basket from the end, so the rest
//           stay where they are.
//   frogs   one frog head each (lively={false}: no hop; the frogs are part of
//           the math), with a plate: one thing per round, two in a row.
//   bags    paper bags, each holding one bag's worth; only bags the child
//           packed are drawn (empty slots would show how many). Rung 3, hint
//           3: under each packed bag, the running total (4、8、12).
// New things drop in once (motion allowed only: `fromStep`); otherwise they
// simply appear. No hanzi inside an SVG; words are HTML through <Zh>.
// Colours: things in their real colours (red strawberries, golden cookies),
// paper bags in kraft brown, every outline in ink. Nothing is told by colour
// alone (rings are dashed, tags are numbers, the words say what to do).
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { MATERIAL, NEUTRAL } from '../../../design/palette';
import { fullSteps, type PackTask, type Thing } from '../../../engine/math/packShare';

const INK = NEUTRAL.ink;
const BERRY = MATERIAL.strawberry;
const LEAF = MATERIAL.stalk;
const SEED = MATERIAL.seed;
const COOKIE = MATERIAL.biscuit;
const CHIP = MATERIAL.chocChip;

/** One strawberry: a red body, a green crown and three seeds. */
function Strawberry({ size }: { size: number }) {
  return (
    <svg className="pk-thing pk-thing--strawberry" viewBox="0 0 20 22" width={size} height={size * 1.1} aria-hidden="true" focusable="false">
      <path d="M10 5.5C4 5.5 1.6 8.6 2.4 12.2C3.3 16.2 7 20.6 10 20.6C13 20.6 16.7 16.2 17.6 12.2C18.4 8.6 16 5.5 10 5.5Z" fill={BERRY} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M5.2 6.4L8 3.6L10 5.6L12 3.6L14.8 6.4" fill={LEAF} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={7.2} cy={11.2} r={0.9} fill={SEED} />
      <circle cx={12.6} cy={11.6} r={0.9} fill={SEED} />
      <circle cx={10} cy={15.4} r={0.9} fill={SEED} />
    </svg>
  );
}

/** One round cookie with three chocolate chips. */
function Cookie({ size }: { size: number }) {
  return (
    <svg className="pk-thing pk-thing--cookie" viewBox="0 0 20 20" width={size} height={size} aria-hidden="true" focusable="false">
      <circle cx={10} cy={10} r={8.4} fill={COOKIE} stroke={INK} strokeWidth={1.8} />
      <circle cx={7} cy={8} r={1.3} fill={CHIP} />
      <circle cx={12.6} cy={7.4} r={1.3} fill={CHIP} />
      <circle cx={10.4} cy={12.8} r={1.3} fill={CHIP} />
    </svg>
  );
}

export function ThingIcon({ thing, size }: { thing: Thing; size: number }) {
  return thing === 'strawberry' ? <Strawberry size={size} /> : <Cookie size={size} />;
}

const chunks = (n: number, size: number) => Array.from({ length: Math.ceil(n / size) }, (_, i) => Math.min(size, n - i * size));

/** The basket: `count` things, in fives (or ringed by `ring` with hint 3). */
export function Basket({ thing, count, ring, rows }: { thing: Thing; count: number; ring: number | null; rows: number }) {
  const groups = ring ? [...chunks(count - (count % ring), ring), ...(count % ring ? [count % ring] : [])] : chunks(count, 5);
  const rings = ring ? Math.floor(count / ring) : 0;
  // where each group starts in the basket (keys stay put while things leave)
  const starts = groups.map((_, g) => groups.slice(0, g).reduce((a, b) => a + b, 0));
  return (
    <div className="pk-basket" data-count={count} aria-hidden="true" style={{ ['--rows' as string]: rows }}>
      <div className="pk-basket__in">
        {groups.map((n, g) => {
          const ringed = g < rings;
          const first = starts[g];
          return (
            <span key={`${g}:${n}`} className={`pk-group${ring ? (ringed ? ' pk-group--ring' : ' pk-group--rest') : ''}`} data-ring={ringed ? g : undefined}>
              {Array.from({ length: n }, (_, k) => (
                <span key={first + k} className="pk-item" data-item={first + k}>
                  <ThingIcon thing={thing} size={22} />
                </span>
              ))}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** The frogs with their plates: `steps` things on each plate. */
export function Frogs({ t, steps, fromStep }: { t: PackTask; steps: number; fromStep: number | null }) {
  return (
    <ul className="pk-frogs" aria-hidden="true">
      {Array.from({ length: t.unit }, (_, i) => (
        <li key={i} className="pk-frog" data-frog={i}>
          <FrogMascot size={44} mood="default" lively={false} />
          <span className="pk-plate" data-on-plate={steps} style={{ ['--rows' as string]: Math.ceil(fullSteps(t) / 2) }}>
            {Array.from({ length: steps }, (_, k) => (
              <span key={k} className="pk-item" data-new={fromStep !== null && k >= fromStep ? '' : undefined}>
                <ThingIcon thing={t.thing} size={18} />
              </span>
            ))}
          </span>
          <span className="pk-dish" />
        </li>
      ))}
    </ul>
  );
}

/** The bags packed so far, each with one bag's worth; running totals under them (rung 3, hint 3). */
function Bags({ t, steps, fromStep, tags }: { t: PackTask; steps: number; fromStep: number | null; tags: number[] }) {
  return (
    <ul className="pk-bags" data-bags={steps} aria-hidden="true">
      {Array.from({ length: steps }, (_, k) => (
        <li key={k} className="pk-bag" data-bag={k} data-new={fromStep !== null && k >= fromStep ? '' : undefined}>
          <span className="pk-bag__body" data-per={t.unit}>
            {Array.from({ length: t.unit }, (_, i) => (
              <span key={i} className="pk-item">
                <ThingIcon thing={t.thing} size={16} />
              </span>
            ))}
          </span>
          {tags.length > 0 && (
            <span className="pk-bag__tag num" data-tag={tags[k] ?? undefined}>
              {tags[k] ?? ''}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * The whole picture. `label` is its name (what a tap reads: the task, never
 * the result before the answer); `fromStep` marks the things that drop in.
 */
export function PackPicture({
  t,
  steps,
  hint,
  solved,
  label,
  fromStep,
  tags,
  srTags,
}: {
  t: PackTask;
  steps: number;
  hint: number;
  solved: boolean;
  label: string;
  fromStep: number | null;
  tags: number[];
  srTags: string;
}) {
  const s = Math.max(0, Math.min(steps, fullSteps(t)));
  const count = t.total - s * t.unit;
  return (
    <figure className="pk-pic" data-mode={t.mode} data-speak={label} data-speak-kind="content">
      {/* as tall as the full basket, so emptying it never moves the page */}
      <Basket thing={t.thing} count={count} ring={hint >= 3 || solved ? t.unit : null} rows={Math.ceil(t.total / 10)} />
      <div className="pk-out">{t.mode === 'share' ? <Frogs t={t} steps={s} fromStep={fromStep} /> : <Bags t={t} steps={s} fromStep={fromStep} tags={tags} />}</div>
      <figcaption className="pk-pic__caption" aria-live="polite">
        <Zh>{label}</Zh>
      </figcaption>
      {srTags && <p className="sr-only">{srTags}</p>}
    </figure>
  );
}
