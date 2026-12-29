// 大人指定練習: a grown-up may choose a few activities that come first in
// 今天的冒險 (e.g. what school is teaching this week). Pure helpers, no React,
// no storage (features/world/assignedStore.ts keeps the choice on this device).
//
// The child is never forced: the picks are only the first stops of the day's
// route; every place stays open, and the route calls these stops 練一練
// without saying who chose them (PEDAGOGY.md §8.5).
import type { Activity } from './activities';

/** A grown-up can choose at most this many. */
export const MAX_ASSIGNED = 2;

/** Only reviewed activities can be chosen: 試用中 ones are not suggested anywhere yet (CLAUDE.md §7). */
export function canAssign(a: Pick<Activity, 'trial'>): boolean {
  return !a.trial;
}

/** How many saved ids are kept before checking them (a list saved before the limit was two, or holding ids that are 試用中 now). */
const SAVED_KEEP = 8;

/**
 * A saved list read defensively: strings only, no repeats, order kept, at
 * most SAVED_KEEP. Which of them count (and the limit of MAX_ASSIGNED) is
 * decided by pickAssigned, so an id that is 試用中 now does not push out a
 * good one after it.
 */
export function normalizeAssigned(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string' || !id || id.length > 64 || out.includes(id)) continue;
    out.push(id);
    if (out.length === SAVED_KEEP) break;
  }
  return out;
}

/**
 * The picks that count, in the grown-up's order: each must be one of
 * `activities` (so an id removed from the catalogue, or a game that is not
 * available, is silently left out) and not 試用中; no repeats; at most
 * MAX_ASSIGNED.
 */
export function pickAssigned<T extends Pick<Activity, 'id' | 'trial'>>(ids: readonly unknown[] | undefined, activities: readonly T[]): T[] {
  const byId = new Map(activities.map((a) => [a.id, a]));
  const out: T[] = [];
  for (const id of ids ?? []) {
    if (typeof id !== 'string') continue;
    const a = byId.get(id);
    if (!a || !canAssign(a) || out.includes(a)) continue;
    out.push(a);
    if (out.length === MAX_ASSIGNED) break;
  }
  return out;
}

/** Two lists of ids hold the same picks in the same order. */
export function sameAssigned(a: readonly string[] | undefined, b: readonly string[] | undefined): boolean {
  const x = a ?? [];
  const y = b ?? [];
  return x.length === y.length && x.every((id, i) => id === y[i]);
}

/**
 * The plain purpose line a grown-up reads in the picker: the activity's
 * purpose up to its first sentence, without the curriculum codes in
 * brackets (the long purposes of the newer games go on with details).
 */
export function purposeLine(purpose: string): string {
  const plain = purpose.replace(/（108 課綱[^）]*）/g, '').trim();
  const first = plain.split(/[；。]/)[0].trim();
  return first ? `${first}。` : plain;
}
