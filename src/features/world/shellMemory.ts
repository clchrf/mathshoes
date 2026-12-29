// The game shell's own screen, kept through a reload (sessionStorage): the
// end of a piece while it is showing, and the host's last line. The game's
// task, answers and hints are already saved in the progress (setGameState);
// without this a reload brought back the task but the host said its
// invitation again, and a reload on the end card skipped the end.
// Leaving the game forgets it: the next visit starts with the invitation.
import { useEffect } from 'react';
import { CHARACTER_MOODS, type CharacterMood } from '../../components/characters/types';
import { loadSession, removeSession, saveSession } from '../../engine/persistence/storage';

export interface ShellLine {
  text: string;
  mood: CharacterMood;
}
export interface ShellSnapshot {
  /** the finding on the end card ('' = an end without a finding), or null: no end showing */
  end: string | null;
  /** what the host last said, or null: still the invitation */
  line: ShellLine | null;
}

/** This child's sessionStorage key (storage.ts adds the prefix). */
export const shellKey = (gameId: string) => `shell:${gameId}`;

const MOODS = new Set<string>(CHARACTER_MOODS);

export function readShell(gameId: string): ShellSnapshot {
  const none: ShellSnapshot = { end: null, line: null };
  try {
    const raw = JSON.parse(loadSession(shellKey(gameId)) ?? 'null') as Partial<ShellSnapshot> | null;
    if (!raw || typeof raw !== 'object') return none;
    const end = typeof raw.end === 'string' ? raw.end : null;
    const l = raw.line;
    const line = l && typeof l === 'object' && typeof l.text === 'string' && l.text && MOODS.has(String(l.mood)) ? { text: l.text, mood: l.mood as CharacterMood } : null;
    return { end, line };
  } catch {
    return none;
  }
}

function writeShell(gameId: string, snap: ShellSnapshot | null) {
  // no sessionStorage: a reload starts the piece's screen afresh, as before (storage.ts ignores the failure)
  if (!snap || (snap.end === null && snap.line === null)) removeSession(shellKey(gameId));
  else saveSession(shellKey(gameId), JSON.stringify(snap));
}

/** Keep the shell's screen (`end`, `line`) for a reload of this game's page. */
export function useKeepShell(gameId: string, end: string | null, line: ShellLine | null) {
  const text = line?.text ?? null;
  const mood = line?.mood ?? null;
  useEffect(() => {
    writeShell(gameId, { end, line: text !== null && mood !== null ? { text, mood } : null });
  }, [gameId, end, text, mood]);
  // leaving the game ends the visit (a reload does not run this)
  useEffect(() => () => writeShell(gameId, null), [gameId]);
}
