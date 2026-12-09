import { describe, expect, it } from 'vitest';
import { chunkFinding, chunkOf, endsChunk, pieceStarts } from './chunks';

describe('short pieces', () => {
  it('splits steps into pieces of three; a lone last step joins the piece before', () => {
    expect(pieceStarts(9)).toEqual([0, 3, 6]);
    expect(pieceStarts(10)).toEqual([0, 3, 6]);
    expect(pieceStarts(11)).toEqual([0, 3, 6, 9]);
    expect(pieceStarts(3)).toEqual([0]);
    expect(pieceStarts(10, [2, 5, 7])).toEqual([0, 2, 5, 7]);
    expect(pieceStarts(10, [12, -1, 5])).toEqual([0, 5]);
  });

  it('finds the piece of a step', () => {
    expect(chunkOf(0, 10)).toEqual({ chunk: 0, chunks: 3, start: 0, length: 3, within: 0 });
    expect(chunkOf(9, 10)).toEqual({ chunk: 2, chunks: 3, start: 6, length: 4, within: 3 });
    expect(chunkOf(4, 10, [0, 2, 5, 7])).toEqual({ chunk: 1, chunks: 4, start: 2, length: 3, within: 2 });
    expect(() => chunkOf(10, 10)).toThrow();
  });

  it('ends a piece after its last step, never after the last step of the lesson', () => {
    expect([...Array(10).keys()].filter((i) => endsChunk(i, 10))).toEqual([2, 5]);
    expect([...Array(10).keys()].filter((i) => endsChunk(i, 10, [0, 2, 5, 7]))).toEqual([1, 4, 6]);
    expect([0, 1, 2].filter((i) => endsChunk(i, 3))).toEqual([]);
  });

  it('says only what was found in finished steps — never after skipping, never a question', () => {
    expect(chunkFinding([{ done: true, feedback: '對了！五和二合起來是七。' }, { done: false, feedback: '別的' }])).toBe('五和二合起來是七。');
    expect(chunkFinding([{ done: true, feedback: '檢查好了！排法變了，數量沒有變。' }])).toBe('排法變了，數量沒有變。');
    expect(chunkFinding([{ done: true, feedback: '全部找到了！左邊從 0 顆到 7 顆。' }])).toBe('左邊從 0 顆到 7 顆。');
    expect(chunkFinding([{ done: true, feedback: '個位放不下十三，怎麼辦呢？' }])).toBeNull();
    expect(chunkFinding([{ done: false, feedback: '對了！五和二。' }])).toBeNull();
    expect(chunkFinding([{ done: true, finding: '十個一換一個十。', feedback: '對了！' }])).toBe('十個一換一個十。');
    expect(chunkFinding([{ done: true, feedback: '對了！' }])).toBeNull();
  });
});
