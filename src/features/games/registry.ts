// v2 games register themselves by file convention:
//   src/features/games/<id>/<Name>.game.tsx  →  export const game: GameDef = { id: '<id>', … }
// The folder name IS the game id (registry.test.ts checks it), so the world can
// tell which games exist without loading them. A game's file (and everything
// only it uses) is downloaded the first time the game is opened.
import { folderId, lazyRegistry } from '../../app/lazyRegistry';
import type { GameDef, GameModule } from './types';

export const GAME_REGISTRY = lazyRegistry<GameModule, GameDef>(
  import.meta.glob<GameModule>('./*/*.game.tsx'),
  folderId,
  (mod) => mod.game,
);

/** Ids of all registered games (no game file is loaded). */
export const GAME_IDS: string[] = GAME_REGISTRY.ids;

export const hasGame = (id: string): boolean => GAME_REGISTRY.has(id);

/** The game's definition, loading its file the first time (same promise every call). */
export const loadGame = (id: string): Promise<GameDef | undefined> => GAME_REGISTRY.load(id);
