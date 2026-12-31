// mathshoes palette v2 — the single source of truth for every illustrated
// asset (characters, scenes, math objects, icons). CSS tokens will mirror it.
//
// Why these colors (see docs/design/ART_DIRECTION.md):
// - Research on children's color preference: heroes and math objects use
//   high-brightness, mid-high saturation (about HSV S 60–80, V 70–100);
//   backgrounds stay low-saturation and slightly cool so the things that
//   matter pop out and long sessions do not tire the eyes.
// - Every hue has exactly ONE meaning. Green = the frog and "go".
//   Yellow = one (a unit). Blue = a ten. Coral = a hundred. Violet = a
//   thousand (grade 3; the 1000 元 play bill is pale lilac paper). Character
//   colors are their real animal colors at moderate saturation.
// - Meaning is never carried by color alone: units are round, tens are bars,
//   hundreds are squares, thousands are cubes; a second group is hollow with
//   a center dot.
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
  // a thousand (cube): violet. Chosen 2026-12-25 to differ from the other
  // place colours in lightness too (greyscale L* 43 vs 62 blue, 67 coral,
  // 79 green, 82 yellow) and under a deuteranopia simulation (Machado 2009:
  // ΔE 17 from blue, 101 from coral); the cube's shape carries the meaning.
  thousand: '#7152BE',
  thousandRim: '#4E3496', // 9.3:1
  thousandSoft: '#E6DFF6',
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

// ---------------------------------------------------------------------------
// Below PALETTE: colours that are not part of the v2 illustration set but are
// still drawn by the app. They live here so every colour has one home; their
// values are unchanged from the files that used to hold them. They are kept
// out of PALETTE on purpose: the character and scene tests only allow PALETTE
// colours, and these must not leak into characters or backdrops.

/** Scene tones: one step darker (or lighter) than a SCENE wash, so a flat
 *  illustration can show a bank, a floor or a hill without gradients. Not new
 *  meanings; each is a shade of a SCENE colour, plus the garden's one flower. */
export const SCENE_TONE = {
  /** shade of SCENE.grass: reeds, bushes, the near bank */
  grassDeep: '#CBDFB4',
  /** darker grass for stems and leaves in the badges (still muted, S~35) */
  leaf: '#8DB86A',
  /** shade of SCENE.path: the side of a stepping stone */
  pathDeep: '#DCCDB2',
  /** shade of SCENE.wood: floors, beams, soil beds */
  woodDeep: '#D7C09E',
  /** a darker wood for roofs and open doorways */
  woodDark: '#B79673',
  /** shade of SCENE.sky: far-away houses, window panes */
  skyDeep: '#D3E4EE',
  /** a muted slate roof */
  roof: '#94ABBD',
  /** night: far hills (a little lighter than SCENE.dusk) */
  duskHill: '#36485B',
  /** night: near grass (darker than SCENE.dusk) */
  duskDeep: '#1F2B38',
  /** night: the flat ring of light around a firefly (no blur, no glow) */
  duskGlow: '#45586B',
  /** a pale, low-contrast moon */
  moon: '#EFE6C4',
  /** the garden's second flower: lavender, a hue no other meaning uses */
  bloom: '#B8A5DE',
} as const;

/** New Taiwan dollar play coins: flat metal tones (no shine, no gradient). */
export const COIN = {
  // NT$1 is bronze-colored: a warm copper face
  copper: '#D9925B',
  copperRim: '#9A5A2B', // 5.4:1 on white
  // NT$5 and NT$10 are cupronickel: cool silver
  silver: '#C9CFD2',
  silverRim: '#737E84', // 4.2:1 on white
  // NT$50 is brass-gold. Kept ochre (not MATH.one yellow) so a coin is never
  // mistaken for a "one" unit.
  gold: '#E0BE6A',
  goldRim: '#8C6A1C', // 5.0:1 on white
} as const;

/** 小籠包 steamer basket: bamboo and dumplings. */
export const STEAMER = {
  bamboo: '#E6C994', // rim (top of the woven wall)
  band: '#D2B079', // binding strip around the wall in side view (detail only)
  bambooRim: '#8A6A43', // outlines: 3.9:1 on the floor, 4.9:1 on white
  floor: '#EFE2CC', // woven base inside the basket
  slat: '#E2D0B2', // faint slat lines on the base (decorative texture)
  dumpling: '#FFFDF8', // dough
  dumplingRim: '#8A6A43', // 3.9:1 on the floor so every dumpling is seen
  pleat: '#BF9F72', // pleat lines and top knot (detail only)
} as const;

/** Lily pad leaf: softer and bluer than the frog body (#91D63B). */
export const LEAF = {
  pad: '#B7DC8E',
  vein: '#9CCB6E',
  rim: '#5E9139', // 3.15:1 on SCENE.pond: the edge of the leaf is seen on water
} as const;

/** Firefly body for night scenes (the light itself is MATH.one). */
export const FIREFLY = {
  body: '#5F7183', // 2.3:1 on SCENE.dusk: present, but much quieter than the light
  head: '#9AACBD', // lighter head so the ink eyes read (cute, Kindchenschema)
  wing: '#6E8193', // hind wings, mid-tone: no bright shapes competing with lights
  halo: '#4A4C43', // flat warm "glow" disc behind a lit tail (no blur)
} as const;

/** Play bills (PlayBill): pale paper tints of our own, not the real notes'
 *  colours. Told apart by the numeral and the length first. */
export const BILL = {
  100: '#E9EEEB', // NEUTRAL.sunken
  500: '#F1E7D6', // warm sand paper
  1000: '#E7E4F1', // pale lilac paper
} as const;

/** Things measured in 量一量: their real colours; the shapes tell them apart. */
export const PENCIL = { wood: '#EBCFA0', eraser: '#F2B8C6', metal: '#C9CFD2', facet: '#E3E8E5' } as const;
export const RIBBON = { fill: '#EFA7BA', stripe: '#F8D3DD' } as const;

/** Real things in games and pictures: they get the colour they really have
 *  (CLAUDE.md §8). None is a MATH hue, so no colour stands for a number. */
export const MATERIAL = {
  strawberry: '#F0605D',
  stalk: '#5C9A2C', // the strawberry's leaves (FROG.rim)
  basket: '#F1DFBD', // a paper bag / basket
  cookie: '#E0A96D', // a plain cookie on a plate (tiles)
  biscuit: '#E9B872', // the cookies packed in 裝一裝、分一分
  chocChip: '#6B4423',
  seed: '#FFF1A8', // strawberry seeds (FROG.belly)
  rocketFin: '#FF8A6B', // the rocket's red tail fins
  flame: '#FFB347',
  bone: '#F3E9D7', // fossil bones
  slab: '#8B6A4F', // the rock a fossil lies in
  hole: '#6F523B',
  dirt: '#5E4633',
  dirtDot: '#4A3727',
  // water in a cup, bottle or measuring cup (倒一倒). Added 2026-12-31: no
  // colour above is water on a math object (SCENE.pond is a backdrop wash).
  // A pale aqua tint, much lighter and greener than MATH.ten (lake blue), so
  // water never reads as "a ten". The tint is only 1.45:1 on white and is
  // never what tells the amount: the top line (waterLine) and the ink scale
  // do (WCAG 1.4.11).
  water: '#B5DDEB',
  // the water's top line: 6.1:1 on white, 4.2:1 on the water
  waterLine: '#2A6A7E',
} as const;

/** 切一切 (cut-fractions): the foods cut into equal parts and what is spread
 *  on the shaded parts. 塗色 is always jam WITH diagonal stripes; a second
 *  amount added to it (2/5 + 1/5) is chocolate WITH dots, so a part is told
 *  by its pattern, never by colour alone. None is a MATH hue: a fraction is
 *  not a place value. Jam is 3.4:1 or more on every food. */
export const FRACTION = {
  sponge: '#F6DFA6', // 長條蛋糕
  spongeTop: '#C68A47', // the cake's baked top (detail only)
  crumb: '#FBF0D9', // 吐司
  crust: '#C98B4E', // the toast's crust
  pancake: '#F0CF8C', // 蔥油餅
  pancakeSpot: '#DDAE66', // browned spots (detail only)
  scallion: '#8DB86A', // the green onion in it (SCENE_TONE.leaf, detail only)
  jam: '#B8466F', // 塗色: a shaded part (with stripes)
  jamStripe: '#F6D3DF', // the stripes on jam
  choc: '#6B4423', // the second amount added (with dots; MATERIAL.chocChip)
  chocDot: '#F3E2CB', // the dots on chocolate
} as const;

/** 誰要玩？: the small animal each child picks on a shared device
 *  (features/profiles/animals.tsx). Real animal colours, used ONLY on these
 *  heads, never on math objects, hosts or scenes. None is a MATH hue or the
 *  frog's green; the animals are told apart by shape first (long ears,
 *  floppy ears, snout, trunk, bill, pointed ears, round ears, horns) and by
 *  their spoken, written name, colour only third. No frog, cat, bear,
 *  pangolin or bird of the cast: a child must not think a host is them. */
export const BUDDY = {
  rabbit: { fur: '#F4EEE6', ear: '#F2B8C6', nose: '#E8909F' },
  dog: { fur: '#C68B59', ear: '#7B4F31', muzzle: '#F3E2CB' },
  pig: { skin: '#F7C3CE', snout: '#EE9FB2', nostril: '#B0566E' },
  elephant: { skin: '#A4B2BF', ear: '#C9D3DC' },
  duck: { feather: '#FFE89A', bill: '#F39C3D' },
  fox: { fur: '#E98A43', white: '#FFF7EC', tip: '#4A3326' },
  monkey: { fur: '#8F6548', face: '#F2D5BC' },
  cow: { hide: '#FFFFFF', patch: '#3B3634', muzzle: '#F5BEC8', horn: '#EFE6C4' },
  /** the round backdrop every head sits on (SCENE.pondDeep: they are at the pond) */
  disc: '#B9DDD4',
} as const;
