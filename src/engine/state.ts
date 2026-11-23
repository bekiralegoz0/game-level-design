// Hızlı durum: blok başına sol üst köşe hücre dizini (çıkmış: EXITED), çıkmış sayısı ve Zobrist karması.
import { createGame } from '../core/board';
import type { GameState } from '../core/types';
import { EXITED, type CompiledLevel } from './compile';
import { addHash, subHash } from './hash';
import type { StateTable } from './table';

export interface FastState {
  pos: Int16Array;
  exitedCount: number;
  hi: number;
  lo: number;
}

const posIndex = (cl: CompiledLevel, p: number): number => (p === EXITED ? cl.cells : p);

export function hashPositions(cl: CompiledLevel, pos: Int16Array): { hi: number; lo: number } {
  let hi = 0;
  let lo = 0;
  const z = cl.zobrist;
  for (let b = 0; b < cl.blockCount; b++) {
    const i = cl.classOf[b]! * z.stride + posIndex(cl, pos[b]!);
    hi = addHash(hi, z.hi[i]!);
    lo = addHash(lo, z.lo[i]!);
  }
  return { hi, lo };
}

export function initialState(cl: CompiledLevel): FastState {
  const pos = cl.startPos.slice();
  const { hi, lo } = hashPositions(cl, pos);
  return { pos, exitedCount: 0, hi, lo };
}

export function cloneState(s: FastState): FastState {
  return { pos: s.pos.slice(), exitedCount: s.exitedCount, hi: s.hi, lo: s.lo };
}

export function copyState(from: FastState, to: FastState): void {
  to.pos.set(from.pos);
  to.exitedCount = from.exitedCount;
  to.hi = from.hi;
  to.lo = from.lo;
}

/** Bloğu yeni konuma taşır (to = EXITED: çıkar). Karma artımlı güncellenir. */
export function applyMoveInPlace(cl: CompiledLevel, s: FastState, block: number, to: number): void {
  const z = cl.zobrist;
  const base = cl.classOf[block]! * z.stride;
  const from = s.pos[block]!;
  const zi = base + posIndex(cl, from);
  const zj = base + posIndex(cl, to);
  s.hi = addHash(subHash(s.hi, z.hi[zi]!), z.hi[zj]!);
  s.lo = addHash(subHash(s.lo, z.lo[zi]!), z.lo[zj]!);
  s.pos[block] = to;
  if (to === EXITED) s.exitedCount++;
}

export function applyMoveCopy(cl: CompiledLevel, s: FastState, block: number, to: number): FastState {
  const n = cloneState(s);
  applyMoveInPlace(cl, n, block, to);
  return n;
}

export const isWon = (cl: CompiledLevel, s: FastState): boolean => s.exitedCount === cl.blockCount;

/** Hamle kodu: üst 16 bit blok, alt 16 bit konum+1 (çıkış için 0). */
export const encodeMove = (block: number, to: number): number => (block << 16) | ((to + 1) & 0xffff);
export const moveBlock = (code: number): number => code >>> 16;
export const moveTo = (code: number): number => (code & 0xffff) - 1;

/**
 * Tablodaki bir girdinin durumunu ebeveyn zincirini kökten oynatarak kurar. Kök girdinin ebeveyni -1'dir;
 * durumu `base` (verilmezse level başlangıcı).
 */
export function restoreState(cl: CompiledLevel, table: StateTable, idx: number, out: FastState, base?: FastState): void {
  const chain: number[] = [];
  let cur = idx;
  while (table.parent[cur]! >= 0) {
    chain.push(table.move[cur]!);
    cur = table.parent[cur]!;
  }
  if (base) {
    out.pos.set(base.pos);
    out.exitedCount = base.exitedCount;
  } else {
    out.pos.set(cl.startPos);
    out.exitedCount = 0;
  }
  for (let i = chain.length - 1; i >= 0; i--) {
    const code = chain[i]!;
    const to = moveTo(code);
    out.pos[moveBlock(code)] = to;
    if (to === EXITED) out.exitedCount++;
  }
  out.hi = table.hi[idx]!;
  out.lo = table.lo[idx]!;
}

/** Kimlikten bağımsız kanonik anahtar: aynı sınıftaki bloklar değiştirilebilir. Testler ve exactKeys modu için. */
export function canonicalKey(cl: CompiledLevel, s: FastState): string {
  const parts: string[] = [];
  for (let b = 0; b < cl.blockCount; b++) parts.push(`${cl.classOf[b]}:${s.pos[b]}`);
  return parts.sort().join('|');
}

export function toCoreState(cl: CompiledLevel, s: FastState): GameState {
  const game = createGame(cl.level);
  const blocks = game.blocks.map((b, i) => {
    const p = s.pos[i]!;
    if (p === EXITED) return { ...b, exited: true };
    const x = p % cl.width;
    return { ...b, x, y: (p - x) / cl.width, exited: false };
  });
  return { ...game, blocks, exitedCount: s.exitedCount, status: s.exitedCount === cl.blockCount ? 'won' : 'playing' };
}

export function fromCoreState(cl: CompiledLevel, state: GameState): FastState {
  if (state.blocks.length !== cl.blockCount) throw new Error('Blok sayısı derlenmiş level ile uyuşmuyor');
  const pos = new Int16Array(cl.blockCount);
  state.blocks.forEach((b, i) => {
    if (b.id !== cl.blockIds[i]) throw new Error(`Blok sırası uyuşmuyor: ${b.id} / ${cl.blockIds[i]}`);
    pos[i] = b.exited ? EXITED : b.y * cl.width + b.x;
  });
  const { hi, lo } = hashPositions(cl, pos);
  return { pos, exitedCount: state.exitedCount, hi, lo };
}
