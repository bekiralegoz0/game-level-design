import { describe, expect, it } from 'vitest';
import { parseSpec } from '../../src/generate/spec';

const base = { name: 'x', section: 'hard', levelId: 'L13', order: 13 };

describe('parseSpec', () => {
  it('bölümden bantları doldurur', () => {
    const { spec, errors } = parseSpec(base);
    expect(errors).toEqual([]);
    expect(spec!.targets.openersMax).toBe(3);
    expect(spec!.targets.attempts).toEqual([3, 4]);
    expect(spec!.targets.simNoisyPass).toEqual([0.3, 0.8]);
    expect(spec!.obstacles.ghost).toEqual([0, 1]);
    expect(spec!.candidates).toBe(300);
    // 6x8 = 48 hücre: en az 12 (4 hücrelik şekiller), en çok 24 blok.
    expect(spec!.blocks).toEqual([12, 24]);
  });
  it('sayaçlı ghost motorda: aralık kabul edilir, kilit payı bandı bölümden', () => {
    const { spec, errors } = parseSpec({ ...base, obstacles: { ghost: [1, 1], counterGhost: [1, 1] } });
    expect(errors).toEqual([]);
    expect(spec!.obstacles.counterGhost).toEqual([1, 1]);
    expect(spec!.targets.lockShare).toEqual([0, 0.3]);
    expect(parseSpec({ ...base, section: 'normal' }).spec!.targets.lockShare).toEqual([0, 0]);
    expect(parseSpec({ ...base, targets: { lockShare: [0.1, 0.5] } }).spec!.targets.lockShare).toEqual([0.1, 0.5]);
    // Sayaçlı ghost sayısı ghost sayısını aşamaz.
    expect(parseSpec({ ...base, obstacles: { ghost: [0, 1], counterGhost: [2, 2] } }).errors.length).toBeGreaterThan(0);
  });
  it('motorda olmayan engel hata', () => {
    const { spec, errors } = parseSpec({ ...base, obstacles: { arrow: [0, 1] } });
    expect(spec).toBeNull();
    expect(errors).toContain('arrow: bu engel henüz motorda yok, aralık [0, 0] olmalı');
  });
  it('bozuk aralık, bilinmeyen bölüm, referans bölüm hata', () => {
    expect(parseSpec({ ...base, blocks: [5, 3] }).errors.length).toBeGreaterThan(0);
    expect(parseSpec({ ...base, section: 'yok' }).errors.length).toBeGreaterThan(0);
    expect(parseSpec({ ...base, section: 'reference' }).errors.length).toBeGreaterThan(0);
  });
  it('tahtaya sığmayan blok aralığı hata', () => {
    // 6x8 = 48 hücre, paletteki en büyük şekil 4 hücre → en az 12 blok gerekir.
    const { errors } = parseSpec({ ...base, width: 6, height: 8, blocks: [5, 11] });
    expect(errors).toContain('blocks: 6x8 tahta için en az 12 blok gerekir (parça başına en çok 4 hücre)');
  });
  it("çözücü bütçesi brief'ten, varsayılan 200 bin / 2 s", () => {
    expect(parseSpec(base).spec!.maxStates).toBe(200_000);
    expect(parseSpec(base).spec!.timeLimitMs).toBe(2_000);
    expect(parseSpec({ ...base, maxStates: 1_000_000, timeLimitMs: 10_000 }).spec!.maxStates).toBe(1_000_000);
    expect(parseSpec({ ...base, maxStates: 0 }).errors.length).toBeGreaterThan(0);
  });
  it('boş hücre: ısınma/tanıtım/nefeste varsayılan açık, diğerlerinde kapalı ve açılamaz (RULES §1)', () => {
    const warm = parseSpec({ ...base, section: 'isinma', width: 5, height: 6 }).spec!;
    expect(warm.emptyCells).toBe(true);
    expect(warm.blocks).toEqual([3, 6]);
    expect(parseSpec(base).spec!.emptyCells).toBe(false);
    expect(parseSpec({ ...base, emptyCells: true }).errors).toContain('emptyCells: boş hücre yalnız ısınma, tanıtım ve nefes level\'larında olabilir (RULES §1)');
    // Boş hücreli tahtada sığma kuralı uygulanmaz.
    expect(parseSpec({ ...base, section: 'isinma', width: 5, height: 6, blocks: [3, 4] }).errors).toEqual([]);
  });
  it("walls: 'bridge' kabul edilir ve sığma kuralı köprü duvarlarını düşer", () => {
    const { spec, errors } = parseSpec({ ...base, width: 6, height: 7, walls: 'bridge', blocks: [9, 12] });
    expect(errors).toEqual([]);
    expect(spec!.walls).toBe('bridge');
  });
  it('hedefler bölümü ezer', () => {
    const { spec } = parseSpec({ ...base, targets: { openersMax: 5, simNoisyPass: [0.5, 0.6] } });
    expect(spec!.targets.openersMax).toBe(5);
    expect(spec!.targets.simNoisyPass).toEqual([0.5, 0.6]);
  });
});
