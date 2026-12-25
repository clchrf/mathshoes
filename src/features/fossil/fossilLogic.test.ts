import { describe, expect, it } from 'vitest';
import { digOrder, partCount } from './fossilArt';
import { BOX, DINOS, boneLayout, boneOptions, describeBones, digHint, dinoFor, museumLit, newBoneCount, patchOf } from './fossilLogic';

function seq(seed: number) {
  let x = seed;
  return () => ((x = (x * 9301 + 49297) % 233280) / 233280);
}

describe('fossil dig', () => {
  it('bone counts fit the boxes', () => {
    const r = seq(4);
    for (let i = 0; i < 300; i++) {
      const a = newBoneCount('one', r);
      const b = newBoneCount('two', r);
      expect(a).toBeGreaterThanOrEqual(5);
      expect(a).toBeLessThanOrEqual(BOX);
      expect(b).toBeGreaterThanOrEqual(11);
      expect(b).toBeLessThanOrEqual(BOX * 2);
    }
  });

  it('dinosaurs take turns and the museum fills up then starts over', () => {
    expect([0, 1, 2, 3, 4].map(dinoFor)).toEqual([0, 1, 2, 3, 0]);
    expect([0, 1, 4, 5].map(museumLit)).toEqual([0, 1, 4, 1]);
    expect(DINOS).toHaveLength(4);
  });

  it('lays bones out the same way for the same seed, without overlap', () => {
    const a = boneLayout(42, 20);
    expect(boneLayout(42, 20)).toEqual(a);
    expect(a).toHaveLength(20);
    for (const p of a) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(100);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(100);
    }
    for (let i = 0; i < a.length; i++)
      for (let j = i + 1; j < a.length; j++) expect(Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y)).toBeGreaterThan(5);
  });

  it('keeps every bone inside the oval dig site', () => {
    for (let seed = 1; seed < 40; seed++)
      for (const p of boneLayout(seed, 20)) expect(Math.hypot((p.x - 50) / 40, (p.y - 50) / 36)).toBeLessThanOrEqual(1.0001);
  });

  it('digs up the bones of each fossil, never the same part twice', () => {
    for (let d = 0; d < DINOS.length; d++) {
      const order = digOrder(d);
      expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: partCount(d) }, (_, i) => i));
      // a full first box shows ten different bones of that dinosaur
      expect(partCount(d)).toBeGreaterThanOrEqual(9);
    }
  });

  it('maps positions to three dirt patches', () => {
    expect([2, 40, 70, 99].map(patchOf)).toEqual([0, 1, 2, 2]);
  });

  it('options include the answer, are distinct and go small to large', () => {
    for (let n = 5; n <= 10; n++) expect(boneOptions(n, 'one')).toEqual([n - 1, n, n + 1]);
    expect(boneOptions(18, 'two')).toEqual([9, 18, 19]);
    for (let n = 11; n <= 20; n++) {
      const o = boneOptions(n, 'two');
      expect(o).toContain(n);
      expect(new Set(o).size).toBe(o.length);
      expect(o).toEqual([...o].sort((x, y) => x - y));
    }
  });

  it('explains with the box structure', () => {
    expect(describeBones(18)).toBe('滿滿一箱是 10 根，再加 8 根，一共 18 根。10＋8＝18。');
    expect(describeBones(7)).toBe('一箱有 10 格，有 3 個空格，所以是 7 根。');
    expect(describeBones(10)).toContain('剛好裝滿一箱');
    // hints describe the structure, never a total
    expect(digHint('two')).not.toMatch(/1[1-9]|20/);
  });
});
