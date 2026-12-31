// A small picture for each activity, built from the shared math objects
// (shoes, dots, ten-frames, tens, coins, fireflies), so a child who cannot
// read tells the doors apart by what they will do there. Decorative: the
// name next to it is the accessible name, and no picture shows a total that
// a question will ask about. Every activity has its own picture (a test
// checks it); an unknown id falls back to a neutral pair of units.
import { useId, type ReactNode } from 'react';
import { BaseTenNumber, ClockFace, Coin, DotGroup, FireflyGroup, HundredSquare, PlayBill, SteamerBasket, TenBar, TenFrame, ThousandCube, UnitDot } from '../../components/manipulatives';
import { NumberPath } from '../../components/shoes/NumberPath';
import { ShoeStairs } from '../../components/shoes/ShoeStairs';
import { ShoeTrain } from '../../components/shoes/ShoeTrain';
import { FRACTION, FROG, MATERIAL, NEUTRAL } from '../../design/palette';
import { TONE } from '../../components/scenes/sceneTones';
import { PENCIL, RIBBON } from '../games/measure/colors';
import { ShoeShape } from '../town/art';
import { BonePiece } from '../fossil/fossilArt';
import type { Activity } from '../../world/activities';

const U = 22; // one unit in a tile picture

/** A month page: a header band, four rows of seven days, one day framed thickly. */
function MiniCalendar() {
  const cell = 10;
  const x0 = 6;
  const y0 = 22;
  return (
    <svg viewBox="0 0 82 70" width={82} height={70} aria-hidden="true" focusable="false">
      <rect x={2} y={2} width={78} height={66} rx={8} fill={NEUTRAL.surface} stroke={NEUTRAL.ink} strokeWidth={2.5} />
      <rect x={2} y={2} width={78} height={16} rx={8} fill={NEUTRAL.sunken} stroke={NEUTRAL.ink} strokeWidth={2.5} />
      {Array.from({ length: 28 }, (_, i) => (
        <circle key={i} cx={x0 + (i % 7) * cell + cell / 2} cy={y0 + Math.floor(i / 7) * cell + cell / 2 + 2} r={2.2} fill={NEUTRAL.grid} />
      ))}
      <rect x={x0 + 3 * cell} y={y0 + cell + 1} width={cell} height={cell + 2} rx={2} fill="none" stroke={NEUTRAL.ink} strokeWidth={2.2} />
    </svg>
  );
}

function Row({ children, gap = 6 }: { children: ReactNode; gap?: number }) {
  return (
    <span className="activity-picture__row" style={{ gap }}>
      {children}
    </span>
  );
}

/** A B A B … with the shared unit look (solid / ring): a pattern, not a count. */
function Pattern({ n = 6 }: { n?: number }) {
  return (
    <Row gap={4}>
      {Array.from({ length: n }, (_, i) => (
        <UnitDot key={i} size={U} variant={i % 2 ? 'ring' : 'solid'} />
      ))}
    </Row>
  );
}

/** 一雙一雙: three boxes, a pair of shoes in each: equal groups. */
function PairsTile() {
  return (
    <Row gap={6}>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 60 82" width={34} height={46} aria-hidden="true" focusable="false">
          <rect x={1.5} y={1.5} width={57} height={79} rx={12} fill={NEUTRAL.surface} stroke={NEUTRAL.ink} strokeWidth={2.5} />
          <g transform="translate(4 6)">
            <ShoeShape />
          </g>
          <g transform="translate(4 42)">
            <ShoeShape />
          </g>
        </svg>
      ))}
    </Row>
  );
}

/** 裝一裝、分一分: two paper bags with three strawberries in each (equal bags; no total asked). */
function BagsTile() {
  return (
    <Row gap={8}>
      {[0, 1].map((i) => (
        <svg key={i} viewBox="0 0 56 64" width={44} height={50} aria-hidden="true" focusable="false">
          <rect x={1.5} y={1.5} width={53} height={61} rx={8} fill={MATERIAL.basket} stroke={NEUTRAL.ink} strokeWidth={2.5} />
          <path d="M1.5 13H54.5" stroke={NEUTRAL.ink} strokeWidth={2} />
          {[0, 1, 2].map((k) => (
            <g key={k} transform={`translate(${6 + k * 15} ${28 + (k % 2) * 8})`}>
              <path d="M7 3C3 3 1.2 5 1.7 7.6C2.3 10.4 4.9 13.6 7 13.6C9.1 13.6 11.7 10.4 12.3 7.6C12.8 5 11 3 7 3Z" fill={MATERIAL.strawberry} stroke={NEUTRAL.ink} strokeWidth={1.4} />
              <path d="M3.6 3.6L5.6 1.6L7 3L8.4 1.6L10.4 3.6" fill={MATERIAL.stalk} stroke={NEUTRAL.ink} strokeWidth={1.1} strokeLinejoin="round" />
            </g>
          ))}
        </svg>
      ))}
    </Row>
  );
}

/** 寫成除法: a division sign, then six strawberries ringed three by three (sharing written as division; decorative, not a question). */
function DivideTile() {
  const ink = NEUTRAL.ink;
  const berry = (x: number, y: number, k: string) => (
    <g key={k} transform={`translate(${x} ${y})`}>
      <path d="M7 3C3 3 1.2 5 1.7 7.6C2.3 10.4 4.9 13.6 7 13.6C9.1 13.6 11.7 10.4 12.3 7.6C12.8 5 11 3 7 3Z" fill={MATERIAL.strawberry} stroke={ink} strokeWidth={1.4} />
      <path d="M3.6 3.6L5.6 1.6L7 3L8.4 1.6L10.4 3.6" fill={MATERIAL.stalk} stroke={ink} strokeWidth={1.1} strokeLinejoin="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 120 50" width={120} height={50} aria-hidden="true" focusable="false">
      <circle cx={14} cy={14} r={3.4} fill={ink} />
      <rect x={3} y={23.2} width={22} height={3.6} rx={1.8} fill={ink} />
      <circle cx={14} cy={36} r={3.4} fill={ink} />
      {[0, 1].map((g) => (
        <g key={g}>
          <rect x={34 + g * 43} y={5} width={39} height={40} rx={13} fill="none" stroke={ink} strokeWidth={2} strokeDasharray="5 4" />
          {berry(39 + g * 43, 9, `${g}a`)}
          {berry(54 + g * 43, 9, `${g}b`)}
          {berry(46.5 + g * 43, 25, `${g}c`)}
        </g>
      ))}
    </svg>
  );
}

/** 切一切: a strip of toast cut into four, one part jam with stripes, and a 蔥油餅 cut into four the same way (decorative, not a question). */
function CutTile() {
  const ink = NEUTRAL.ink;
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const wedge = 'M86 25L86 8A17 17 0 0 1 103 25Z';
  return (
    <svg viewBox="0 0 110 50" width={110} height={50} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`${id}-jam`} patternUnits="userSpaceOnUse" width={6} height={6} patternTransform="rotate(45)">
          <rect width={6} height={6} fill={FRACTION.jam} />
          <rect width={2.2} height={6} fill={FRACTION.jamStripe} />
        </pattern>
      </defs>
      <rect x={3} y={14} width={60} height={22} rx={5} fill={FRACTION.crust} />
      <rect x={6} y={17} width={54} height={16} rx={3} fill={FRACTION.crumb} />
      <rect x={3} y={14} width={15} height={22} fill={`url(#${id}-jam)`} />
      {[18, 33, 48].map((x) => (
        <line key={x} x1={x} x2={x} y1={14} y2={36} stroke={ink} strokeWidth={2.2} />
      ))}
      <rect x={3} y={14} width={60} height={22} rx={5} fill="none" stroke={ink} strokeWidth={2} />
      <circle cx={86} cy={25} r={17} fill={FRACTION.pancake} />
      <path d={wedge} fill={`url(#${id}-jam)`} />
      <path d="M86 8V42M69 25H103" stroke={ink} strokeWidth={2.2} />
      <circle cx={86} cy={25} r={17} fill="none" stroke={ink} strokeWidth={2} />
    </svg>
  );
}

/** 倒一倒: a tall thin bottle poured into a short wide jar, the jar's water at its top line (capacity; decorative, not a question). */
function PourTile() {
  const ink = NEUTRAL.ink;
  return (
    <svg viewBox="0 0 120 56" width={120} height={56} aria-hidden="true" focusable="false">
      <rect x={10} y={10} width={18} height={42} fill={NEUTRAL.surface} />
      <rect x={10} y={28} width={18} height={24} fill={MATERIAL.water} />
      <line x1={10} x2={28} y1={28} y2={28} stroke={MATERIAL.waterLine} strokeWidth={2} />
      <path d="M10 10V52H28V10" fill="none" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
      <rect x={8} y={4} width={22} height={6} rx={2} fill={NEUTRAL.sunken} stroke={ink} strokeWidth={1.6} />
      <path d="M38 18Q52 6 66 18" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" />
      <path d="M61 13L66 18L59 20" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <rect x={72} y={28} width={40} height={24} fill={NEUTRAL.surface} />
      <rect x={72} y={38} width={40} height={14} fill={MATERIAL.water} />
      <line x1={72} x2={112} y1={38} y2={38} stroke={MATERIAL.waterLine} strokeWidth={2} />
      <path d="M72 28V52H112V28" fill="none" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
      <rect x={69} y={23} width={46} height={5} rx={2} fill={NEUTRAL.sunken} stroke={ink} strokeWidth={1.6} />
    </svg>
  );
}

/** 乘法花圃: a small flower bed, three rows of four flowers on strips of soil (equal rows; decorative, not a question). */
function FlowerBedTile() {
  const p = 15;
  const ink = NEUTRAL.ink;
  return (
    <svg viewBox="0 0 74 64" width={84} height={73} aria-hidden="true" focusable="false">
      {[0, 1, 2].map((r) => (
        <g key={r} transform={`translate(0 ${4 + r * 20})`}>
          <rect x={2} y={0} width={70} height={16} rx={8} fill={TONE.woodDeep} stroke={NEUTRAL.grid} strokeWidth={1.4} />
          {[0, 1, 2, 3].map((c) => {
            const x = 14 + c * p;
            return (
              <g key={c}>
                {[0, 1, 2, 3, 4].map((k) => {
                  const t = ((k * 72 - 90) * Math.PI) / 180;
                  return <circle key={k} cx={x + 3 * Math.cos(t)} cy={8 + 3 * Math.sin(t)} r={3.6} fill={ink} />;
                })}
                {[0, 1, 2, 3, 4].map((k) => {
                  const t = ((k * 72 - 90) * Math.PI) / 180;
                  return <circle key={`w${k}`} cx={x + 3 * Math.cos(t)} cy={8 + 3 * Math.sin(t)} r={2.6} fill={NEUTRAL.surface} />;
                })}
                <circle cx={x} cy={8} r={1.8} fill={FROG.belly} stroke={ink} strokeWidth={0.9} />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** 量一量: a ribbon and a pencil lined up at the left, and the shoes that measure the ribbon. */
function MeasureTile() {
  const step = 22;
  const h = 14;
  const ink = NEUTRAL.ink;
  const ribbon = 4 * step;
  const pencil = 3 * step;
  return (
    <span className="activity-picture__col" style={{ alignItems: 'flex-start' }}>
      <svg width={ribbon} height={h} viewBox={`0 0 ${ribbon} ${h}`}>
        <path d={`M1.25 1.25 H${ribbon - 1.25} L${ribbon - 5} ${h / 2} L${ribbon - 1.25} ${h - 1.25} H1.25 L5 ${h / 2} Z`} fill={RIBBON.fill} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
      </svg>
      <svg width={pencil} height={h} viewBox={`0 0 ${pencil} ${h}`}>
        <rect x={1.1} y={1.1} width={10} height={h - 2.2} rx={3} fill={PENCIL.eraser} stroke={ink} strokeWidth={2.2} />
        <path d={`M10 1.1 H${pencil - 14} L${pencil - 1.5} ${h / 2} L${pencil - 14} ${h - 1.1} H10 Z`} fill={NEUTRAL.surface} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
        <path d={`M${pencil - 14} 1.1 L${pencil - 1.5} ${h / 2} L${pencil - 14} ${h - 1.1} Z`} fill={PENCIL.wood} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
      </svg>
      <ShoeTrain sizes={[2, 2]} stepPx={step} />
    </span>
  );
}

/** 恐龍化石挖掘: three dug-up bones lying in a row (no count asked). */
function BonesTile() {
  return (
    <Row gap={2}>
      {[0, 1, 2].map((k) => (
        <BonePiece key={k} dino={0} k={k} size={40} rot={k === 1 ? 20 : -15} />
      ))}
    </Row>
  );
}

/** 太空任務: a rocket beside its fuel tank (a ten-frame filling up). */
function RocketTile() {
  const ink = NEUTRAL.ink;
  return (
    <Row gap={10}>
      <svg viewBox="0 0 40 70" width={34} height={60} aria-hidden="true" focusable="false">
        <path d="M20 3C30 13 33 27 32 48H8C7 27 10 13 20 3Z" fill={NEUTRAL.surface} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M8 38L2 54H8ZM32 38L38 54H32Z" fill={MATERIAL.rocketFin} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
        <circle cx={20} cy={24} r={5.5} fill={NEUTRAL.sunken} stroke={ink} strokeWidth={2.2} />
        <path d="M13 50H27L24 62L20 57L16 62Z" fill={MATERIAL.flame} stroke={ink} strokeWidth={2} strokeLinejoin="round" />
      </svg>
      <TenFrame a={7} unit={U - 8} />
    </Row>
  );
}

/** 奇數和偶數: units two by two in pairs, the last one alone (no count asked). */
function PairsDotsTile() {
  return (
    <Row gap={10}>
      {[2, 2, 1].map((n, i) => (
        <span key={i} className="activity-picture__col" style={{ gap: 4, justifyContent: 'flex-start', alignSelf: 'flex-start' }}>
          {Array.from({ length: n }, (_, k) => (
            <UnitDot key={k} size={U} />
          ))}
        </span>
      ))}
    </Row>
  );
}

/** 分餅乾: three plates with the same cookies on each (fair shares). */
function PlatesTile() {
  const ink = NEUTRAL.ink;
  return (
    <Row gap={6}>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 44 30" width={44} height={30} aria-hidden="true" focusable="false">
          <ellipse cx={22} cy={18} rx={20} ry={10} fill={NEUTRAL.surface} stroke={ink} strokeWidth={2.2} />
          {[14, 30].map((x) => (
            <circle key={x} cx={x} cy={14} r={6} fill={MATERIAL.cookie} stroke={ink} strokeWidth={1.8} />
          ))}
        </svg>
      ))}
    </Row>
  );
}

/** 如果就: if this, then that: one thing, an arrow, what follows. */
function IfThenTile() {
  const ink = NEUTRAL.ink;
  return (
    <Row gap={8}>
      <UnitDot size={U + 4} />
      <svg viewBox="0 0 34 20" width={34} height={20} aria-hidden="true" focusable="false">
        <path d="M2 10H28M21 3L30 10L21 17" fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <ShoeTrain sizes={[2]} stepPx={26} />
    </Row>
  );
}

/** A new activity without its own picture yet: the shared unit look, not a scene. */
function FallbackTile() {
  return (
    <Row gap={6}>
      <UnitDot size={U} />
      <UnitDot size={U} variant="ring" />
    </Row>
  );
}

const PICTURES: Partial<Record<string, () => ReactNode>> = {
  // 數鞋步道
  'shoe-path': () => <NumberPath from={0} to={5} stepPx={34} frogAt={2} visited={[1, 2]} title="" />,
  'lily-pad': () => <NumberPath from={0} to={6} stepPx={30} jumps={[{ from: 0, to: 4 }]} title="" />,
  'number-line-frog': () => <NumberPath from={0} to={6} stepPx={30} frogAt={3} jumps={[{ from: 1, to: 3 }]} title="" />,
  'space-mission': () => <RocketTile />,
  'frog-jump': () => <NumberPath from={0} to={7} stepPx={26} jumps={[{ from: 0, to: 5 }, { from: 5, to: 7 }]} title="" />,
  'hundred-chart': () => <NumberPath layout="hundred" from={1} to={30} stepPx={18} current={13} title="" />,
  measure: () => <MeasureTile />,
  // 螢火蟲夜空
  'firefly-glance': () => <FireflyGroup lit={7} total={10} unit={U} night />,
  'number-match': () => (
    <Row gap={12}>
      <TenFrame a={6} unit={U - 8} />
      <NumberPath from={0} to={4} stepPx={22} frogAt={3} title="" />
    </Row>
  ),
  'fact-friends': () => (
    <Row gap={12}>
      <TenFrame a={5} unit={U - 8} />
      <TenFrame a={6} unit={U - 8} />
    </Row>
  ),
  'dot-cards': () => (
    <Row gap={14}>
      <DotGroup a={5} layout="dice" unit={U - 4} />
      <DotGroup a={6} layout="dice" unit={U - 4} />
    </Row>
  ),
  compare: () => (
    <span className="activity-picture__col">
      <DotGroup a={4} layout="line" unit={U - 2} />
      <DotGroup a={6} layout="line" unit={U - 2} />
    </span>
  ),
  // 熊熊倉庫
  'shoe-trains': () => (
    <span className="activity-picture__col">
      <ShoeTrain sizes={[5]} stepPx={24} />
      <ShoeTrain sizes={[3, 2]} stepPx={24} />
    </span>
  ),
  'part-whole': () => <TenFrame a={4} b={3} unit={U} />,
  'make-ten': () => <TenFrame a={7} b={3} unit={U} />,
  'pack-tens': () => <BaseTenNumber value={24} unit={U - 6} />,
  'base-ten': () => <BaseTenNumber value={30} unit={U - 6} />,
  'apple-box': () => <SteamerBasket count={10} unit={U} />,
  'fossil-dig': () => <BonesTile />,
  'make-ten-cards': () => <ShoeTrain sizes={[7, 3]} stepPx={20} />,
  'column-add': () => (
    <Row gap={10}>
      <BaseTenNumber value={23} unit={U - 8} />
      <BaseTenNumber value={14} unit={U - 8} />
    </Row>
  ),
  'column-sub': () => <BaseTenNumber tens={3} ones={12} unit={U - 8} />,
  // 規律花園
  'garden-patterns': () => <Pattern />,
  // 花園時鐘: the play clock (short thick hand, long thin hand); decorative, not a question
  'garden-clock': () => <ClockFace minutes={120} size={84} />,
  // 幾點幾分: 2:45, the long hand on 9 and the short hand almost at 3 (decorative, not a question)
  'clock-minutes': () => <ClockFace minutes={165} size={84} />,
  // 月曆: a small month page (a header band, rows of days) with the frog's day framed; decorative, not a question
  calendar: () => <MiniCalendar />,
  // 乘法花圃: three rows of four flowers on strips of soil (equal rows; decorative, not a question)
  'times-tables': () => <FlowerBedTile />,
  'balls-explore': () => <DotGroup a={5} layout="scatter" seed={3} unit={U} counted={[0, 1]} />,
  conservation: () => (
    <span className="activity-picture__col">
      <DotGroup a={5} layout="line" unit={U - 4} />
      <DotGroup a={5} layout="scatter" seed={5} unit={U - 4} />
    </span>
  ),
  // 小鎮
  'how-think': () => <TenFrame double a={8} b={7} unit={U - 6} />,
  // a story's structure: the whole, and the same whole as a part and the rest
  'story-problems': () => (
    <span className="activity-picture__col">
      <DotGroup a={5} layout="line" unit={U - 4} />
      <DotGroup a={3} b={2} layout="line" unit={U - 4} />
    </span>
  ),
  'town-bus': () => <TenFrame double a={12} unit={U - 6} />,
  'town-shoes': () => <ShoeStairs sizes={[2, 2, 2]} stepPx={26} showNumbers={false} />,
  'town-party': () => (
    <Row gap={12}>
      <DotGroup a={2} layout="line" unit={U - 4} />
      <DotGroup a={2} layout="line" unit={U - 4} />
      <DotGroup a={2} layout="line" unit={U - 4} />
    </Row>
  ),
  'town-market': () => <SteamerBasket count={10} unit={U} />,
  // 零錢包: a play 100 元 bill over the coins (1, 5, 10, 50): money, not a total
  'coin-purse': () => (
    <span className="activity-picture__col">
      <PlayBill height={34} />
      <Row gap={6}>
        <Coin value={50} size={44} />
        <Coin value={10} size={44} />
        <Coin value={5} size={44} />
        <Coin value={1} size={44} />
      </Row>
    </span>
  ),
  // 皮夾: a 1000, a 500 and a 100 元 play bill (longer with the value), and a 10 元 coin
  'big-bills': () => (
    <span className="activity-picture__col">
      <PlayBill value={1000} height={30} />
      <Row gap={6}>
        <PlayBill value={500} height={30} />
        <PlayBill value={100} height={30} />
      </Row>
    </span>
  ),
  // 千的倉庫: the four place-value pieces, big → small (a thousand-cube, a hundred-square, a ten-bar, a one)
  thousands: () => (
    <Row gap={6}>
      <ThousandCube unit={4} />
      <HundredSquare unit={4} />
      <TenBar orientation="vertical" unit={4} />
      <UnitDot size={14} tone="place" />
    </Row>
  ),
  // 倒一倒: a tall bottle poured into a short wide jar (capacity; decorative, not a question)
  'pour-measure': () => <PourTile />,
  // 一雙一雙: three pairs of shoes, each pair in its own box (equal groups; decorative, not a question)
  'equal-groups': () => <PairsTile />,
  // 裝一裝、分一分: two paper bags, three strawberries in each (packing into equal bags; decorative, not a question)
  'pack-and-share': () => <BagsTile />,
  // 寫成除法: a ÷ and six strawberries ringed three by three (sharing written as division; decorative, not a question)
  'write-division': () => <DivideTile />,
  // 切一切: a toast strip and a 蔥油餅, each cut into four, one part shaded with a pattern (decorative, not a question)
  'cut-fractions': () => <CutTile />,
  'town-breakfast': () => (
    <Row gap={8}>
      <Coin value={10} size={52} />
      <Coin value={5} size={44} />
      <Coin value={1} size={36} />
    </Row>
  ),
  'town-elevator': () => <ShoeStairs sizes={[1, 2, 3, 4]} stepPx={22} showNumbers={false} />,
  'town-cookies': () => <PlatesTile />,
  'lab-oddeven': () => <PairsDotsTile />,
  'town-shop': () => (
    <Row gap={8}>
      <Coin value={10} size={52} />
      <Coin value={10} size={52} />
      <Coin value={1} size={36} />
    </Row>
  ),
  'fair-share': () => (
    <Row gap={12}>
      <DotGroup a={3} layout="line" unit={U - 4} />
      <DotGroup a={3} layout="line" unit={U - 4} />
    </Row>
  ),
  // 小鞋店 · 小劇場
  'ep-steps': () => <ShoeStairs sizes={[1, 2, 3]} stepPx={26} showNumbers={false} />,
  'ep-pattern': () => <Pattern n={5} />,
  'ep-sort': () => (
    <Row gap={16}>
      <DotGroup a={3} layout="dice" unit={U - 2} />
      <DotGroup a={0} b={3} layout="dice" unit={U - 2} />
    </Row>
  ),
  'ep-pairs': () => (
    <span className="activity-picture__col">
      <DotGroup a={4} layout="line" unit={U - 2} />
      <DotGroup a={0} b={4} layout="line" unit={U - 2} />
    </span>
  ),
  'ep-ifthen': () => <IfThenTile />,
  'ep-where': () => (
    <span className="activity-picture__col">
      <UnitDot size={U} />
      <ShoeTrain sizes={[3]} stepPx={26} />
    </span>
  ),
};

export function ActivityPicture({ activity, className }: { activity: Activity; className?: string }) {
  const draw: (() => ReactNode) | undefined = PICTURES[activity.id];
  return (
    <span className={['activity-picture', className].filter(Boolean).join(' ')} aria-hidden="true" data-picture={draw ? activity.id : 'badge'}>
      {draw ? draw() : <FallbackTile />}
    </span>
  );
}
