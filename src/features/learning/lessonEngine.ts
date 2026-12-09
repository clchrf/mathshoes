import type { Goal, Lesson, LessonStep } from '../../curriculum/types';
import type { WidgetState } from '../progress/ProgressContext';

/** The key under which a step's widget state is stored. */
export function stateKeyFor(step: LessonStep): string {
  return step.widget?.stateKey ?? step.id;
}

export interface ChoiceState {
  selected: string | null;
  confirmed: string | null;
}

export function readChoice(state: WidgetState | undefined): ChoiceState {
  return {
    selected: (state?.__choiceSelected as string | null) ?? null,
    confirmed: (state?.__choiceConfirmed as string | null) ?? null,
  };
}

/** Has this step's goal been met, given its (widget + choice) state? */
export function isGoalMet(step: LessonStep, state: WidgetState | undefined): boolean {
  const goal: Goal = step.goal ?? (step.choice ? { kind: 'choice' } : { kind: 'none' });
  switch (goal.kind) {
    case 'none':
      return true;
    case 'state':
      return state?.[goal.key] === goal.equals;
    case 'flag':
      return state?.[goal.key] === true;
    case 'choice':
      return !!step.choice && readChoice(state).confirmed === step.choice.answer;
  }
}

/** Steps with a real goal (anything but free exploration). */
export function hasGoal(step: LessonStep): boolean {
  const goal = step.goal ?? (step.choice ? { kind: 'choice' as const } : { kind: 'none' as const });
  return goal.kind !== 'none';
}

/** Validate lesson data (used by unit tests and in dev). Returns a list of problems. */
export function validateLesson(lesson: Lesson, knownWidgets: string[], knownSkills: string[], knownExplainers?: string[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  if (!lesson.instructionSteps.length) problems.push('no steps');
  for (const s of lesson.instructionSteps) {
    if (ids.has(s.id)) problems.push(`duplicate step id ${s.id}`);
    ids.add(s.id);
    if (s.widget && !knownWidgets.includes(s.widget.type)) problems.push(`${s.id}: unknown widget ${s.widget.type}`);
    if (s.choice && !s.choice.options.some((o) => o.value === s.choice!.answer)) problems.push(`${s.id}: answer not among options`);
    if (s.goal?.kind === 'choice' && !s.choice) problems.push(`${s.id}: choice goal without choice`);
    for (const h of s.hints ?? []) if (h.level < 1 || h.level > 5) problems.push(`${s.id}: bad hint level`);
    for (const sk of s.skillIds ?? []) if (!knownSkills.includes(sk)) problems.push(`${s.id}: unknown skill ${sk}`);
    if (s.explainer && knownExplainers && !knownExplainers.includes(s.explainer)) problems.push(`${s.id}: unknown explainer ${s.explainer}`);
  }
  for (const id of [...lesson.practiceTasks, ...lesson.transferTasks]) if (!ids.has(id)) problems.push(`task ${id} is not a step`);
  for (const sk of [...lesson.skillIds, ...lesson.prerequisiteSkills]) if (!knownSkills.includes(sk)) problems.push(`unknown skill ${sk}`);
  if (!lesson.learningObjectives.length) problems.push('no learning objectives');
  if (!lesson.transferTasks.length) problems.push('no transfer task');
  return problems;
}
