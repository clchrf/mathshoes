import { useState } from 'react';

/**
 * For a row of things that buttons add and take (coins paid, candies dealt,
 * boxes packed): the index from which a thing is new. Things already there
 * when the row first shows (a reload, coming back) are not new, so only what
 * a press puts there gets `.m-arrive`, once (it plays on mount; a class that
 * stays never replays). Taking things away moves the mark back down.
 */
export function useArrivalFrom(count: number): number {
  const [from, setFrom] = useState(count);
  // adjusting state while rendering (React's pattern for state that follows a prop)
  if (count < from) setFrom(count);
  return Math.min(from, count);
}

/** The class for the i-th thing in a row whose new things start at `from`. */
export const arriveClass = (i: number, from: number) => (i >= from ? 'm-arrive' : undefined);
