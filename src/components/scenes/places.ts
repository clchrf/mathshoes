// The places of 數鞋小鎮 (docs/design/CHARACTERS.md). Names are shown as HTML
// through <Zh> by pages; the illustrations themselves never contain text.

/** The five activity places plus the frog's shoe shop. */
export type PlaceId = 'path' | 'night' | 'warehouse' | 'garden' | 'town' | 'shop';

/** Full-bleed activity backdrops (the shop has no activity screen). */
export type BackdropId = 'pond' | 'night' | 'warehouse' | 'garden' | 'town';

export interface PlaceInfo {
  id: PlaceId;
  /** visible name (goes through <Zh>) */
  name: string;
  /** the backdrop its activities use */
  backdrop: BackdropId | null;
}

export const PLACES: PlaceInfo[] = [
  { id: 'path', name: '數鞋步道', backdrop: 'pond' },
  { id: 'night', name: '螢火蟲夜空', backdrop: 'night' },
  { id: 'warehouse', name: '熊熊倉庫', backdrop: 'warehouse' },
  { id: 'garden', name: '規律花園', backdrop: 'garden' },
  { id: 'town', name: '小鎮', backdrop: 'town' },
  { id: 'shop', name: '小鞋店', backdrop: null },
];

export const BACKDROPS: BackdropId[] = ['pond', 'night', 'warehouse', 'garden', 'town'];

/**
 * Safe stage area of every SceneBackdrop, as fractions of the backdrop box:
 * the calm, empty part where activity content goes. Art lives only above
 * `top` and below `1 - bottom`. Also set on the backdrop root as
 * --scene-stage-top / --scene-stage-bottom / --scene-stage-inline.
 */
export const SCENE_STAGE = { top: 0.2, bottom: 0.14, inline: 0.04 } as const;

/** Backdrops whose stage is dark: put content on white cards / use light text. */
export const DARK_BACKDROPS: ReadonlySet<BackdropId> = new Set<BackdropId>(['night']);

/** Every PlaceBadge is drawn on this tile (viewBox units). */
export const PLACE_BADGE_TILE = { size: 200, radius: 40 } as const;

/**
 * Where each place sits on the WorldMap, in % of the map box, for HTML
 * overlays: (x, y) is the center of the drawing (put a button there);
 * `below` is just under its lowest edge (put the name label there).
 */
export const WORLD_MAP_SPOTS: Record<PlaceId, { x: number; y: number; below: number }> = {
  path: { x: 50, y: 56, below: 61 },
  night: { x: 18, y: 25, below: 37 },
  warehouse: { x: 82, y: 25, below: 37 },
  garden: { x: 18, y: 82, below: 92 },
  town: { x: 82, y: 82, below: 92 },
  shop: { x: 50, y: 20, below: 32 },
};
