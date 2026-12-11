// 聽數字裝箱 (activity 'pack-tens', 熊熊倉庫 · 黑熊包包). The game itself is
// PackTensGame.tsx; this file registers it (src/features/games/registry.ts).
import type { GameDef } from '../types';
import { PackTensGame } from './PackTensGame';

export const game: GameDef = {
  id: 'pack-tens',
  Component: PackTensGame,
  levels: ['聽十一到十九，裝起來', '聽二十到九十九，裝起來', '看了說出數名，分辨十三和三十'],
  // E3 (tens left, ones right) → 20–99; E4 (two-digit composition) → reverse and traps
  pickLevel: (statusOf) => (statusOf('E4') === 'independent' ? 2 : statusOf('E3') === 'independent' ? 1 : 0),
};
