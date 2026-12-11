// mathshoes palette v2 — the single source of truth for every illustrated
// asset (characters, scenes, math objects, icons). CSS tokens will mirror it.
//
// Why these colors (see docs/design/ART_DIRECTION.md):
// - Research on children's color preference: heroes and math objects use
//   high-brightness, mid-high saturation (about HSV S 60–80, V 70–100);
//   backgrounds stay low-saturation and slightly cool so the things that
//   matter pop out and long sessions do not tire the eyes.
// - Every hue has exactly ONE meaning. Green = the frog and "go".
//   Yellow = one (a unit). Blue = a ten. Coral = a hundred. Character
//   colors are their real animal colors at moderate saturation.
// - Meaning is never carried by color alone: units are round, tens are bars,
//   hundreds are squares; a second group is hollow with a center dot.
//
// Contrast notes are against white (#FFFFFF) unless stated.

/** Neutrals: paper, ink, lines. Low saturation, slightly cool. */
export const NEUTRAL = {
  canvas: '#F3F6F4', // page background (misty, cool-neutral)
  surface: '#FFFFFF', // cards, play areas
  sunken: '#E9EEEB', // wells, trays, secondary buttons
  line: '#DDE3E0', // hairlines between surfaces (decorative only)
  grid: '#86908B', // grid lines that must be seen: 3.3:1 (WCAG 1.4.11)
  ink: '#1D2522', // text, eyes, outlines: 15.7:1
  ink2: '#56625D', // secondary text: 6.4:1 (5.9:1 on canvas)
  shadow: '#E2E8E5', // flat ground shadow under characters (no blur)
} as const;

/** The frog (kept from v1) — also the color of "go / primary action". */
export const FROG = {
  body: '#91D63B', // S72 V84: inside the research range
  rim: '#5C9A2C', // 3.4:1 outline when the green must be seen on white
  deep: '#3F7A1C', // green used as text or thin lines: 5.2:1
  soft: '#E7F4D6', // selected / calm green wash
  belly: '#FFF1A8', // cream belly of the full-body frog
} as const;

/** Math semantics: one hue per place value, plus shape. */
export const MATH = {
  one: '#FFC23D', // a unit (round): sunny yellow
  oneRim: '#B57F00', // 3.5:1 rim so a unit is visible on white
  oneSoft: '#FFF2CF',
  ten: '#3D9BE9', // a ten (bar): lake blue
  tenRim: '#1E6DB0', // 5.4:1
  tenSoft: '#DCEEFC',
  hundred: '#FF7E5F', // a hundred (square): coral
  hundredRim: '#C24D30', // 4.8:1
  hundredSoft: '#FFE3DA',
} as const;

/** Taiwan-native companion characters: real animal colors, moderate saturation. */
export const CAST = {
  // 石虎 Leopard cat: ochre coat, dark spots, cream muzzle, white spot behind each ear
  leopardCat: { coat: '#D9A066', spot: '#6B4428', cream: '#FFF1DC', earBack: '#3A2A20', nose: '#C8705A' },
  // 台灣黑熊 Formosan black bear: soft black, cream V on the chest, tan muzzle
  bear: { coat: '#2F2C2B', chestV: '#F4E4B4', muzzle: '#C9A27E', nose: '#1D1A19' },
  // 穿山甲 Pangolin: warm brown scales in rows, lighter face and belly
  pangolin: { scale: '#BC8A5F', scaleDark: '#8E6040', face: '#EBC9A6', belly: '#F6E2CB' },
  // 台灣藍鵲 Taiwan blue magpie: cobalt body, black head, red beak & feet, white tail tips
  magpie: { body: '#2F6FD3', head: '#1F2326', beak: '#E2412F', tailTip: '#FFFFFF' },
} as const;

/** Number shoes 數鞋: one shared material, so no number "owns" a color. */
export const SHOE = {
  upper: '#FFFFFF',
  outline: '#1D2522', // shoes are math objects: they keep an ink outline
  sole: '#E9EEEB',
  lace: '#91D63B', // the frog's green laces tie the family to the brand
} as const;

/** Mood washes for scenes (backgrounds only; never on math objects). */
export const SCENE = {
  pond: '#DDEFEA', // water
  pondDeep: '#B9DDD4',
  grass: '#E3EFD3',
  sky: '#EAF3F8',
  dusk: '#2B3A4A', // night scenes (firefly games): ink-blue, not black
  wood: '#E8D7BE',
  path: '#EFE6D6', // the number path / stepping stones
} as const;

export const PALETTE = { NEUTRAL, FROG, MATH, CAST, SHOE, SCENE } as const;
