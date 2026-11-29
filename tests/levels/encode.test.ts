import { describe, expect, it } from 'vitest';
import { encodeLevel, toSheetPayload } from '../../src/levels/encode';
import { parseLevels, parseSheet } from '../../src/levels/parse';
import { layoutFingerprint } from '../../src/levels/pull';
import type { LevelRecord } from '../../src/levels/schema';
import { board, exit, shutter } from '../helpers';

function rec(over: Partial<LevelRecord>): LevelRecord {
  return { ...over, levelId: 'L09', order: 9, variant: 'a', version: 1, status: 'draft' } as LevelRecord;
}

describe('kodlayıcı: level → Sheet hücre kodları', () => {
  it('çerçeve çıkışları, duvar, blok ve ghost kodları', () => {
    const lv = rec(board(['A.G', '#..'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'left', 0, 0), exit('g', 'blue', 'bottom', 2, 1, 1, 2)] }));
    const grid = encodeLevel(lv);
    expect(grid).toEqual([
      ['', '', '', '', ''],
      ['r', 'r1', '', 'b1*', ''],
      ['', '#', '', '', ''],
      ['', '', '', 'b2', ''],
    ]);
  });

  it('sayaçlı ghost g1*3 olarak yazılır ve geri okunur', () => {
    const lv = rec(board(['A.G', '#..'], { A: 'red', G: 'green' }, { ghosts: ['G'], ghostCounters: { G: 3 }, exits: [exit('e', 'red', 'left', 0, 0), exit('g', 'green', 'bottom', 2, 1, 1, 2)] }));
    const grid = encodeLevel(lv);
    expect(grid[1]![3]).toBe('g1*3');
    const back = parseSheet('L09', grid, 3, 2);
    expect(back.errors).toEqual([]);
    expect(back.blocks.find((b) => b.id === 'g1')!.ghostCounter).toBe(3);
  });

  it('iç duvar çıkışı yön okuyla yazılır, Shutter ikinci kelime olur', () => {
    const lv = rec(board(['A#.', 'B..'], { A: 'red', B: 'blue' }, {
      exits: [exit('e', 'red', 'right', 0, 0), exit('f', 'blue', 'left', 0, 1)],
      shutters: [shutter('S1', 2, 0, 1, 2, 1)],
    }));
    const grid = encodeLevel(lv);
    expect(grid[1]).toEqual(['', 'r1', '#r>', 'S1', '']);
    expect(grid[2]).toEqual(['b', 'b1', '', 'S1', '']);
  });

  it('gidiş dönüş: çözümleyici aynı yerleşimi üretir', () => {
    const lv = rec(board(['AAB.', 'C#B.', 'C.DD'], { A: 'red', B: 'blue', C: 'green', D: 'yellow' }, {
      exits: [exit('e1', 'red', 'top', 0, 0, 2), exit('e2', 'blue', 'right', 3, 0, 1, 2), exit('e3', 'green', 'left', 0, 1, 2), exit('e4', 'yellow', 'bottom', 2, 2, 2, 3), exit('e5', 'red', 'right', 0, 1)],
      shutters: [shutter('S3', 2, 2, 2, 1, 3)],
    }));
    const grid = encodeLevel(lv);
    const parsed = parseSheet('L09', grid, lv.width, lv.height);
    expect(parsed.errors).toEqual([]);
    const back: LevelRecord = { ...lv, walls: parsed.walls, blocks: parsed.blocks, exits: parsed.exits, shutters: parsed.shutters };
    // Kimlikler değişir, yerleşim parmak izi aynı kalır (kimlik parmak izinde yok sayılır).
    const strip = (l: LevelRecord) => layoutFingerprint({ ...l, blocks: l.blocks.map((b) => ({ ...b, id: 'x' })) });
    expect(strip(back)).toBe(strip(lv));
  });

  it('toSheetPayload index satırı ve sekmeleri üretir, parseLevels geri okur', () => {
    const lv = rec({ ...board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0)] }), brief: { section: 'warmup', targetMedianAttempts: 1, intent: 'test' } });
    const payload = toSheetPayload([lv]);
    expect(payload.index[0]).toMatchObject({ levelId: 'L09', order: '9', variant: 'a', version: '1', status: 'draft', sheet: 'L09', width: '2', height: '1', section: 'warmup', targetMedianAttempts: '1', intent: 'test' });
    const r = parseLevels(payload.index, payload.sheets);
    expect(r.errors).toEqual([]);
    expect(r.levels[0]!.blocks).toHaveLength(1);
  });
});

describe('Flip Door kodlama', () => {
  it("çerçevede 'r~', iç duvarda '#b~>' yazılır ve gidiş dönüş korunur", () => {
    const lv = rec(board(['A#.', 'B..'], { A: 'red', B: 'blue' }, {
      exits: [exit('e', 'red', 'right', 0, 0, 1, { flip: true }), exit('f', 'blue', 'left', 0, 1, 1, { flip: true })],
    }));
    const grid = encodeLevel(lv);
    expect(grid[1]![2]).toBe('#r~>');
    expect(grid[2]![0]).toBe('b~');
    const back = parseSheet(lv.levelId, grid, lv.width, lv.height);
    expect(back.errors).toEqual([]);
    expect(back.exits.filter((e) => e.flip)).toHaveLength(2);
  });
});

