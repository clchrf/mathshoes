import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { SKILLS } from '../../curriculum/skills/skills';
import { STORIES } from './content/stories';
import { DIGIT_WORDS, GATE_KEY, challengeWords, isGatePassed, makeChallenge, pressDigit, rememberGate } from './gate';
import {
  focusStrands,
  hasRecords,
  learningNow,
  localWeekNumber,
  parentStatus,
  readyNext,
  storyFor,
  weeklyIdeas,
} from './guide';
import { GrownupsRoutes } from './GrownupsRoutes';
import { GROWNUPS_SECTIONS, grownupsPath } from './sections';

/** visible text without the zhuyin beside each character */
const plain = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/[\u3100-\u312F˙ˊˇˋ]/g, '');

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

/** a deterministic "random" */
function seq(values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe('adult check (pure)', () => {
  it('makes three different digits and never repeats the previous challenge', () => {
    for (let k = 0; k < 200; k++) {
      const c = makeChallenge();
      expect(c).toHaveLength(3);
      expect(new Set(c).size).toBe(3);
      for (const d of c) expect(d >= 0 && d <= 9).toBe(true);
    }
    const first = makeChallenge(seq([0]));
    const second = makeChallenge(seq([0, 0, 0, 0.5, 0.5, 0.5]), first);
    expect(second.join()).not.toBe(first.join());
  });

  it('names digits in Chinese words', () => {
    expect(challengeWords([7, 2, 5])).toBe('七、二、五');
    expect(DIGIT_WORDS[0]).toBe('零');
  });

  it('passes only on the right order', () => {
    const c = [7, 2, 5];
    expect(pressDigit(c, [], 7)).toEqual({ kind: 'more', entered: [7] });
    expect(pressDigit(c, [7, 2], 5)).toEqual({ kind: 'pass' });
    expect(pressDigit(c, [2, 7], 5)).toEqual({ kind: 'wrong' });
  });

  it('remembers a pass for the session only', () => {
    expect(isGatePassed()).toBe(false);
    rememberGate();
    expect(sessionStorage.getItem(GATE_KEY)).toBe('1');
    expect(isGatePassed()).toBe(true);
    expect(localStorage.getItem(GATE_KEY)).toBeNull();
  });
});

describe('parent guide (pure)', () => {
  const at = Date.UTC(2026, 11, 9, 12);

  it('maps the record to three calm states', () => {
    expect(parentStatus(undefined)).toBe('none');
    expect(parentStatus({ independent: 0, supported: 0, incorrect: 0, skipped: 3 })).toBe('none');
    expect(parentStatus({ independent: 1, supported: 0, incorrect: 0, skipped: 0 })).toBe('learning');
    expect(parentStatus({ independent: 0, supported: 0, incorrect: 2, skipped: 0 })).toBe('learning');
    expect(parentStatus({ independent: 3, supported: 0, incorrect: 1, skipped: 0 })).toBe('can');
  });

  it('lists what is being learned (most recent first) and what is ready next', () => {
    const [a, b] = SKILLS;
    const recs = {
      [a.id]: { independent: 3, supported: 0, incorrect: 0, skipped: 0, lastAt: 1 },
      [b.id]: { independent: 1, supported: 0, incorrect: 0, skipped: 0, lastAt: 5 },
    };
    expect(hasRecords({})).toBe(false);
    expect(hasRecords(recs)).toBe(true);
    expect(learningNow(recs).map((s) => s.id)).toEqual([b.id]);
    for (const s of readyNext(recs, SKILLS.length)) {
      expect(recs[s.id as keyof typeof recs]).toBeUndefined();
      for (const p of s.prerequisites) expect(parentStatus(recs[p as keyof typeof recs])).toBe('can');
    }
  });

  it('starts from counting and patterns when there is no record', () => {
    expect(focusStrands({}).slice(0, 3)).toEqual(['A', 'G', 'C']);
  });

  it('gives three ideas from three strands, the same all week, new on Monday', () => {
    const ideas = weeklyIdeas({}, at);
    expect(ideas).toHaveLength(3);
    expect(new Set(ideas.map((i) => i.strand)).size).toBe(3);
    // 2026-12-09 is a Wednesday; Thursday is the same week, next Monday is not
    expect(localWeekNumber(at + 86_400_000)).toBe(localWeekNumber(at));
    expect(localWeekNumber(at + 5 * 86_400_000)).toBe(localWeekNumber(at) + 1);
    expect(weeklyIdeas({}, at + 86_400_000).map((i) => i.id)).toEqual(ideas.map((i) => i.id));
  });

  it('tells a different story each day and goes round all of them', () => {
    const ids = new Set(Array.from({ length: STORIES.length }, (_, d) => storyFor(at + d * 86_400_000).id));
    expect(ids.size).toBe(STORIES.length);
  });
});

function renderCorner(path: string) {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/grownups/*" element={<GrownupsRoutes />} />
            </Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

function readChallenge(): number[] {
  const words = document.querySelector('[data-gate-words]')?.textContent ?? '';
  return Array.from(words)
    .map((ch) => DIGIT_WORDS.indexOf(ch as (typeof DIGIT_WORDS)[number]))
    .filter((d) => d >= 0);
}

function pressKeys(digits: number[]) {
  const pad = screen.getByRole('group', { name: '數字鍵' });
  for (const d of digits) fireEvent.click(within(pad).getByRole('button', { name: String(d) }));
}

describe('grown-ups corner', () => {
  it('stays at the check after a wrong order, and opens after the right one', () => {
    renderCorner('/grownups');
    expect(screen.getByRole('heading', { level: 1, name: /大人確認/ })).toBeTruthy();
    const first = readChallenge();
    expect(first).toHaveLength(3);
    pressKeys([...first].reverse());
    expect(screen.getByRole('heading', { level: 1, name: /大人確認/ })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/順序不太對/);
    expect(isGatePassed()).toBe(false);

    pressKeys(readChallenge());
    expect(screen.queryByRole('heading', { level: 1, name: /大人確認/ })).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: /家長角落/ })).toBeTruthy();
    expect(isGatePassed()).toBe(true);
  });

  it('skips the check once passed in this session, and every section has a page', () => {
    rememberGate();
    for (const s of GROWNUPS_SECTIONS.filter((x) => !x.href)) {
      renderCorner(grownupsPath(s.path));
      const nav = screen.getByRole('navigation', { name: '家長角落' });
      const current = within(nav).getAllByRole('link').filter((a) => a.getAttribute('aria-current') === 'page');
      expect(current, s.path).toHaveLength(1);
      expect(plain(current[0]), s.path).toContain(s.label);
      expect(screen.getAllByRole('heading', { level: 1 }).length, s.path).toBe(1);
      expect(screen.queryByRole('heading', { level: 1, name: /找不到/ }), s.path).toBeNull();
      cleanup();
    }
  });

  it('opens every printable and every story', () => {
    rememberGate();
    for (const id of ['path-game', 'shoe-cards', 'ten-frames', 'worksheet', 'story-problems']) {
      renderCorner(`/grownups/print/${id}`);
      expect(screen.getAllByRole('heading', { level: 1 }).length, id).toBe(1);
      expect(screen.queryByRole('heading', { level: 1, name: /找不到/ }), id).toBeNull();
      cleanup();
    }
    for (const story of STORIES) {
      renderCorner(`/grownups/stories/${story.id}`);
      const titles = [...document.querySelectorAll('h1, h2')].map((h) => plain(h));
      expect(titles.some((t) => t.includes(story.title)), story.id).toBe(true);
      cleanup();
    }
  });

  it('learning: strands are closed disclosures, open where something is 正在學', () => {
    rememberGate();
    renderCorner('/grownups/learning');
    const all = [...document.querySelectorAll('details.gu-strand')] as HTMLDetailsElement[];
    // A–I, and J since 切一切 (K waits for its activity)
    expect(all).toHaveLength(10);
    expect(all.filter((d) => d.open)).toHaveLength(0);
    cleanup();

    localStorage.setItem(
      'mathshoes:v1:progress',
      JSON.stringify({
        version: 1,
        skills: {
          B1: { independent: 1, supported: 0, incorrect: 0, skipped: 0, lastAt: 1 },
          A1: { independent: 3, supported: 0, incorrect: 0, skipped: 0, lastAt: 1 },
        },
        lessons: {},
        assessment: null,
        recent: [],
        games: {},
        activityLog: {},
      }),
    );
    renderCorner('/grownups/learning');
    const open = ([...document.querySelectorAll('details.gu-strand')] as HTMLDetailsElement[]).filter((d) => d.open).map((d) => d.id);
    expect(open).toEqual(['strand-B']);
    // the summary counts in words with shapes, never percentages
    const a = document.getElementById('strand-A')!;
    expect(plain(a.querySelector('summary'))).toContain('已經能自己做 1');
    expect(a.querySelector('summary')!.textContent).not.toMatch(/%/);

    // a jump link opens its strand
    const link = document.querySelector('a[href="#strand-E"]') as HTMLAnchorElement;
    fireEvent.click(link);
    expect((document.getElementById('strand-E') as HTMLDetailsElement).open).toBe(true);
  });
});
