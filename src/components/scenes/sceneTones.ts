// Local scene tones: one step darker (or lighter) than a SCENE.* wash, so a
// flat illustration can show a bank, a floor or a hill without gradients.
// They are NOT new meanings; each is a shade of an existing SCENE color, plus
// the one flower hue the garden needs. Proposed for src/design/palette.ts
// (SCENE) once the creative director approves them; until then they live
// here so every scene file shares the same values.
import { SCENE } from '../../design/palette';

export const TONE = {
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

/** Base (stage) color of each backdrop, for pages that need to match it. */
export const STAGE_COLOR = {
  pond: SCENE.pond,
  night: SCENE.dusk,
  warehouse: SCENE.wood,
  garden: SCENE.grass,
  town: SCENE.sky,
} as const;
