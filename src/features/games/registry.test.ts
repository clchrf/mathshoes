import { describe, expect, it } from 'vitest';
import { ACTIVITIES } from '../../world/activities';
import { GAME_IDS, hasGame, loadGame } from './registry';

// Games are loaded the first time they are opened; the world only sees the
// folder names. So every folder name must be its game's id.
describe('game registry (loaded on first use)', () => {
  it('every game folder loads a game whose id is the folder name', async () => {
    expect(GAME_IDS.length).toBeGreaterThan(0);
    for (const id of GAME_IDS) {
      const g = await loadGame(id);
      expect(g?.id, id).toBe(id);
      expect(g?.levels.length, id).toBeGreaterThan(0);
      expect(typeof g?.Component, id).not.toBe('undefined');
    }
  });

  it('gives the same promise every time (React use() needs a stable one)', () => {
    expect(loadGame('shoe-path')).toBe(loadGame('shoe-path'));
  });

  it('an unknown id is simply not there', async () => {
    expect(hasGame('no-such-game')).toBe(false);
    expect(hasGame('toString')).toBe(false);
    expect(await loadGame('no-such-game')).toBeUndefined();
  });

  it('every game activity in the world has its game', () => {
    for (const a of ACTIVITIES.filter((x) => x.kind === 'game')) expect(hasGame(a.ref), a.id).toBe(true);
  });
});
