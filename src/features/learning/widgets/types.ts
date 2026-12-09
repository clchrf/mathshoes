import type { ComponentType } from 'react';

export type WidgetMode = 'lesson' | 'lab' | 'toolbox' | 'assessment';

/**
 * Contract every interactive widget implements.
 * - Widgets are controlled: all meaningful state lives in `state` and changes
 *   go through `setState`, so it is saved (pause / reload / resume) and goals
 *   can be checked by the lesson engine.
 * - `state` is undefined on first render: derive defaults from `props`.
 * - Never require drag, long-press, double-tap, multi-touch or speed. Every
 *   action must be reachable with big buttons and the keyboard.
 * - Never auto-complete the whole task; at hintLevel ≥ 4 you may demonstrate
 *   ONE part (e.g. move the first ball), at ≥ 3 show a visual aid.
 */
export interface WidgetProps<P = Record<string, unknown>> {
  props: P;
  state: Record<string, unknown> | undefined;
  setState: (next: Record<string, unknown>) => void;
  /** 0 = no hint yet, 1..5 = current math hint level */
  hintLevel: number;
  mode: WidgetMode;
}

export type WidgetComponent = ComponentType<WidgetProps<any>>;
