// 鞋子接龍 (activity 'shoe-trains', 熊熊倉庫 · 黑熊包包). The game itself is
// ShoeTrainsGame.tsx; this file registers it (src/features/games/registry.ts).
import type { GameDef } from '../types';
import { ShoeTrainsGame } from './ShoeTrainsGame';

export const game: GameDef = {
  id: 'shoe-trains',
  Component: ShoeTrainsGame,
  levels: ['二號到五號鞋，用兩雙鞋接', '六號到十號鞋，用兩雙鞋接', '缺幾號鞋、用三雙鞋接'],
  // C1 (wholes to five) → six to ten; C2 (wholes to ten) → missing parts and three shoes
  pickLevel: (statusOf) => (statusOf('C2') === 'independent' ? 2 : statusOf('C1') === 'independent' ? 1 : 0),
};
