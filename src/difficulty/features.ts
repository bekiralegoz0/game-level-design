// Özellikler: her biri [0, 1], büyüdükçe zor. İndeks = 10 × Σ ağırlık × özellik (index.ts).
import type { LevelMetrics } from './metrics';

export const FEATURE_NAMES = ['moves', 'repo', 'openers', 'decision', 'options', 'freedom', 'gates', 'ghost', 'time', 'sim', 'random', 'lock'] as const;
export type FeatureName = (typeof FEATURE_NAMES)[number];
export type Features = Record<FeatureName, number>;

export const FEATURE_LABELS: Record<FeatureName, string> = {
  moves: 'En kısa çözüm uzunluğu',
  repo: 'Yer değiştirme sayısı',
  openers: 'Açılışta çıkabilen azlığı',
  decision: 'Karar adımı sayısı',
  options: 'Karar adımında yanlış seçenek payı',
  freedom: 'Sıra kısıtlılığı',
  gates: 'Kapı sayısı ve borcu',
  ghost: 'Ghost zorunluluğu',
  time: 'Süre baskısı',
  sim: 'Dalgın oyuncu kaybı',
  random: 'Rastgele oyuncu kaybı',
  lock: 'Kilit payı',
};

export const FEATURE_FORMULAS: Record<FeatureName, string> = {
  moves: '(M − 3) / 21',
  repo: 'k* / 4',
  openers: '1 − (açılışta çıkabilen − 1) / 4',
  decision: 'karar adımı / 6',
  options: 'ortalama (1 − en kısada kalan / toplam seçenek)',
  freedom: '1 − sıra serbestliği',
  gates: '0,5 × kapı / 5 + 0,5 × [borç > 0]',
  ghost: 'zorunlu: 0,6 + 0,2 × min(2, en az geçiş); yalnız en kısada: 0,3',
  time: '(tahmini süre / limit − 0,2) / 0,8',
  sim: '1 − dalgın geçme',
  random: '1 − rastgele geçme',
  lock: 'kilit payı / 0,6',
};

export const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

export function featurize(m: LevelMetrics): Features {
  const M = m.optimalMoves ?? m.lowerBound ?? m.blocks;
  const freedom = m.orderFreedom ?? m.optimalOrderFreedom ?? 0.5;
  const ghost = m.ghostRequired ? 0.6 + 0.2 * Math.min(2, m.minGhostPasses ?? 1) : (m.minGhostPasses ?? 0) > 0 ? 0.3 : 0;
  const est = m.estimatedOptimalSec;
  const noisy = Object.entries(m.simPass).find(([k]) => k.startsWith('noisy'))?.[1];
  const random = m.simPass['randomValid'];
  return {
    moves: clamp01((M - 3) / 21),
    repo: clamp01((m.repositions ?? 0) / 4),
    openers: 1 - clamp01((m.openers - 1) / 4),
    decision: clamp01(m.decisionSteps / 6),
    options: clamp01(m.optionRatio ?? 0),
    freedom: clamp01(1 - freedom),
    gates: 0.5 * clamp01(m.gates / 5) + 0.5 * (m.gateDebt > 0 ? 1 : 0),
    ghost: clamp01(ghost),
    time: est === null || m.timeLimitSec <= 0 ? 0 : clamp01((est / m.timeLimitSec - 0.2) / 0.8),
    sim: noisy === undefined ? 0 : clamp01(1 - noisy),
    random: random === undefined ? 0 : clamp01(1 - random),
    lock: clamp01((m.lockShare ?? 0) / 0.6),
  };
}
