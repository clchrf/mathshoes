// Town growth saved locally: how many times the child helped at each place.
import { useCallback } from 'react';
import { usePersistentState } from '../toolbox/activityKit';

export interface TownProgress {
  helps: Record<string, number>;
}

export function useTown() {
  const [town, setTown] = usePersistentState<TownProgress>('town', { helps: {} });
  const helpOut = useCallback((placeId: string) => setTown((t) => ({ helps: { ...t.helps, [placeId]: (t.helps[placeId] ?? 0) + 1 } })), [setTown]);
  return { helps: town.helps, helpOut };
}
