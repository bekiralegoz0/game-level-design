// Aday ölçümü ve eleme hunisi: şema → çözülebilir → en kısa çözüm → kilit → bantlar → simülasyon.
// Süre en kısa çözümden türetilir (bölüm süre bandının ortası × tahmini en kısa süre, blok başına 4–10 s içinde).
import { estimateOptimalSeconds } from '../difficulty/metrics';
import { analyzeDifficulty, type DifficultyEntry } from '../difficulty/pipeline';
import { validateLevel, type LevelRecord } from '../levels/schema';
import { lookahead, noisyGreedy } from '../sim/agents';
import type { OptimalResult } from '../solver/optimal';
import type { Range, ResolvedSpec } from './spec';

export const FUNNEL_STAGES = ['schema', 'solvable', 'optimal', 'locks', 'bands', 'sim', 'diversity'] as const;
export type Stage = (typeof FUNNEL_STAGES)[number];

export interface Evaluation {
  /** Süre güncellenmiş kopya. */
  level: LevelRecord;
  /** Şema aşamasında elendiyse null. */
  entry: DifficultyEntry | null;
  /** Elendiği aşama; 'kept' = simülasyona kadar geçti (çeşitlilik seçimi aramada). */
  stage: Stage | 'kept';
  reasons: string[];
  /** kept: bant ortasına uzaklık (< 1); bands/sim: 1 + bant uzaklığı (yakın ıskalayan); diğer aşamalarda null. */
  fitness: number | null;
  unverified: boolean;
}

export interface EvaluateOptions {
  maxStates?: number;
  timeLimitMs?: number;
  simRuns?: number;
  now?: () => number;
}

export const DEFAULT_SIM_RUNS = 50;
/** Açgözlü çözücü core tabanlı ve yavaştır; yalnız açıcı ve ghost zorunluluğu için küçük bütçeyle koşar. */
export const GREEDY_MAX_STATES = 5_000;
/** Determinizm için durum bütçeleri bağlayıcıdır; süre sınırı bunun katı kadar cömert bir emniyettir. */
export const TIME_SAFETY_FACTOR = 20;
/** Sıra taraması bütçesi; eksik tarama elemez, yalnız sıra serbestliğini belirsiz bırakır. */
export const ORDERS_MAX_MICRO = 300_000;
/** Tam kilit taraması bütçesi; aşılırsa kilit payı yalnız dikkatsiz oyunlardan kestirilir (scanLocks). */
export const LOCKS_MAX_STATES = 100_000;
/** Simülasyonda noisy25 anahtarı (Agent.name). */
export const SIM_AGENT = 'noisy25';
const MIN_SEC_PER_BLOCK = 4;
const MAX_SEC_PER_BLOCK = 10;

const mid = ([a, b]: Range): number => (a + b) / 2;

/** timeLimitSec = round(mid(timeBand) × tahmini en kısa süre), [4·N, 10·N] içine kırpılır. */
export function timeLimitFor(spec: ResolvedSpec): (level: LevelRecord, optimal: OptimalResult) => number {
  return (level, optimal) => {
    const est = estimateOptimalSeconds(level, optimal);
    const n = level.blocks.length;
    if (est === null) return level.timeLimitSec;
    const t = Math.round(mid(spec.targets.timeBand) * est);
    return Math.min(MAX_SEC_PER_BLOCK * n, Math.max(MIN_SEC_PER_BLOCK * n, t));
  };
}

/** Bant içinde 0; dışında uzaklık / bant genişliği (en az 1); null → 1. */
export function bandDistance(value: number | null | undefined, band: Range): number {
  if (value === null || value === undefined || !Number.isFinite(value)) return 1;
  const [a, b] = band;
  if (value >= a && value <= b) return 0;
  return (value < a ? a - value : value - b) / Math.max(1, b - a);
}

const fmt = (v: number | null | undefined): string => (v === null || v === undefined ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(2));

export function evaluateCandidate(level: LevelRecord, spec: ResolvedSpec, opts: EvaluateOptions = {}): Evaluation {
  const v = validateLevel(level);
  if (v.errors.length > 0) return { level, entry: null, stage: 'schema', reasons: v.errors.slice(0, 3), fitness: null, unverified: false };
  const maxStates = opts.maxStates ?? spec.maxStates;
  const timeLimitMs = (opts.timeLimitMs ?? spec.timeLimitMs) * TIME_SAFETY_FACTOR;
  const entry = analyzeDifficulty(level, {
    maxStates,
    scanMaxStates: maxStates,
    timeLimitMs,
    greedyMaxStates: Math.min(GREEDY_MAX_STATES, maxStates),
    greedyTimeLimitMs: timeLimitMs,
    stopOnUnsolvable: true,
    optimalFirst: true,
    locksMaxStates: Math.min(LOCKS_MAX_STATES, maxStates),
    simOnlyIfSolved: true,
    ordersMaxMicro: Math.min(ORDERS_MAX_MICRO, maxStates),
    ordersTimeLimitMs: timeLimitMs,
    simRuns: opts.simRuns ?? DEFAULT_SIM_RUNS,
    agents: [noisyGreedy(0.25), lookahead(2)],
    timeLimitFor: timeLimitFor(spec),
    ...(opts.now ? { now: opts.now } : {}),
  });
  const timed: LevelRecord = { ...level, timeLimitSec: entry.timeLimitSec };
  const base = { level: timed, entry, fitness: null, unverified: false };
  const flags = entry.flags;
  if (flags.includes('çözümsüz') || flags.some((f) => f.startsWith('HATALI') && f !== 'HATALI: kilit')) return { ...base, stage: 'solvable', reasons: flags.slice() };
  if (flags.includes('doğrulanamadı')) return { ...base, stage: 'optimal', reasons: ['en kısa çözüm bütçede doğrulanamadı'], unverified: true };
  if (flags.includes('HATALI: kilit') || flags.includes('açılamayan kapı')) return { ...base, stage: 'locks', reasons: flags.filter((f) => f === 'HATALI: kilit' || f === 'açılamayan kapı') };
  const m = entry.metrics;
  if (!m) return { ...base, stage: 'solvable', reasons: ['metrik yok'] };
  // Tüm bant mesafeleri birlikte hesaplanır: aşama ilk başarısız olan (locks → bands → sim), uygunluk toplam mesafe.
  // Böylece yakın ıskalayanlar her eksende tırmanabilir (örn. kilit payı 0 ama ghost zorunluluğu da eksik).
  const t = spec.targets;
  const reasons: string[] = [];
  let distance = 0;
  let stage: Stage | 'kept' = 'kept';
  const add = (st: Stage, d: number, text: string): void => {
    if (d > 0) {
      distance += d;
      reasons.push(text);
      if (stage === 'kept') stage = st;
    }
  };
  if (m.locksStatus === 'partial') return { ...base, stage: 'locks', reasons: ['kilit payı bütçede doğrulanamadı'], unverified: true };
  if ((m.locksStatus === 'complete' || m.locksStatus === 'estimated') && m.lockShare !== null) {
    add('locks', bandDistance(m.lockShare, t.lockShare), `kilit payı ${fmt(m.lockShare)}, bant [${t.lockShare.join(', ')}]`);
  }
  add('bands', bandDistance(m.repositions, t.repositions), `yer değiştirme ${fmt(m.repositions)}, bant [${t.repositions.join(', ')}]`);
  if (t.openersMax !== null) add('bands', Math.max(0, m.openers - t.openersMax), `açıcı ${m.openers}, en çok ${t.openersMax}`);
  if (t.ghostRequired !== null) add('bands', m.ghostRequired === t.ghostRequired ? 0 : 1, `ghost zorunlu ${m.ghostRequired === null ? 'bilinmiyor' : m.ghostRequired ? 'evet' : 'hayır'}, istenen ${t.ghostRequired ? 'evet' : 'hayır'}`);
  add('bands', bandDistance(m.timeBudgetRatio, t.timeBand), `süre oranı ${fmt(m.timeBudgetRatio)}, bant [${t.timeBand.join(', ')}]`);
  add('bands', bandDistance(entry.index, t.indexBand), `indeks ${fmt(entry.index)}, bant [${t.indexBand.join(', ')}]`);
  const pass = m.simPass[SIM_AGENT] ?? null;
  add('sim', bandDistance(pass, t.simNoisyPass), `dalgın geçme ${fmt(pass)}, bant [${t.simNoisyPass.join(', ')}]`);
  // Bant dışı adayın uygunluğu 1 + toplam uzaklık: bantta kalanlar (uygunluk < 1) her zaman önce gelir.
  if (stage !== 'kept') return { ...base, stage, reasons, fitness: 1 + distance };
  const fitness = Math.abs(mid(t.simNoisyPass) - (pass ?? 0)) + Math.abs(mid(t.indexBand) - (entry.index ?? 0)) / 10;
  return { ...base, stage: 'kept', reasons: [], fitness };
}
