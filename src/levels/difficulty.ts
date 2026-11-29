// levels/difficulty.json okuyucusu: kartlar ve tasarımcı modu bu dosyayı yalnızca okur.
// Alanlar `src/difficulty/pipeline.ts` içindeki DifficultyEntry ile aynıdır; burada yalnız tüketilen kısım tiplidir.
import type { RealLevelStats } from '../analysis/csv';
import type { Brief } from './schema';

export interface DifficultyGate {
  id: string;
  kind: 'ice' | 'shutter';
  count: number;
  color: string | null;
  regionSupply: string[];
  debt: number;
  reachable: boolean;
  blocksBehind: string[];
  mustExitBefore: string[];
}

export interface DifficultyMetrics {
  blocks: number;
  exits: number;
  ghosts: number;
  iceDoors: number;
  flipDoors?: number;
  shutters: number;
  timeLimitSec: number;
  openers: number;
  solvable: boolean | null;
  ghostRequired: boolean | null;
  optimalMoves: number | null;
  repositions: number | null;
  lowerBound: number | null;
  decisionSteps: number;
  forcedShare: number | null;
  minGhostPasses: number | null;
  orderFreedom: number | null;
  exitOrdersTotal: number | null;
  deadEnds: number;
  gates: number;
  gateDebt: number;
  gatesUnreachable: number;
  estimatedOptimalSec: number | null;
  timeBudgetRatio: number | null;
  simPass: Record<string, number>;
  /** Kilit payı; eski raporlarda yok. */
  lockShare?: number | null;
  locksStatus?: 'complete' | 'estimated' | 'partial' | 'none' | 'skipped';
}

export interface DifficultyLevel {
  levelId: string;
  variant: string;
  version: number;
  order: number;
  status: string;
  index: number | null;
  flags: string[];
  contributions: Record<string, number> | null;
  features: Record<string, number> | null;
  metrics: DifficultyMetrics | null;
  brief: Brief | null;
  real: RealLevelStats | null;
  gates: { gates: DifficultyGate[] } | null;
}

export interface DifficultyFile {
  generatedAt: string;
  weightsSource: string;
  levels: DifficultyLevel[];
}

/** JSON metnini okur; biçim beklenenden farklıysa null. */
export function parseDifficulty(text: string): DifficultyFile | null {
  try {
    const d = JSON.parse(text) as Partial<DifficultyFile>;
    if (!d || !Array.isArray(d.levels)) return null;
    return { generatedAt: String(d.generatedAt ?? ''), weightsSource: String(d.weightsSource ?? ''), levels: d.levels };
  } catch {
    return null;
  }
}

/** Level ve varyant için girdi; sürüm farklı olabilir (çağıran "eski veri" diye işaretler). */
export function findDifficulty(file: DifficultyFile | null, levelId: string, variant: string): DifficultyLevel | null {
  return file?.levels.find((l) => l.levelId === levelId && l.variant === variant) ?? null;
}
