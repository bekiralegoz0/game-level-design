// Hamle kaydı metrikleri: ilk dokunulan blok, boşa hamle, hamle / en kısa, ilk çıkışa kadar, takılma noktaları, ısı.
// Saf fonksiyonlar; kırpılmış ya da bozuk kayıtlar hamle dizisi metriklerinin dışında tutulur.
import { createGame } from '../core/board';
import { exitableBlocks } from '../core/moves';
import type { LevelDef } from '../core/types';
import type { MoveLogEntry } from '../game/movelog';
import { median, type AnalysisEvent } from './metrics';

export interface AttemptLog {
  event: AnalysisEvent;
  log: MoveLogEntry[];
  /** Hiç giriş düşmedi: hamle dizisi tam. */
  complete: boolean;
}

/** Hamle kaydı taşıyan level_end satırları. Bozuk (null) kayıtlar atlanır. */
export function attemptLogs(events: AnalysisEvent[]): AttemptLog[] {
  return events
    .filter((e) => e.event === 'level_end' && Array.isArray(e.moveLog))
    .map((e) => ({ event: e, log: e.moveLog!, complete: (e.moveLogDropped ?? 0) === 0 }));
}

function blockShape(level: LevelDef, blockId: string): { shape: { x: number; y: number }[]; color: string } | null {
  const def = level.blocks.find((b) => b.id === blockId);
  if (!def || def.cells.length === 0) return null;
  const minX = Math.min(...def.cells.map((c) => c.x));
  const minY = Math.min(...def.cells.map((c) => c.y));
  return { shape: def.cells.map((c) => ({ x: c.x - minX, y: c.y - minY })), color: def.color };
}

const gap = (lo1: number, hi1: number, lo2: number, hi2: number): number => Math.max(0, lo2 - hi1, lo1 - hi2);

/**
 * Bloğun kendi rengindeki en yakın çıkışa uzaklığı: eksenel hücre (ön kenar çıkış hücresine gelene kadar)
 * artı yanal hücre (blok şeridi çıkış şeridiyle örtüşene kadar). Engeller yok sayılır; açıklanabilir bir ölçü.
 */
export function exitDistance(level: LevelDef, blockId: string, pos: [number, number]): number | null {
  const b = blockShape(level, blockId);
  if (!b) return null;
  const xs = b.shape.map((c) => c.x + pos[0]);
  const ys = b.shape.map((c) => c.y + pos[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  let best: number | null = null;
  for (const exit of level.exits) {
    if (exit.color !== b.color) continue;
    const span = exit.length - 1;
    let d: number;
    if (exit.side === 'left') d = Math.max(0, minX - exit.x) + gap(minY, maxY, exit.y, exit.y + span);
    else if (exit.side === 'right') d = Math.max(0, exit.x - maxX) + gap(minY, maxY, exit.y, exit.y + span);
    else if (exit.side === 'top') d = Math.max(0, minY - exit.y) + gap(minX, maxX, exit.x, exit.x + span);
    else d = Math.max(0, exit.y - maxY) + gap(minX, maxX, exit.x, exit.x + span);
    if (best === null || d < best) best = d;
  }
  return best;
}

export interface WastedBreakdown {
  entries: number;
  noop: number;
  away: number;
  back: number;
  ratio: number | null;
}

/**
 * Boşa hamle payı: yerinde bırakma, çıkıştan uzaklaşan hamle (d(to) > d(from)) ve daha önce durulan
 * hücreye geri dönüş. Yanal (uzaklığı değiştirmeyen) hamle nötrdür.
 */
export function wastedMoves(level: LevelDef, log: MoveLogEntry[]): WastedBreakdown {
  const rested = new Map<string, Set<string>>();
  for (const b of level.blocks) {
    const minX = Math.min(...b.cells.map((c) => c.x));
    const minY = Math.min(...b.cells.map((c) => c.y));
    rested.set(b.id, new Set([`${minX},${minY}`]));
  }
  let noop = 0;
  let away = 0;
  let back = 0;
  for (const e of log) {
    if (e.k === 'noop') {
      noop++;
      continue;
    }
    if (e.k !== 'move') continue;
    const key = `${e.to[0]},${e.to[1]}`;
    const seen = rested.get(e.b) ?? new Set<string>();
    if (seen.has(key)) back++;
    else {
      const dFrom = exitDistance(level, e.b, e.from);
      const dTo = exitDistance(level, e.b, e.to);
      if (dFrom !== null && dTo !== null && dTo > dFrom) away++;
    }
    seen.add(key);
    rested.set(e.b, seen);
  }
  const wasted = noop + away + back;
  return { entries: log.length, noop, away, back, ratio: log.length > 0 ? wasted / log.length : null };
}

export interface FirstTouchRow {
  block: string;
  count: number;
  share: number;
  /** Açılışta çıkabilen blok. */
  opener: boolean;
}

export interface StuckPoint {
  /** `blok@x,y` ya da son bekleme için `blok@x,y (son)`. */
  key: string;
  count: number;
  medianWaitMs: number;
}

export interface MoveLogStats {
  attempts: number;
  complete: number;
  truncated: number;
  /** Kota yüzünden silinen kayıt sayısı (moveLogDropped = -1). */
  shed: number;
  firstTouch: FirstTouchRow[];
  /** Açılışta çıkabilen bloklar. */
  openers: string[];
  wastedWin: number | null;
  wastedLoss: number | null;
  /** Kazananlarda (hamle + çıkış) / en kısa çözüm; en kısa bilinmiyorsa null. */
  excessMoves: number | null;
  /** Kazananlarda yer değiştirme − en kısa çözümdeki yer değiştirme. */
  repositionExcess: number | null;
  timeToFirstExitMs: number | null;
  movesBeforeFirstExit: number | null;
  stuckPoints: StuckPoint[];
  /** Son beklemesi deneme süresinin dörtte birini aşan kayıpların payı. */
  frozenShare: number | null;
  /** Blok başına deneme başına dokunuş. */
  touchHeat: Record<string, number>;
  /** Bırakılan hücre başına hamle sayısı (`x,y`). */
  parkHeat: Record<string, number>;
}

export interface OptimalHint {
  moves: number | null;
  repositions: number | null;
}

const FROZEN_SHARE = 0.25;
const TOP_STUCK = 3;

/** Bir grubun (level, sürüm, varyant) hamle kayıtlarından metrikler; kayıt yoksa null. */
export function levelMoveLogStats(events: AnalysisEvent[], level: LevelDef, optimal: OptimalHint = { moves: null, repositions: null }): MoveLogStats | null {
  const logs = attemptLogs(events);
  const shed = events.filter((e) => e.event === 'level_end' && e.moveLogDropped === -1).length;
  if (logs.length === 0) return null;
  const complete = logs.filter((l) => l.complete);
  const wins = complete.filter((l) => l.event.result === 'win');
  const losses = complete.filter((l) => l.event.result === 'fail_time');
  let openers: string[] = [];
  try {
    openers = exitableBlocks(createGame(level));
  } catch {
    openers = [];
  }

  const firstCounts = new Map<string, number>();
  for (const l of complete) {
    const first = l.log[0];
    if (first) firstCounts.set(first.b, (firstCounts.get(first.b) ?? 0) + 1);
  }
  const firstTouch: FirstTouchRow[] = [...firstCounts.entries()]
    .map(([block, count]) => ({ block, count, share: count / complete.length, opener: openers.includes(block) }))
    .sort((a, b) => b.count - a.count || a.block.localeCompare(b.block));

  const wastedOf = (list: AttemptLog[]): number | null => median(list.map((l) => wastedMoves(level, l.log).ratio).filter((v): v is number => v !== null));
  const movesOf = (log: MoveLogEntry[]): number => log.filter((e) => e.k === 'move' || e.k === 'exit').length;
  const excess = optimal.moves ? median(wins.map((l) => movesOf(l.log) / optimal.moves!)) : null;
  const repositionExcess = optimal.repositions !== null ? median(wins.map((l) => l.log.filter((e) => e.k === 'move').length - optimal.repositions!)) : null;

  const firstExitTimes: number[] = [];
  const movesBefore: number[] = [];
  for (const l of complete) {
    const idx = l.log.findIndex((e) => e.k === 'exit');
    if (idx < 0) continue;
    firstExitTimes.push(l.log[idx]!.t);
    movesBefore.push(l.log.slice(0, idx).filter((e) => e.k === 'move').length);
  }

  const waits = new Map<string, number[]>();
  let frozen = 0;
  for (const l of losses) {
    const log = l.log;
    for (let i = 1; i < log.length; i++) {
      const prev = log[i - 1]!;
      const key = `${prev.b}@${prev.to[0]},${prev.to[1]}`;
      waits.set(key, [...(waits.get(key) ?? []), log[i]!.t - prev.t]);
    }
    const last = log[log.length - 1];
    const duration = l.event.durationMs ?? 0;
    if (last && duration > 0) {
      const tail = duration - last.t;
      const key = `${last.b}@${last.to[0]},${last.to[1]} (son)`;
      waits.set(key, [...(waits.get(key) ?? []), tail]);
      if (tail > duration * FROZEN_SHARE) frozen++;
    }
  }
  const stuckPoints: StuckPoint[] = [...waits.entries()]
    .map(([key, list]) => ({ key, count: list.length, medianWaitMs: median(list) ?? 0 }))
    .sort((a, b) => b.count * b.medianWaitMs - a.count * a.medianWaitMs || a.key.localeCompare(b.key))
    .slice(0, TOP_STUCK);

  const touchHeat: Record<string, number> = {};
  const parkHeat: Record<string, number> = {};
  for (const l of complete) {
    for (const e of l.log) {
      touchHeat[e.b] = (touchHeat[e.b] ?? 0) + 1;
      if (e.k === 'move') {
        const key = `${e.to[0]},${e.to[1]}`;
        parkHeat[key] = (parkHeat[key] ?? 0) + 1;
      }
    }
  }
  for (const k of Object.keys(touchHeat)) touchHeat[k] = touchHeat[k]! / complete.length;

  return {
    attempts: logs.length,
    complete: complete.length,
    truncated: logs.length - complete.length,
    shed,
    firstTouch,
    openers,
    wastedWin: wastedOf(wins),
    wastedLoss: wastedOf(losses),
    excessMoves: excess,
    repositionExcess,
    timeToFirstExitMs: median(firstExitTimes),
    movesBeforeFirstExit: median(movesBefore),
    stuckPoints,
    frozenShare: losses.length > 0 ? frozen / losses.length : null,
    touchHeat,
    parkHeat,
  };
}

export interface AttemptStats {
  /** Hamle + çıkış sayısı. */
  moves: number;
  repositions: number;
  exits: number;
  /** moves / en kısa çözüm; en kısa bilinmiyorsa null. */
  ratio: number | null;
  wasted: WastedBreakdown;
  timeToFirstExitMs: number | null;
  /** Girişler arası ve (süre biliniyorsa) son girişten bitişe kadarki en uzun bekleme. */
  longestWaitMs: number | null;
  longestWaitAt: string | null;
  ghostPasses: number;
}

/** Tek bir denemenin hamle kaydından canlı özet (tasarımcı modu). */
export function attemptStats(level: LevelDef, log: MoveLogEntry[], optimalMoves: number | null, durationMs: number | null = null): AttemptStats {
  const exits = log.filter((e) => e.k === 'exit').length;
  const repositions = log.filter((e) => e.k === 'move').length;
  const moves = exits + repositions;
  const first = log.find((e) => e.k === 'exit');
  let longest: number | null = null;
  let at: string | null = null;
  for (let i = 1; i < log.length; i++) {
    const gap = log[i]!.t - log[i - 1]!.t;
    if (longest === null || gap > longest) {
      longest = gap;
      at = `${log[i - 1]!.b}@${log[i - 1]!.to[0]},${log[i - 1]!.to[1]}`;
    }
  }
  const last = log[log.length - 1];
  if (last && durationMs !== null) {
    const tail = durationMs - last.t;
    if (longest === null || tail > longest) {
      longest = tail;
      at = `${last.b}@${last.to[0]},${last.to[1]} (son)`;
    }
  }
  return {
    moves,
    repositions,
    exits,
    ratio: optimalMoves ? moves / optimalMoves : null,
    wasted: wastedMoves(level, log),
    timeToFirstExitMs: first ? first.t : null,
    longestWaitMs: longest,
    longestWaitAt: at,
    ghostPasses: log.filter((e) => e.ghostPass).length,
  };
}
