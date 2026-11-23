// Simülasyon motoru arayüzü. Ajanlar yalnız bu arayüzü görür: hamle listesi her iki motorda da aynı kanonik
// sırada gelir (blok, önce çıkış, sonra hedef hücre), böylece aynı tohum aynı izi üretir.
// fastSimEngine: src/engine (araç). coreSimEngine: src/core ayrık hamle API'si (test referansı).
import { createGame } from '../core/board';
import { applyExit, applyMove, blockMoves } from '../core/moves';
import type { GameState, LevelDef } from '../core/types';
import { EXITED, applyMoveInPlace, cloneState, compileLevel, createMoveList, createWorkspace, fromCoreState, generateMoves, initialState, type CompiledLevel, type FastState } from '../engine';

export interface SimMove {
  block: number;
  exit: boolean;
  /** Hedef sol üst hücre dizini; çıkış için -1. */
  to: number;
}

export interface SimEngine {
  readonly blockCount: number;
  readonly blockIds: string[];
  readonly width: number;
  reset(): void;
  /** Kanonik sırada hamleler; blok başına en fazla bir çıkış hamlesi. */
  moves(): SimMove[];
  push(m: SimMove): void;
  pop(): void;
  exitedCount(): number;
  /** Durum anahtarı (döngü tespiti); aynı sınıftaki bloklar değiştirilebilir. */
  key(): string;
  /** Bloğun şu anki sol üst hücre dizini; çıkmışsa -1. */
  positionOf(block: number): number;
}

export function sortMoves(list: SimMove[]): SimMove[] {
  return list.sort((a, b) => a.block - b.block || Number(b.exit) - Number(a.exit) || a.to - b.to);
}

/** Çıkabilen farklı blok sayısı. */
export function exitableCount(moves: SimMove[]): number {
  let n = 0;
  for (const m of moves) if (m.exit) n++;
  return n;
}

/** Hareket edebilen farklı blok sayısı. */
export function movableCount(moves: SimMove[]): number {
  let n = 0;
  let last = -1;
  for (const m of moves) {
    if (m.block !== last) {
      n++;
      last = m.block;
    }
  }
  return n;
}

export function fastSimEngine(level: LevelDef): SimEngine {
  const cl: CompiledLevel = compileLevel(level);
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const state: FastState = initialState(cl);
  const stack: { block: number; from: number }[] = [];
  return {
    blockCount: cl.blockCount,
    blockIds: cl.blockIds,
    width: cl.width,
    reset() {
      const init = initialState(cl);
      state.pos.set(init.pos);
      state.exitedCount = 0;
      state.hi = init.hi;
      state.lo = init.lo;
      stack.length = 0;
    },
    moves() {
      generateMoves(cl, state, ws, ml);
      const out: SimMove[] = [];
      const exitSeen = new Uint8Array(cl.blockCount);
      for (let i = 0; i < ml.count; i++) {
        const b = ml.block[i]!;
        if (ml.to[i] === EXITED) {
          if (exitSeen[b] === 1) continue;
          exitSeen[b] = 1;
          out.push({ block: b, exit: true, to: -1 });
        } else {
          out.push({ block: b, exit: false, to: ml.to[i]! });
        }
      }
      return sortMoves(out);
    },
    push(m) {
      stack.push({ block: m.block, from: state.pos[m.block]! });
      applyMoveInPlace(cl, state, m.block, m.exit ? EXITED : m.to);
    },
    pop() {
      const last = stack.pop();
      if (!last) throw new Error('Geri alınacak hamle yok');
      if (state.pos[last.block] === EXITED) state.exitedCount--;
      applyMoveInPlace(cl, state, last.block, last.from);
    },
    exitedCount: () => state.exitedCount,
    key: () => `${state.hi},${state.lo}`,
    positionOf: (b) => state.pos[b]!,
  };
}

export function coreSimEngine(level: LevelDef): SimEngine {
  const cl = compileLevel(level);
  const width = level.width;
  const stack: GameState[] = [];
  let state = createGame(level);
  const ids = state.blocks.map((b) => b.id);
  return {
    blockCount: ids.length,
    blockIds: ids,
    width,
    reset() {
      state = createGame(level);
      stack.length = 0;
    },
    moves() {
      const out: SimMove[] = [];
      state.blocks.forEach((b, i) => {
        if (b.exited) return;
        const m = blockMoves(state, b.id);
        if (m.exits.length > 0) out.push({ block: i, exit: true, to: -1 });
        for (const p of m.positions) out.push({ block: i, exit: false, to: p.y * width + p.x });
      });
      return sortMoves(out);
    },
    push(m) {
      stack.push(state);
      const id = ids[m.block]!;
      if (m.exit) state = applyExit(state, id);
      else {
        const x = m.to % width;
        state = applyMove(state, id, x, (m.to - x) / width);
      }
    },
    pop() {
      const prev = stack.pop();
      if (!prev) throw new Error('Geri alınacak hamle yok');
      state = prev;
    },
    exitedCount: () => state.exitedCount,
    key() {
      const f = fromCoreState(cl, state);
      return `${f.hi},${f.lo}`;
    },
    positionOf(b) {
      const blk = state.blocks[b]!;
      return blk.exited ? -1 : blk.y * width + blk.x;
    },
  };
}

/** Testler için: hızlı motor durumunu core durumuna çevirmeye gerek kalmadan kimlik sırası aynı mı. */
export function sameBlockOrder(a: SimEngine, b: SimEngine): boolean {
  return a.blockIds.join('|') === b.blockIds.join('|');
}

export { cloneState };
