// Pure helpers for 一小段、一小段 (short sessions): a lesson's steps are shown
// in small pieces, each with a clear start ("這一小段要做 3 件事") and a clear
// end (再一小段／換一個／休息一下). No DOM, unit tested.

export const CHUNK_SIZE = 3;

/**
 * Where each piece starts. A lesson may give its own starts (so a method is
 * never cut in the middle); otherwise pieces of 3, and a last piece of a
 * single step joins the one before (3, 3, 4 — never "1 thing" at the end).
 */
export function pieceStarts(total: number, own?: readonly number[], size = CHUNK_SIZE): number[] {
  if (!Number.isInteger(total) || total <= 0) throw new Error(`pieceStarts: bad total ${total}`);
  if (own?.length) {
    const starts = [...new Set([0, ...own.filter((n) => Number.isInteger(n) && n > 0 && n < total)])].sort((a, b) => a - b);
    return starts;
  }
  const starts: number[] = [];
  for (let s = 0; s < total; s += size) starts.push(s);
  if (starts.length > 1 && total - starts[starts.length - 1] < 2) starts.pop();
  return starts;
}

export interface ChunkInfo {
  /** 0-based piece number */
  chunk: number;
  /** how many pieces the lesson has */
  chunks: number;
  /** first step index of this piece */
  start: number;
  /** how many steps this piece has */
  length: number;
  /** 0-based position of the step inside its piece */
  within: number;
}

/** Which piece a step belongs to. */
export function chunkOf(index: number, total: number, starts: readonly number[] = pieceStarts(total)): ChunkInfo {
  if (!Number.isInteger(index) || index < 0 || index >= total) throw new Error(`chunkOf: bad index ${index} of ${total}`);
  let chunk = 0;
  for (let i = 0; i < starts.length; i++) if (starts[i] <= index) chunk = i;
  const start = starts[chunk];
  const end = chunk + 1 < starts.length ? starts[chunk + 1] : total;
  return { chunk, chunks: starts.length, start, length: end - start, within: index - start };
}

/** True when 下一步 from this step ends a piece (but not the whole lesson). */
export function endsChunk(index: number, total: number, starts: readonly number[] = pieceStarts(total)): boolean {
  const c = chunkOf(index, total, starts);
  return c.within === c.length - 1 && index < total - 1;
}

/**
 * "What did you notice?" for the end of a piece: from the steps the child
 * actually finished (skipped steps give nothing — skipping is "not enough
 * data", not a finding). An authored `finding` wins; otherwise the step's
 * feedback without a leading "…了！" (對了！、檢查好了！、全部找到了！), and
 * never a question. Returns null when there is nothing honest to say.
 */
export function chunkFinding(steps: Array<{ done: boolean; finding?: string; feedback?: string }>): string | null {
  for (let i = steps.length - 1; i >= 0; i--) {
    const st = steps[i];
    if (!st.done) continue;
    if (st.finding) return st.finding;
    const f = st.feedback
      ?.replace(/^[^。！？!?]{0,8}(了|對|棒|好)[！!]\s*/u, '')
      .trim();
    if (f && !/[？?]$/.test(f)) return f;
  }
  return null;
}
