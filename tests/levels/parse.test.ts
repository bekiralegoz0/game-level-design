import { describe, expect, it } from 'vitest';
import { cellAddress, parseLevels, parseSheet, type IndexRow, type SheetData } from '../../src/levels/parse';

function idx(over: Partial<IndexRow> = {}): IndexRow {
  return {
    levelId: 'L01',
    order: '1',
    variant: 'a',
    version: '1',
    status: 'draft',
    sheet: 'L01',
    width: '3',
    height: '2',
    timeLimitSec: '30',
    section: 'warmup',
    targetMedianAttempts: '1',
    targetFirstTryPass: '0.9',
    predictedIndex: '2',
    intent: 'ısınma',
    notes: '',
    ...over,
  };
}

// Çerçeve dahil 5x4 ızgara: tahta 3x2, B2'den başlar.
const grid: SheetData = [
  ['', '', 'r', '', ''],
  ['', 'r1', 'r1', '.', 'b'],
  ['g2', 'g1', '#', 'b1', ''],
  ['', '', '', 'y', ''],
];

describe('hücre adresi', () => {
  it('ızgara indeksini A1 gösterimine çevirir', () => {
    expect(cellAddress(0, 0)).toBe('A1');
    expect(cellAddress(1, 2)).toBe('B3');
    expect(cellAddress(26, 0)).toBe('AA1');
  });
});

describe('ızgara çözümleme', () => {
  it('zemin, duvar, bloklar ve çerçevedeki çıkışlar okunur', () => {
    const r = parseSheet('L01', grid, 3, 2);
    expect(r.errors).toEqual([]);
    expect(r.walls).toEqual([{ x: 1, y: 1 }]);
    expect(r.blocks.map((b) => b.id).sort()).toEqual(['b1', 'g1', 'r1']);
    const r1 = r.blocks.find((b) => b.id === 'r1')!;
    expect(r1.color).toBe('red');
    expect(r1.cells).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }]);
    expect(r.exits).toHaveLength(4);
    const top = r.exits.find((e) => e.side === 'top')!;
    expect(top).toMatchObject({ color: 'red', x: 1, y: 0, length: 1 });
    const right = r.exits.find((e) => e.side === 'right')!;
    expect(right).toMatchObject({ color: 'blue', x: 2, y: 0, length: 1 });
    const bottom = r.exits.find((e) => e.side === 'bottom')!;
    expect(bottom).toMatchObject({ color: 'yellow', x: 2, y: 1, length: 1 });
    const left = r.exits.find((e) => e.side === 'left')!;
    expect(left).toMatchObject({ color: 'green', x: 0, y: 1, length: 1, iceCount: 2 });
  });

  it('bitişik aynı kodlu çerçeve hücreleri tek çıkış olur', () => {
    const g: SheetData = [
      ['', 'r', 'r', 'b', ''],
      ['', '.', '.', '.', ''],
      ['', '', '', '', ''],
    ];
    const r = parseSheet('L02', g, 3, 1);
    expect(r.errors).toEqual([]);
    expect(r.exits).toHaveLength(2);
    expect(r.exits[0]).toMatchObject({ color: 'red', side: 'top', x: 0, length: 2 });
    expect(r.exits[1]).toMatchObject({ color: 'blue', side: 'top', x: 2, length: 1 });
  });

  it('ghost yıldızla, Shutter ikinci kelimeyle yazılır', () => {
    const g: SheetData = [
      ['', '', '', ''],
      ['', 'r1*', 'b1 S2', ''],
      ['', '.', '. S2', ''],
      ['', '', '', ''],
    ];
    const r = parseSheet('L03', g, 2, 2);
    expect(r.errors).toEqual([]);
    expect(r.blocks.find((b) => b.id === 'r1')!.ghost).toBe(true);
    expect(r.shutters).toEqual([{ id: 'S2', x: 1, y: 0, w: 1, h: 2, count: 2 }]);
  });

  it('sayaçlı ghost: yıldızdan sonra sayı (g1*3); hücreler farklı sayaçta hata; r1* eski davranış', () => {
    const g: SheetData = [
      ['', '', '', ''],
      ['', 'g1*3', 'g1*3', ''],
      ['', 'r1*', '.', ''],
      ['', '', '', ''],
    ];
    const r = parseSheet('L08', g, 2, 2);
    expect(r.errors).toEqual([]);
    const g1 = r.blocks.find((b) => b.id === 'g1')!;
    expect(g1.ghost).toBe(true);
    expect(g1.ghostCounter).toBe(3);
    const r1 = r.blocks.find((b) => b.id === 'r1')!;
    expect(r1.ghost).toBe(true);
    expect(r1.ghostCounter).toBeUndefined();
    const bad: SheetData = [
      ['', '', '', ''],
      ['', 'g1*3', 'g1*2', ''],
      ['', '.', '.', ''],
      ['', '', '', ''],
    ];
    expect(parseSheet('L08', bad, 2, 2).errors.some((e) => e.includes('sayac'))).toBe(true);
  });

  it('iç duvarda yönlü çıkış', () => {
    const g: SheetData = [
      ['', '', '', '', ''],
      ['', 'r1', '#r>', '.', ''],
      ['', '', '', '', ''],
    ];
    const r = parseSheet('L04', g, 3, 1);
    expect(r.errors).toEqual([]);
    expect(r.walls).toEqual([{ x: 1, y: 0 }]);
    expect(r.exits[0]).toMatchObject({ color: 'red', side: 'right', x: 0, y: 0, length: 1 });
  });

  it('bilinmeyen kod hücre adresiyle hata verir', () => {
    const g: SheetData = [
      ['', '', ''],
      ['', 'x9', ''],
      ['', '', ''],
    ];
    const r = parseSheet('L05', g, 1, 1);
    expect(r.errors.join('\n')).toMatch(/L05!B2.*x9/);
  });

  it('tahta dışında kalan blok ve köşedeki çıkış hata verir', () => {
    const g: SheetData = [
      ['r', '', ''],
      ['', 'r1', ''],
      ['', '#', 'b1'],
    ];
    const r = parseSheet('L06', g, 1, 1);
    const text = r.errors.join('\n');
    expect(text).toMatch(/L06!A1.*köşe/);
    expect(text).toMatch(/L06!B3.*dışında/);
    expect(text).toMatch(/L06!C3/);
  });

  it('iç duvarda yönsüz çıkış ve dikdörtgen olmayan Shutter hata verir', () => {
    const g: SheetData = [
      ['', '', '', ''],
      ['', '#r', '. S1', ''],
      ['', '. S1', '. S1', ''],
      ['', '', '', ''],
    ];
    const r = parseSheet('L07', g, 2, 2);
    const text = r.errors.join('\n');
    expect(text).toMatch(/L07!B2.*yön/);
    expect(text).toMatch(/S1.*dikdörtgen/);
  });

  it('ghost işareti bloğun tüm hücrelerinde aynı olmalı', () => {
    const g: SheetData = [
      ['', '', '', ''],
      ['', 'r1*', 'r1', ''],
      ['', '', '', ''],
    ];
    const r = parseSheet('L08', g, 2, 1);
    expect(r.errors.join('\n')).toMatch(/r1.*ghost/);
  });
});

describe('index ve level kayıtları', () => {
  it('index satırı ve ızgara birleşip LevelRecord olur', () => {
    const r = parseLevels([idx()], { L01: grid });
    expect(r.errors).toEqual([]);
    expect(r.levels).toHaveLength(1);
    const lv = r.levels[0]!;
    expect(lv).toMatchObject({ levelId: 'L01', order: 1, variant: 'a', version: 1, status: 'draft', width: 3, height: 2, timeLimitSec: 30 });
    expect(lv.brief).toMatchObject({ section: 'warmup', targetMedianAttempts: 1, targetFirstTryPass: 0.9, predictedIndex: 2, intent: 'ısınma' });
  });

  it('eksik sekme ve sayı olmayan alan hata verir', () => {
    const r = parseLevels([idx({ sheet: 'L99', width: 'üç' })], { L01: grid });
    const text = r.errors.join('\n');
    expect(text).toMatch(/L99/);
    expect(text).toMatch(/width/);
  });

  it('motor hataları hücre adresiyle gelir', () => {
    const g: SheetData = [
      ['', '', ''],
      ['', 'r1', ''],
      ['', '', ''],
    ];
    // Kırmızı çıkış yok.
    const r = parseLevels([idx({ width: '1', height: '1' })], { L01: g });
    expect(r.errors.join('\n')).toMatch(/r1.*red.*çıkış/);
  });

  it('aynı levelId ve varyant iki kez olamaz', () => {
    const r = parseLevels([idx(), idx()], { L01: grid });
    expect(r.errors.join('\n')).toMatch(/L01.*a.*tekrar/);
  });
});

describe('Flip Door hücre kodu (RULES 14)', () => {
  it("çerçevede 'r~' Flip Door olur, bitişik aynı kodlar birleşir, '~'sız komşu ayrı kalır", () => {
    const g: SheetData = [
      ['', '', '', '', ''],
      ['', 'r1', 'r1', '.', 'b~'],
      ['', '.', '.', '.', 'b~'],
      ['', '.', '.', '.', 'b'],
      ['', '', '', '', ''],
    ];
    const r = parseSheet('L12', g, 3, 3);
    expect(r.errors).toEqual([]);
    const flips = r.exits.filter((e) => e.flip);
    expect(flips).toHaveLength(1);
    expect(flips[0]).toMatchObject({ color: 'blue', side: 'right', x: 2, y: 0, length: 2, flip: true });
    expect(r.exits.find((e) => !e.flip)).toMatchObject({ color: 'blue', y: 2, length: 1 });
    expect(r.exits.every((e) => e.iceCount === undefined)).toBe(true);
  });

  it("iç duvarda '#g~^' Flip Door", () => {
    const g: SheetData = [
      ['', '', '', ''],
      ['', 'g1', '#g~v', ''],
      ['', '', '', ''],
    ];
    const r = parseSheet('L12', g, 2, 1);
    expect(r.errors).toEqual([]);
    expect(r.exits[0]).toMatchObject({ color: 'green', side: 'bottom', flip: true });
  });

  it("'r2~' hata: hem Ice Door hem Flip Door", () => {
    const g: SheetData = [
      ['', 'r2~', ''],
      ['', 'r1', ''],
      ['', '', ''],
    ];
    expect(parseSheet('L12', g, 1, 1).errors.some((e) => e.includes('hem Ice Door'))).toBe(true);
  });
});

