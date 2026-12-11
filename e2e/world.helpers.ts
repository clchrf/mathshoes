import type { Page } from '@playwright/test';

// Shared route lists and helpers for the child's world (v2).

/** The child's pages: home, today's route, the walk, every place, one door of each kind. */
export const KID_ROUTES = [
  '/',
  '/today',
  '/explore',
  '/place/path',
  '/place/night',
  '/place/warehouse',
  '/place/garden',
  '/place/town',
  '/place/shop',
  '/go/how-think',
  '/play/maketen',
];

export const LESSON_ROUTES = [
  '/learn/balls-explore',
  '/learn/dot-cards',
  '/learn/compare',
  '/learn/conservation',
  '/learn/number-line-frog',
  '/learn/part-whole',
  '/learn/fair-share',
  '/learn/make-ten',
  '/learn/base-ten',
  '/learn/column-add',
  '/learn/column-sub',
  '/learn/hundred-chart',
];

export const TOWN_ROUTES = ['/town/breakfast', '/town/shoes', '/town/market', '/town/bus', '/town/party', '/town/lift'];

/** The grown-ups' area (behind the adult check; pass it with grownupsOk). */
export const GROWNUP_ROUTES = [
  '/grownups',
  '/grownups/learning',
  '/grownups/tools',
  '/grownups/tools/hands',
  '/grownups/tools/beats',
  '/grownups/tools/hundredchart',
  '/grownups/print',
  '/grownups/settings',
  '/grownups/about',
];

/** Skip the adult check for this browser session (as if a grown-up had passed it). */
export async function grownupsOk(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
}

/** Pretend the child has been here before (anything recorded), so 出發 goes to 今天的冒險. */
export async function returning(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-returning')) return;
    sessionStorage.setItem('e2e-returning', '1');
    localStorage.setItem(
      'mathshoes:v1:progress',
      JSON.stringify({ version: 1, assessment: { status: 'skipped', answers: [], recommendedLessonIds: [], updatedAt: 1 } }),
    );
  });
}
