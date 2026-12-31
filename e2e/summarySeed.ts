// Seeds for e2e/summary.spec.ts (給老師、治療師看的一頁): a realistic record
// and one where every list is longer than the page allows.

const day = (m: number, d: number) => new Date(2026, m - 1, d, 10).getTime();
const days = (m: number, list: number[]) => list.map((d) => `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
const obs = (o: Record<string, unknown>) => ({ independent: 0, supported: 0, incorrect: 0, skipped: 0, ...o });
const can = (on: string) => obs({ independent: 4, indDays: [on, '2026-11-02'], indContexts: ['game:shoe-path', 'game:firefly-glance'], lastAt: day(11, 20), masteredOn: on });

/** About seven weeks of short play: a realistic amount for one page. */
export const REALISTIC = {
  version: 1,
  skills: {
    A1: can('2026-11-12'),
    A3: can('2026-11-20'),
    A4: can('2026-12-03'),
    B1: can('2026-12-08'),
    C1: can('2026-12-10'),
    C2: obs({ independent: 1, supported: 3, lastAt: day(12, 15), indDays: ['2026-12-15'], indContexts: ['game:shoe-trains'] }),
    C5: obs({ supported: 2, incorrect: 1, lastAt: day(12, 18) }),
    B5: obs({ independent: 1, incorrect: 1, lastAt: day(12, 12), indDays: ['2026-12-12'], indContexts: ['game:lily-pad'] }),
    D1: obs({ independent: 1, lastAt: day(12, 19), indDays: ['2026-12-19'], indContexts: ['game:story-problems'] }),
    G2: obs({ independent: 1, lastAt: day(12, 17), indDays: ['2026-12-17'], indContexts: ['game:garden-patterns'] }),
    E1: obs({ supported: 1, lastAt: day(12, 16) }),
    E7: obs({ supported: 1, lastAt: day(12, 20) }),
  },
  lessons: {},
  assessment: null,
  recent: [],
  games: {},
  activityLog: { 'town-bus': { pieces: 1, lastAt: day(12, 6) } },
  practiceDays: {
    explore: days(11, [2]),
    'game:shoe-path': [...days(11, [2, 5, 12, 20]), ...days(12, [3])],
    'game:firefly-glance': [...days(11, [5, 12]), ...days(12, [3, 8])],
    'lesson:balls-explore': days(11, [2, 9]),
    'lesson:compare': days(12, [8, 10]),
    'game:shoe-trains': days(12, [10, 15, 18]),
    'game:lily-pad': days(12, [12, 17]),
    'game:garden-patterns': days(12, [15, 17, 19]),
    'game:pack-tens': days(12, [16, 18]),
    'town-bus': days(12, [6]),
    'game:story-problems': days(12, [19, 20]),
    'game:thousands': days(12, [20]),
  },
};

/** Every list longer than the page allows, to check the worst case still fits. */
export function fullRecord() {
  const ids = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'E1', 'E2', 'E3', 'E4'];
  const skills = Object.fromEntries(
    ids.map((id, i) => [id, i % 2 ? can(`2026-12-${String(1 + i).padStart(2, '0')}`) : obs({ supported: 3, incorrect: 1, lastAt: day(12, 1 + i) })]),
  );
  // the twelve the page keeps fall in every group there is (A–I and 其他), the most headings possible
  const kept = ['game:shoe-path', 'game:firefly-glance', 'game:lily-pad', 'game:measure', 'game:shoe-trains', 'game:story-problems', 'game:thousands', 'lesson:column-add', 'game:garden-patterns', 'theater:ep-where', 'game:write-division', 'lab-oddeven'];
  const left = ['game:number-match', 'game:fact-friends', 'game:pack-tens', 'game:garden-clock', 'game:calendar', 'game:coin-purse', 'game:big-bills', 'game:equal-groups'];
  const practiceDays = Object.fromEntries([
    ...kept.map((k, i) => [k, days(11, Array.from({ length: 12 + (i % 9) }, (_, d) => d + 1))]),
    ...left.map((k, i) => [k, days(12, Array.from({ length: 1 + (i % 2) }, (_, d) => d + 1))]),
  ]);
  return { ...REALISTIC, skills, practiceDays };
}

export const ALL_PREFS = { largeButtons: true, buttonSpacing: true, speechMode: 'all', speechRate: 0.7, scanMode: 'keys', tapGuard: true, motion: 'off', focusMode: true, highContrast: true, hintStart: 3, textScale: 1.25 };
