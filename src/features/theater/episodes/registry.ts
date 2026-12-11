// Episodes register themselves by file name:
//   src/features/theater/episodes/<id>.episode.tsx  →  export const episode: Episode = { id: '<id>', … }
// The id equals the Activity id and ref in src/world/activities.ts.
import type { Episode } from '../types';

const modules = import.meta.glob<{ episode: Episode }>('./*.episode.tsx', { eager: true });

export const EPISODES: Record<string, Episode> = {};
for (const mod of Object.values(modules)) {
  if (mod.episode?.id) EPISODES[mod.episode.id] = mod.episode;
}

/** 第一季 order (BLUEPRINT §6): 排序 → 規律 → 分類 → 一對一 → 方位 → 如果就 */
export const SEASON_ONE = ['ep-steps', 'ep-pattern', 'ep-sort', 'ep-pairs', 'ep-where', 'ep-ifthen'];

export function getEpisode(id: string): Episode | undefined {
  return EPISODES[id];
}
