// Episodes register themselves by file name:
//   src/features/theater/episodes/<id>.episode.tsx  →  export const episode: Episode = { id: '<id>', … }
// The id equals the Activity id and ref in src/world/activities.ts, and the
// file name (theater.test.tsx checks it). An episode's file is downloaded the
// first time it is opened.
import { fileId, lazyRegistry } from '../../../app/lazyRegistry';
import type { Episode } from '../types';

export const EPISODE_REGISTRY = lazyRegistry<{ episode: Episode }, Episode>(
  import.meta.glob<{ episode: Episode }>('./*.episode.tsx'),
  fileId,
  (mod) => mod.episode,
);

/** 第一季 order (BLUEPRINT §6): 排序 → 規律 → 分類 → 一對一 → 方位 → 如果就 */
export const SEASON_ONE = ['ep-steps', 'ep-pattern', 'ep-sort', 'ep-pairs', 'ep-where', 'ep-ifthen'];

export const loadEpisode = (id: string): Promise<Episode | undefined> => EPISODE_REGISTRY.load(id);
