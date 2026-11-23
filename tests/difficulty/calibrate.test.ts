import { describe, expect, it } from 'vitest';
import { fitWeights, QUICK_FEATURES, spearman } from '../../src/difficulty/calibrate';
import { FEATURE_NAMES, type Features } from '../../src/difficulty/features';
import { DEFAULT_WEIGHTS, predictIndex } from '../../src/difficulty/index';
import { mulberry32 } from '../../src/sim/rng';

function randomFeatures(rng: () => number): Features {
  const f = {} as Features;
  for (const k of FEATURE_NAMES) f[k] = rng();
  return f;
}

describe('kalibrasyon', () => {
  it('sentetik satırlarda ekilen ağırlıkları bulur', () => {
    const rng = mulberry32(11);
    const rows = Array.from({ length: 60 }, (_, i) => {
      const features = randomFeatures(rng);
      return { label: `r${i}`, features, target: predictIndex(features, DEFAULT_WEIGHTS).index };
    });
    const c = fitWeights(rows, 1e-6);
    for (const k of FEATURE_NAMES) expect(c.weights[k], k).toBeCloseTo(DEFAULT_WEIGHTS[k], 2);
    expect(c.rmse).toBeLessThan(0.05);
    expect(c.spearman!).toBeGreaterThan(0.99);
    expect(c.featuresUsed).toEqual([...FEATURE_NAMES]);
  });

  it('3 özellikli uyum yalnız o özelliklere ağırlık verir', () => {
    const rng = mulberry32(12);
    const rows = Array.from({ length: 30 }, (_, i) => {
      const features = randomFeatures(rng);
      return { label: `r${i}`, features, target: 10 * (0.5 * features.sim + 0.3 * features.repo + 0.2 * features.openers) };
    });
    const c = fitWeights(rows, 1e-6, QUICK_FEATURES);
    expect(c.weights.sim).toBeCloseTo(0.5, 2);
    expect(c.weights.repo).toBeCloseTo(0.3, 2);
    expect(c.weights.openers).toBeCloseTo(0.2, 2);
    expect(c.weights.moves).toBe(0);
  });

  it('spearman bilinen değerler', () => {
    expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1);
    expect(spearman([1, 2, 3, 4], [40, 30, 20, 10])).toBeCloseTo(-1);
    expect(spearman([1, 2], [1, 2])).toBeNull();
    expect(spearman([1, 1, 1], [1, 2, 3])).toBeNull();
    expect(spearman([1, 2, 2, 3], [1, 3, 2, 4])).toBeCloseTo(0.9487, 3);
  });

  it('boş veri ağırlıkları varsayılana döndürür', () => {
    const c = fitWeights([], 1);
    expect(c.rows).toBe(0);
    expect(c.weights).toEqual(DEFAULT_WEIGHTS);
    expect(c.spearman).toBeNull();
  });
});
