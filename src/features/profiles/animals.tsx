// The animals a child picks on a shared device (「誰要玩？」). A child is an
// animal only: no name is typed or stored, no photo, no age.
//
// Drawn like the rest of the cast (docs/design/ART_DIRECTION.md): flat fills,
// no outlines, the frog's ink oval eyes (face.tsx), on a round pond-coloured
// disc so a pale animal still has an edge. Colours come only from
// palette.ts BUDDY. Each animal is told apart by its SHAPE, without colour:
//   小兔子 two long upright ears      小狗 long floppy ears hanging down
//   小豬   a round snout, two holes    小象 very big round side ears and a trunk
//   小鴨   a wide flat bill, a tuft    小狐狸 pointed ears, a pointed chin
//   小猴子 round ears out to the side  小牛 two small horns and a wide muzzle
// Not frogs (FrogMascot is the guide) and none of the hosts (石虎、黑熊、穿山甲、
// 藍鵲): a child must never think a host is them.
import type { ReactNode } from 'react';
import { BUDDY, NEUTRAL } from '../../design/palette';
import { Eyes } from '../../components/characters/face';

export type AnimalId = 'rabbit' | 'dog' | 'pig' | 'elephant' | 'duck' | 'fox' | 'monkey' | 'cow';

export interface Animal {
  id: AnimalId;
  /** what the child sees (with zhuyin) and hears */
  name: string;
}

/** Order on every screen: the same, always (left → right, top → bottom). */
export const ANIMALS: readonly Animal[] = [
  { id: 'rabbit', name: '小兔子' },
  { id: 'dog', name: '小狗' },
  { id: 'pig', name: '小豬' },
  { id: 'elephant', name: '小象' },
  { id: 'duck', name: '小鴨' },
  { id: 'fox', name: '小狐狸' },
  { id: 'monkey', name: '小猴子' },
  { id: 'cow', name: '小牛' },
];

export const ANIMAL_BY_ID = Object.fromEntries(ANIMALS.map((a) => [a.id, a])) as Record<AnimalId, Animal>;

export const isAnimalId = (v: unknown): v is AnimalId => typeof v === 'string' && Object.prototype.hasOwnProperty.call(ANIMAL_BY_ID, v);

const INK = NEUTRAL.ink;
const MIRROR = 'translate(120 0) scale(-1 1)';

/** Draw a part on the left and, mirrored, on the right. */
function Both({ children }: { children: ReactNode }) {
  return (
    <>
      <g>{children}</g>
      <g transform={MIRROR}>{children}</g>
    </>
  );
}

const line = { fill: 'none', stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Rabbit() {
  const c = BUDDY.rabbit;
  return (
    <>
      <Both>
        <ellipse cx={45} cy={32} rx={10} ry={24} transform="rotate(-10 45 32)" fill={c.fur} />
        <ellipse cx={45} cy={35} rx={5} ry={17} transform="rotate(-10 45 35)" fill={c.ear} />
      </Both>
      <ellipse cx={60} cy={72} rx={34} ry={30} fill={c.fur} />
      <Eyes mood="default" l={{ x: 48, y: 69 }} r={{ x: 72, y: 69 }} k={0.85} />
      <ellipse cx={60} cy={80} rx={4.5} ry={3.2} fill={c.nose} />
      <path d="M53 86Q56.5 90 60 86Q63.5 90 67 86" {...line} strokeWidth={3} />
    </>
  );
}

function Dog() {
  const c = BUDDY.dog;
  return (
    <>
      <ellipse cx={60} cy={62} rx={32} ry={31} fill={c.fur} />
      <Both>
        <path d="M38 34C22 34 15 52 17 72C18 85 28 89 33 81C38 72 40 52 45 39Z" fill={c.ear} />
      </Both>
      <ellipse cx={60} cy={80} rx={17} ry={12.5} fill={c.muzzle} />
      <Eyes mood="default" l={{ x: 49, y: 58 }} r={{ x: 71, y: 58 }} k={0.85} />
      <ellipse cx={60} cy={73} rx={6} ry={4.5} fill={INK} />
      <path d="M54 82Q60 87 66 82" {...line} />
    </>
  );
}

function Pig() {
  const c = BUDDY.pig;
  return (
    <>
      <Both>
        <path d="M33 44L29 17Q41 21 50 34Z" fill={c.skin} stroke={c.skin} strokeWidth={6} strokeLinejoin="round" />
      </Both>
      <ellipse cx={60} cy={64} rx={37} ry={33} fill={c.skin} />
      <Eyes mood="default" l={{ x: 46, y: 56 }} r={{ x: 74, y: 56 }} k={0.85} />
      <ellipse cx={60} cy={76} rx={15} ry={10.5} fill={c.snout} />
      <ellipse cx={54.5} cy={76} rx={2.6} ry={3.8} fill={c.nostril} />
      <ellipse cx={65.5} cy={76} rx={2.6} ry={3.8} fill={c.nostril} />
      <path d="M55 91Q60 95 65 91" {...line} strokeWidth={3} />
    </>
  );
}

function Elephant() {
  const c = BUDDY.elephant;
  return (
    <>
      <Both>
        <circle cx={25} cy={58} r={23} fill={c.skin} />
        <circle cx={27} cy={59} r={15} fill={c.ear} />
      </Both>
      <circle cx={60} cy={56} r={29} fill={c.skin} />
      <path d="M60 66C60 84 58 94 66 101" fill="none" stroke={c.skin} strokeWidth={15} strokeLinecap="round" />
      <Eyes mood="default" l={{ x: 50, y: 52 }} r={{ x: 70, y: 52 }} k={0.8} />
    </>
  );
}

function Duck() {
  const c = BUDDY.duck;
  return (
    <>
      <ellipse cx={55} cy={26} rx={5} ry={9} transform="rotate(-22 55 26)" fill={c.feather} />
      <ellipse cx={62} cy={23} rx={5} ry={10} fill={c.feather} />
      <ellipse cx={69} cy={27} rx={4.5} ry={8} transform="rotate(22 69 27)" fill={c.feather} />
      <circle cx={60} cy={62} r={36} fill={c.feather} />
      <Eyes mood="default" l={{ x: 46, y: 57 }} r={{ x: 74, y: 57 }} k={0.85} />
      <ellipse cx={60} cy={78} rx={20} ry={9} fill={c.bill} />
      <path d="M45 78Q60 83 75 78" {...line} strokeWidth={3} />
    </>
  );
}

function Fox() {
  const c = BUDDY.fox;
  return (
    <>
      <Both>
        <path d="M31 50L28 15L54 34Z" fill={c.fur} stroke={c.fur} strokeWidth={6} strokeLinejoin="round" />
        <path d="M28 15L29.4 28L39.5 22.5Z" fill={c.tip} stroke={c.tip} strokeWidth={4} strokeLinejoin="round" />
      </Both>
      <path d="M60 30C86 30 98 46 96 62C94 78 76 92 60 100C44 92 26 78 24 62C22 46 34 30 60 30Z" fill={c.fur} />
      <path d="M26 66C38 66 50 72 60 80C70 72 82 66 94 66C92 80 76 92 60 100C44 92 28 80 26 66Z" fill={c.white} />
      <Eyes mood="default" l={{ x: 46, y: 58 }} r={{ x: 74, y: 58 }} k={0.85} />
      <ellipse cx={60} cy={93} rx={5} ry={4} fill={INK} />
    </>
  );
}

function Monkey() {
  const c = BUDDY.monkey;
  return (
    <>
      <Both>
        <circle cx={24} cy={60} r={14} fill={c.fur} />
        <circle cx={24} cy={60} r={8} fill={c.face} />
      </Both>
      <circle cx={60} cy={60} r={34} fill={c.fur} />
      <circle cx={49} cy={56} r={13} fill={c.face} />
      <circle cx={71} cy={56} r={13} fill={c.face} />
      <ellipse cx={60} cy={76} rx={21} ry={16} fill={c.face} />
      <Eyes mood="default" l={{ x: 49, y: 57 }} r={{ x: 71, y: 57 }} k={0.8} />
      <ellipse cx={56.5} cy={72} rx={1.8} ry={2.3} fill={INK} />
      <ellipse cx={63.5} cy={72} rx={1.8} ry={2.3} fill={INK} />
      <path d="M52 80Q60 88 68 80" {...line} />
    </>
  );
}

function Cow() {
  const c = BUDDY.cow;
  return (
    <>
      <Both>
        <path d="M41 34C35 30 33 22 37 15C41 22 45 26 50 30Z" fill={c.horn} stroke={c.horn} strokeWidth={3} strokeLinejoin="round" />
        <ellipse cx={24} cy={50} rx={13} ry={7} transform="rotate(-20 24 50)" fill={c.hide} />
        <ellipse cx={25} cy={50} rx={8} ry={4} transform="rotate(-20 25 50)" fill={c.muzzle} />
      </Both>
      <ellipse cx={60} cy={60} rx={31} ry={33} fill={c.hide} />
      <path d="M62 28C74 26 86 32 89 44C84 46 76 44 70 40C64 36 61 32 62 28Z" fill={c.patch} />
      <ellipse cx={60} cy={80} rx={22} ry={13} fill={c.muzzle} />
      <ellipse cx={52} cy={80} rx={3} ry={4} fill={c.patch} />
      <ellipse cx={68} cy={80} rx={3} ry={4} fill={c.patch} />
      <Eyes mood="default" l={{ x: 48, y: 57 }} r={{ x: 72, y: 57 }} k={0.8} />
    </>
  );
}

const HEADS: Record<AnimalId, () => ReactNode> = {
  rabbit: Rabbit,
  dog: Dog,
  pig: Pig,
  elephant: Elephant,
  duck: Duck,
  fox: Fox,
  monkey: Monkey,
  cow: Cow,
};

/** An animal's head on its round disc. Decorative unless `title` is given (a visible or spoken name is usually next to it). */
export function AnimalHead({ animal, size = 48, title, className }: { animal: AnimalId; size?: number; title?: string; className?: string }) {
  const Head = HEADS[animal];
  return (
    <svg
      className={className ? `animal-head ${className}` : 'animal-head'}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-animal={animal}
    >
      <circle cx={60} cy={60} r={60} fill={BUDDY.disc} />
      <Head />
    </svg>
  );
}
