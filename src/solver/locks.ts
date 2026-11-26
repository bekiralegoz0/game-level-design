// Kilit taraması (RULES §5, §13): kilitleyen öğeli (sayaçlı ghost) level'da ulaşılabilir durum uzayını ileri BFS ile
// kurar, kazanılmış durumlardan geriye "canlı" yayar; kilit payı = canlı durumlardan yapılan çıkış hamlelerinin ölü
// (kazanılamaz) duruma götürenlerinin payı. Kilitleyen öğe yoksa tanım gereği 0 ('none').
import { hasLockingElements } from '../core/ghost';
import type { LevelDef } from '../core/types';
import { compileLevel, createMoveList, createWorkspace, EXITED, generateMoves, StateTable, type CompiledLevel } from '../engine';
import { solveOptimal } from './optimal';
import { applyMoveCopy, applyMoveInPlace, canonicalKey, cloneState, copyState, encodeMove, initialState, moveBlock, moveTo, restoreState, type FastState } from '../engine/state';

export interface LockOptions {
  /** Tam tarama bütçesi; aşılırsa en kısa yol boyunca kestirime geçilir. */
  maxStates?: number;
  /** Kestirimde çıkış başına çözülebilirlik kontrolü bütçesi. */
  estimateMaxStates?: number;
  timeLimitMs?: number;
  now?: () => number;
}

export interface LockExample {
  /** Kilide götüren çıkış sırası (blok kimlikleri); son eleman kilitleyen çıkış. */
  exits: string[];
}

export interface LockReport {
  /** complete: tam tarama; estimated: en kısa çözüm yolu boyunca yanlış çıkış payı; partial: ölçülemedi; none: kilitleyen öğe yok. */
  status: 'complete' | 'estimated' | 'partial' | 'none';
  states: number;
  deadStates: number;
  /** Canlı durumlardan çıkan çıkış hamleleri ve ölü duruma götürenleri. */
  exitEdges: number;
  deadExitEdges: number;
  /** deadExitEdges / exitEdges; partial → null; none → 0. */
  lockShare: number | null;
  examples: LockExample[];
  /** İlk birkaç ölü durumun kanonik anahtarı (hata ayıklama ve rapor). */
  deadSamples: string[];
  elapsedMs: number;
}

const DEFAULTS = { maxStates: 200_000, estimateMaxStates: 50_000, timeLimitMs: 10_000 };
const MAX_EXAMPLES = 3;

export function scanLocks(level: LevelDef, options: LockOptions = {}): LockReport {
  const opts = { ...DEFAULTS, now: Date.now, ...options };
  const t0 = opts.now();
  const empty = (status: LockReport['status'], lockShare: number | null): LockReport => ({ status, states: 0, deadStates: 0, exitEdges: 0, deadExitEdges: 0, lockShare, examples: [], deadSamples: [], elapsedMs: opts.now() - t0 });
  if (!hasLockingElements(level)) return empty('none', 0);
  const cl = compileLevel(level);
  const N = cl.blockCount;
  const table = new StateTable(Math.min(opts.maxStates * 2, 1 << 21));
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const cur = cloneState(initialState(cl));
  const succ = cloneState(cur);
  const root = table.insert(cur.hi, cur.lo, -1, 0, 0);
  const deadline = t0 + opts.timeLimitMs;
  // İleri BFS: durumlar ekleme sırasında genişletilir, ardıl listeleri CSR biçiminde (succStart[idx]..succStart[idx+1]).
  const succList: number[] = [];
  const succExit: number[] = [];
  const succStart: number[] = [0];
  const won: number[] = [];
  let head = 0;
  let partial = false;
  while (head < table.size) {
    if (table.size > opts.maxStates || ((head & 1023) === 0 && opts.now() > deadline)) {
      partial = true;
      break;
    }
    const idx = head++;
    restoreState(cl, table, idx, cur);
    if (cur.exitedCount === N) {
      won.push(idx);
      succStart.push(succList.length);
      continue;
    }
    generateMoves(cl, cur, ws, ml);
    for (let i = 0; i < ml.count; i++) {
      copyState(cur, succ);
      const block = ml.block[i]!;
      const to = ml.to[i]!;
      applyMoveInPlace(cl, succ, block, to);
      let j = table.find(succ.hi, succ.lo);
      if (j < 0) j = table.insert(succ.hi, succ.lo, idx, encodeMove(block, to), table.g[idx]! + 1);
      succList.push(j);
      succExit.push(to === EXITED ? 1 : 0);
    }
    succStart.push(succList.length);
  }
  if (partial) return estimateAlongPath(level, cl, opts, t0, table.size);
  const states = table.size;
  // Geriye canlılık: ters komşuluk (CSR).
  const indeg = new Int32Array(states + 1);
  for (let s = 0; s < states; s++) {
    for (let e = succStart[s]!; e < succStart[s + 1]!; e++) {
      const t = succList[e]! + 1;
      indeg[t] = indeg[t]! + 1;
    }
  }
  for (let s = 0; s < states; s++) indeg[s + 1]! += indeg[s]!;
  const revList = new Int32Array(succList.length);
  const fill = indeg.slice(0, states);
  for (let s = 0; s < states; s++) {
    for (let e = succStart[s]!; e < succStart[s + 1]!; e++) {
      const t = succList[e]!;
      revList[fill[t]!] = s;
      fill[t] = fill[t]! + 1;
    }
  }
  const alive = new Uint8Array(states);
  const stack: number[] = [];
  for (const w of won) {
    alive[w] = 1;
    stack.push(w);
  }
  while (stack.length > 0) {
    const s = stack.pop()!;
    for (let e = indeg[s]!; e < indeg[s + 1]!; e++) {
      const p = revList[e]!;
      if (alive[p] === 0) {
        alive[p] = 1;
        stack.push(p);
      }
    }
  }
  let deadStates = 0;
  const deadSamples: string[] = [];
  for (let s = 0; s < states; s++) {
    if (alive[s] !== 0) continue;
    deadStates++;
    if (deadSamples.length < 5) {
      restoreState(cl, table, s, cur);
      deadSamples.push(`${canonicalKey(cl, cur)} (çıkmış ${cur.exitedCount})`);
    }
  }
  let exitEdges = 0;
  let deadExitEdges = 0;
  const candidates: { from: number; to: number }[] = [];
  for (let s = 0; s < states; s++) {
    if (alive[s] === 0) continue;
    for (let e = succStart[s]!; e < succStart[s + 1]!; e++) {
      if (succExit[e] !== 1) continue;
      exitEdges++;
      if (alive[succList[e]!] === 0) {
        deadExitEdges++;
        candidates.push({ from: s, to: succList[e]! });
      }
    }
  }
  candidates.sort((a, b) => table.g[a.from]! - table.g[b.from]!);
  const examples: LockExample[] = [];
  const seen = new Set<string>();
  const toState = cloneState(cur);
  for (const c of candidates) {
    const exits = exitPath(cl.blockIds, table, c.from);
    restoreState(cl, table, c.from, cur);
    restoreState(cl, table, c.to, toState);
    const block = exitingBlock(cur, toState, N);
    if (block < 0) continue;
    exits.push(cl.blockIds[block]!);
    const key = exits.join('>');
    if (seen.has(key)) continue;
    seen.add(key);
    examples.push({ exits });
    if (examples.length >= MAX_EXAMPLES) break;
  }
  return { status: 'complete', states, deadStates, exitEdges, deadExitEdges, lockShare: exitEdges === 0 ? 0 : deadExitEdges / exitEdges, examples, deadSamples, elapsedMs: opts.now() - t0 };
}

/** İki durum arasında çıkan blok: from'da tahtada, to'da çıkmış olan. */
function exitingBlock(from: FastState, to: FastState, blockCount: number): number {
  for (let b = 0; b < blockCount; b++) if (from.pos[b] !== EXITED && to.pos[b] === EXITED) return b;
  return -1;
}

/** Kökten bu duruma gelen yoldaki çıkışların blok kimlikleri. */
function exitPath(blockIds: string[], table: StateTable, idx: number): string[] {
  const out: string[] = [];
  let cur = idx;
  while (table.parent[cur]! >= 0) {
    const code = table.move[cur]!;
    if (moveTo(code) === EXITED) out.push(blockIds[moveBlock(code)]!);
    cur = table.parent[cur]!;
  }
  return out.reverse();
}

type Verdict = 'yes' | 'no' | 'unknown';

/** Bu durumdan kazanmak mümkün mü: kalan blok sayısına göre en iyi-önce arama (budama yok), bütçeli. */
function reachableWin(cl: CompiledLevel, start: FastState, maxStates: number): Verdict {
  const N = cl.blockCount;
  if (start.exitedCount === N) return 'yes';
  const table = new StateTable(Math.min(maxStates * 2, 1 << 20));
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const cur = cloneState(start);
  const succ = cloneState(start);
  const buckets: number[][] = Array.from({ length: N + 1 }, () => []);
  const root = table.insert(start.hi, start.lo, -1, 0, 0);
  buckets[N - start.exitedCount]!.push(root);
  let expanded = 0;
  for (;;) {
    let idx = -1;
    for (let r = 0; r <= N && idx < 0; r++) if (buckets[r]!.length > 0) idx = buckets[r]!.pop()!;
    if (idx < 0) return 'no';
    if (++expanded > maxStates) return 'unknown';
    restoreState(cl, table, idx, cur);
    generateMoves(cl, cur, ws, ml);
    for (let i = 0; i < ml.count; i++) {
      copyState(cur, succ);
      applyMoveInPlace(cl, succ, ml.block[i]!, ml.to[i]!);
      if (succ.exitedCount === N) return 'yes';
      if (table.find(succ.hi, succ.lo) >= 0) continue;
      const j = table.insert(succ.hi, succ.lo, idx, encodeMove(ml.block[i]!, ml.to[i]!), 0);
      buckets[N - succ.exitedCount]!.push(j);
    }
  }
}

/** Tam tarama bütçeye sığmadı: en kısa çözüm yolu boyunca her adımda mevcut çıkışların kaçı çözümsüz duruma götürüyor. */
function estimateAlongPath(level: LevelDef, cl: CompiledLevel, opts: Required<Pick<LockOptions, 'maxStates' | 'estimateMaxStates' | 'timeLimitMs'>> & { now: () => number }, t0: number, scanned: number): LockReport {
  const fail = (): LockReport => ({ status: 'partial', states: scanned, deadStates: 0, exitEdges: 0, deadExitEdges: 0, lockShare: null, examples: [], deadSamples: [], elapsedMs: opts.now() - t0 });
  const opt = solveOptimal(level, { maxStates: opts.maxStates, timeLimitMs: Math.max(1, opts.timeLimitMs - (opts.now() - t0)), scan: false, now: opts.now });
  if (opt.status !== 'solved') return fail();
  const N = cl.blockCount;
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  let state = initialState(cl);
  const exitsSoFar: string[] = [];
  let exitEdges = 0;
  let deadExitEdges = 0;
  let unknown = 0;
  const examples: LockExample[] = [];
  const deadSamples: string[] = [];
  for (const step of opt.path) {
    if (state.exitedCount === N) break;
    generateMoves(cl, state, ws, ml);
    const moves: { block: number; to: number }[] = [];
    for (let i = 0; i < ml.count; i++) moves.push({ block: ml.block[i]!, to: ml.to[i]! });
    for (const m of moves) {
      if (m.to !== EXITED) continue;
      const succ = applyMoveCopy(cl, state, m.block, m.to);
      const v = reachableWin(cl, succ, opts.estimateMaxStates);
      if (v === 'unknown') {
        unknown++;
        continue;
      }
      exitEdges++;
      if (v === 'no') {
        deadExitEdges++;
        if (examples.length < MAX_EXAMPLES) examples.push({ exits: [...exitsSoFar, cl.blockIds[m.block]!] });
        if (deadSamples.length < 5) deadSamples.push(`${canonicalKey(cl, succ)} (çıkmış ${succ.exitedCount})`);
      }
    }
    const b = cl.blockIds.indexOf(step.blockId);
    const to = step.kind === 'exit' ? EXITED : step.y! * cl.width + step.x!;
    if (step.kind === 'exit') exitsSoFar.push(step.blockId);
    state = applyMoveCopy(cl, state, b, to);
  }
  if (exitEdges === 0) return unknown > 0 ? fail() : { status: 'estimated', states: scanned, deadStates: 0, exitEdges: 0, deadExitEdges: 0, lockShare: 0, examples: [], deadSamples: [], elapsedMs: opts.now() - t0 };
  return { status: 'estimated', states: scanned, deadStates: deadExitEdges, exitEdges, deadExitEdges, lockShare: deadExitEdges / exitEdges, examples, deadSamples, elapsedMs: opts.now() - t0 };
}
