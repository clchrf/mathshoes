import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import type { Lesson, LessonStep } from '../../../curriculum/types';
import { isGoalMet, validateLesson } from '../lessonEngine';
import type { WidgetComponent, WidgetMode } from './types';
import { WIDGETS } from './registry';
import PartWholeWidget from './PartWholeWidget';
import FairShareWidget from './FairShareWidget';
import MakeTenWidget from './MakeTenWidget';
import BaseTenWidget from './BaseTenWidget';
import partWhole from '../../../curriculum/lessons/part-whole.lesson';
import fairShareLesson from '../../../curriculum/lessons/fair-share.lesson';
import makeTen from '../../../curriculum/lessons/make-ten.lesson';
import baseTen from '../../../curriculum/lessons/base-ten.lesson';
import { SKILLS } from '../../../curriculum/skills/skills';
import { REFERENCES } from '../../../curriculum/references/references';

type State = Record<string, unknown>;

function Providers({ children }: { children: ReactNode }) {
  return (
    <SettingsProvider>
      <SpeechProvider>{children}</SpeechProvider>
    </SettingsProvider>
  );
}

/** Renders a widget the way LessonPage does and records every state it saves. */
function mount(Widget: WidgetComponent, props: Record<string, unknown> = {}, opts: { hintLevel?: number; mode?: WidgetMode; initial?: State } = {}) {
  const log: State[] = [];
  function Harness() {
    const [state, setState] = useState<State | undefined>(opts.initial);
    return (
      <Widget
        props={props}
        state={state}
        setState={(next: State) => {
          log.push(next);
          setState(next);
        }}
        hintLevel={opts.hintLevel ?? 0}
        mode={opts.mode ?? 'lesson'}
      />
    );
  }
  render(
    <Providers>
      <Harness />
    </Providers>,
  );
  return { log, last: () => log[log.length - 1] };
}

const btn = (name: string) => screen.getByRole('button', { name });
const press = (name: string, times = 1) => {
  for (let i = 0; i < times; i++) fireEvent.click(btn(name));
};
const isDisabled = (name: string) => (btn(name) as HTMLButtonElement).disabled;
const step = (lesson: Lesson, id: string): LessonStep => {
  const s = lesson.instructionSteps.find((x) => x.id === id);
  if (!s) throw new Error(`no step ${id}`);
  return s;
};

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('registry and lesson data', () => {
  const lessons = [partWhole, fairShareLesson, makeTen, baseTen];
  it('registers the four widgets', () => {
    for (const t of ['partwhole', 'fairshare', 'maketen', 'baseten']) expect(WIDGETS[t]).toBeTruthy();
  });
  it('lessons validate and reference known evidence', () => {
    const skillIds = SKILLS.map((s) => s.id);
    const refIds = REFERENCES.map((r) => r.id);
    for (const l of lessons) {
      expect(validateLesson(l, Object.keys(WIDGETS), skillIds), l.id).toEqual([]);
      for (const ev of l.evidenceReferences) expect(refIds, `${l.id} ${ev}`).toContain(ev);
      for (const s of l.instructionSteps) {
        // numeric options stay small → large, left → right
        const nums = s.choice?.options.filter((o) => o.numeric).map((o) => Number(o.value)) ?? [];
        expect(nums, `${l.id}/${s.id}`).toEqual([...nums].sort((a, b) => a - b));
      }
    }
  });
});

describe('PartWholeWidget', () => {
  it('starts at 7 = 3 + 4 and moves one ball at a time, keeping the whole', () => {
    const { log, last } = mount(PartWholeWidget, { total: 7, initialLeft: 3 });
    expect(screen.getAllByText('7 = 3 + 4').length).toBeGreaterThan(0);
    press('移到左邊');
    expect(last()).toMatchObject({ total: 7, left: 4, right: 3, moved: true, split: '4+3' });
    expect(screen.getAllByText('7 = 4 + 3').length).toBeGreaterThan(0);
    press('移到左邊', 3);
    expect(isDisabled('移到左邊')).toBe(true);
    press('移到右邊', 7);
    expect(isDisabled('移到右邊')).toBe(true);
    for (const s of log) expect((s.left as number) + (s.right as number)).toBe(7);
    expect(last()).toMatchObject({ left: 0, right: 7, allFound: true, foundCount: 8 });
    expect(last().found).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(isGoalMet(step(partWhole, 'all-splits'), last())).toBe(true);
    expect(screen.getByText('7 = 0 + 7', { selector: '.cp-found__list .equation' })).toBeTruthy();
  });

  it('meets the 7 = 2 + 5 goal', () => {
    const st = step(partWhole, 'make-2-5');
    const { last } = mount(PartWholeWidget, st.widget!.props);
    press('移到右邊', 4);
    expect(last()).toMatchObject({ left: 2, right: 5 });
    expect(isGoalMet(st, last())).toBe(true);
  });

  it('restores saved state (pause / reload)', () => {
    mount(PartWholeWidget, { total: 7 }, { initial: { total: 7, left: 5, right: 2, found: [3, 4, 5], foundCount: 3, allFound: false, split: '5+2', moves: 2, moved: true, demoUsed: false } });
    expect(screen.getAllByText('7 = 5 + 2').length).toBeGreaterThan(0);
  });

  it('hint 4 demonstrates exactly one move', () => {
    const { log, last } = mount(PartWholeWidget, { total: 7, initialLeft: 3 }, { hintLevel: 4 });
    press('示範移一顆');
    expect(log).toHaveLength(1);
    expect(Math.abs((last().left as number) - 3)).toBe(1);
    expect(last().demoUsed).toBe(true);
    expect(screen.queryByRole('button', { name: '示範移一顆' })).toBeNull();
  });

  it('hides the right part for missing-part questions', () => {
    mount(PartWholeWidget, { total: 7, initialLeft: 5, hideRight: true });
    expect(screen.getAllByText('7 = 5 + ?').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: '移到左邊' })).toBeNull();
    expect(screen.queryByRole('button', { name: '移到右邊' })).toBeNull();
  });

  it('works in lab mode with no props and can change the whole', () => {
    const { last } = mount(PartWholeWidget, {}, { mode: 'lab' });
    press('多一顆');
    expect(last()).toMatchObject({ total: 8, foundCount: 1 });
    expect((last().left as number) + (last().right as number)).toBe(8);
  });
});

describe('FairShareWidget', () => {
  it('gives one at a time until both frogs have the same', () => {
    const { log, last } = mount(FairShareWidget, { items: 6, groups: 2, eachButton: false });
    press('給左邊的青蛙', 2);
    expect(last()).toMatchObject({ pile: 4, shares: [2, 0], equal: false, fairDone: false });
    expect(screen.getByText('左邊的青蛙比較多。')).toBeTruthy();
    press('給右邊的青蛙', 2);
    press('給左邊的青蛙');
    press('拿回來（從左邊的青蛙）');
    expect(last()).toMatchObject({ pile: 2, shares: [2, 2] });
    press('給左邊的青蛙');
    press('給右邊的青蛙');
    expect(last()).toMatchObject({ pile: 0, shares: [3, 3], equal: true, fairDone: true, each: 3, leftover: 0 });
    expect(isDisabled('給左邊的青蛙')).toBe(true);
    for (const s of log) expect((s.pile as number) + (s.shares as number[]).reduce((a, b) => a + b, 0)).toBe(6);
    expect(isGoalMet(step(fairShareLesson, 'give'), last())).toBe(true);
  });

  it('shows what is left over with an odd number', () => {
    const { last } = mount(FairShareWidget, { items: 7, groups: 2 });
    press('兩隻各給一片', 3);
    expect(isDisabled('兩隻各給一片')).toBe(true);
    expect(last()).toMatchObject({ pile: 1, shares: [3, 3], fairDone: true, leftover: 1 });
    expect(isGoalMet(step(fairShareLesson, 'seven'), last())).toBe(true);
  });

  it('shares with three frogs', () => {
    const { last } = mount(FairShareWidget, { items: 9, groups: 3 });
    press('給中間的青蛙');
    press('拿回來（從中間的青蛙）');
    press('三隻各給一片', 3);
    expect(last()).toMatchObject({ pile: 0, shares: [3, 3, 3], fairDone: true });
    expect(isGoalMet(step(fairShareLesson, 'three-frogs'), last())).toBe(true);
  });

  it('hint 4 gives exactly one item', () => {
    const { log, last } = mount(FairShareWidget, { items: 6 }, { hintLevel: 4 });
    press('示範分一片');
    expect(log).toHaveLength(1);
    expect(last()).toMatchObject({ pile: 5, demoUsed: true });
    expect(screen.queryByRole('button', { name: '示範分一片' })).toBeNull();
  });

  it('works in lab mode with no props', () => {
    const { last } = mount(FairShareWidget, {}, { mode: 'lab' });
    press('多一片');
    expect(last()).toMatchObject({ items: 7, pile: 7, shares: [0, 0] });
  });
});

describe('MakeTenWidget', () => {
  it('fills the first ten-frame one tap at a time, then writes 8＋5 → 8＋2＋3 → 10＋3 → 13', () => {
    const { log, last } = mount(MakeTenWidget, { a: 8, b: 5 });
    expect(isDisabled('寫下一步')).toBe(true);
    press('放進十格板');
    expect(last()).toMatchObject({ first: 9, second: 4, moved: 1, tenFull: false });
    press('放進十格板');
    expect(last()).toMatchObject({ first: 10, second: 3, moved: 2, tenFull: true });
    expect(isDisabled('放進十格板')).toBe(true);
    for (const s of log) expect((s.first as number) + (s.second as number)).toBe(13);
    // the answer is never shown before the child writes the lines
    expect(screen.queryByText('＝13')).toBeNull();
    press('寫下一步');
    expect(screen.getByText('＝8＋2＋3')).toBeTruthy();
    expect(last().allLines).toBe(false);
    press('寫下一步', 2);
    expect(screen.getByText('＝10＋3')).toBeTruthy();
    expect(screen.getByText('＝13')).toBeTruthy();
    expect(last()).toMatchObject({ linesShown: 4, allLines: true });
    expect(isGoalMet(step(makeTen, 'write'), last())).toBe(true);
  });

  it('respects allowMove and maxLine for question steps', () => {
    mount(MakeTenWidget, { a: 8, b: 5, allowMove: false, maxLine: 1 });
    expect(screen.queryByRole('button', { name: '放進十格板' })).toBeNull();
    expect(screen.queryByRole('button', { name: '寫下一步' })).toBeNull();
  });

  it('can take a ball back, never below the starting amount', () => {
    const { last } = mount(MakeTenWidget, { a: 9, b: 4 });
    expect(isDisabled('拿回一顆')).toBe(true);
    press('放進十格板');
    press('拿回一顆');
    expect(last()).toMatchObject({ first: 9, second: 4, moved: 0 });
  });

  it('hint 4 moves exactly one ball', () => {
    const { log, last } = mount(MakeTenWidget, { a: 7, b: 6 }, { hintLevel: 4 });
    press('示範放一顆');
    expect(log).toHaveLength(1);
    expect(last()).toMatchObject({ first: 8, second: 5, demoUsed: true, tenFull: false });
    expect(screen.queryByRole('button', { name: '示範放一顆' })).toBeNull();
  });

  it('meets the 9＋4 practice goal', () => {
    const st = step(makeTen, 'nine-four');
    const { last } = mount(MakeTenWidget, st.widget!.props);
    press('放進十格板');
    press('寫下一步', 3);
    expect(last()).toMatchObject({ first: 10, second: 3, allLines: true });
    expect(isGoalMet(st, last())).toBe(true);
  });

  it('works in lab mode with no props', () => {
    const { last } = mount(MakeTenWidget, {}, { mode: 'lab' });
    expect(screen.getByText('8＋5')).toBeTruthy();
    press('放進十格板');
    expect(last()).toMatchObject({ a: 8, b: 5, first: 9 });
  });
});

describe('BaseTenWidget', () => {
  it('packs ten loose apples into a box and unpacks it, keeping the number', () => {
    const { log, last } = mount(BaseTenWidget, { tens: 0, ones: 12 });
    expect(screen.getByText('0個十和12個一')).toBeTruthy();
    press('裝成一箱');
    expect(last()).toMatchObject({ tens: 1, ones: 2, value: 12, packed: true, tensOnes: '1,2' });
    expect(screen.getByText('1個十和2個一')).toBeTruthy();
    expect(isDisabled('裝成一箱')).toBe(true);
    press('拆開一箱');
    expect(last()).toMatchObject({ tens: 0, ones: 12, value: 12, unpacked: true });
    expect(isDisabled('拆開一箱')).toBe(true);
    for (const s of log) expect(s.value).toBe(12);
    expect(isGoalMet(step(baseTen, 'pack'), last())).toBe(true);
    expect(isGoalMet(step(baseTen, 'unpack'), last())).toBe(true);
  });

  it('builds 23 as two tens and three ones; the place-value table follows', () => {
    const st = step(baseTen, 'build-23');
    const { last } = mount(BaseTenWidget, st.widget!.props);
    press('裝成一箱', 2);
    expect(last()).toMatchObject({ tens: 2, ones: 3, value: 23, matchesTarget: true });
    expect(isGoalMet(st, last())).toBe(true);
    expect(screen.getByText('2個十和3個一')).toBeTruthy();
    const cells = screen.getAllByRole('cell').map((c) => c.textContent);
    expect(cells).toEqual(['2', '3']);
  });

  it('changes 23 into 32 with the labelled buttons', () => {
    const st = step(baseTen, 'make-32');
    const { last } = mount(BaseTenWidget, st.widget!.props);
    press('放進一箱');
    press('拿走一顆');
    expect(last()).toMatchObject({ tens: 3, ones: 2, value: 32 });
    expect(isGoalMet(st, last())).toBe(true);
  });

  it('hint 4 packs exactly one box', () => {
    const { log, last } = mount(BaseTenWidget, { ones: 23 }, { hintLevel: 4 });
    press('示範裝一箱');
    expect(log).toHaveLength(1);
    expect(last()).toMatchObject({ tens: 1, ones: 13, value: 23, demoUsed: true });
  });

  it('works in lab mode with no props', () => {
    const { last } = mount(BaseTenWidget, {}, { mode: 'lab' });
    press('放進一顆');
    expect(last()).toMatchObject({ ones: 13, value: 13 });
    press('裝成一箱');
    expect(last()).toMatchObject({ tens: 1, ones: 3, value: 13 });
  });
});
