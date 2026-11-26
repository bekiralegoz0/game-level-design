// Kilit taraması (RULES §5, §13): kilitleyen öğeli (sayaçlı ghost) level'da ulaşılabilir durum uzayını ileri BFS ile
// kurar, kazanılmış durumlardan geriye "canlı" yayar; kilit payı = canlı durumlardan yapılan çıkış hamlelerinin ölü
// (kazanılamaz) duruma götürenlerinin payı. Kilitleyen öğe yoksa tanım gereği 0 ('none').
import { hasLockingElements } from '../core/ghost';
import type { LevelDef } from '../core/types';
import { compileLevel, createMoveList, createWorkspace, EXITED, generateMoves, StateTable } from '../engine';
import { applyMoveInPlace, canonicalKey, cloneState, copyState, encodeMove, initialState, moveBlock, moveTo, restoreState, type FastState } from '../engine/state';

export interface LockOptions {
  maxStates?: number;
  timeLimitMs?: number;
  now?: () => number;
}

export interface LockExample {
  /** Kilide götüren çıkış sırası (blok kimlikleri); son eleman kilitleyen çıkış. */
  exits: string[];
}

export interface LockReport {
  status: 'complete' | 'partial' | 'none';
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

const DEFAULTS = { maxStates: 200_000, timeLimitMs: 10_000 };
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
  if (partial) return { ...empty('partial', null), states: table.size };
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
