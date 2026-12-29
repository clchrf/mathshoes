// 我做完了 records an activity as done for today only when the child did
// something in it during this visit: chose or confirmed an answer, laid or
// moved something, or pressed one of the activity's own math controls. Not
// work: the page's own bar (返回, 重新開始, 這裡在學什麼？), mode and skip rows
// (data-scan-group="tools"), buttons that move along or away (提示, 下一個,
// 換一位客人… — data-settle), listen buttons (data-no-work), switches, and
// anything that cannot be pressed. Never a judgement: it only decides whether
// there is something to record yet.
import { useEffect, useState } from 'react';
import { loadSession, removeSession, saveSession } from '../../engine/persistence/storage';

const PRESSABLE = 'button, input, label, select, [role="button"], [role="radio"]';
const NOT_WORK = '.activity-head, [data-scan-group="tools"], [data-no-work], .switch, [role="switch"], .site-header, .site-footer';

/** Whether a press on `target` (a click's target) is the child doing the activity. */
export function isWorkPress(target: EventTarget | null): boolean {
  const t = target as Element | null;
  const el = t?.closest?.(PRESSABLE);
  if (!el || !el.closest('main')) return false;
  if (el.closest(NOT_WORK)) return false;
  if (el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true') return false;
  const role = el.closest('[data-settle]')?.getAttribute('data-settle');
  return role !== 'advance' && role !== 'leave';
}

/** This child's sessionStorage key (storage.ts adds the prefix): kept through a reload of the page, gone when the child leaves it. */
export const visitWorkKey = (activityId: string) => `visit-work:${activityId}`;

function readWorked(activityId: string): boolean {
  return loadSession(visitWorkKey(activityId)) === '1';
}
function writeWorked(activityId: string, on: boolean) {
  // no sessionStorage: this visit is remembered in memory only (storage.ts ignores the failure)
  if (on) saveSession(visitWorkKey(activityId), '1');
  else removeSession(visitWorkKey(activityId));
}

/**
 * Whether the child has done something in this activity during this visit
 * (since the page opened; a reload keeps it, leaving the page forgets it).
 */
export function useVisitWork(activityId: string | undefined): boolean {
  const [worked, setWorked] = useState(() => (activityId ? readWorked(activityId) : false));
  useEffect(() => {
    if (!activityId || worked) return;
    // capture: the press counts even when the control it was on is gone right after
    const onClick = (e: MouseEvent) => {
      if (isWorkPress(e.target)) setWorked(true);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [activityId, worked]);
  useEffect(() => {
    if (activityId && worked) writeWorked(activityId, true);
  }, [activityId, worked]);
  // leaving the page ends the visit (a reload does not run this)
  useEffect(() => () => {
    if (activityId) writeWorked(activityId, false);
  }, [activityId]);
  return worked;
}
