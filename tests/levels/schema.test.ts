import { describe, expect, it } from 'vitest';
import { validateLevel } from '../../src/levels/schema';
import { board, exit } from '../helpers';

function ok() {
  return board(['A.', 'B.'], { A: 'red', B: 'blue' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1)],
  });
}

describe('level şeması', () => {
  it('geçerli level hatasız geçer', () => {
    const r = validateLevel(ok());
    expect(r.errors).toEqual([]);
    expect(r.level).toBeDefined();
  });

  it('eksik alan ve yanlış tip hata verir', () => {
    const r = validateLevel({ levelId: 'x' });
    expect(r.errors.join('\n')).toMatch(/width/);
    expect(r.level).toBeUndefined();
  });

  it('bilinmeyen renk hata verir', () => {
    const lv = ok();
    (lv.blocks[0] as { color: string }).color = 'pink';
    expect(validateLevel(lv).errors.join('\n')).toMatch(/A.*pink/);
  });

  it('hücreleri bitişik olmayan blok hata verir', () => {
    const lv = board(['A.A'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0)] });
    expect(validateLevel(lv).errors.join('\n')).toMatch(/A.*bitişik/);
  });

  it('büyük ve düzensiz şekiller geçer: 2x3, 5 hücreli L, 1x4', () => {
    const lv = board(['AAAA.', 'BBB..', 'BBBC.', 'C..C.', 'CCCC.'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('e1', 'red', 'top', 0, 0, 4), exit('e2', 'blue', 'left', 0, 1, 2), exit('e3', 'green', 'bottom', 0, 4, 4)],
    });
    lv.blocks.find((b) => b.id === 'C')!.cells = [{ x: 3, y: 2 }, { x: 3, y: 3 }, { x: 3, y: 4 }, { x: 2, y: 4 }, { x: 1, y: 4 }, { x: 0, y: 4 }, { x: 0, y: 3 }];
    expect(validateLevel(lv).errors).toEqual([]);
  });

  it('izin verilen şekiller geçer: 1x1, 1x2, 2x1, 1x3, 3x1, 2x2, L', () => {
    const lv = board(['A.BB.CCC', 'D.EE.FF.', 'D.EE.F..', 'D.......'], {
      A: 'red', B: 'blue', C: 'green', D: 'yellow', E: 'purple', F: 'red',
    }, {
      exits: [exit('e1', 'red', 'left', 0, 0), exit('e2', 'blue', 'top', 2, 0, 2), exit('e3', 'green', 'top', 5, 0, 3),
        exit('e4', 'yellow', 'left', 0, 1, 3), exit('e5', 'purple', 'bottom', 2, 3, 2)],
    });
    expect(validateLevel(lv).errors).toEqual([]);
  });

  it('rengine uygun çıkışı olmayan blok hata verir', () => {
    const lv = board(['A.'], { A: 'red' }, { exits: [exit('e', 'blue', 'left', 0, 0)] });
    expect(validateLevel(lv).errors.join('\n')).toMatch(/A.*red.*çıkış/);
  });

  it('motor hataları hücre bilgisiyle aktarılır', () => {
    const lv = ok();
    lv.blocks[1]!.cells = [{ x: 0, y: 0 }];
    expect(validateLevel(lv).errors.join('\n')).toMatch(/\(0,0\)/);
  });

  it('prototip boyutu dışındaki tahta uyarı verir, hata değil', () => {
    const r = validateLevel(ok());
    expect(r.warnings.join('\n')).toMatch(/genişlik|yükseklik/);
    expect(r.errors).toEqual([]);
  });

  it('ghostCounter: ghost olmayan blokta ya da 0 ise hata; blok sayısından büyükse uyarı', () => {
    const base = board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'left', 0, 0), exit('eg', 'blue', 'right', 1, 0)] });
    const rec = (blocks: typeof base.blocks) => ({ ...base, blocks, levelId: 'L08', variant: 'a', version: 1, status: 'draft' as const });
    expect(validateLevel(rec(base.blocks.map((b) => (b.id === 'A' ? { ...b, ghostCounter: 1 } : b)))).errors.some((e) => e.includes('ghostCounter'))).toBe(true);
    expect(validateLevel(rec(base.blocks.map((b) => (b.id === 'G' ? { ...b, ghostCounter: 0 } : b)))).errors.some((e) => e.includes('ghostCounter'))).toBe(true);
    const big = validateLevel(rec(base.blocks.map((b) => (b.id === 'G' ? { ...b, ghostCounter: 5 } : b))));
    expect(big.errors).toEqual([]);
    expect(big.warnings.some((w) => w.includes('katılaşmaz'))).toBe(true);
  });
});

describe('Flip Door şeması', () => {
  it('flip yalnız true; Ice Door sayısıyla birlikte hata', () => {
    const good = { ...ok(), exits: [exit('ea', 'red', 'left', 0, 0, 1, { flip: true }), exit('eb', 'blue', 'left', 0, 1)] };
    expect(validateLevel(good).errors).toEqual([]);
    const both = { ...ok(), exits: [exit('ea', 'red', 'left', 0, 0, 1, { flip: true, iceCount: 1 }), exit('eb', 'blue', 'left', 0, 1)] };
    expect(validateLevel(both).errors.some((e) => e.includes('hem Flip Door'))).toBe(true);
    const bad = { ...ok(), exits: [{ ...exit('ea', 'red', 'left', 0, 0), flip: false }, exit('eb', 'blue', 'left', 0, 1)] };
    expect(validateLevel(bad).errors.some((e) => e.includes('flip'))).toBe(true);
  });
});

