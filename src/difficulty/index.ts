// Zorluk indeksi: 10 × Σ ağırlık × özellik. Ağırlıklar toplamı 1; varsayılanlar ilk tahmindir ve
// gerçek medyan deneme verisiyle kalibre edilir (calibrate.ts).
import { FEATURE_NAMES, type FeatureName, type Features } from './features';

export type Weights = Record<FeatureName, number>;

export const DEFAULT_WEIGHTS: Weights = {
  moves: 0.072,
  repo: 0.126,
  openers: 0.09,
  decision: 0.09,
  options: 0.072,
  freedom: 0.072,
  gates: 0.054,
  ghost: 0.09,
  time: 0.072,
  sim: 0.108,
  random: 0.054,
  lock: 0.1,
};

export interface IndexResult {
  index: number;
  contributions: Record<FeatureName, number>;
}

export function normalizeWeights(w: Partial<Record<FeatureName, number>>): Weights {
  const out = {} as Weights;
  let sum = 0;
  for (const k of FEATURE_NAMES) {
    const v = Math.max(0, w[k] ?? 0);
    out[k] = v;
    sum += v;
  }
  if (sum <= 0) return { ...DEFAULT_WEIGHTS };
  for (const k of FEATURE_NAMES) out[k] = out[k] / sum;
  return out;
}

export function predictIndex(f: Features, w: Weights = DEFAULT_WEIGHTS): IndexResult {
  const contributions = {} as Record<FeatureName, number>;
  let sum = 0;
  for (const k of FEATURE_NAMES) {
    contributions[k] = 10 * w[k] * f[k];
    sum += contributions[k];
  }
  return { index: Math.min(10, Math.max(0, sum)), contributions };
}

/** Gerçek medyan deneme → 0–10 hedef: 1 deneme 0, 8 deneme 10 (log2). */
export function attemptsTarget(medianAttempts: number): number {
  if (!(medianAttempts > 0)) return 0;
  return 10 * Math.min(1, Math.max(0, Math.log2(medianAttempts) / 3));
}
