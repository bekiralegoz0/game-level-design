// Koşu: bir ajanı bir level'da çok kez oynatır, geçme oranı ve dağılımları özetler. Saf: saat ve Math.random yok.
import type { LevelDef } from '../core/types';
import type { Agent, LastMove } from './agents';
import { AGENTS } from './agents';
import { exitableCount, fastSimEngine, movableCount, type SimEngine, type SimMove } from './engine';
import { mulberry32, pick } from './rng';
import { DEFAULT_TIME_MODEL, moveSeconds, type TimeModel } from './timeModel';

export type RunOutcome = 'win' | 'timeout' | 'limit' | 'nomove';

export interface RunRecord {
  outcome: RunOutcome;
  moves: number;
  timeSec: number;
  exited: number;
  stuck: boolean;
  /** Takılma anında çıkmış blok kimlikleri. */
  stuckAt: string[] | null;
  firstTouch: string;
  firstExit: string | null;
  trace?: SimMove[];
}

export interface StuckPoint {
  exited: string[];
  count: number;
}

export interface SimSummary {
  agent: string;
  label: string;
  runs: number;
  passRate: number;
  /** Kazanan koşularda medyan hamle; kazanan yoksa null. */
  medianMoves: number | null;
  /** Kazanan koşularda medyan (hamle − en kısa çözüm); en kısa çözüm verilmediyse null. */
  medianWastedMoves: number | null;
  medianTimeSec: number | null;
  timeouts: number;
  limits: number;
  stuckRuns: number;
  stuckPoints: StuckPoint[];
  /** Kaybeden koşularda medyan çıkmış blok. */
  medianExitedOnLoss: number | null;
  firstTouch: Record<string, number>;
  firstExit: Record<string, number>;
  records?: RunRecord[];
}

export interface RunOptions {
  runs?: number;
  seed?: number;
  engine?: SimEngine;
  timeModel?: TimeModel;
  optimalMoves?: number | null;
  maxMoves?: number;
  /** Her koşunun hamle izini sakla (test). */
  trace?: boolean;
  /** Koşu kayıtlarını özete ekle. */
  keepRecords?: boolean;
  /** runAllAgents için ajan listesi; varsayılan AGENTS. */
  agents?: Agent[];
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export function runOnce(level: LevelDef, agent: Agent, engine: SimEngine, seed: number, opts: Required<Pick<RunOptions, 'timeModel' | 'maxMoves' | 'trace'>>): RunRecord {
  const rng = mulberry32(seed);
  engine.reset();
  const limit = level.timeLimitSec;
  const seen = new Map<string, number>();
  let elapsed = 0;
  let moves = 0;
  let stuck = false;
  let stuckAt: string[] | null = null;
  let first = true;
  let firstTouch = '';
  let firstExit: string | null = null;
  let last: LastMove | null = null;
  const trace: SimMove[] = [];
  let outcome: RunOutcome = 'limit';
  while (moves < opts.maxMoves) {
    const list = engine.moves();
    if (list.length === 0) {
      outcome = 'nomove';
      break;
    }
    const key = engine.key();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    let m: SimMove;
    if (count >= 3) {
      if (!stuck) {
        stuck = true;
        stuckAt = engine.blockIds.filter((_, b) => engine.positionOf(b) === -1);
      }
      m = pick(rng, list);
    } else {
      m = agent.choose(engine, list, rng, last);
    }
    const dt = moveSeconds(opts.timeModel, m.exit, movableCount(list), first);
    first = false;
    elapsed += dt;
    moves++;
    if (moves === 1) firstTouch = engine.blockIds[m.block]!;
    last = { block: m.block, from: engine.positionOf(m.block) };
    engine.push(m);
    if (opts.trace) trace.push(m);
    if (m.exit && firstExit === null) firstExit = engine.blockIds[m.block]!;
    const won = engine.exitedCount() === engine.blockCount;
    if (elapsed > limit) {
      // Sınırı aşan hamle çıkışsa sayılır (RULES §12); kazandırmıyorsa süre bitti.
      outcome = m.exit && won ? 'win' : 'timeout';
      break;
    }
    if (won) {
      outcome = 'win';
      break;
    }
  }
  const rec: RunRecord = {
    outcome,
    moves,
    timeSec: Math.min(elapsed, limit + 5),
    exited: engine.exitedCount(),
    stuck,
    stuckAt,
    firstTouch,
    firstExit,
  };
  if (opts.trace) rec.trace = trace;
  void exitableCount;
  return rec;
}

export function runAgent(level: LevelDef, agent: Agent, options: RunOptions = {}): SimSummary {
  const runs = options.runs ?? 200;
  const seed = options.seed ?? 1;
  const engine = options.engine ?? fastSimEngine(level);
  const opts = { timeModel: options.timeModel ?? DEFAULT_TIME_MODEL, maxMoves: options.maxMoves ?? 300, trace: options.trace ?? false };
  const records: RunRecord[] = [];
  for (let r = 0; r < runs; r++) records.push(runOnce(level, agent, engine, seed * 1000 + r, opts));
  const wins = records.filter((x) => x.outcome === 'win');
  const losses = records.filter((x) => x.outcome !== 'win');
  const stuckMap = new Map<string, StuckPoint>();
  for (const x of records) {
    if (!x.stuckAt) continue;
    const key = x.stuckAt.join(',');
    const p = stuckMap.get(key) ?? { exited: x.stuckAt, count: 0 };
    p.count++;
    stuckMap.set(key, p);
  }
  const hist = (pickId: (x: RunRecord) => string | null): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const x of records) {
      const id = pickId(x);
      if (id === null || id === '') continue;
      out[id] = (out[id] ?? 0) + 1;
    }
    return out;
  };
  const summary: SimSummary = {
    agent: agent.name,
    label: agent.label,
    runs,
    passRate: runs === 0 ? 0 : wins.length / runs,
    medianMoves: median(wins.map((x) => x.moves)),
    medianWastedMoves: options.optimalMoves === null || options.optimalMoves === undefined ? null : median(wins.map((x) => x.moves - options.optimalMoves!)),
    medianTimeSec: median(wins.map((x) => x.timeSec)),
    timeouts: records.filter((x) => x.outcome === 'timeout').length,
    limits: records.filter((x) => x.outcome === 'limit' || x.outcome === 'nomove').length,
    stuckRuns: records.filter((x) => x.stuck).length,
    stuckPoints: [...stuckMap.values()].sort((a, b) => b.count - a.count).slice(0, 5),
    medianExitedOnLoss: median(losses.map((x) => x.exited)),
    firstTouch: hist((x) => x.firstTouch),
    firstExit: hist((x) => x.firstExit),
  };
  if (options.keepRecords || options.trace) summary.records = records;
  return summary;
}

export function runAllAgents(level: LevelDef, options: RunOptions = {}): SimSummary[] {
  const engine = options.engine ?? fastSimEngine(level);
  return (options.agents ?? AGENTS).map((a) => runAgent(level, a, { ...options, engine }));
}
