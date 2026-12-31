// The frog's idle life (CLAUDE.md §6, owner-approved): it breathes with a
// slight sway, blinks, now and then smiles, and the full body hops and waves
// about every 9 seconds. To keep a cheap phone's main thread free for the
// child's taps:
// - only ONE frog idles at a time: the largest frog on screen (small heads,
//   under MIN_SIZE, stay still), so a page with five frogs moves one;
// - the only endless motion is the breath-and-sway on that frog's outer <svg>,
//   a transform the compositor runs without repainting the drawing;
// - blinks, smiles, hops and waves are short one-shot moments switched on by a
//   data attribute, so the drawing's parts are still between them;
// - nothing runs while the frog is off screen, behind an open dialog, in a
//   hidden tab, or when motion is off (FrogMascot only registers then).
// frog-motion.css draws the moments; this file only says when they happen.

/** Frogs smaller than this (CSS px, width) never idle: list icons, the small stones' frogs. */
export const MIN_SIZE = 40;

/**
 * One-shot moments and how long each attribute stays on (ms, matches
 * frog-motion.css). The smile is a short fade in, a hold with nothing
 * animating, and a short fade back.
 */
export const FROG_ACTS = { blink: 380, smile: 1500, hop: 900, wave: 2500 } as const;
type Act = keyof typeof FROG_ACTS;

/**
 * When each moment comes back (ms): first time, then every `every`. The full
 * body hops or waves about every 9 seconds, taking turns.
 */
const RHYTHM: Record<Act, { first: number; every: number; lively?: boolean }> = {
  blink: { first: 1800, every: 4600 },
  smile: { first: 7600, every: 11000 },
  hop: { first: 2700, every: 18000, lively: true },
  wave: { first: 11700, every: 18000, lively: true },
};

const frogs = new Set<SVGSVGElement>();
const onScreen = new Set<SVGSVGElement>();
const timers = new Map<Act, number>();
const ends = new Set<number>();
let lead: SVGSVGElement | null = null;
let io: IntersectionObserver | null = null;
let listening = false;

const attrOf = (name: Act) => `data-frog-${name}`;

function clearActs(el: Element) {
  el.removeAttribute('data-idle');
  for (const name of Object.keys(FROG_ACTS) as Act[]) el.removeAttribute(attrOf(name));
}

function stopTimers() {
  for (const t of timers.values()) window.clearTimeout(t);
  timers.clear();
  for (const t of ends) window.clearTimeout(t);
  ends.clear();
}

/** Inside an open modal dialog only the dialog's own frogs count. */
function candidates(): SVGSVGElement[] {
  if (typeof document === 'undefined' || document.hidden) return [];
  const modal = document.querySelector('dialog[open]');
  return [...onScreen].filter((f) => f.isConnected && (!modal || modal.contains(f)));
}

function pickLead() {
  let best: SVGSVGElement | null = null;
  let bestArea = 0;
  for (const f of candidates()) {
    const r = f.getBoundingClientRect();
    if (r.width < MIN_SIZE) continue;
    const area = r.width * r.height;
    if (area > bestArea) {
      best = f;
      bestArea = area;
    }
  }
  if (best === lead) return;
  if (lead) clearActs(lead);
  stopTimers();
  lead = best;
  if (!lead) return;
  lead.setAttribute('data-idle', 'on');
  for (const name of Object.keys(RHYTHM) as Act[]) plan(name, RHYTHM[name].first);
}

function plan(name: Act, wait: number) {
  timers.set(
    name,
    window.setTimeout(() => {
      // look again each time: the page may have scrolled, a dialog opened, a bigger frog arrived
      const before = lead;
      pickLead();
      const el = lead;
      // no lead now, or a new one whose rhythm pickLead has just planned afresh
      if (!el || el !== before) return;
      if (!RHYTHM[name].lively || el.getAttribute('data-lively') === 'true') {
        const attr = attrOf(name);
        el.setAttribute(attr, '');
        const end = window.setTimeout(() => {
          ends.delete(end);
          el.removeAttribute(attr);
        }, FROG_ACTS[name] + 60);
        ends.add(end);
      }
      plan(name, RHYTHM[name].every);
    }, wait),
  );
}

function listen() {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  document.addEventListener('visibilitychange', pickLead);
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const f = e.target as SVGSVGElement;
        if (e.isIntersecting) onScreen.add(f);
        else onScreen.delete(f);
      }
      pickLead();
    });
  }
}

/**
 * Let a frog take part in the idle rhythm (call only while motion is allowed).
 * Returns the matching cleanup.
 */
export function registerFrog(el: SVGSVGElement): () => void {
  listen();
  frogs.add(el);
  io?.observe(el);
  return () => {
    frogs.delete(el);
    onScreen.delete(el);
    io?.unobserve(el);
    clearActs(el);
    if (lead === el) {
      lead = null;
      stopTimers();
      pickLead();
    }
  };
}

/** For tests: the frog that idles now. */
export const idleLead = () => lead;
