// Tek level için tam hat: doğrulama → açgözlü çözücü → en kısa çözüm → sıra grafiği → kapılar → simülasyon →
// metrikler → özellikler → indeks. Araç (levels:difficulty) ve testler bunu kullanır.
import type { RealLevelStats } from '../analysis/csv';
import type { Brief, LevelRecord } from '../levels/schema';
import type { Agent } from '../sim/agents';
import { runAllAgents, type SimSummary } from '../sim/run';
import { DEFAULT_TIME_MODEL, type TimeModel } from '../sim/timeModel';
import { gateStructure, type GateReport } from '../solver/gates';
import { solveOptimal, type OptimalResult } from '../solver/optimal';
import { scanLocks } from '../solver/locks';
import { scanOrders, type OrderGraph } from '../solver/orders';
import { solveLevel, type SolveResult, type Step } from '../solver/solve';
import { featurize, type FeatureName, type Features } from './features';
import { DEFAULT_WEIGHTS, predictIndex, type Weights } from './index';
import { computeLevelMetrics, type LevelMetrics } from './metrics';
import { hasLockingElements } from '../core/ghost';

export interface EngineInfo {
  greedyStatus: string;
  optimalStatus: string;
  optimalExpanded: number;
  scanComplete: boolean;
  ordersStatus: string;
  orderMacro: number;
  orderMicro: number;
  simRuns: number;
  optimalMs: number;
  ordersMs: number;
  simMs: number;
  locksMs: number;
}

export interface DifficultyEntry {
  levelId: string;
  variant: string;
  version: number;
  order: number;
  status: string;
  brief: Brief | null;
  index: number | null;
  contributions: Record<FeatureName, number> | null;
  features: Features | null;
  metrics: LevelMetrics | null;
  real: RealLevelStats | null;
  /** 'HATALI: …', 'çözümsüz', 'doğrulanamadı', 'tarama eksik' gibi işaretler. */
  flags: string[];
  path: Step[];
  gates: GateReport | null;
  sims: SimSummary[] | null;
  engine: EngineInfo | null;
  /** Ölçümde kullanılan süre (timeLimitFor verilmişse türetilmiş değer). */
  timeLimitSec: number;
}

export interface PipelineOptions {
  weights?: Weights;
  simRuns?: number;
  seed?: number;
  sim?: boolean;
  maxStates?: number;
  scanMaxStates?: number;
  timeLimitMs?: number;
  orderMaxRepos?: number;
  timeModel?: TimeModel;
  now?: () => number;
  /** Üretici: süre en kısa çözümden türetilir; yalnız 'solved' durumunda çağrılır, sonuç sims ve metriklere uygulanır. */
  timeLimitFor?: (level: LevelRecord, optimal: OptimalResult) => number;
  /** Simülasyon ajanları; varsayılan AGENTS (src/sim/agents.ts). */
  agents?: Agent[];
  /** Açgözlü çözücü bütçesi (core tabanlı, yavaş); varsayılan 300 bin durum / 20 s. */
  greedyMaxStates?: number;
  greedyTimeLimitMs?: number;
  /** Açgözlü çözücü 'çözümsüz' derse en kısa çözüm, sıra ve simülasyon atlanır (üretici hunisi için). */
  stopOnUnsolvable?: boolean;
  /** Kilit taraması durum bütçesi; varsayılan maxStates ya da 200 bin. */
  locksMaxStates?: number;
  /** Sıra taraması bütçesi; varsayılan 6 M mikro durum / 30 s. */
  ordersMaxMicro?: number;
  ordersTimeLimitMs?: number;
  /** Simülasyon yalnız en kısa çözüm 'solved' ise koşar (doğrulanamayan tahtada boşa süre yakmamak için). */
  simOnlyIfSolved?: boolean;
  /** Önce hızlı en kısa çözüm; açgözlü (core tabanlı, yavaş) yalnız çözülen tahtada koşar. Dolu tahtada çözümsüzlüğü ucuza eler. */
  optimalFirst?: boolean;
}

export function analyzeDifficulty(input: LevelRecord, options: PipelineOptions = {}): DifficultyEntry {
  let level = input;
  const now = options.now ?? Date.now;
  const weights = options.weights ?? DEFAULT_WEIGHTS;
  const base: DifficultyEntry = {
    levelId: level.levelId,
    variant: level.variant,
    version: level.version,
    order: level.order,
    status: level.status,
    brief: level.brief ?? null,
    index: null,
    contributions: null,
    features: null,
    metrics: null,
    real: null,
    flags: [],
    path: [],
    gates: null,
    sims: null,
    engine: null,
    timeLimitSec: level.timeLimitSec,
  };
  const skipped: EngineInfo = { greedyStatus: 'skipped', optimalStatus: 'skipped', optimalExpanded: 0, scanComplete: false, ordersStatus: 'skipped', orderMacro: 0, orderMicro: 0, simRuns: 0, optimalMs: 0, ordersMs: 0, simMs: 0, locksMs: 0 };
  const runGreedy = (): SolveResult => solveLevel(level, { maxStates: options.greedyMaxStates ?? 300_000, timeLimitMs: options.greedyTimeLimitMs ?? 20_000, now });
  let greedy: SolveResult | null = null;
  if (!options.optimalFirst) {
    greedy = runGreedy();
    if (greedy.status === 'invalid') return { ...base, flags: [`HATALI: ${greedy.error ?? ''}`] };
    if (options.stopOnUnsolvable && greedy?.status === 'unsolvable') return { ...base, flags: ['çözümsüz'], engine: { ...skipped, greedyStatus: 'unsolvable' } };
  }
  const t1 = now();
  const optimal: OptimalResult = solveOptimal(level, {
    maxStates: options.maxStates ?? 2_000_000,
    scanMaxStates: options.scanMaxStates ?? 1_000_000,
    timeLimitMs: options.timeLimitMs ?? 30_000,
    now,
  });
  const optimalMs = now() - t1;
  if (options.optimalFirst) {
    if (optimal.status === 'invalid') return { ...base, flags: [`HATALI: ${optimal.error ?? ''}`] };
    if (options.stopOnUnsolvable && optimal.status === 'unsolvable') return { ...base, flags: ['çözümsüz'], engine: { ...skipped, optimalStatus: 'unsolvable', optimalExpanded: optimal.statesExpanded, optimalMs } };
    if (optimal.status === 'solved') greedy = runGreedy();
  }
  const t2 = now();
  let orders: OrderGraph | null = null;
  if (optimal.status === 'solved') {
    const ordersBudget = { maxMicro: options.ordersMaxMicro ?? 6_000_000, timeLimitMs: options.ordersTimeLimitMs ?? 30_000, now };
    orders = scanOrders(level, { maxRepos: options.orderMaxRepos ?? 2, ...ordersBudget });
    if (orders.status === 'partial' && (options.orderMaxRepos ?? 2) > 1) {
      const narrower = scanOrders(level, { maxRepos: 1, ...ordersBudget });
      if (narrower.status === 'complete') orders = narrower;
    }
  }
  const ordersMs = now() - t2;
  // Kilitleyen level'da sıra grafiği yok (skipped): kapı ulaşılabilirliği hesaplanamaz, boş grafikle hesaplanırsa her kapı ulaşılamaz çıkar.
  const gates = orders && orders.status !== 'skipped' ? gateStructure(level, orders) : null;
  // Kilit payı: yalnız kilitleyen öğeli ve çözülen level'da (RULES §5, §13).
  const t2b = now();
  const locks = hasLockingElements(level) && optimal.status === 'solved' ? scanLocks(level, { maxStates: options.locksMaxStates ?? options.maxStates ?? 200_000, timeLimitMs: options.timeLimitMs ?? 10_000, now }) : null;
  const locksMs = now() - t2b;
  if (options.timeLimitFor && optimal.status === 'solved') level = { ...level, timeLimitSec: options.timeLimitFor(level, optimal) };
  const t3 = now();
  const simRuns = options.sim === false || (options.simOnlyIfSolved && optimal.status !== 'solved') ? 0 : (options.simRuns ?? 200);
  const sims = simRuns > 0 && optimal.status !== 'invalid' ? runAllAgents(level, { runs: simRuns, seed: options.seed ?? 1, optimalMoves: optimal.moves, timeModel: options.timeModel, agents: options.agents }) : null;
  const simMs = now() - t3;
  const metrics = computeLevelMetrics(level, { greedy, optimal, orders, gates, sims, locks, timeModel: options.timeModel ?? DEFAULT_TIME_MODEL });
  const features = featurize(metrics);
  const { index, contributions } = predictIndex(features, weights);
  const flags: string[] = [];
  if (optimal.status === 'unsolvable' || greedy?.status === 'unsolvable') flags.push('çözümsüz');
  if (optimal.status === 'unverified') flags.push('doğrulanamadı');
  if (optimal.status === 'invalid') flags.push(`HATALI: ${optimal.error ?? ''}`);
  if (optimal.status === 'solved' && !optimal.scanComplete) flags.push('optimal tarama eksik');
  if (orders && orders.status === 'partial') flags.push('sıra taraması eksik');
  if (orders && orders.fullScan && orders.deadEnds.length > 0 && !hasLockingElements(level)) flags.push('HATALI: kilit');
  if (gates && gates.gates.some((g) => !g.reachable)) flags.push('açılamayan kapı');
  if (locks && locks.status === 'partial') flags.push('kilit payı doğrulanamadı');
  if (locks && locks.status === 'estimated') flags.push('kilit payı kestirim');
  return {
    ...base,
    index: optimal.status === 'solved' ? index : null,
    contributions,
    features,
    metrics,
    flags,
    path: optimal.path,
    gates,
    sims,
    timeLimitSec: level.timeLimitSec,
    engine: {
      greedyStatus: greedy?.status ?? 'skipped',
      optimalStatus: optimal.status,
      optimalExpanded: optimal.statesExpanded,
      scanComplete: optimal.scanComplete,
      ordersStatus: orders?.status ?? '-',
      orderMacro: orders?.macroStates ?? 0,
      orderMicro: orders?.microStates ?? 0,
      simRuns,
      optimalMs,
      ordersMs,
      simMs,
      locksMs,
    },
  };
}
