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
  it('hedefler bölümü ezer', () => {
    const { spec } = parseSpec({ ...base, targets: { openersMax: 5, simNoisyPass: [0.5, 0.6] } });
    expect(spec!.targets.openersMax).toBe(5);
    expect(spec!.targets.simNoisyPass).toEqual([0.5, 0.6]);
  });
});
