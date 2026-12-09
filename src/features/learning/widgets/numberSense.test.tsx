import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider, SpeechScope } from '../../../components/speech/SpeechProvider';
import { annotate } from '../../../components/zhuyin/annotate';
import { SKILLS } from '../../../curriculum/skills/skills';
import { REFERENCE_BY_ID } from '../../../curriculum/references/references';
import { LESSON_BY_ID } from '../../../curriculum/lessons';
import { isGoalMet, validateLesson } from '../lessonEngine';
import { WIDGETS } from './registry';
import type { WidgetComponent, WidgetMode } from './types';
import DotCardWidget from './DotCardWidget';
import CompareWidget from './CompareWidget';
import ConservationWidget from './ConservationWidget';
import NumberLineWidget from './NumberLineWidget';

type State = Record<string, unknown> | undefined;

/** Renders a widget the way LessonPage does: controlled state, saved on every change. */
function mount(Widget: WidgetComponent, props: Record<string, unknown>, opts: { mode?: WidgetMode; hintLevel?: number; assessment?: boolean } = {}) {
  const box: { state: State } = { state: undefined };
  function Harness() {
    const [state, setState] = useState<State>(undefined);
    return (
      <Widget
        props={props}
        state={state}
        setState={(next) => {
          box.state = next;
          setState(next);
        }}
        hintLevel={opts.hintLevel ?? 0}
        mode={opts.mode ?? 'lesson'}
      />
    );
  }
  const utils = render(
    <SettingsProvider>
      <SpeechProvider>
        <SpeechScope assessment={opts.assessment ?? false}>
          <Harness />
        </SpeechScope>
      </SpeechProvider>
    </SettingsProvider>,
  );
  return { ...utils, box };
}

const click = (name: string | RegExp, index = 0) => fireEvent.click(screen.getAllByRole('button', { name })[index]);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('registry', () => {
  it('registers the four widgets', () => {
    for (const t of ['dots', 'compare', 'conservation', 'numberline']) expect(WIDGETS[t]).toBeDefined();
  });
  it('every widget renders with empty props in lab and toolbox mode', () => {
    for (const W of [DotCardWidget, CompareWidget, ConservationWidget, NumberLineWidget])
      for (const mode of ['lab', 'toolbox', 'lesson', 'assessment'] as const) {
        const { unmount } = mount(W, {}, { mode });
        unmount();
      }
  });
});

describe('DotCardWidget', () => {
  it('groups, covers and shows again under the child’s control', () => {
    const { box } = mount(DotCardWidget, { count: 7, arrangement: 'line' });
    click('分組看看');
    expect(box.state?.grouped).toBe(true);
    click('蓋起來');
    expect(box.state?.covered).toBe(true);
    expect(box.state?.peeked).toBe(false);
    click('打開再看');
    expect(box.state?.covered).toBe(false);
    expect(box.state?.peeked).toBe(true);
  });
  it('does not speak or label the total in a lesson question', () => {
    const { container } = mount(DotCardWidget, { count: 7, arrangement: 'dice' });
    const speaks = Array.from(container.querySelectorAll('[data-speak]')).map((e) => e.getAttribute('data-speak') ?? '');
    expect(speaks.some((t) => t.includes('7') || t.includes('七'))).toBe(false);
    expect(container.textContent).not.toContain('7');
  });
  it('demonstrates only one part at hint level 4', () => {
    const { container } = mount(DotCardWidget, { count: 7, arrangement: 'dice' }, { hintLevel: 4 });
    const badges = Array.from(container.querySelectorAll('.dot-part-badge')).map((e) => e.textContent);
    expect(badges).toEqual(['5']);
  });
  it('lab mode: count and arrangement controls', () => {
    const { box } = mount(DotCardWidget, {}, { mode: 'lab' });
    click('多一個');
    expect(box.state?.count).toBe(6);
    expect(box.state?.changed).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: '十格板' }));
    expect(box.state?.arrangement).toBe('frame');
  });
});

describe('CompareWidget', () => {
  it('pairs one-to-one until every pair is drawn', () => {
    const { box } = mount(CompareWidget, { left: { count: 6, size: 'large', spacing: 2.5 }, right: { count: 7, size: 'small', spacing: 0.5 }, pairButton: 'always' });
    click('一個對一個配對');
    expect(box.state?.pairing).toBe(true);
    click('配一對');
    expect(box.state?.pairsShown).toBe(1);
    expect(box.state?.paired).toBe(false);
    click('全部配好');
    expect(box.state?.pairsShown).toBe(6);
    expect(box.state?.paired).toBe(true);
    expect(box.state?.relation).toBe('right');
  });
  it('offers pairing only from hint level 3, and demonstrates one pair at level 4', () => {
    mount(CompareWidget, { left: { count: 3 }, right: { count: 5 } });
    expect(screen.queryByRole('button', { name: '一個對一個配對' })).toBeNull();
    cleanup();
    const { box } = mount(CompareWidget, { left: { count: 3 }, right: { count: 5 } }, { hintLevel: 4 });
    click('示範配一對');
    expect(box.state?.pairsShown).toBe(1);
  });
  it('never shows the relation in a lesson question, but does in the lab', () => {
    const { container } = mount(CompareWidget, { left: { count: 3 }, right: { count: 5 } });
    expect(container.textContent).not.toContain('比較多');
    cleanup();
    const lab = mount(CompareWidget, {}, { mode: 'lab' });
    expect(lab.container.textContent).toContain('右邊比較多');
    click('少一個', 1); // right side stepper
    expect(lab.box.state?.right).toBe(6);
    expect(lab.box.state?.relation).toBe('same');
  });
});

describe('ConservationWidget', () => {
  it('guided: change → predict → check → explanation; a new change starts a new round', () => {
    const { box, container } = mount(ConservationWidget, {});
    expect(screen.queryByRole('radio', { name: '一樣多' })).toBeNull(); // nothing to predict before a change
    click('拉開一點');
    expect(box.state?.spacing).toBe(3);
    expect(box.state?.changed).toBe(true);
    expect(screen.queryByRole('button', { name: '一個對一個檢查' })).toBeNull(); // predict first
    fireEvent.click(screen.getByRole('radio', { name: '一樣多' }));
    expect(box.state?.selected).toBe('same');
    click('確定');
    expect(box.state?.predicted).toBe('same');
    expect(container.textContent).not.toContain('沒有多也沒有少');
    click('一個對一個檢查');
    expect(box.state?.explained).toBe(true);
    expect(container.textContent).toContain('沒有多也沒有少');
    click('變大');
    expect(box.state?.size).toBe(3);
    expect(box.state?.explained).toBe(false);
    expect(box.state?.predicted).toBeNull();
    expect(box.state?.rounds).toBe(1);
  });
  it('arrangement is a segmented choice', () => {
    const { box } = mount(ConservationWidget, {});
    fireEvent.click(screen.getByRole('radio', { name: '圍成一圈' }));
    expect(box.state?.arrangement).toBe('circle');
  });
  it('free exploration shows the relation live', () => {
    const { box, container } = mount(ConservationWidget, {}, { mode: 'lab' });
    expect(container.textContent).toContain('上面和下面一樣多');
    click('拉開一點');
    expect(container.textContent).toContain('上面和下面一樣多');
    click('拿走一顆');
    expect(box.state?.bottom).toBe(4);
    expect(box.state?.relation).toBe('top');
    expect(container.textContent).toContain('上面比較多');
  });
});

describe('NumberLineWidget', () => {
  it('jumps forward and writes the addition', () => {
    const { box, container } = mount(NumberLineWidget, { start: 3 });
    for (let i = 0; i < 4; i++) click('往前跳一格');
    expect(box.state?.position).toBe(7);
    expect(box.state?.expression).toBe('3＋4＝7');
    expect(container.textContent).toContain('3＋4＝7');
  });
  it('jumps back and writes the subtraction', () => {
    const { box } = mount(NumberLineWidget, { start: 9, twoSteps: true });
    click('往回跳兩格');
    expect(box.state?.expression).toBe('9−2＝7');
    click('回到起點');
    expect(box.state?.position).toBe(9);
    expect(box.state?.jumps).toEqual([]);
  });
  it('stays on the line and knows when the target is reached', () => {
    const { box } = mount(NumberLineWidget, { start: 9, max: 10, target: 10 });
    click('往前跳一格');
    expect(box.state?.reached).toBe(true);
    expect(screen.getByRole('button', { name: '往前跳一格' }).hasAttribute('disabled')).toBe(true);
  });
  it('hint level 4 demonstrates exactly one jump toward the target', () => {
    const { box } = mount(NumberLineWidget, { start: 4, target: 7 }, { hintLevel: 4 });
    click('示範跳一格');
    expect(box.state?.position).toBe(5);
    expect(screen.queryByRole('button', { name: '示範跳一格' })).toBeNull();
  });
});

describe('number-sense lessons', () => {
  const ids = ['dot-cards', 'compare', 'conservation', 'number-line-frog'];
  const skillIds = SKILLS.map((s) => s.id);

  it('are valid lesson data', () => {
    for (const id of ids) {
      const lesson = LESSON_BY_ID[id];
      expect(lesson, id).toBeDefined();
      expect(validateLesson(lesson, Object.keys(WIDGETS), skillIds), id).toEqual([]);
      for (const ev of lesson.evidenceReferences) expect(REFERENCE_BY_ID[ev], `${id} ${ev}`).toBeDefined();
      expect(lesson.practiceTasks.length).toBeGreaterThan(0);
    }
  });

  it('keep 左邊｜一樣多｜右邊 (and 上面｜一樣多｜下面) in fixed order with 一樣多 in the middle', () => {
    for (const id of ['compare', 'conservation']) {
      for (const step of LESSON_BY_ID[id].instructionSteps) {
        const labels = step.choice?.options.map((o) => o.label) ?? [];
        if (labels.includes('一樣多')) expect(labels.indexOf('一樣多'), step.id).toBe(1);
        if (labels.includes('左邊')) expect(labels, step.id).toEqual(['左邊', '一樣多', '右邊']);
      }
    }
  });

  it('list numeric options small → large', () => {
    for (const id of ids)
      for (const step of LESSON_BY_ID[id].instructionSteps) {
        const opts = step.choice?.options ?? [];
        if (opts.every((o) => o.numeric) && opts.length) {
          const values = opts.map((o) => Number(o.value));
          expect(values, step.id).toEqual([...values].sort((a, b) => a - b));
        }
      }
  });

  it('have proofread zhuyin that matches the site dictionary', () => {
    for (const id of ids)
      for (const [phrase, reading] of Object.entries(LESSON_BY_ID[id].zhuyin)) {
        const got = annotate(phrase)
          .map((t) => (t.kind === 'han' ? t.reading : ''))
          .join(' ');
        expect(got, `${id}: ${phrase}`).toBe(reading);
      }
  });

  it('widget goals in the lessons can be met by the widget state', () => {
    // simulate the number line goals with the real engine output
    const step = LESSON_BY_ID['number-line-frog'].instructionSteps.find((s) => s.id === 'add')!;
    expect(isGoalMet(step, { expression: '3＋4＝7' })).toBe(true);
    expect(isGoalMet(step, { expression: '3＋5−1＝7' })).toBe(false);
  });
});
