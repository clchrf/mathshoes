// The end of a short piece (一小段) in a town place or an older playground
// game: the same end as lessons (ChunkEnd) — what was found, 休息一下｜動一動｜
// 換一個, and 再一小段 at the bottom right. 換一個 goes back to the activity's
// place (or to 今天的冒險); 休息一下 goes home, like the end of a v2 game.
// The activity renders this in place of its stage (usePieces).
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChunkEnd } from '../learning/ChunkParts';
import type { Pieces } from './usePieces';
import { exitFor, useFromToday } from './worldNav';
import './world.css';

export function PieceEnd({ piece, finding }: { piece: Pieces; finding: string }) {
  const navigate = useNavigate();
  const exit = exitFor(piece.activity, useFromToday());
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = headingRef.current;
    heading?.focus({ preventScroll: true });
    // The place's purpose sits above: on a phone the finding and the choices
    // would start below the fold, so bring the whole card up when it is cut off
    // (above the fixed 再一小段 bar).
    // (after a frame: opening the page scrolls to the top first)
    const card = heading?.closest<HTMLElement>('.chunk-end');
    if (!card) return;
    const frame = requestAnimationFrame(() => {
      const bar = document.querySelector('.lesson__nav')?.getBoundingClientRect().height ?? 0;
      const box = card.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight - bar) card.scrollIntoView?.({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <ChunkEnd headingRef={headingRef} finding={finding} onMore={piece.more} onRest={() => navigate('/')} switchTo={exit.to} />;
}
