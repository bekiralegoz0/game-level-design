// Analiz metrikleri. Saf fonksiyonlar; olaylar Sheet'ten normalize edilerek gelir.
import { decodeMoveLog, type MoveLogEntry } from '../game/movelog';

export type EventName = 'session_start' | 'level_start' | 'level_end';
export type AttemptResult = 'win' | 'fail_time' | 'skip' | 'quit' | 'restart';

export interface AnalysisEvent {
  ts: number;
  playerId: string;
  sessionId: string;
  build: string;
  isTest: boolean;
  experienced: boolean | null;
  event: EventName;
  levelId?: string;
  levelVersion?: number;
  variant?: string;
  order?: number;
  attemptNo?: number;
  result?: AttemptResult;
  preTouchMs?: number | null;
  durationMs?: number;
  moves?: number;
  timeLeftMs?: number;
  blocksLeft?: number;
  exitTimesMs?: number[];
  lastGateOpenMs?: number | null;
  ghostPasses?: number;
  device?: string;
  /** Olay şeması sürümü; eski satırlarda yok (v1 sayılır). */
  schemaVersion?: number;
  /** Apps Script'in satırı aldığı an (ms). */
  receivedAt?: number;
  /** Hamle kaydı (v2). Alan yoksa undefined; alan var ama bozuksa null. */
  moveLog?: MoveLogEntry[] | null;
  /** Düşen giriş sayısı; -1 kuyruk kotası yüzünden kayıt silindi demektir. */
  moveLogDropped?: number;
}

const num = (v: unknown): number | undefined => {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const bool = (v: unknown): boolean | null => {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase();
    if (s === 'true') return true;
    if (s === 'false') return false;
  }
  return null;
};

/** Sheet satırını tipli olaya çevirir. Bilinmeyen alanlar atlanır. */
export function normalizeEvent(raw: Record<string, unknown>): AnalysisEvent {
  let exitTimes: number[] = [];
  const et = raw.exitTimesMs;
  if (Array.isArray(et)) exitTimes = et.map(Number).filter(Number.isFinite);
  else if (typeof et === 'string' && et.trim() !== '') {
    try {
      const parsed = JSON.parse(et) as unknown;
      if (Array.isArray(parsed)) exitTimes = parsed.map(Number).filter(Number.isFinite);
    } catch {
      exitTimes = [];
    }
  }
  const e: AnalysisEvent = {
    ts: num(raw.ts) ?? 0,
    playerId: String(raw.playerId ?? ''),
    sessionId: String(raw.sessionId ?? ''),
    build: String(raw.build ?? ''),
    isTest: bool(raw.isTest) ?? false,
    experienced: bool(raw.experienced),
    event: String(raw.event ?? '') as EventName,
    exitTimesMs: exitTimes,
  };
  if (raw.levelId !== undefined && raw.levelId !== '') e.levelId = String(raw.levelId);
  const lv = num(raw.levelVersion);
  if (lv !== undefined) e.levelVersion = lv;
  if (raw.variant !== undefined && raw.variant !== '') e.variant = String(raw.variant);
  const order = num(raw.order);
  if (order !== undefined) e.order = order;
  const attemptNo = num(raw.attemptNo);
  if (attemptNo !== undefined) e.attemptNo = attemptNo;
  if (raw.result !== undefined && raw.result !== '') e.result = String(raw.result) as AttemptResult;
  e.preTouchMs = num(raw.preTouchMs) ?? null;
  const d = num(raw.durationMs);
  if (d !== undefined) e.durationMs = d;
  const mv = num(raw.moves);
  if (mv !== undefined) e.moves = mv;
  const tl = num(raw.timeLeftMs);
  if (tl !== undefined) e.timeLeftMs = tl;
  const bl = num(raw.blocksLeft);
  if (bl !== undefined) e.blocksLeft = bl;
  e.lastGateOpenMs = num(raw.lastGateOpenMs) ?? null;
  const gp = num(raw.ghostPasses);
  if (gp !== undefined) e.ghostPasses = gp;
  if (raw.device !== undefined) e.device = String(raw.device);
  const sv = num(raw.schemaVersion);
  if (sv !== undefined) e.schemaVersion = sv;
  if (raw.moveLog !== undefined && raw.moveLog !== null && raw.moveLog !== '') {
    const text = typeof raw.moveLog === 'string' ? raw.moveLog : undefined;
    e.moveLog = text !== undefined && text.endsWith('#truncated') ? null : decodeMoveLog(raw.moveLog);
  }
  const dropped = num(raw.moveLogDropped);
  if (dropped !== undefined) e.moveLogDropped = dropped;
  const received = raw.receivedAt;
  if (typeof received === 'number' && Number.isFinite(received)) e.receivedAt = received;
  else if (typeof received === 'string' && received.trim() !== '') {
    const t = Date.parse(received);
    if (Number.isFinite(t)) e.receivedAt = t;
  }
  return e;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/** Doğrusal ara değerli yüzdelik (0–100). */
export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const idx = (p / 100) * (s.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return s[lo]!;
  return s[lo]! + (s[hi]! - s[lo]!) * (idx - lo);
}

/** Yeniden gönderim yüzünden çoğalan satırları atar: aynı oyuncu, oturum, olay ve zaman damgası tek satırdır. */
export function dedupeEvents(events: AnalysisEvent[]): AnalysisEvent[] {
  const seen = new Set<string>();
  const out: AnalysisEvent[] = [];
  for (const e of events) {
    const key = `${e.playerId}|${e.sessionId}|${e.event}|${e.ts}|${e.levelId ?? ''}|${e.attemptNo ?? ''}|${e.result ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out;
}

export function splitTest(events: AnalysisEvent[]): { real: AnalysisEvent[]; test: AnalysisEvent[] } {
  return { real: events.filter((e) => !e.isTest), test: events.filter((e) => e.isTest) };
}

export const groupKey = (e: AnalysisEvent): string => `${e.levelId ?? ''}|${e.levelVersion ?? ''}|${e.variant ?? ''}`;

export const SMALL_SAMPLE = 10;

export interface LevelMetrics {
  players: number;
  /** Level'ı geçen ya da geçen (skip) oyuncu sayısı. */
  resolvedPlayers: number;
  attempts: number;
  medianAttempts: number | null;
  firstTryPass: number | null;
  skipRate: number | null;
  timeLeftOnWin: { median: number | null; p10: number | null };
  midPhaseShare: number | null;
  nearMissLossRate: number | null;
  ghostUseRate: number | null;
  preTouchMedian: number | null;
  /** Kazanılan denemelerde medyan süre ve hamle (varyant karşılaştırması için). */
  winDurationMedian: number | null;
  winMovesMedian: number | null;
  wins: number;
  smallSample: boolean;
}

const RESOLVING: AttemptResult[] = ['win', 'skip'];

/** Tek bir level (ve sürüm, varyant) grubunun olaylarından metrikler. */
export function analyzeLevel(events: AnalysisEvent[]): LevelMetrics {
  const starts = events.filter((e) => e.event === 'level_start');
  const ends = events.filter((e) => e.event === 'level_end').sort((a, b) => a.ts - b.ts || (a.attemptNo ?? 0) - (b.attemptNo ?? 0));
  const players = new Set([...starts, ...ends].map((e) => e.playerId));
  const byPlayer = new Map<string, AnalysisEvent[]>();
  for (const e of ends) {
    const list = byPlayer.get(e.playerId) ?? [];
    list.push(e);
    byPlayer.set(e.playerId, list);
  }
  const attemptsToResolve: number[] = [];
  let firstTryWins = 0;
  let skippers = 0;
  for (const list of byPlayer.values()) {
    const idx = list.findIndex((e) => e.result !== undefined && RESOLVING.includes(e.result));
    if (idx >= 0) attemptsToResolve.push(idx + 1);
    if (list.some((e) => e.attemptNo === 1 && e.result === 'win')) firstTryWins++;
    if (list.some((e) => e.result === 'skip')) skippers++;
  }
  const attempts = ends.filter((e) => e.result !== 'skip');
  const wins = ends.filter((e) => e.result === 'win');
  const fails = ends.filter((e) => e.result === 'fail_time');
  const nearMiss = fails.filter((e) => (e.blocksLeft ?? Infinity) <= 2);
  const mid = ends
    .filter((e) => e.lastGateOpenMs !== null && e.lastGateOpenMs !== undefined && (e.durationMs ?? 0) > 0)
    .map((e) => (e.lastGateOpenMs as number) / (e.durationMs as number));
  const ghostUse = attempts.filter((e) => (e.ghostPasses ?? 0) >= 1);
  const preTouch = attempts.map((e) => e.preTouchMs).filter((v): v is number => typeof v === 'number');
  const n = players.size;
  const ratio = (a: number, b: number): number | null => (b > 0 ? a / b : null);
  return {
    players: n,
    resolvedPlayers: attemptsToResolve.length,
    attempts: attempts.length,
    medianAttempts: median(attemptsToResolve),
    firstTryPass: ratio(firstTryWins, n),
    skipRate: ratio(skippers, n),
    timeLeftOnWin: { median: median(wins.map((e) => e.timeLeftMs ?? 0)), p10: percentile(wins.map((e) => e.timeLeftMs ?? 0), 10) },
    midPhaseShare: median(mid),
    nearMissLossRate: ratio(nearMiss.length, fails.length),
    ghostUseRate: ratio(ghostUse.length, attempts.length),
    preTouchMedian: median(preTouch),
    winDurationMedian: median(wins.map((e) => e.durationMs ?? 0)),
    winMovesMedian: median(wins.map((e) => e.moves ?? 0)),
    wins: wins.length,
    smallSample: n < SMALL_SAMPLE,
  };
}

/** Kazanılan denemelerde çıkış sırasına göre çıkışlar arası medyan süre (ms). */
export function tempoCurve(events: AnalysisEvent[]): number[] {
  const wins = events.filter((e) => e.event === 'level_end' && e.result === 'win' && (e.exitTimesMs?.length ?? 0) > 0);
  const maxLen = Math.max(0, ...wins.map((e) => e.exitTimesMs!.length));
  const curve: number[] = [];
  for (let i = 0; i < maxLen; i++) {
    const gaps: number[] = [];
    for (const w of wins) {
      const t = w.exitTimesMs!;
      if (i < t.length) gaps.push(t[i]! - (i === 0 ? 0 : t[i - 1]!));
    }
    const m = median(gaps);
    if (m !== null) curve.push(m);
  }
  return curve;
}

export interface FunnelRow {
  levelId: string;
  order: number;
  players: number;
}

/** Her level'a ulaşan (level_start gönderen) farklı oyuncu sayısı, sıraya göre. */
export function funnel(events: AnalysisEvent[]): FunnelRow[] {
  const map = new Map<string, { order: number; players: Set<string> }>();
  for (const e of events) {
    if (e.event !== 'level_start' || !e.levelId) continue;
    const entry = map.get(e.levelId) ?? { order: e.order ?? 0, players: new Set<string>() };
    entry.players.add(e.playerId);
    map.set(e.levelId, entry);
  }
  return [...map.entries()]
    .map(([levelId, v]) => ({ levelId, order: v.order, players: v.players.size }))
    .sort((a, b) => a.order - b.order);
}
