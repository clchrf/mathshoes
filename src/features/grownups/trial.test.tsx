// 試用中 is said in the grown-ups corner only: beside the activity's link in
// 孩子在學什麼, never on the child's tile, and never in the corner's suggestions.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { ACTIVITY_BY_ID, type Activity } from '../../world/activities';
import { MAP_SKILLS, MAP_STAGES, SKILLS, STAGES } from '../../curriculum/skills/skills';
import { ActivityTiles } from '../world/ActivityTiles';
import { rememberGate } from './gate';
import { GrownupsRoutes } from './GrownupsRoutes';

const plain = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/[\u3100-\u312F˙ˊˇˋ]/g, '');

/** Mark a real activity 試用中 for one test (the flag a grade-3 activity ships with). */
function onTrial(id: string): () => void {
  const a = ACTIVITY_BY_ID[id] as Activity;
  a.trial = true;
  return () => {
    delete a.trial;
  };
}

function wrap(path: string, routes: React.ReactNode) {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>{routes}</Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe('試用中 in the grown-ups corner', () => {
  it('the skill card says 試用中 beside the activity, and still links to it', () => {
    restore = onTrial('measure');
    rememberGate();
    wrap('/grownups/learning', <Route path="/grownups/*" element={<GrownupsRoutes />} />);
    const link = document.querySelector('#skill-B7 a[href="/go/measure"]');
    expect(link).toBeTruthy();
    expect(plain(link)).toContain('試用中');
    expect(link!.getAttribute('data-speak')).toContain('試用中');
    // a reviewed activity has no note
    const reviewed = document.querySelector('#skill-B7 a[href="/learn/number-line-frog"], #skill-B5 a[href="/go/shoe-path"]');
    expect(plain(reviewed)).not.toContain('試用中');
  });

  it('the suggestions (接下來可以試) never link to a 試用中 activity', () => {
    restore = onTrial('firefly-glance');
    rememberGate();
    // A2 shown: A1 (一眼看出少量, no prerequisites) comes first in 接下來可以試; 一眼看 observes it
    localStorage.setItem(
      'mathshoes:v1:progress',
      JSON.stringify({
        version: 1,
        skills: { A2: { independent: 3, supported: 0, incorrect: 0, skipped: 0, lastAt: 1 } },
        lessons: {},
        assessment: null,
        recent: [],
        games: {},
        activityLog: {},
      }),
    );
    wrap('/grownups/learning', <Route path="/grownups/*" element={<GrownupsRoutes />} />);
    const summary = document.querySelector('.gu-summary');
    expect(summary).toBeTruthy();
    expect(plain(summary)).toContain('一眼看出少量');
    expect(summary!.querySelector('a[href="/go/firefly-glance"]')).toBeNull();
    expect(plain(summary)).not.toContain('試用中');
    // the skill card further down still shows where it is, with the note
    expect(plain(document.querySelector('#skill-A1 a[href="/go/firefly-glance"]'))).toContain('試用中');
  });
});

describe('試用中 never shows on the child’s tile', () => {
  it('the tile looks and reads like any other', () => {
    restore = onTrial('measure');
    wrap('/place/path', <Route path="/place/:placeId" element={<ActivityTiles activities={[ACTIVITY_BY_ID['measure'], ACTIVITY_BY_ID['shoe-path']]} label="數鞋步道的活動" />} />);
    const tile = document.querySelector('[data-activity="measure"]');
    expect(tile).toBeTruthy();
    expect(plain(document.body)).not.toContain('試用中');
    for (const el of document.querySelectorAll('[data-speak]')) expect(el.getAttribute('data-speak')).not.toContain('試用中');
  });
});

describe('planned skills stay off the maps until their activity ships', () => {
  it('MAP_SKILLS leaves out exactly the planned skills; strands J (切一切) and K (倒一倒: K1–K4) are on the maps', () => {
    expect(MAP_SKILLS).toEqual(SKILLS.filter((s) => !s.planned));
    expect(MAP_SKILLS.some((s) => s.planned)).toBe(false);
    expect(MAP_STAGES.map((s) => s.id)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']);
    expect(STAGES.map((s) => s.id)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']);
  });

  it('孩子在學什麼 shows no planned skill', () => {
    rememberGate();
    wrap('/grownups/learning', <Route path="/grownups/*" element={<GrownupsRoutes />} />);
    for (const s of SKILLS.filter((k) => k.planned)) expect(document.getElementById(`skill-${s.id}`), s.id).toBeNull();
    expect(document.getElementById('skill-I12')).toBeTruthy();
    expect(document.getElementById('strand-J')).toBeTruthy();
    // strand K opens with 倒一倒 (K1–K4); 秤一秤 (K5–K8) is still planned
    expect(document.getElementById('strand-K')).toBeTruthy();
    expect(document.getElementById('skill-K4')).toBeTruthy();
    expect(document.getElementById('skill-K5')).toBeNull();
  });
});
