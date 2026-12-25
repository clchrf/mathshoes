// Data model for all teaching material. Lessons are DATA; widgets are code.
// See README.md → "如何新增教材".

/** A–F: number strands; G 規律與排序 and H 空間 were added in v2 (BLUEPRINT §7); I 乘法、除法與倍 with 一雙一雙 (分裝與平分 with 裝一裝、分一分; 十十乘法 with 乘法花圃);
 * J 分數 and K 量和單位 are planned for grade 3 (docs/ROADMAP.md). */
export type StageId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K';

export interface Stage {
  id: StageId;
  title: string;
  description: string;
}

export interface Skill {
  id: string;
  stage: StageId;
  name: string;
  /** child-facing short description */
  description: string;
  /** skills that usually come first — several paths are allowed */
  prerequisites: string[];
  /**
   * Written down ahead of its activity (docs/ROADMAP.md): kept off the skill
   * maps and the grown-ups' suggestions (MAP_SKILLS) until an activity that
   * observes it ships. Remove the flag in the same change that adds the activity.
   */
  planned?: true;
}

/** The six-part lesson flow (see PEDAGOGY.md). Not every lesson needs all six. */
export type Phase = 'observe' | 'operate' | 'discover' | 'understand' | 'practice' | 'apply';

export const PHASE_LABELS: Record<Phase, string> = {
  observe: '觀察',
  operate: '操作',
  discover: '發現',
  understand: '理解',
  practice: '練習',
  apply: '應用',
};

export type Representation =
  | 'objects'
  | 'balls'
  | 'dot-card'
  | 'five-frame'
  | 'ten-frame'
  | 'number-rods'
  | 'number-line'
  | 'part-whole'
  | 'base-ten'
  | 'place-value-table'
  | 'equation'
  | 'column'
  | 'hundred-chart'
  | 'hands'
  | 'speech';

/**
 * Hint levels (PEDAGOGY.md §提示):
 * 1 提醒觀察 · 2 提示策略 · 3 圖像輔助 · 4 示範部分步驟 · 5 完整教學
 * Widgets receive the current level: at ≥3 they may show a visual aid,
 * at ≥4 they may demonstrate one part (never the whole task).
 */
export type HintLevel = 1 | 2 | 3 | 4 | 5;

export interface Hint {
  level: HintLevel;
  text: string;
}

export interface WidgetSpec {
  /** key in features/learning/widgets/registry.ts */
  type: string;
  props?: Record<string, unknown>;
  /** steps with the same stateKey share widget state (e.g. a multi-step column problem) */
  stateKey?: string;
}

export type Goal =
  /** free exploration — 下一步 is always available */
  | { kind: 'none' }
  /** widget state[key] must equal value */
  | { kind: 'state'; key: string; equals: string | number | boolean }
  /** widget state[key] must be true */
  | { kind: 'flag'; key: string }
  /** answer the step's choice question */
  | { kind: 'choice' };

export interface ChoiceOptionSpec {
  value: string;
  label: string;
  speak?: string;
  numeric?: boolean;
  /** on-screen label with spaces between words, so a narrow box breaks only between words */
  display?: string;
}

export interface ChoiceSpec {
  /** short question for screen readers (the prompt is shown above) */
  legend: string;
  /** keep spatial / numeric order — options are NEVER shuffled */
  options: ChoiceOptionSpec[];
  answer: string;
  correctFeedback: string;
  /** shown after a wrong confirm; must not blame, must not guess the cause */
  retryFeedback: string;
  columns?: number;
}

export interface LessonStep {
  id: string;
  phase: Phase;
  /** what the frog says / the task, in Traditional Chinese */
  prompt: string;
  /** optional different text for speech (defaults to prompt) — must not reveal answers */
  speech?: string;
  widget?: WidgetSpec;
  goal?: Goal;
  choice?: ChoiceSpec;
  /** if true, 下一步 asks before skipping an unfinished goal */
  required?: boolean;
  /** frog says this when the goal is met */
  doneFeedback?: string;
  hints?: Hint[];
  /** skills observed when the goal is met (practice/apply steps) */
  skillIds?: string[];
  /** id of an animated explanation (src/features/learning/explainers) offered as 看動畫說明 */
  explainer?: string;
  /**
   * Offer the explanation only after the step's goal is met, when it would
   * otherwise tell the child what this step asks them to predict or discover.
   */
  explainerAfter?: boolean;
  /** the math found in this step, said at the end of a short piece (一小段); defaults to the feedback */
  finding?: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  /**
   * Proofread readings for polyphones used in this lesson, e.g. { '數一數': 'ㄕㄨˇ ㄧ ㄕㄨˇ' }.
   * A test checks these agree with the site-wide zhuyin dictionary.
   */
  zhuyin: Record<string, string>;
  /** short spoken introduction */
  speechText: string;
  learningObjectives: string[];
  skillIds: string[];
  prerequisiteSkills: string[];
  representations: Representation[];
  instructionSteps: LessonStep[];
  /** lesson-level hints used when a step has none */
  hints: Hint[];
  /** ids of steps that are independent practice */
  practiceTasks: string[];
  /** ids of steps that move the idea to a new context (learning transfer) */
  transferTasks: string[];
  accessibilityRequirements: string[];
  /** ids from curriculum/references/references.ts */
  evidenceReferences: string[];
  /** optional link to printable paper material */
  printable?: { label: string; to: string };
  /** rough order on the map (not a gate) */
  order: number;
  /** where each short piece (一小段) starts, as step indexes, so a method is never cut in the middle */
  pieces?: number[];
}
