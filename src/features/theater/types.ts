// 小劇場 episodes as data (BLUEPRINT §6 #11, 第一季).
//
// An episode is a fixed row of frames (8–14), so 上一格／下一格, the progress
// dots and resuming are simple. A frame is a flat SVG scene with the cast, a
// caption (through <Zh>, read aloud on the child's tap), and sometimes a
// 想想看 pause: the child picks, then confirms. There is no wrong buzzer; the
// next frames read the child's pick from `ctx.picks` and SHOW what happens
// with it, then the characters try the other way.
import type { ReactNode } from 'react';
import type { CastId } from '../../components/characters/cast';

export interface FrameCtx {
  /** the child's confirmed pick for each pause id seen so far */
  picks: Record<string, string>;
}

/** A text that may depend on the child's picks. */
export type FrameText = string | ((ctx: FrameCtx) => string);

/** The flat background a frame is drawn on (stage/Stage.tsx). */
export type SetId = 'shop' | 'storeroom' | 'outside' | 'garden' | 'rain' | 'sunny';

export interface PauseOption {
  value: string;
  /** child-facing label (through <Zh>) */
  label: string;
  /** small picture for the option card (an <svg>, decorative) */
  art?: ReactNode;
}

export interface EpisodePause {
  /** unique within the episode; the key in ctx.picks */
  id: string;
  /** the 想想看 question, read aloud */
  question: string;
  /** options in a fixed order (numbers small → large; 左邊｜一樣多｜右邊) */
  options: PauseOption[];
  /** the option that fits, when this pause tests something */
  fits?: string;
  /** skills observed at this pause (only for pauses that test something) */
  skills?: string[];
}

/** Story beats the structure tests look for. */
export type Beat = 'stuck' | 'breathe' | 'mantra' | 'home';

export interface EpisodeFrame {
  id: string;
  set: SetId;
  /** who is talking: their head is shown by the caption */
  speaker: CastId | ((ctx: FrameCtx) => CastId);
  caption: FrameText;
  /** spoken text when it differs from the caption */
  speech?: FrameText;
  /** the picture: SVG children inside the 480 × 360 stage */
  scene: (ctx: FrameCtx) => ReactNode;
  pause?: EpisodePause;
  beats?: Beat[];
}

export interface Episode {
  /** equals the Activity id and ref (src/world/activities.ts) */
  id: string;
  title: string;
  /** the one 口訣 of this episode */
  mantra: string;
  /** the one thing to try at home (shown on the last frame) */
  home: string;
  frames: EpisodeFrame[];
}

export const textOf = (t: FrameText, ctx: FrameCtx) => (typeof t === 'function' ? t(ctx) : t);
export const speakerOf = (f: EpisodeFrame, ctx: FrameCtx) => (typeof f.speaker === 'function' ? f.speaker(ctx) : f.speaker);
