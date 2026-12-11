import type { Progress } from '../progress/ProgressContext';

/** Nothing recorded yet: the first 出發 is a walk with the frog (/explore). */
export function isFirstVisit(p: Progress): boolean {
  return !p.assessment && !Object.keys(p.skills).length && !Object.keys(p.activityLog).length && !Object.keys(p.lessons).length;
}
