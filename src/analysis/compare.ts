// Varyant ve sürüm karşılaştırması. Gözlem birimi oyuncudur: ilk denemede geçme, çözüme kadar deneme,
// ilk kazançtaki süre ve hamle. Deneme düzeyinde sahte tekrar yoktur. Çoklu karşılaştırmada Holm.
// Oyuncu sayısı 10'un altındaysa yalnız betimleyici değerler verilir; aralık ve p değeri yazılmaz.
import type { LevelRecord } from '../levels/schema';
import { median, type AnalysisEvent } from './metrics';
import {
  TIER_LABELS,
  TIER_THRESHOLDS,
  bootstrapCi,
  chiSquareIndependence,
  fisher2x2,
  hodgesLehmann,
  holm,
  mannWhitney,
  mde,
  medianDiff,
  newcombeDiff,
  sampleSizeTwoProp,
  srm,
  tier,
  wilson,
  type Interval,
  type SrmResult,
  type Tier,
} from './stats';

export const POLICY = {
  unit: 'oyuncu',
  alpha: 0.05,
  power: 0.8,
  confidence: 0.95,
  multipleComparisons: 'Holm',
  tiers: TIER_THRESHOLDS,
  srmAlpha: 0.001,
  bootstrapSeed: 20261124,
  /** Örneklem planında gösterilen mutlak farklar. */
  plannedDiffs: [0.1, 0.15, 0.2],
} as const;

export interface PlayerOutcome {
  playerId: string;
  firstTryWin: boolean;
  /** Kazanana ya da "geç" diyene kadarki deneme sayısı; çözmemişse null. */
  attemptsToResolve: number | null;
  resolvedBy: 'win' | 'skip' | null;
  firstWinDurationMs: number | null;
  firstWinMoves: number | null;
}

/** Bir grubun (level, sürüm, varyant) olaylarından oyuncu başına sonuçlar. */
export function playerOutcomes(events: AnalysisEvent[]): PlayerOutcome[] {
  const byPlayer = new Map<string, AnalysisEvent[]>();
  for (const e of events) {
    if (e.event !== 'level_start' && e.event !== 'level_end') continue;
    byPlayer.set(e.playerId, [...(byPlayer.get(e.playerId) ?? []), e]);
  }
  const out: PlayerOutcome[] = [];
  for (const [playerId, list] of byPlayer) {
    const ends = list.filter((e) => e.event === 'level_end').sort((a, b) => a.ts - b.ts || (a.attemptNo ?? 0) - (b.attemptNo ?? 0));
    const resolvedIdx = ends.findIndex((e) => e.result === 'win' || e.result === 'skip');
    const firstWin = ends.find((e) => e.result === 'win');
    out.push({
      playerId,
      firstTryWin: ends.some((e) => e.attemptNo === 1 && e.result === 'win'),
      attemptsToResolve: resolvedIdx >= 0 ? resolvedIdx + 1 : null,
      resolvedBy: resolvedIdx >= 0 ? (ends[resolvedIdx]!.result as 'win' | 'skip') : null,
      firstWinDurationMs: firstWin?.durationMs ?? null,
      firstWinMoves: firstWin?.moves ?? null,
    });
  }
  return out.sort((a, b) => a.playerId.localeCompare(b.playerId));
}

export interface GroupInput {
  label: string;
  version: number | null;
  events: AnalysisEvent[];
}

export interface GroupSummary {
  label: string;
  version: number | null;
  players: number;
  tier: Tier;
  firstTry: { k: number; n: number; rate: number | null; ci: Interval | null };
  resolved: number;
  medianAttempts: number | null;
  wins: number;
  medianWinDurationMs: number | null;
  medianWinMoves: number | null;
}

export interface Omnibus {
  test: 'chi2' | 'fisher';
  p: number;
  df: number | null;
  cramerV: number | null;
  lowExpected: boolean;
}

export interface PairProportion {
  a: string;
  b: string;
  diff: number | null;
  ci: Interval | null;
  p: number | null;
  pAdj: number | null;
}

export type OrdinalMetric = 'attempts' | 'durationMs' | 'moves';

export const ORDINAL_LABELS: Record<OrdinalMetric, string> = {
  attempts: 'Çözüme kadar deneme',
  durationMs: 'İlk kazançta süre',
  moves: 'İlk kazançta hamle',
};

export interface PairOrdinal {
  a: string;
  b: string;
  n1: number;
  n2: number;
  medianA: number | null;
  medianB: number | null;
  medianDiff: number | null;
  /** Hodges-Lehmann kaydırma tahmini a − b ve bootstrap güven aralığı. */
  hl: number | null;
  hlCi: Interval | null;
  /** Vargha-Delaney A: a grubundan rastgele bir değerin b'den büyük olma olasılığı. */
  A: number | null;
  rrb: number | null;
  p: number | null;
  pAdj: number | null;
}

export interface OrdinalBlock {
  metric: OrdinalMetric;
  label: string;
  pairs: PairOrdinal[];
}

export interface SampleSizePlan {
  /** Taban oran (ilk grup) ve grup başına bugünkü en küçük oyuncu sayısı. */
  baselineRate: number;
  perGroupNow: number;
  /** Bugünkü n ile saptanabilir en küçük mutlak fark; n yetmiyorsa null. */
  detectableDiff: number | null;
  needed: { diff: number; n: number }[];
  /** Brief'teki hedef ilk denemede geçme için gereken n. */
  target: { rate: number; n: number } | null;
}

export interface ComparisonBlock {
  kind: 'variant' | 'version';
  levelId: string;
  variant: string | null;
  order: number | null;
  tier: Tier;
  tierLabel: string;
  groups: GroupSummary[];
  omnibus: Omnibus | null;
  pairs: PairProportion[];
  ordinal: OrdinalBlock[];
  srm: SrmResult | null;
  sampleSize: SampleSizePlan | null;
  warnings: string[];
}

export interface CompareOptions {
  kind: 'variant' | 'version';
  levelId: string;
  variant?: string | null;
  order?: number | null;
  targetFirstTryPass?: number | null;
  seed?: number;
}

function summarize(input: GroupInput, outcomes: PlayerOutcome[], inference: boolean): GroupSummary {
  const n = outcomes.length;
  const k = outcomes.filter((o) => o.firstTryWin).length;
  const resolved = outcomes.filter((o) => o.attemptsToResolve !== null);
  const wins = outcomes.filter((o) => o.firstWinDurationMs !== null);
  const w = wilson(k, n, POLICY.confidence);
  return {
    label: input.label,
    version: input.version,
    players: n,
    tier: tier(n),
    firstTry: { k, n, rate: n > 0 ? k / n : null, ci: inference && n > 0 ? { lo: w.lo, hi: w.hi } : null },
    resolved: resolved.length,
    medianAttempts: median(resolved.map((o) => o.attemptsToResolve!)),
    wins: wins.length,
    medianWinDurationMs: median(wins.map((o) => o.firstWinDurationMs!)),
    medianWinMoves: median(wins.map((o) => o.firstWinMoves!)),
  };
}

const metricValues = (outcomes: PlayerOutcome[], metric: OrdinalMetric): number[] => {
  if (metric === 'attempts') return outcomes.map((o) => o.attemptsToResolve).filter((v): v is number => v !== null);
  if (metric === 'durationMs') return outcomes.map((o) => o.firstWinDurationMs).filter((v): v is number => v !== null);
  return outcomes.map((o) => o.firstWinMoves).filter((v): v is number => v !== null);
};

/** İki ya da daha çok grubu karşılaştırır. Katman en küçük gruba göre belirlenir. */
export function compareGroups(inputs: GroupInput[], opts: CompareOptions): ComparisonBlock {
  const outcomes = inputs.map((g) => playerOutcomes(g.events));
  const minPlayers = Math.min(...outcomes.map((o) => o.length));
  const blockTier = tier(inputs.length > 0 ? minPlayers : 0);
  const inference = blockTier !== 'descriptive';
  const groups = inputs.map((g, i) => summarize(g, outcomes[i]!, inference));
  const warnings: string[] = [];
  if (blockTier === 'descriptive') warnings.push(`En küçük grupta ${minPlayers} oyuncu (${TIER_THRESHOLDS.preliminary} altı): yalnız betimleyici değerler; güven aralığı ve p değeri verilmez.`);
  else if (blockTier === 'preliminary') warnings.push(`En küçük grupta ${minPlayers} oyuncu (${TIER_THRESHOLDS.full} altı): ön sonuç; karar vermeden önce veri toplamaya devam et.`);

  let omnibus: Omnibus | null = null;
  const pairs: PairProportion[] = [];
  if (inputs.length >= 2 && inference && groups.every((g) => g.players > 0)) {
    const table = groups.map((g) => [g.firstTry.k, g.firstTry.n - g.firstTry.k]);
    const chi = chiSquareIndependence(table);
    if (inputs.length === 2 && chi.lowExpected) {
      const [a, b] = table as [number[], number[]];
      omnibus = { test: 'fisher', p: fisher2x2(a[0]!, a[1]!, b[0]!, b[1]!), df: null, cramerV: null, lowExpected: true };
    } else {
      omnibus = { test: 'chi2', p: chi.p, df: chi.df, cramerV: chi.cramerV, lowExpected: chi.lowExpected };
      if (chi.lowExpected) warnings.push('Ki-kare: beklenen hücre sayısı 5 altında; ikili Fisher sonuçlarına bak.');
    }
  }
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      const a = groups[i]!;
      const b = groups[j]!;
      if (a.players === 0 || b.players === 0) {
        pairs.push({ a: a.label, b: b.label, diff: null, ci: null, p: null, pAdj: null });
        continue;
      }
      const d = newcombeDiff(a.firstTry.k, a.firstTry.n, b.firstTry.k, b.firstTry.n, POLICY.confidence);
      pairs.push({
        a: a.label,
        b: b.label,
        diff: d.diff,
        ci: inference ? { lo: d.lo, hi: d.hi } : null,
        p: inference ? fisher2x2(a.firstTry.k, a.firstTry.n - a.firstTry.k, b.firstTry.k, b.firstTry.n - b.firstTry.k) : null,
        pAdj: null,
      });
    }
  }
  if (inference) {
    const adj = holm(pairs.map((p) => p.p ?? 1));
    pairs.forEach((p, i) => {
      if (p.p !== null) p.pAdj = adj[i]!;
    });
  }

  const seed = opts.seed ?? POLICY.bootstrapSeed;
  const ordinal: OrdinalBlock[] = (['attempts', 'durationMs', 'moves'] as OrdinalMetric[]).map((metric) => {
    const values = outcomes.map((o) => metricValues(o, metric));
    const list: PairOrdinal[] = [];
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const x = values[i]!;
        const y = values[j]!;
        const base: PairOrdinal = {
          a: groups[i]!.label, b: groups[j]!.label, n1: x.length, n2: y.length,
          medianA: median(x), medianB: median(y), medianDiff: medianDiff(x, y),
          hl: null, hlCi: null, A: null, rrb: null, p: null, pAdj: null,
        };
        if (inference && x.length > 0 && y.length > 0) {
          const mw = mannWhitney(x, y);
          base.hl = hodgesLehmann(x, y);
          base.hlCi = bootstrapCi(x, y, hodgesLehmann, { seed, confidence: POLICY.confidence });
          base.A = mw.a;
          base.rrb = mw.rrb;
          base.p = mw.p;
        }
        list.push(base);
      }
    }
    if (inference) {
      const adj = holm(list.map((p) => p.p ?? 1));
      list.forEach((p, i) => {
        if (p.p !== null) p.pAdj = adj[i]!;
      });
    }
    return { metric, label: ORDINAL_LABELS[metric], pairs: list };
  });

  let srmResult: SrmResult | null = null;
  if (opts.kind === 'variant' && groups.length >= 2) {
    srmResult = srm(groups.map((g) => g.players));
    if (srmResult.flagged) warnings.push('Atama dengesi bozuk (SRM, p < 0,001): varyant karşılaştırmasına güvenme, atama ya da kayıt hattını incele.');
  }

  let sampleSize: SampleSizePlan | null = null;
  const baseline = groups[0]?.firstTry.rate ?? null;
  if (baseline !== null && groups.length >= 2) {
    const dir = baseline <= 0.5 ? 1 : -1;
    const clamp = (v: number): number => Math.min(0.999, Math.max(0.001, v));
    const target = opts.targetFirstTryPass ?? null;
    sampleSize = {
      baselineRate: baseline,
      perGroupNow: minPlayers,
      detectableDiff: mde(clamp(baseline), minPlayers, POLICY.alpha, POLICY.power),
      needed: POLICY.plannedDiffs.map((diff) => ({ diff, n: sampleSizeTwoProp(clamp(baseline), clamp(baseline + dir * diff), POLICY.alpha, POLICY.power) })),
      target: target !== null && Math.abs(target - baseline) > 1e-9 ? { rate: target, n: sampleSizeTwoProp(clamp(baseline), clamp(target), POLICY.alpha, POLICY.power) } : null,
    };
  }

  return {
    kind: opts.kind,
    levelId: opts.levelId,
    variant: opts.variant ?? null,
    order: opts.order ?? null,
    tier: blockTier,
    tierLabel: TIER_LABELS[blockTier],
    groups,
    omnibus,
    pairs,
    ordinal,
    srm: srmResult,
    sampleSize,
    warnings,
  };
}

const levelEvents = (events: AnalysisEvent[]): AnalysisEvent[] => events.filter((e) => (e.event === 'level_start' || e.event === 'level_end') && !!e.levelId);

function briefTarget(levels: LevelRecord[], levelId: string, variant: string): number | null {
  const level = levels.find((l) => l.levelId === levelId && l.variant === variant) ?? levels.find((l) => l.levelId === levelId);
  return level?.brief?.targetFirstTryPass ?? null;
}

/**
 * Aynı level'ın varyantları: her varyant için oynanan en yeni sürüm alınır (sürümler karıştırılmaz).
 * Atama dengesi, varyanta `level_start` gönderen oyuncu sayılarıyla ölçülür.
 */
export function variantComparisons(events: AnalysisEvent[], levels: LevelRecord[], seed?: number): ComparisonBlock[] {
  const byLevel = new Map<string, AnalysisEvent[]>();
  for (const e of levelEvents(events)) byLevel.set(e.levelId!, [...(byLevel.get(e.levelId!) ?? []), e]);
  const blocks: ComparisonBlock[] = [];
  for (const [levelId, list] of byLevel) {
    const variants = [...new Set(list.map((e) => e.variant ?? 'a'))].sort();
    if (variants.length < 2) continue;
    const inputs: GroupInput[] = variants.map((v) => {
      const ofVariant = list.filter((e) => (e.variant ?? 'a') === v);
      const newest = Math.max(...ofVariant.map((e) => e.levelVersion ?? 0));
      return { label: v, version: newest, events: ofVariant.filter((e) => (e.levelVersion ?? 0) === newest) };
    });
    const order = list.find((e) => e.order !== undefined)?.order ?? levels.find((l) => l.levelId === levelId)?.order ?? null;
    blocks.push(compareGroups(inputs, { kind: 'variant', levelId, order, targetFirstTryPass: briefTarget(levels, levelId, variants[0]!), seed }));
  }
  return blocks.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.levelId.localeCompare(b.levelId));
}

/** Aynı level ve varyantın en eski ve en yeni sürümü. Taban oran eski sürümdür. */
export function versionComparisons(events: AnalysisEvent[], levels: LevelRecord[], seed?: number): ComparisonBlock[] {
  const bySet = new Map<string, AnalysisEvent[]>();
  for (const e of levelEvents(events)) {
    const k = `${e.levelId}|${e.variant ?? 'a'}`;
    bySet.set(k, [...(bySet.get(k) ?? []), e]);
  }
  const blocks: ComparisonBlock[] = [];
  for (const list of bySet.values()) {
    const versions = [...new Set(list.map((e) => e.levelVersion ?? 0))].sort((a, b) => a - b);
    if (versions.length < 2) continue;
    const oldest = versions[0]!;
    const newest = versions[versions.length - 1]!;
    const first = list[0]!;
    const levelId = first.levelId!;
    const variant = first.variant ?? 'a';
    const inputs: GroupInput[] = [oldest, newest].map((v) => ({ label: `v${v}`, version: v, events: list.filter((e) => (e.levelVersion ?? 0) === v) }));
    const order = list.find((e) => e.order !== undefined)?.order ?? levels.find((l) => l.levelId === levelId)?.order ?? null;
    blocks.push(compareGroups(inputs, { kind: 'version', levelId, variant, order, targetFirstTryPass: briefTarget(levels, levelId, variant), seed }));
  }
  return blocks.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.levelId.localeCompare(b.levelId) || (a.variant ?? '').localeCompare(b.variant ?? ''));
}

export interface StatsJson {
  generatedAt: string;
  policy: typeof POLICY;
  variants: ComparisonBlock[];
  versions: ComparisonBlock[];
}

export function buildStats(events: AnalysisEvent[], levels: LevelRecord[], generatedAt = new Date()): StatsJson {
  return {
    generatedAt: generatedAt.toISOString(),
    policy: POLICY,
    variants: variantComparisons(events, levels),
    versions: versionComparisons(events, levels),
  };
}
