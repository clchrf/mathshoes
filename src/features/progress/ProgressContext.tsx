import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { clearAll, loadJSON, saveJSON } from '../../engine/persistence/storage';
import { addObservation, type ObservationResult, type SkillObservation } from '../../engine/assessment/skillStatus';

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

export interface Progress {
  version: 1;
  skills: Record<string, SkillObservation>;
  lessons: Record<string, LessonProgress>;
  assessment: AssessmentRecord | null;
  recent: RecentItem[];
}

export const EMPTY_PROGRESS: Progress = { version: 1, skills: {}, lessons: {}, assessment: null, recent: [] };

export const EMPTY_LESSON: LessonProgress = { stepIndex: 0, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 0 };

interface ProgressContextValue {
  progress: Progress;
  recordSkills: (skillIds: string[], result: ObservationResult) => void;
  updateLesson: (lessonId: string, fn: (p: LessonProgress) => LessonProgress) => void;
  resetLesson: (lessonId: string) => void;
  setAssessment: (a: AssessmentRecord | null) => void;
  addRecent: (item: Omit<RecentItem, 'at'>) => void;
  clearProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function loadProgress(): Progress {
  const p = loadJSON<Progress>('progress', EMPTY_PROGRESS);
  if (!p || p.version !== 1) return EMPTY_PROGRESS;
  return { ...EMPTY_PROGRESS, ...p };
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(loadProgress);

  useEffect(() => {
    saveJSON('progress', progress);
  }, [progress]);

  const recordSkills = useCallback((skillIds: string[], result: ObservationResult) => {
    setProgress((p) => {
      const skills = { ...p.skills };
      for (const id of skillIds) skills[id] = addObservation(skills[id], result);
      return { ...p, skills };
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

  const clearProgress = useCallback(() => {
    clearAll(false);
    setProgress(EMPTY_PROGRESS);
  }, []);

  const value = useMemo(
    () => ({ progress, recordSkills, updateLesson, resetLesson, setAssessment, addRecent, clearProgress }),
    [progress, recordSkills, updateLesson, resetLesson, setAssessment, addRecent, clearProgress],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
