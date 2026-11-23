// Kalibrasyon: ridge regresyon (normal denklemler, Gauss eliminasyonu). Hedef 0–10 ölçeğinde (attemptsTarget).
// Negatif ağırlıklar kırpılır ve toplam 1'e normalize edilir; böylece indeks ölçeği korunur.
import { FEATURE_NAMES, type FeatureName, type Features } from './features';
import { normalizeWeights, predictIndex, type Weights } from './index';

export interface CalibrationRow {
  label: string;
  features: Features;
  target: number;
}

export interface Calibration {
  weights: Weights;
  /** Kırpma öncesi ham katsayılar (tanı için). */
  raw: Record<FeatureName, number>;
  rmse: number;
  spearman: number | null;
  rows: number;
  featuresUsed: FeatureName[];
}

function solve(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[pivot]![c]!)) pivot = r;
    [m[c], m[pivot]] = [m[pivot]!, m[c]!];
    const p = m[c]![c]!;
    if (Math.abs(p) < 1e-12) continue;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r]![c]! / p;
      for (let k = c; k <= n; k++) m[r]![k]! -= f * m[c]![k]!;
    }
  }
  return m.map((row, i) => (Math.abs(row[i]!) < 1e-12 ? 0 : row[n]! / row[i]!));
}

function ranks(values: number[]): number[] {
  const order = values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(values.length).fill(0);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && order[j + 1]![0] === order[i]![0]) j++;
    const r = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[order[k]![1]] = r;
    i = j + 1;
  }
  return out;
}

export function spearman(x: number[], y: number[]): number | null {
  if (x.length !== y.length || x.length < 3) return null;
  const rx = ranks(x);
  const ry = ranks(y);
  const mx = rx.reduce((a, b) => a + b, 0) / rx.length;
  const my = ry.reduce((a, b) => a + b, 0) / ry.length;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < rx.length; i++) {
    num += (rx[i]! - mx) * (ry[i]! - my);
    dx += (rx[i]! - mx) ** 2;
    dy += (ry[i]! - my) ** 2;
  }
  if (dx === 0 || dy === 0) return null;
  return num / Math.sqrt(dx * dy);
}

/**
 * features → hedef/10 doğrusal modeli (kesişimsiz) ridge ile uydurur; yalnız `use` özellikleri kullanılır,
 * diğer ağırlıklar 0 olur.
 */
export function fitWeights(rows: CalibrationRow[], lambda = 1, use: readonly FeatureName[] = FEATURE_NAMES): Calibration {
  const n = use.length;
  const a: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const b = new Array<number>(n).fill(0);
  for (const row of rows) {
    const x = use.map((k) => row.features[k]);
    const y = row.target / 10;
    for (let i = 0; i < n; i++) {
      b[i]! += x[i]! * y;
      for (let j = 0; j < n; j++) a[i]![j]! += x[i]! * x[j]!;
    }
  }
  for (let i = 0; i < n; i++) a[i]![i]! += lambda;
  const coef = solve(a, b);
  const raw = {} as Record<FeatureName, number>;
  for (const k of FEATURE_NAMES) raw[k] = 0;
  use.forEach((k, i) => (raw[k] = coef[i]!));
  const weights = normalizeWeights(raw);
  const predicted = rows.map((r) => predictIndex(r.features, weights).index);
  const targets = rows.map((r) => r.target);
  const rmse = rows.length === 0 ? 0 : Math.sqrt(predicted.reduce((s, p, i) => s + (p - targets[i]!) ** 2, 0) / rows.length);
  return { weights, raw, rmse, spearman: spearman(predicted, targets), rows: rows.length, featuresUsed: [...use] };
}

export const QUICK_FEATURES: FeatureName[] = ['sim', 'repo', 'openers'];
