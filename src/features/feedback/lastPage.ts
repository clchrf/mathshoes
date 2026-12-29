// 意見回饋 says which page the grown-up came from, so a report can be acted
// on. The site remembers the last page OUTSIDE the grown-ups' pages, for this
// browser tab only (sessionStorage, plus memory when that is blocked), and
// only its path: never a query string or a #fragment (they could hold
// something personal), and only paths made of the site's own kind of names
// (letters, digits, - and _), so nothing typed by a person is kept.
// Nothing else is remembered: no list of pages, no times.

const KEY = 'mathshoes:v1:feedback-from';
const MAX_SEGMENTS = 4;
const SEGMENT = /^[A-Za-z0-9_-]{1,64}$/;

/** Pages that are not where a child was: the grown-ups' corner and 關於數鞋. */
const NOT_A_CHILD_PAGE = /^\/(grownups|about)(\/|$)/;

let memory: string | null = null;

/** A site path without its query or fragment, or null when it does not look like one of the site's own. */
export function cleanPath(raw: string): string | null {
  const path = raw.split(/[?#]/)[0];
  if (!path.startsWith('/')) return null;
  const parts = path.split('/').filter(Boolean);
  if (parts.length > MAX_SEGMENTS || !parts.every((p) => SEGMENT.test(p))) return null;
  return `/${parts.join('/')}`;
}

/** Called on every page change (Layout): keep the page unless it is a grown-ups' page. */
export function rememberPageForFeedback(pathname: string): void {
  if (NOT_A_CHILD_PAGE.test(pathname)) return;
  const path = cleanPath(pathname);
  memory = path;
  try {
    if (path) globalThis.sessionStorage?.setItem(KEY, path);
    else globalThis.sessionStorage?.removeItem(KEY);
  } catch {
    // storage blocked: memory is enough for this visit
  }
}

/** The last page a child was on in this tab, or null when there is none. */
export function lastPageForFeedback(): string | null {
  let stored: string | null = null;
  try {
    stored = globalThis.sessionStorage?.getItem(KEY) ?? null;
  } catch {
    stored = null;
  }
  const raw = memory ?? stored;
  return raw ? cleanPath(raw) : null;
}

/** For tests: forget the remembered page. */
export function forgetPageForFeedback(): void {
  memory = null;
  try {
    globalThis.sessionStorage?.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
