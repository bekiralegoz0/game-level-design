import { describe, expect, it } from 'vitest';
import {
  bootstrapCi,
  chiSquareIndependence,
  chiSquareSf,
  fisher2x2,
  hodgesLehmann,
  holm,
  lgamma,
  mannWhitney,
  mde,
  medianDiff,
  newcombeDiff,
  normalCdf,
  normalQuantile,
  sampleSizeTwoProp,
  srm,
  tier,
  wilson,
} from '../../src/analysis/stats';

describe('özel fonksiyonlar (bilinen değerler)', () => {
  it('lgamma: Γ(5) = 24, Γ(0,5) = √π', () => {
    expect(Math.exp(lgamma(5))).toBeCloseTo(24, 8);
    expect(Math.exp(lgamma(0.5))).toBeCloseTo(Math.sqrt(Math.PI), 8);
  });

  it('ki-kare sağ kuyruk: kritik değerler', () => {
    expect(chiSquareSf(3.841, 1)).toBeCloseTo(0.05, 3);
    expect(chiSquareSf(7.815, 3)).toBeCloseTo(0.05, 3);
    expect(chiSquareSf(20, 2)).toBeCloseTo(Math.exp(-10), 8);
    expect(chiSquareSf(0, 3)).toBe(1);
  });

  it('normal dağılım ve tersi', () => {
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 4);
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalQuantile(0.975)).toBeCloseTo(1.95996, 4);
    expect(normalQuantile(0.8)).toBeCloseTo(0.84162, 4);
    expect(normalQuantile(0.001)).toBeCloseTo(-3.0902, 3);
  });
});

describe('oran aralıkları', () => {
  it('wilson(5, 10) ≈ [0,237, 0,763]', () => {
    const w = wilson(5, 10);
    expect(w.lo).toBeCloseTo(0.237, 3);
    expect(w.hi).toBeCloseTo(0.763, 3);
    expect(w.p).toBe(0.5);
  });

  it('uç oranlar 0–1 içinde kalır, n = 0 tüm aralık', () => {
    expect(wilson(0, 10).lo).toBe(0);
    expect(wilson(10, 10).hi).toBe(1);
    expect(wilson(0, 0)).toMatchObject({ lo: 0, hi: 1 });
  });

  it('Newcombe yöntem 10: 56/70 − 48/80 → [0,052, 0,334] (makaledeki örnek)', () => {
    const d = newcombeDiff(56, 70, 48, 80);
    expect(d.diff).toBeCloseTo(0.2, 10);
    expect(d.lo).toBeCloseTo(0.0524, 3);
    expect(d.hi).toBeCloseTo(0.3339, 3);
  });
});

describe('olasılık tabloları', () => {
  it('ki-kare bağımsızlık 2×2', () => {
    const r = chiSquareIndependence([[10, 10], [5, 15]]);
    expect(r.chi2).toBeCloseTo(2.6667, 3);
    expect(r.df).toBe(1);
    expect(r.p).toBeCloseTo(0.1025, 3);
    expect(r.cramerV).toBeCloseTo(0.2582, 3);
    expect(r.lowExpected).toBe(false);
  });

  it('beklenen hücre 5 altındaysa bayrak kalkar', () => {
    expect(chiSquareIndependence([[1, 2], [3, 0]]).lowExpected).toBe(true);
    expect(chiSquareIndependence([[0, 0], [0, 0]]).p).toBe(1);
  });

  it('fisher2x2(3, 1, 1, 3) ≈ 0,486; simetrik tablo p = 1', () => {
    expect(fisher2x2(3, 1, 1, 3)).toBeCloseTo(0.4857, 3);
    expect(fisher2x2(5, 5, 5, 5)).toBeCloseTo(1, 6);
    expect(fisher2x2(10, 0, 0, 10)).toBeCloseTo(2 / 184756, 8);
  });
});

describe('Mann-Whitney', () => {
  it('ayrık gruplar: U1 = 0, p ≈ 0,012, A = 0', () => {
    const r = mannWhitney([1, 2, 3, 4, 5], [6, 7, 8, 9, 10]);
    expect(r.u1).toBe(0);
    expect(r.u2).toBe(25);
    expect(r.p).toBeCloseTo(0.0122, 3);
    expect(r.a).toBe(0);
    expect(r.rrb).toBe(-1);
  });

  it('bağlar orta sırayla ve düzeltmeyle işlenir', () => {
    const r = mannWhitney([1, 1, 2], [1, 2, 2]);
    expect(r.u1).toBeCloseTo(3, 10);
    expect(r.a).toBeCloseTo(1 / 3, 10);
    expect(r.p).toBeGreaterThan(0.5);
    expect(r.p).toBeLessThan(0.7);
  });

  it('aynı dağılım: A = 0,5, p = 1', () => {
    const r = mannWhitney([1, 2, 3], [1, 2, 3]);
    expect(r.a).toBeCloseTo(0.5, 10);
    expect(r.p).toBe(1);
  });

  it('boş grup güvenli', () => {
    expect(mannWhitney([], [1]).p).toBe(1);
  });
});

describe('kaydırma tahminleri', () => {
  it('Hodges-Lehmann ve medyan farkı', () => {
    expect(hodgesLehmann([1, 2, 3], [0, 1, 2])).toBe(1);
    expect(medianDiff([1, 2, 3, 10], [0, 1, 2])).toBe(1.5);
    expect(hodgesLehmann([], [1])).toBeNull();
  });

  it('bootstrap tohumla deterministik, nokta tahmini aralık içinde', () => {
    const x = [5, 6, 7, 8, 9, 10, 11];
    const y = [1, 2, 3, 4, 5, 6, 7];
    const a = bootstrapCi(x, y, medianDiff, { seed: 7, iterations: 300 })!;
    const b = bootstrapCi(x, y, medianDiff, { seed: 7, iterations: 300 })!;
    expect(a).toEqual(b);
    expect(a.lo).toBeLessThanOrEqual(4);
    expect(a.hi).toBeGreaterThanOrEqual(4);
    expect(bootstrapCi([], y, medianDiff)).toBeNull();
  });
});

describe('çoklu karşılaştırma ve örneklem', () => {
  it('holm([0,01, 0,04, 0,03]) → [0,03, 0,06, 0,06]', () => {
    const h = holm([0.01, 0.04, 0.03]);
    expect(h[0]).toBeCloseTo(0.03, 10);
    expect(h[1]).toBeCloseTo(0.06, 10);
    expect(h[2]).toBeCloseTo(0.06, 10);
    expect(holm([0.9, 0.8])).toEqual([1, 1]);
    expect(holm([])).toEqual([]);
  });

  it('sampleSizeTwoProp(0,5, 0,6) = 388 ve tersi mde ≈ 0,10', () => {
    expect(sampleSizeTwoProp(0.5, 0.6)).toBe(388);
    expect(mde(0.5, 388)).toBeCloseTo(0.1, 2);
    expect(sampleSizeTwoProp(0.5, 0.5)).toBe(Infinity);
    expect(mde(0.5, 0)).toBeNull();
  });

  it('srm([100, 100, 160]) bayrak kaldırır, dengeli sayım kaldırmaz', () => {
    const bad = srm([100, 100, 160]);
    expect(bad.chi2).toBeCloseTo(20, 6);
    expect(bad.flagged).toBe(true);
    expect(srm([50, 52]).flagged).toBe(false);
    expect(srm([30, 70], [0.3, 0.7]).chi2).toBe(0);
  });

  it('katman eşikleri', () => {
    expect(tier(9)).toBe('descriptive');
    expect(tier(10)).toBe('preliminary');
    expect(tier(29)).toBe('preliminary');
    expect(tier(30)).toBe('full');
  });
});
