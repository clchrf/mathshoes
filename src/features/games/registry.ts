// v2 games register themselves by file convention:
//   src/features/games/<id>/<Name>.game.tsx  →  export const game: GameDef = { id: '<id>', … }
import type { GameDef, GameModule } from './types';

const modules = import.meta.glob<GameModule>('./*/*.game.tsx', { eager: true });

export const GAMES: Record<string, GameDef> = {};
for (const mod of Object.values(modules)) {
  if (mod.game?.id) GAMES[mod.game.id] = mod.game;
}

export function getGame(id: string): GameDef | undefined {
  return GAMES[id];
}
