// Scene tones (shades of the SCENE washes) now live in src/design/palette.ts
// as SCENE_TONE; TONE is the name the scene files use.
import { SCENE, SCENE_TONE } from '../../design/palette';

export const TONE = SCENE_TONE;

/** Base (stage) color of each backdrop, for pages that need to match it. */
export const STAGE_COLOR = {
  pond: SCENE.pond,
  night: SCENE.dusk,
  warehouse: SCENE.wood,
  garden: SCENE.grass,
  town: SCENE.sky,
} as const;
