import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { clearAll, loadJSON, saveJSON } from '../../engine/persistence/storage';
import { addObservation, type ObservationResult, type SkillObservation } from '../../engine/assessment/skillStatus';
import { sanitizeProgress } from './sanitizeProgress';
import { addPracticeDay, type PracticeDays } from './practiceDays';

export type WidgetState = Record<string, unknown>;

export interface LessonProgress {
  stepIndex: number;
  completed: boolean;
  /** steps whose goal was met */
  doneSteps: string[];
  /** showing the end of a short piece (一小段); stepIndex is already the next step */
  atPieceEnd?: boolean;
  /** widget state by stateKey or step id — restores the exact screen after a pause/reload */
  widgetState: Record<string, WidgetState>;
  /** current hint level by step id */
  hintLevels: Record<string, number>;
  updatedAt: number;
}

export interface AssessmentAnswer {
  questionId: string;
  level: number;
  skillIds: string[];
  result: ObservationResult;
}

export interface AssessmentRecord {
  status: 'skipped' | 'in-progress' | 'completed';
  answers: AssessmentAnswer[];
  recommendedLessonIds: string[];
  /** short reason in child-friendly words */
  note?: string;
  updatedAt: number;
}

export interface RecentItem {
  kind: 'lesson' | 'lab' | 'play' | 'tool' | 'explore' | 'print' | 'town';
  id: string;
  title: string;
  path: string;
  at: number;
}

/** Saved screen of a v2 game (src/features/games), so a pause / reload resumes it. */
export interface GameSave {
  state?: Record<string, unknown>;
  updatedAt: number;
}

/** When an activity was last played, for spaced review and 今天的冒險 (never shown as a score). */
export interface ActivityLogEntry {
  /** finished short pieces (一小段) */
  pieces: number;
  lastAt: number;
}

export interface Progress {
  version: 1;
  skills: Record<string, SkillObservation>;
  lessons: Record<string, LessonProgress>;
  assessment: AssessmentRecord | null;
  recent: RecentItem[];
  /** v2 games by game id */
  games: Record<string, GameSave>;
  /** v2 activities by activity id (src/world/activities.ts) */
  activityLog: Record<string, ActivityLogEntry>;
  /**
   * local days something was practised, by activity id or record context
   * (practiceDays.ts); only the grown-ups' one-page summary reads it.
   * Missing on records from before it was kept.
   */
  practiceDays?: PracticeDays;
}

export const EMPTY_PROGRESS: Progress = { version: 1, skills: {}, lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} };

export const EMPTY_LESSON: LessonProgress = { stepIndex: 0, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 0 };

interface ProgressContextValue {
  progress: Progress;
  /** context: where it happened (lesson:<id>, game:<id>…), for the two-activities rule */
  /** `firstTry`: the answer was right on the task's first 確定 (counts toward a game's next rung) */
  recordSkills: (skillIds: string[], result: ObservationResult, context?: string, firstTry?: boolean) => void;
  updateLesson: (lessonId: string, fn: (p: LessonProgress) => LessonProgress) => void;
  resetLesson: (lessonId: string) => void;
  setAssessment: (a: AssessmentRecord | null) => void;
  addRecent: (item: Omit<RecentItem, 'at'>) => void;
  /** save a v2 game's screen (undefined clears it, e.g. 重新開始) */
  setGameState: (gameId: string, state: Record<string, unknown> | undefined) => void;
  /** an activity finished one short piece */
  logActivity: (activityId: string) => void;
  clearProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function loadProgress(): Progress {
  // every field is checked: a broken or older save never blanks the site
  // (saves from before v2 have no games / activityLog: they come back empty)
  return sanitizeProgress(loadJSON<unknown>('progress', null));
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(loadProgress);

  useEffect(() => {
    saveJSON('progress', progress);
  }, [progress]);

  const recordSkills = useCallback((skillIds: string[], result: ObservationResult, context?: string, firstTry?: boolean) => {
    setProgress((p) => {
      const skills = { ...p.skills };
      const at = Date.now();
      for (const id of skillIds) skills[id] = addObservation(skills[id], result, at, context, firstTry);
      return context ? { ...p, skills, practiceDays: addPracticeDay(p.practiceDays, context, at) } : { ...p, skills };
    });
  }, []);

  const updateLesson = useCallback((lessonId: string, fn: (lp: LessonProgress) => LessonProgress) => {
    setProgress((p) => {
      const prev = p.lessons[lessonId] ?? EMPTY_LESSON;
      return { ...p, lessons: { ...p.lessons, [lessonId]: { ...fn(prev), updatedAt: Date.now() } } };
    });
  }, []);

  const resetLesson = useCallback((lessonId: string) => {
    setProgress((p) => {
      const lessons = { ...p.lessons };
      delete lessons[lessonId];
      return { ...p, lessons };
    });
  }, []);

  const setAssessment = useCallback((a: AssessmentRecord | null) => setProgress((p) => ({ ...p, assessment: a })), []);

  const addRecent = useCallback((item: Omit<RecentItem, 'at'>) => {
    setProgress((p) => {
      const rest = p.recent.filter((r) => !(r.kind === item.kind && r.id === item.id));
      return { ...p, recent: [{ ...item, at: Date.now() }, ...rest].slice(0, 8) };
    });
  }, []);

  const setGameState = useCallback((gameId: string, state: Record<string, unknown> | undefined) => {
    setProgress((p) => ({ ...p, games: { ...p.games, [gameId]: { state, updatedAt: Date.now() } } }));
  }, []);

  const logActivity = useCallback((activityId: string) => {
    setProgress((p) => {
      const prev = p.activityLog[activityId];
      const at = Date.now();
      return {
        ...p,
        activityLog: { ...p.activityLog, [activityId]: { pieces: (prev?.pieces ?? 0) + 1, lastAt: at } },
        practiceDays: addPracticeDay(p.practiceDays, activityId, at),
      };
    });
  }, []);

  const clearProgress = useCallback(() => {
    clearAll(false);
    setProgress(EMPTY_PROGRESS);
  }, []);

  const value = useMemo(
    () => ({ progress, recordSkills, updateLesson, resetLesson, setAssessment, addRecent, setGameState, logActivity, clearProgress }),
    [progress, recordSkills, updateLesson, resetLesson, setAssessment, addRecent, setGameState, logActivity, clearProgress],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
