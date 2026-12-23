// The grown-up's choices for 故事題學習單 (saved on this device, like the
// other printables), checked when read back.
import { STORY_SHEET_SIZES, clampStoryLevel } from '../../engine/math/storyProblems';

/** frame: empty labelled boxes to fill in; filled: the bars of hint 3; none: only blank space */
export type StoryBars = 'frame' | 'filled' | 'none';

export interface StorySheetOptions {
  /** a STORY_LEVELS rung */
  level: number;
  /** problems on the sheet: 4 or 6 */
  count: number;
  bars: StoryBars;
  /** add the last page 給大人：答案 */
  answers: boolean;
  /** the set (printed on the sheet as #seed) */
  seed: number;
}

export const STORY_SHEET_DEFAULTS: StorySheetOptions = { level: 0, count: 4, bars: 'frame', answers: true, seed: 1 };

/** A saved choice of another shape falls back to the default. */
export function readStorySheetOptions(o: Partial<StorySheetOptions>): StorySheetOptions {
  const d = STORY_SHEET_DEFAULTS;
  const count = (STORY_SHEET_SIZES as readonly number[]).includes(o.count as number) ? (o.count as number) : d.count;
  const bars: StoryBars = o.bars === 'filled' || o.bars === 'none' ? o.bars : 'frame';
  const seed = Number.isInteger(o.seed) && (o.seed as number) > 0 && (o.seed as number) <= 999_999 ? (o.seed as number) : d.seed;
  return { level: clampStoryLevel(o.level ?? d.level), count, bars, answers: o.answers !== false, seed };
}

/**
 * Problems per printed page. Six large problems with zhuyin and a bar frame
 * do not fit on one A4 page at a size children can read (the zhuyin would be
 * under 2 mm), so 6 prints as 3 + 3 on two pages, with more room to work.
 */
export const STORY_SHEET_PER_PAGE: Record<number, number> = { 4: 4, 6: 3 };

/** 換一批: the next set (back to 1 after 999999, so the number on the sheet stays short). */
export const nextSheetSeed = (seed: number) => (seed >= 999_999 ? 1 : seed + 1);
