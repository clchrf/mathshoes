import type { Lesson } from '../types';

// Each lesson lives in its own file: src/curriculum/lessons/<id>.lesson.ts
// exporting `default` a Lesson object. Files are collected automatically.
const modules = import.meta.glob<{ default: Lesson }>('./*.lesson.ts', { eager: true });

export const LESSONS: Lesson[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.order - b.order);

export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
