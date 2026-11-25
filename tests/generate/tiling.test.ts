import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../src/sim/rng';
import { SHAPES, tileFloor } from '../../src/generate/tiling';

const full = (w: number, h: number): boolean[][] => Array.from({ length: h }, () => Array.from({ length: w }, () => true));

describe('tileFloor', () => {
  it('her zemin hücresini tam bir kez kaplar', () => {
    const floor = full(6, 8);
    const pieces = tileFloor(mulberry32(3), floor, { singleMax: 0.25 })!;
    const seen = new Set(pieces.flat().map((c) => `${c.x},${c.y}`));
    expect(seen.size).toBe(48);
    expect(pieces.flat().length).toBe(48);
  });
  it('duvarlı zemini atlar ve 1x1 payını sınırlar', () => {
    const floor = full(5, 6);
    floor[2]![2] = false;
    floor[3]![2] = false;
    const pieces = tileFloor(mulberry32(5), floor, { singleMax: 0.3 })!;
    expect(pieces.flat().length).toBe(28);
    expect(pieces.filter((p) => p.length === 1).length / pieces.length).toBeLessThanOrEqual(0.3);
  });
  it('aynı tohum aynı döşeme', () => {
    expect(tileFloor(mulberry32(9), full(6, 7), { singleMax: 0.25 })).toEqual(tileFloor(mulberry32(9), full(6, 7), { singleMax: 0.25 }));
  });
  it('palet 10 şekil, her şekil paletten', () => {
    expect(SHAPES.length).toBe(10);
    const pieces = tileFloor(mulberry32(1), full(6, 9), { singleMax: 0.25 })!;
    const palette = SHAPES.map((s) => s.map((c) => `${c.x},${c.y}`).sort().join(' '));
    for (const p of pieces) {
      const mx = Math.min(...p.map((c) => c.x));
      const my = Math.min(...p.map((c) => c.y));
      const norm = p.map((c) => `${c.x - mx},${c.y - my}`).sort().join(' ');
      expect(palette).toContain(norm);
    }
  });
});
