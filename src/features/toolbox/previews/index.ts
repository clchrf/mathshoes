// Tile pictures by item path. An item without an entry shows a plain tile.
import type { PreviewDef } from './CardPreview';
import { DOTCARDS_UNITS, DotCardsArt, FOSSIL_UNITS, FossilArt, SPACE_UNITS, SpaceArt } from './arts';
import { TOOL_ARTS } from './artsTools';
import { GAME_ARTS } from './artsGames';
import { LAB_ARTS } from './artsLab';

export const PREVIEWS: Record<string, PreviewDef> = {
  '/tools/dotcards': { Art: DotCardsArt, units: DOTCARDS_UNITS },
  '/play/space': { Art: SpaceArt, units: SPACE_UNITS },
  '/play/fossil': { Art: FossilArt, units: FOSSIL_UNITS },
  ...TOOL_ARTS,
  ...GAME_ARTS,
  ...LAB_ARTS,
};

