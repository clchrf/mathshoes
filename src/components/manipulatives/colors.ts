// Local colors for manipulatives that the shared palette does not cover.
// Everything else comes from src/design/palette.ts. These are flat tones for
// real-world materials (coins, bamboo, dumplings, lily pads, firefly bodies);
// none of them reuses a MATH hue, so "yellow = one, blue = ten, coral =
// hundred" stays unambiguous. Contrast numbers are WCAG ratios.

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

/**
 * Play bills (PlayBill): pale paper tints of our own, not the real notes'
 * colours. The 100 keeps the neutral sunken paper; the others are told apart
 * by the numeral and the length first, the tint only helps.
 */
export const BILL = {
  100: '#E9EEEB', // NEUTRAL.sunken
  500: '#F1E7D6', // warm sand paper
  1000: '#E7E4F1', // pale lilac paper
} as const;
