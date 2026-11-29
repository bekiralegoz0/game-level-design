import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import { buildCandidate } from '../../src/generate/place';
import { SHAPES } from '../../src/generate/tiling';
import { parseSpec } from '../../src/generate/spec';
import { validateLevel } from '../../src/levels/schema';
import { mulberry32 } from '../../src/sim/rng';

// 6x8 = 48 hücre, palet şekilleri en çok 4 hücre → en az 12 blok.
const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, blocks: [12, 16], colors: [3, 4], obstacles: { ghost: [1, 1], ice: [1, 1], shutter: [1, 1] } }).spec!;

describe('buildCandidate', () => {
  it('50 tohumda geçerli, aralıklarda, her renge çıkış', () => {
    let ok = 0;
    for (let s = 1; s <= 50; s++) {
      const l = buildCandidate(mulberry32(s), spec);
      if (!l) continue;
      ok++;
      expect(validateLevel(l).errors).toEqual([]);
      expect(() => createGame(l)).not.toThrow();
      expect(l.blocks.length).toBeGreaterThanOrEqual(12);
      expect(l.blocks.length).toBeLessThanOrEqual(16);
      expect(l.blocks.filter((b) => b.ghost).length).toBe(1);
      expect(l.exits.filter((e) => (e.iceCount ?? 0) > 0).length).toBe(1);
      expect(l.shutters!.length).toBe(1);
      for (const c of new Set(l.blocks.map((b) => b.color))) expect(l.exits.some((e) => e.color === c)).toBe(true);
      expect(l.timeLimitSec).toBe(l.blocks.length * 7);
    }
    expect(ok).toBeGreaterThanOrEqual(30);
  });
  it('tam dolu: zemin hücresi boş kalmaz', () => {
    let l = null;
    for (let s = 1; s <= 20 && !l; s++) l = buildCandidate(mulberry32(s), spec);
    expect(l).not.toBeNull();
    l = l!;
    expect(l.blocks.flatMap((b) => b.cells).length + l.walls.length).toBe(l.width * l.height);
  });
  it('koridor şablonu iki bölme kurar', () => {
    const s2 = parseSpec({ name: 't', section: 'hard', levelId: 'L13', order: 13, walls: 'corridor' }).spec!;
    let l = null;
    for (let s = 1; s <= 20 && !l; s++) l = buildCandidate(mulberry32(s), s2);
    expect(l).not.toBeNull();
    const rows = new Set(l!.walls.map((w) => w.y));
    expect(rows.size).toBe(1);
    expect(l!.walls.length).toBe(l!.width - 1);
  });
  it('çıkışlar çoğunlukla kenara değen bir bloğa yaslanır (açıcı)', () => {
    let withOpener = 0;
    let total = 0;
    for (let s = 1; s <= 50; s++) {
      const l = buildCandidate(mulberry32(s), spec);
      if (!l) continue;
      total++;
      const opener = l.exits.some((e) => {
        const horizontal = e.side === 'top' || e.side === 'bottom';
        return l.blocks.some((b) => b.color === e.color && b.cells.some((c) => (horizontal ? c.y === e.y && c.x >= e.x && c.x < e.x + e.length : c.x === e.x && c.y >= e.y && c.y < e.y + e.length)));
      });
      if (opener) withOpener++;
    }
    expect(withOpener / total).toBeGreaterThanOrEqual(0.8);
  });
  it('koridorda her bölmedeki her renk kendi bölmesinin kenarında çıkış bulur', () => {
    // Ghost yokken (geçit hayaleti ve çapraz çıkış yok) her bölme kendi çıkışlarını alır.
    const s2 = parseSpec({ name: 't', section: 'hard', levelId: 'L13', order: 13, walls: 'corridor', blocks: [11, 15], colors: [3, 4], obstacles: { ghost: [0, 0] } }).spec!;
    let checked = 0;
    for (let s = 1; s <= 30; s++) {
      const l = buildCandidate(mulberry32(s), s2);
      if (!l) continue;
      checked++;
      const wallY = l.walls[0]!.y;
      for (const upper of [true, false]) {
        const inside = (y: number): boolean => (upper ? y < wallY : y > wallY);
        const colors = new Set(l.blocks.filter((b) => b.cells.every((c) => inside(c.y))).map((b) => b.color));
        for (const color of colors) {
          const ok = l.exits.some((e) => e.color === color && (e.side === 'left' || e.side === 'right' ? inside(e.y) : upper ? e.side === 'top' : e.side === 'bottom'));
          expect(ok, `tohum ${s} ${upper ? 'üst' : 'alt'} ${color}`).toBe(true);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
  it('blok sayısı aralık içinde dağılır, hep üst sınır değil', () => {
    const counts = new Set<number>();
    for (let s = 1; s <= 40; s++) {
      const l = buildCandidate(mulberry32(s), spec);
      if (l) counts.add(l.blocks.length);
    }
    expect(counts.size).toBeGreaterThanOrEqual(2);
    for (const c of counts) expect(c).toBeGreaterThanOrEqual(12);
  });
  it('her blok paletten bir şekildir (birleştirme palet dışına çıkmaz)', () => {
    const palette = new Set(SHAPES.map((sh) => sh.map((c) => `${c.x},${c.y}`).sort().join(' ')));
    const big = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, blocks: [12, 16], colors: [3, 4] }).spec!;
    let checked = 0;
    for (let s = 1; s <= 30; s++) {
      const l = buildCandidate(mulberry32(s), big);
      if (!l) continue;
      checked++;
      for (const b of l.blocks) {
        const mx = Math.min(...b.cells.map((c) => c.x));
        const my = Math.min(...b.cells.map((c) => c.y));
        const norm = b.cells.map((c) => `${c.x - mx},${c.y - my}`).sort().join(' ');
        expect(palette.has(norm), `tohum ${s} blok ${b.id}: ${norm}`).toBe(true);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
  it('boş hücreli ısınma tahtası: az blok, boş zemin, geçerli', () => {
    const warm = parseSpec({ name: 't', section: 'isinma', levelId: 'L01', order: 1, width: 5, height: 6, blocks: [3, 4], colors: [2, 3] }).spec!;
    let checked = 0;
    for (let s = 1; s <= 20; s++) {
      const l = buildCandidate(mulberry32(s), warm);
      if (!l) continue;
      checked++;
      expect(validateLevel(l).errors).toEqual([]);
      expect(l.blocks.length).toBeGreaterThanOrEqual(3);
      expect(l.blocks.length).toBeLessThanOrEqual(4);
      expect(l.blocks.flatMap((b) => b.cells).length).toBeLessThan(30);
    }
    expect(checked).toBeGreaterThanOrEqual(10);
  });
  it('sayaçlı ghost: counterGhost kadar ghost sayaç taşır, sayaç [1, N − 2]', () => {
    const cg = parseSpec({ name: 't', section: 'hard', levelId: 'L08', order: 8, width: 5, height: 6, blocks: [8, 11], colors: [3, 4], obstacles: { ghost: [1, 1], counterGhost: [1, 1] } }).spec!;
    let checked = 0;
    for (let s = 1; s <= 30; s++) {
      const l = buildCandidate(mulberry32(s), cg);
      if (!l) continue;
      checked++;
      const counters = l.blocks.filter((b) => b.ghost && b.ghostCounter !== undefined);
      expect(counters.length).toBe(1);
      expect(counters[0]!.ghostCounter!).toBeGreaterThanOrEqual(1);
      expect(counters[0]!.ghostCounter!).toBeLessThanOrEqual(l.blocks.length - 2);
    }
    expect(checked).toBeGreaterThan(0);
  });
  it('koridor + ghost: hayalet geçitte durur, en az bir rengin çıkışı öbür bölmededir (L05 deseni)', () => {
    const g = parseSpec({ name: 't', section: 'hard', levelId: 'L08', order: 8, width: 6, height: 7, walls: 'corridor', blocks: [10, 13], colors: [4, 5], obstacles: { ghost: [1, 1], counterGhost: [1, 1] } }).spec!;
    let atGap = 0;
    let cross = 0;
    let total = 0;
    for (let s = 1; s <= 40; s++) {
      const l = buildCandidate(mulberry32(s), g);
      if (!l) continue;
      total++;
      const wallY = l.walls[0]!.y;
      const gapX = [0, 1, 2, 3, 4, 5].find((x) => !l.walls.some((w) => w.x === x && w.y === wallY))!;
      const ghost = l.blocks.find((b) => b.ghost)!;
      const ghostAtGap = ghost.cells.length === 1 && ghost.cells[0]!.x === gapX && ghost.cells[0]!.y === wallY;
      if (ghostAtGap) atGap++;
      // Bir bloğun tüm hücreleri bir bölmedeyken rengi için yalnız öbür bölmenin kenarında çıkış varsa "çapraz".
      const side = (y: number): 'up' | 'down' => (y < wallY ? 'up' : 'down');
      const exitSide = (e: (typeof l.exits)[number]): 'up' | 'down' => (e.side === 'top' ? 'up' : e.side === 'bottom' ? 'down' : side(e.y));
      const hasCross = l.blocks.some((b) => b !== ghost && b.cells.every((c) => c.y !== wallY) && l.exits.filter((e) => e.color === b.color).every((e) => exitSide(e) !== side(b.cells[0]!.y)));
      if (hasCross) cross++;
    }
    expect(total).toBeGreaterThan(0);
    expect(atGap / total).toBeGreaterThanOrEqual(0.7);
    expect(cross / total).toBeGreaterThanOrEqual(0.4);
  });
  it("köprü şablonu: hayalet duvar sütunundaki boşluğu tam doldurur, köşeler duvarlı, çıkışı Ice Door'lu, bir rengin çıkışı öbür tarafta", () => {
    const g = parseSpec({ name: 't', section: 'hard', levelId: 'L08', order: 8, width: 6, height: 7, walls: 'bridge', blocks: [9, 12], colors: [4, 5], obstacles: { ghost: [1, 1], counterGhost: [1, 1] } }).spec!;
    let total = 0;
    let cross = 0;
    for (let s = 1; s <= 30; s++) {
      const l = buildCandidate(mulberry32(s), g);
      if (!l) continue;
      total++;
      const ghost = l.blocks.find((b) => b.ghost)!;
      const gx = ghost.cells[0]!.x;
      expect(ghost.cells.every((c) => c.x === gx)).toBe(true);
      expect(ghost.ghostCounter).toBeDefined();
      expect(ghost.ghostCounter!).toBeGreaterThanOrEqual(Math.max(1, l.blocks.length - 5));
      // Sütunun geri kalanı duvar, hayaletin altı tahta kenarı, alt köşeler duvar.
      const ys = ghost.cells.map((c) => c.y);
      expect(Math.max(...ys)).toBe(l.height - 1);
      for (let y = 0; y < Math.min(...ys); y++) expect(l.walls.some((w) => w.x === gx && w.y === y), `duvar (${gx},${y}) tohum ${s}`).toBe(true);
      expect(l.walls.some((w) => w.x === gx - 1 && w.y === l.height - 1)).toBe(true);
      expect(l.walls.some((w) => w.x === gx + 1 && w.y === l.height - 1)).toBe(true);
      const ge = l.exits.find((e) => e.color === ghost.color && e.side === 'bottom' && e.x === gx)!;
      expect(ge).toBeDefined();
      expect((ge.iceCount ?? 0)).toBe(l.blocks.length - 1);
      // Köprü Ice Door'u brief'teki ice bandına sayılır: toplam Ice Door bandın üstüne çıkmaz.
      expect(l.exits.filter((e) => (e.iceCount ?? 0) > 0).length).toBeLessThanOrEqual(Math.max(1, g.obstacles.ice[1]));
      const side = (x: number): 'l' | 'r' => (x < gx ? 'l' : 'r');
      const exitSide = (e: (typeof l.exits)[number]): 'l' | 'r' | 'm' => (e.side === 'left' ? 'l' : e.side === 'right' ? 'r' : e.x === gx ? 'm' : side(e.x));
      if (l.blocks.some((b) => b !== ghost && l.exits.filter((e) => e.color === b.color).every((e) => exitSide(e) !== side(b.cells[0]!.x)))) cross++;
    }
    expect(total).toBeGreaterThanOrEqual(10);
    expect(cross / total).toBeGreaterThanOrEqual(0.5);
  });
  it('sığmayan brief null döner', () => {
    const s3 = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 5, height: 6, blocks: [28, 30], colors: [5, 5] }).spec!;
    expect(buildCandidate(mulberry32(1), s3)).toBeNull();
  });
});

describe('Flip Door yerleşimi', () => {
  it('brief bandı kadar kapılı renk: o rengin bütün çıkışları Flip Door, Ice Door ile aynı çıkışta değil, köprü hayaletinin rengi değil, en çok bloklu renk', () => {
    const g = parseSpec({ name: 't', section: 'hard', levelId: 'L13', order: 13, width: 6, height: 7, walls: 'bridge', blocks: [9, 12], colors: [4, 5], obstacles: { ghost: [1, 1], ice: [0, 1], flip: [1, 1] } }).spec!;
    let seen = 0;
    for (let s = 1; s <= 30; s++) {
      const l = buildCandidate(mulberry32(s), g);
      if (!l) continue;
      seen++;
      const flips = l.exits.filter((e) => e.flip);
      const flipColors = [...new Set(flips.map((e) => e.color))];
      expect(flipColors).toHaveLength(1);
      const c = flipColors[0]!;
      expect(l.exits.filter((e) => e.color === c).every((e) => e.flip && e.iceCount === undefined)).toBe(true);
      const ghost = l.blocks.find((b) => b.ghost)!;
      expect(c).not.toBe(ghost.color);
      const count = (col: string): number => l.blocks.filter((b) => b.color === col).length;
      for (const other of new Set(l.exits.map((e) => e.color))) {
        if (other === ghost.color || l.exits.some((e) => e.color === other && e.iceCount !== undefined)) continue;
        expect(count(c)).toBeGreaterThanOrEqual(count(other));
      }
      expect(validateLevel(l).errors).toEqual([]);
    }
    expect(seen).toBeGreaterThan(0);
  });
});

