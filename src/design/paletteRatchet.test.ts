/// <reference types="node" />
// Colours have one home: src/design/palette.ts (CLAUDE.md §8). Older drawings
// still write some hex codes inline; this list is what is left. It may only
// shrink: a new drawing takes its colours from the palette (add a group there
// if the colour is new), and a file that moves its colours to the palette
// lowers its number here.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(import.meta.url).replace(/\\/g, '/').replace(/\/src\/design\/[^/]+$/, '');

/** Inline hex colours still allowed, per file (from src/). */
const LEFT: Record<string, number> = {
  'app/DesignShowcasePage.tsx': 8,
  'components/branding/FrogMascot.tsx': 5,
  'components/characters/BlueMagpie.tsx': 1,
  'components/math/BaseTen.tsx': 5,
  'components/math/Hands.tsx': 7,
  'components/math/Item.tsx': 8,
  'features/games/equal-groups/GroupsBoard.tsx': 1,
  'features/games/garden-patterns/GardenRow.tsx': 2,
  'features/learning/explainers/parts.tsx': 4,
  'features/learning/explainers/see-groups.explainer.tsx': 3,
  'features/learning/widgets/ConservationWidget.tsx': 5,
  'features/playground/games/ShopGame.tsx': 5,
  'features/progress/StatusMark.tsx': 5,
  'features/toolbox/previews/artKit.ts': 13,
  'features/toolbox/previews/artParts.tsx': 2,
  'features/toolbox/previews/arts.tsx': 12,
  'features/toolbox/previews/artsGames.tsx': 10,
  'features/toolbox/previews/artsLab.tsx': 1,
  'features/toolbox/previews/artsTools.tsx': 3,
  'features/town/art.tsx': 17,
  'features/town/places/Elevator.tsx': 3,
  'features/town/townPreviews.tsx': 3,
};

function sources(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(ROOT + dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) sources(p, out);
    else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}

describe('colours come from the palette', () => {
  it('no file writes more inline hex colours than it already did', () => {
    const over: string[] = [];
    for (const f of sources('/src')) {
      const rel = f.slice('/src/'.length);
      if (rel === 'design/palette.ts') continue;
      const n = (readFileSync(ROOT + f, 'utf8').match(/['"]#[0-9A-Fa-f]{3,8}['"]/g) ?? []).length;
      if (n > (LEFT[rel] ?? 0)) over.push(`${rel}: ${n} inline colours (allowed ${LEFT[rel] ?? 0}); take them from src/design/palette.ts`);
    }
    expect(over).toEqual([]);
  });
});
