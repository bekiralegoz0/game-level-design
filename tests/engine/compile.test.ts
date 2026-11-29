import { describe, expect, it } from 'vitest';
import { blockCells, createGame } from '../../src/core/board';
import { exitOptions } from '../../src/core/moves';
import { compileLevel, SIDES, type CompiledLevel } from '../../src/engine';
import { board, exit, shutter } from '../helpers';

const idx = (cl: CompiledLevel, x: number, y: number): number => y * cl.width + x;
const RIGHT = SIDES.indexOf('right');
const LEFT = SIDES.indexOf('left');
const BOTTOM = SIDES.indexOf('bottom');

describe('compileLevel', () => {
  it('yerleşimler core blockCells ile aynı hücreleri verir; sığmayan ve duvara basan konum null', () => {
    const level = board(['AA..', 'A...', '..#.'], { A: 'red' });
    const cl = compileLevel(level);
    const b = createGame(level).blocks[0]!;
    const cls = cl.classes[cl.classOf[0]!]!;
    const p = cl.startPos[0]!;
    expect(p).toBe(idx(cl, b.x, b.y));
    expect([...cls.shape.placements[p]!].sort()).toEqual(blockCells(b).map((c) => idx(cl, c.x, c.y)).sort());
    expect(cls.shape.placements[idx(cl, 3, 0)]).toBeNull();
    expect(cls.shape.placements[idx(cl, 2, 1)]).toBeNull();
    expect(cls.shape.placements[idx(cl, 1, 1)]).not.toBeNull();
  });

  it('exitMask: 1 genişlik blok 2 uzunluk çıkışın iki konumunda da çıkar; L izdüşümü 1 uzunluk çıkışa sığmaz', () => {
    const level = board(['A..', '...', 'BB.', 'B..'], { A: 'red', B: 'blue' }, {
      exits: [exit('e1', 'red', 'right', 2, 0, 2), exit('e2', 'blue', 'left', 0, 2, 1)],
    });
    const cl = compileLevel(level);
    const A = cl.classes[cl.classOf[0]!]!;
    expect(A.exitMask[idx(cl, 2, 0) * 4 + RIGHT]).toBe(1);
    expect(A.exitMask[idx(cl, 2, 1) * 4 + RIGHT]).toBe(1);
    expect(A.exitMask[idx(cl, 2, 2) * 4 + RIGHT]).toBe(0);
    expect(A.exitMask[idx(cl, 1, 0) * 4 + RIGHT]).toBe(0);
    const B = cl.classes[cl.classOf[1]!]!;
    expect(B.exitMask[idx(cl, 0, 2) * 4 + LEFT]).toBe(0);
  });

  it('itiş: ön kenar dışındaki hücre duvara itiliyorsa çıkış olanaksız; core da seçenek vermez', () => {
    const level = board(['AAA', 'A#.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0, 2)] });
    const cl = compileLevel(level);
    const A = cl.classes[0]!;
    expect(A.exitMask[0 * 4 + RIGHT]).toBe(1);
    expect(A.push[0 * 4 + RIGHT]).toBeNull();
    expect(exitOptions(createGame(level), 'A')).toEqual([]);
  });

  it('iç duvar çıkışı: ön kenar çıkış kenarındayken maske dolu, öbür taraftaki konumda boş', () => {
    const level = board(['A.', '#.', 'B.'], { A: 'red', B: 'red' }, { exits: [exit('e', 'red', 'bottom', 0, 0)] });
    const cl = compileLevel(level);
    const A = cl.classes[cl.classOf[0]!]!;
    expect(A.exitMask[idx(cl, 0, 0) * 4 + BOTTOM]).toBe(1);
    expect(A.exitMask[idx(cl, 0, 2) * 4 + BOTTOM]).toBe(0);
    expect(A.push[idx(cl, 0, 0) * 4 + BOTTOM]).toEqual(new Int16Array(0));
  });

  it('Ice Door sayısı derlenir; coveredAt Shutter sayacına göre değişir', () => {
    const level = board(['A..', 'B..'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'right', 2, 0, 1, 1), exit('eb', 'blue', 'right', 2, 1)],
      shutters: [shutter('s', 1, 1, 1, 1, 1)],
    });
    const cl = compileLevel(level);
    expect(cl.exits[0]!.ice).toBe(1);
    expect(cl.exits[1]!.ice).toBe(0);
    expect(cl.exits[0]!.flip).toBe(false);
    expect(cl.coveredAt[0]![idx(cl, 1, 1)]).toBe(1);
    expect(cl.coveredAt[1]![idx(cl, 1, 1)]).toBe(0);
    expect(cl.coveredAt[0]![idx(cl, 0, 1)]).toBe(0);
  });

  it('Flip Door derlenir ve hasLocking olur', () => {
    const level = board(['A..'], { A: 'red' }, { exits: [exit('ea', 'red', 'right', 2, 0, 1, { flip: true })] });
    const cl = compileLevel(level);
    expect(cl.exits[0]!.flip).toBe(true);
    expect(cl.exits[0]!.ice).toBe(0);
    expect(cl.hasLocking).toBe(true);
  });

  it('sayaçlı ghost ayrı sınıf; ghostCounter ve hasLocking derlenir', () => {
    const level = board(['G.H', 'A..'], { G: 'red', H: 'red', A: 'blue' }, { ghosts: ['G', 'H'], ghostCounters: { H: 2 } });
    const cl = compileLevel(level);
    expect(cl.classOf[0]).not.toBe(cl.classOf[1]);
    expect(Array.from(cl.ghostCounter)).toEqual([0, 2, 0]);
    expect(cl.hasLocking).toBe(true);
    expect(compileLevel(board(['G.'], { G: 'red' }, { ghosts: ['G'] })).hasLocking).toBe(false);
  });

  it('aynı şekil, renk ve ghost bayrağı aynı sınıfa düşer', () => {
    const level = board(['A.B', 'C.D'], { A: 'red', B: 'red', C: 'red', D: 'blue' }, { ghosts: ['C'] });
    const cl = compileLevel(level);
    expect(cl.classOf[0]).toBe(cl.classOf[1]);
    expect(cl.classOf[2]).not.toBe(cl.classOf[0]);
    expect(cl.classOf[3]).not.toBe(cl.classOf[0]);
    expect(cl.classes).toHaveLength(3);
    expect(cl.ghostCount).toBe(1);
  });

  it('geçersiz level derlenmez', () => {
    expect(() => compileLevel(board(['AB'], { A: 'red', B: 'blue' }, { exits: [exit('e', 'red', 'right', 0, 0)] }))).toThrow(/kenarda/);
  });
});
