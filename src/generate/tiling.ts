// Tam dolu döşeme: zemin hücrelerini RULES §2 paletindeki şekillerle (döndürmeler dahil) tam bir kez kaplar.
// Tohumlu ve determinist; 1x1 payı sınırı aşılırsa yeniden dener.
import type { Cell } from '../core/types';
import { type Rng, randInt } from '../sim/rng';

const c = (x: number, y: number): Cell => ({ x, y });

/** 1x1, 1x2, 2x1, 1x3, 3x1, 2x2 ve L'nin dört yönü (sol üst köşeye göre, minimum x ve y sıfır). */
export const SHAPES: readonly Cell[][] = [
  [c(0, 0)],
  [c(0, 0), c(1, 0)],
  [c(0, 0), c(0, 1)],
  [c(0, 0), c(1, 0), c(2, 0)],
  [c(0, 0), c(0, 1), c(0, 2)],
  [c(0, 0), c(1, 0), c(0, 1), c(1, 1)],
  [c(0, 0), c(0, 1), c(1, 1)],
  [c(0, 0), c(1, 0), c(1, 1)],
  [c(1, 0), c(0, 1), c(1, 1)],
  [c(0, 0), c(1, 0), c(0, 1)],
];

export interface TilingOptions {
  /** 1x1 parçaların en fazla payı (0–1). */
  singleMax: number;
  /** En fazla deneme; bitince null. */
  attempts?: number;
}

function shuffled<T>(rng: Rng, list: readonly T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    const t = out[i]!;
    out[i] = out[j]!;
    out[j] = t;
  }
  return out;
}

function tileOnce(rng: Rng, floor: boolean[][]): Cell[][] {
  const height = floor.length;
  const width = height > 0 ? floor[0]!.length : 0;
  const taken: boolean[][] = floor.map((row) => row.map((f) => !f));
  const pieces: Cell[][] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (taken[y]![x]) continue;
      // Sol üst köşesi (x, y) olan şekiller: ilk hücresi (0,0) olmayan L'ler için kaydırma gerekir.
      let placed: Cell[] | null = null;
      for (const shape of shuffled(rng, SHAPES)) {
        // Şeklin tarama sırasındaki ilk hücresi (en küçük y, sonra en küçük x) (x, y)'ye oturur.
        const first = shape.reduce((a, b) => (b.y < a.y || (b.y === a.y && b.x < a.x) ? b : a));
        const cells = shape.map((s) => c(x + s.x - first.x, y + s.y - first.y));
        if (cells.every((p) => p.x >= 0 && p.y >= 0 && p.x < width && p.y < height && !taken[p.y]![p.x])) {
          placed = cells;
          break;
        }
      }
      placed ??= [c(x, y)];
      for (const p of placed) taken[p.y]![p.x] = true;
      pieces.push(placed);
    }
  }
  return pieces;
}

/** floor[y][x] true = zemin. Her zemin hücresini tam bir kez kaplayan parça listesi; singleMax aşılırsa yeniden dener. */
export function tileFloor(rng: Rng, floor: boolean[][], opts: TilingOptions): Cell[][] | null {
  const attempts = opts.attempts ?? 50;
  for (let a = 0; a < attempts; a++) {
    const pieces = tileOnce(rng, floor);
    if (pieces.length === 0) return pieces;
    const share = pieces.filter((p) => p.length === 1).length / pieces.length;
    if (share <= opts.singleMax) return pieces;
  }
  return null;
}
