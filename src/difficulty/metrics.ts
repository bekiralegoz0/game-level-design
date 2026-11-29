// Level metrikleri: çözücü, sıra grafiği, kapı yapısı ve simülasyon çıktılarından tek bir düz nesne.
// Özellikler (features.ts) buradan türetilir. Saf: dosya ve saat yok.
import type { LevelDef } from '../core/types';
import { fastSimEngine, movableCount } from '../sim/engine';
import type { SimSummary } from '../sim/run';
import { DEFAULT_TIME_MODEL, moveSeconds, type TimeModel } from '../sim/timeModel';
import type { GateReport } from '../solver/gates';
import type { OptimalResult } from '../solver/optimal';
import type { OrderGraph } from '../solver/orders';
import type { SolveResult } from '../solver/solve';
import type { LockReport } from '../solver/locks';
import { hasLockingElements } from '../core/ghost';

export interface DecisionStep {
  step: number;
  blockId: string;
  movesAvailable: number;
  optimalMoves: number | null;
}

export interface LevelMetrics {
  blocks: number;
  exits: number;
  ghosts: number;
  iceDoors: number;
  /** Flip Door sayısı (RULES §14). */
  flipDoors: number;
  shutters: number;
  timeLimitSec: number;
  /** Açılışta çıkabilen blok (açgözlü çözücü). */
  openers: number;
  solvable: boolean | null;
  ghostRequired: boolean | null;
  optimalMoves: number | null;
  repositions: number | null;
  lowerBound: number | null;
  decisionSteps: number;
  decisions: DecisionStep[];
  /** Karar adımlarında ortalama (1 − en kısada kalan / toplam seçenek); karar adımı yoksa null. */
  optionRatio: number | null;
  forcedShare: number | null;
  optimalStates: number | null;
  minGhostPasses: number | null;
  ghostPassesInPath: number | null;
  optimalOrderFreedom: number | null;
  /** Sıra grafiği (adım başına en fazla R yer değiştirme). */
  orderFreedom: number | null;
  exitOrdersTotal: number | null;
  maxExitOrders: number | null;
  mustPrecede: number;
  deadEnds: number;
  orderMaxRepos: number | null;
  gates: number;
  gateDebt: number;
  gatesUnreachable: number;
  /** En kısa yolun süre modeline göre tahmini süresi (s). */
  estimatedOptimalSec: number | null;
  /** timeLimitSec / estimatedOptimalSec. */
  timeBudgetRatio: number | null;
  simPass: Record<string, number>;
  simMedianTimeSec: Record<string, number | null>;
  simMedianWasted: Record<string, number | null>;
  simStuckRuns: Record<string, number>;
  /** Kilit payı (RULES §5, §13): kilitleyen öğe yoksa 0; tarama bütçeyi aştıysa null. */
  lockShare: number | null;
  locksStatus: 'complete' | 'estimated' | 'partial' | 'none' | 'skipped';
}

export interface MetricParts {
  locks?: LockReport | null;
  greedy: SolveResult | null;
  optimal: OptimalResult | null;
  orders: OrderGraph | null;
  gates: GateReport | null;
  sims: SimSummary[] | null;
  timeModel?: TimeModel;
}

/** En kısa yolu simülasyon motorunda oynatıp süre modeliyle toplar. */
export function estimateOptimalSeconds(level: LevelDef, optimal: OptimalResult, model: TimeModel = DEFAULT_TIME_MODEL): number | null {
  if (optimal.status !== 'solved') return null;
  const engine = fastSimEngine(level);
  const index = new Map(engine.blockIds.map((id, i) => [id, i] as const));
  let total = 0;
  let first = true;
  for (const st of optimal.path) {
    const moves = engine.moves();
    total += moveSeconds(model, st.kind === 'exit', movableCount(moves), first);
    first = false;
    const b = index.get(st.blockId);
    if (b === undefined) return null;
    const to = st.kind === 'exit' ? -1 : st.y! * level.width + st.x!;
    const m = moves.find((x) => x.block === b && x.exit === (st.kind === 'exit') && (st.kind === 'exit' || x.to === to));
    if (!m) return null;
    engine.push(m);
  }
  return total;
}

export function computeLevelMetrics(level: LevelDef, parts: MetricParts): LevelMetrics {
  const { greedy, optimal, orders, gates, sims } = parts;
  const o = optimal && optimal.status === 'solved' ? optimal : null;
  const decisions: DecisionStep[] = [];
  o?.steps.forEach((st, i) => {
    if (st.decision) decisions.push({ step: i + 1, blockId: st.blockId, movesAvailable: st.movesAvailable, optimalMoves: st.optimalMoves });
  });
  const ratios = decisions.filter((d) => d.optimalMoves !== null && d.movesAvailable > 0).map((d) => 1 - d.optimalMoves! / d.movesAvailable);
  const est = o ? estimateOptimalSeconds(level, o, parts.timeModel ?? DEFAULT_TIME_MODEL) : null;
  const simPass: Record<string, number> = {};
  const simMedianTimeSec: Record<string, number | null> = {};
  const simMedianWasted: Record<string, number | null> = {};
  const simStuckRuns: Record<string, number> = {};
  for (const s of sims ?? []) {
    simPass[s.agent] = s.passRate;
    simMedianTimeSec[s.agent] = s.medianTimeSec;
    simMedianWasted[s.agent] = s.medianWastedMoves;
    simStuckRuns[s.agent] = s.stuckRuns;
  }
  const solvable = optimal ? (optimal.status === 'solved' ? true : optimal.status === 'unsolvable' ? false : null) : greedy ? (greedy.status === 'solved' ? true : greedy.status === 'unsolvable' ? false : null) : null;
  return {
    blocks: level.blocks.length,
    exits: level.exits.length,
    ghosts: level.blocks.filter((b) => b.ghost).length,
    iceDoors: level.exits.filter((e) => (e.iceCount ?? 0) > 0).length,
    flipDoors: level.exits.filter((e) => e.flip === true).length,
    shutters: (level.shutters ?? []).length,
    timeLimitSec: level.timeLimitSec,
    openers: greedy?.openingExitable ?? 0,
    solvable,
    ghostRequired: greedy?.ghostRequired ?? null,
    optimalMoves: o?.moves ?? null,
    repositions: o?.repositions ?? null,
    lowerBound: optimal ? optimal.lowerBound : null,
    decisionSteps: o?.decisionSteps ?? 0,
    decisions,
    optionRatio: ratios.length === 0 ? null : ratios.reduce((a, b) => a + b, 0) / ratios.length,
    forcedShare: o?.forcedShare ?? null,
    optimalStates: o?.optimalStates ?? null,
    minGhostPasses: o?.minGhostPasses ?? null,
    ghostPassesInPath: o?.ghostPassesInPath ?? null,
    optimalOrderFreedom: o?.orderFreedom ?? null,
    orderFreedom: orders?.orderFreedom ?? null,
    exitOrdersTotal: orders?.exitOrdersTotal ?? null,
    maxExitOrders: orders?.maxExitOrders ?? null,
    mustPrecede: orders?.mustPrecede.length ?? 0,
    deadEnds: orders?.deadEnds.length ?? 0,
    orderMaxRepos: orders?.maxRepos ?? null,
    gates: gates?.gates.length ?? 0,
    gateDebt: gates ? gates.gates.reduce((a, g) => a + g.debt, 0) : 0,
    gatesUnreachable: gates ? gates.gates.filter((g) => !g.reachable).length : 0,
    estimatedOptimalSec: est,
    timeBudgetRatio: est === null || est <= 0 ? null : level.timeLimitSec / est,
    simPass,
    simMedianTimeSec,
    simMedianWasted,
    simStuckRuns,
    lockShare: parts.locks ? parts.locks.lockShare : hasLockingElements(level) ? null : 0,
    locksStatus: parts.locks ? parts.locks.status : hasLockingElements(level) ? 'skipped' : 'none',
  };
}
