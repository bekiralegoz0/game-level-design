// Hamle üretimi: core'daki blockMoves'un aynası. Bir hamle = bloğun tek sürüklemede ulaşabileceği bir
// duruş konumu ya da bir çıkış. Çıktı dizi-yapısıdır ve yeniden kullanılır (ayırma yok).
import { EXITED, type CompiledLevel } from './compile';
import type { FastState } from './state';

export interface MoveList {
  count: number;
  block: Int16Array;
  /** Hedef konum ya da EXITED. */
  to: Int16Array;
  /** Çıkış için bloğun dışarı itildiği konum; yer değiştirme için başlangıç konumu. */
  from: Int16Array;
  /** Çıkış dizini; yer değiştirme için -1. */
  exit: Int8Array;
  /** Hedefe (ya da çıkış konumuna) başka ghost'un hücrelerine girmeden ulaşılamıyorsa 1 (ghost geçişi). */
  viaGhost: Uint8Array;
}

export function createMoveList(capacity = 256): MoveList {
  return {
    count: 0,
    block: new Int16Array(capacity),
    to: new Int16Array(capacity),
    from: new Int16Array(capacity),
    exit: new Int8Array(capacity),
    viaGhost: new Uint8Array(capacity),
  };
}

function growList(out: MoveList): void {
  const n = out.block.length * 2;
  const grow = <T extends Int16Array | Int8Array | Uint8Array>(a: T): T => {
    const b = new (a.constructor as new (n: number) => T)(n);
    b.set(a);
    return b;
  };
  out.block = grow(out.block);
  out.to = grow(out.to);
  out.from = grow(out.from);
  out.exit = grow(out.exit);
  out.viaGhost = grow(out.viaGhost);
}

function pushMove(out: MoveList, block: number, to: number, from: number, exit: number): void {
  if (out.count === out.block.length) growList(out);
  const i = out.count++;
  out.block[i] = block;
  out.to[i] = to;
  out.from[i] = from;
  out.exit[i] = exit;
  out.viaGhost[i] = 0;
}

/** Hamle üretimi için yeniden kullanılan çalışma alanı. */
export interface Workspace {
  /** Hücre başına kaplayan katı bloğun dizini+1 (0: boş). */
  solidOcc: Int16Array;
  /** Hücre başına kaplayan ghost bloğun dizini+1. */
  ghostOcc: Int16Array;
  seen: Int32Array;
  seen2: Int32Array;
  stamp: number;
  queue: Int32Array;
}

export function createWorkspace(cl: CompiledLevel): Workspace {
  return {
    solidOcc: new Int16Array(cl.cells),
    ghostOcc: new Int16Array(cl.cells),
    seen: new Int32Array(cl.cells),
    seen2: new Int32Array(cl.cells),
    stamp: 0,
    queue: new Int32Array(cl.cells),
  };
}

/** Geçiş konumu: yerleşim var, hiçbir hücre örtülü ya da başka katı blok altında değil (ghost hücreleri geçilir). */
function transientAt(placement: Int16Array | null, covered: Uint8Array, solidOcc: Int16Array, own: number): boolean {
  if (placement === null) return false;
  for (let i = 0; i < placement.length; i++) {
    const c = placement[i]!;
    if (covered[c] !== 0) return false;
    const o = solidOcc[c]!;
    if (o !== 0 && o !== own) return false;
  }
  return true;
}

/** Duruş konumu: geçiş konumu ve başka ghost'un hücresi yok. */
function restingAt(placement: Int16Array | null, covered: Uint8Array, solidOcc: Int16Array, ghostOcc: Int16Array, own: number): boolean {
  if (!transientAt(placement, covered, solidOcc, own)) return false;
  for (let i = 0; i < placement!.length; i++) {
    const g = ghostOcc[placement![i]!]!;
    if (g !== 0 && g !== own) return false;
  }
  return true;
}

export function generateMoves(cl: CompiledLevel, s: FastState, ws: Workspace, out: MoveList): MoveList {
  out.count = 0;
  if (s.exitedCount === cl.blockCount) return out;
  const { width, cells, blockCount, classOf, classes, exits, ghost, ghostCounter } = cl;
  // Etkin ghost: sayaçlı ghost sayaç dolunca katıdır (RULES §13).
  const isGhostNow = (b: number): boolean => ghost[b] === 1 && (ghostCounter[b] === 0 || s.exitedCount < ghostCounter[b]!);
  const covered = cl.coveredAt[s.exitedCount]!;
  const { solidOcc, ghostOcc, seen, seen2, queue } = ws;
  solidOcc.fill(0);
  ghostOcc.fill(0);
  let ghostsOnBoard = 0;
  for (let b = 0; b < blockCount; b++) {
    const p = s.pos[b]!;
    if (p === EXITED) continue;
    const placement = classes[classOf[b]!]!.shape.placements[p] ?? null;
    if (placement === null) throw new Error(`Blok ${cl.blockIds[b]} geçersiz konumda: ${p}`);
    const isGhost = isGhostNow(b);
    const occ = isGhost ? ghostOcc : solidOcc;
    for (let i = 0; i < placement.length; i++) occ[placement[i]!] = b + 1;
    if (isGhost) ghostsOnBoard++;
  }

  for (let b = 0; b < blockCount; b++) {
    const p0 = s.pos[b]!;
    if (p0 === EXITED) continue;
    const cls = classes[classOf[b]!]!;
    const placements = cls.shape.placements;
    const own = b + 1;
    const home = placements[p0]!;
    let hidden = false;
    for (let i = 0; i < home.length; i++) {
      if (covered[home[i]!] !== 0) {
        hidden = true;
        break;
      }
    }
    if (hidden) continue;

    const start = out.count;
    const stamp = ++ws.stamp;
    let head = 0;
    let tail = 0;
    queue[tail++] = p0;
    seen[p0] = stamp;
    while (head < tail) {
      const q = queue[head++]!;
      if (q !== p0 && restingAt(placements[q]!, covered, solidOcc, ghostOcc, own)) pushMove(out, b, q, p0, -1);
      for (let side = 0; side < 4; side++) {
        const mask = cls.exitMask[q * 4 + side]!;
        if (mask === 0) continue;
        let chosen = -1;
        for (let m = mask; m !== 0; m &= m - 1) {
          const e = 31 - Math.clz32(m & -m);
          const ex = exits[e]!;
          // Ice Door sayısı dolmuş ve Flip Door ise parite tek olmalı (core isExitOpen aynası).
          if (ex.ice <= s.exitedCount && (!ex.flip || s.exitedCount % 2 === 1)) {
            chosen = e;
            break;
          }
        }
        if (chosen < 0) continue;
        const push = cls.push[q * 4 + side] ?? null;
        if (push === null) continue;
        let ok = true;
        for (let i = 0; i < push.length; i++) {
          const c = push[i]!;
          const o = solidOcc[c]!;
          if (covered[c] !== 0 || (o !== 0 && o !== own)) {
            ok = false;
            break;
          }
        }
        if (ok) pushMove(out, b, EXITED, q, chosen);
      }
      const qx = q % width;
      if (qx > 0) {
        const n = q - 1;
        if (seen[n] !== stamp) {
          seen[n] = stamp;
          if (transientAt(placements[n]!, covered, solidOcc, own)) queue[tail++] = n;
        }
      }
      if (qx < width - 1) {
        const n = q + 1;
        if (seen[n] !== stamp) {
          seen[n] = stamp;
          if (transientAt(placements[n]!, covered, solidOcc, own)) queue[tail++] = n;
        }
      }
      if (q >= width) {
        const n = q - width;
        if (seen[n] !== stamp) {
          seen[n] = stamp;
          if (transientAt(placements[n]!, covered, solidOcc, own)) queue[tail++] = n;
        }
      }
      if (q + width < cells) {
        const n = q + width;
        if (seen[n] !== stamp) {
          seen[n] = stamp;
          if (transientAt(placements[n]!, covered, solidOcc, own)) queue[tail++] = n;
        }
      }
    }

    // Ghost geçişi: yalnız duruş konumlarından geçerek ulaşılabilen hedefler geçiş sayılmaz.
    const otherGhosts = ghostsOnBoard - (isGhostNow(b) ? 1 : 0);
    if (otherGhosts > 0 && out.count > start) {
      const stamp2 = ++ws.stamp;
      head = 0;
      tail = 0;
      queue[tail++] = p0;
      seen2[p0] = stamp2;
      while (head < tail) {
        const q = queue[head++]!;
        const qx = q % width;
        const neighbours = [qx > 0 ? q - 1 : -1, qx < width - 1 ? q + 1 : -1, q >= width ? q - width : -1, q + width < cells ? q + width : -1];
        for (let k = 0; k < 4; k++) {
          const n = neighbours[k]!;
          if (n < 0 || seen2[n] === stamp2) continue;
          if (!restingAt(placements[n]!, covered, solidOcc, ghostOcc, own)) continue;
          seen2[n] = stamp2;
          queue[tail++] = n;
        }
      }
      for (let i = start; i < out.count; i++) {
        const target = out.to[i] === EXITED ? out.from[i]! : out.to[i]!;
        out.viaGhost[i] = seen2[target] === stamp2 ? 0 : 1;
      }
    }
  }
  return out;
}

/** Şu an çıkabilen blok sayısı (her blok bir kez). */
export function countExitable(cl: CompiledLevel, moves: MoveList): number {
  let mask = 0;
  let count = 0;
  for (let i = 0; i < moves.count; i++) {
    if (moves.to[i] !== EXITED) continue;
    const b = moves.block[i]!;
    if (b < 31) {
      const bit = 1 << b;
      if (mask & bit) continue;
      mask |= bit;
      count++;
    } else {
      let dup = false;
      for (let j = 0; j < i; j++) if (moves.to[j] === EXITED && moves.block[j] === b) dup = true;
      if (!dup) count++;
    }
  }
  void cl;
  return count;
}
