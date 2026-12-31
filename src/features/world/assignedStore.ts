// 大人指定練習, kept on this device through the storage layer (so it follows
// whatever that layer keeps per child). It stays until a grown-up changes it
// or presses 清除指定; 今天的冒險 reads it every day (world/journey.ts planDay).
import { loadJSON, removeKey, saveJSON } from '../../engine/persistence/storage';
import { normalizeAssigned } from '../../world/assigned';

export const ASSIGNED_KEY = 'today-assigned';

interface SavedAssigned {
  ids: string[];
}

/** The ids a grown-up chose, in their order (read defensively; none → []). */
export function loadAssigned(): string[] {
  const saved = loadJSON<unknown>(ASSIGNED_KEY, null);
  if (!saved || typeof saved !== 'object') return [];
  return normalizeAssigned((saved as Partial<SavedAssigned>).ids);
}

/** Save the picks; an empty list clears them. */
export function saveAssigned(ids: readonly string[]): void {
  const clean = normalizeAssigned(ids);
  if (clean.length) saveJSON(ASSIGNED_KEY, { ids: clean } satisfies SavedAssigned);
  else clearAssigned();
}

/** 清除指定: 今天的冒險 is planned as usual again. */
export function clearAssigned(): void {
  removeKey(ASSIGNED_KEY);
}
