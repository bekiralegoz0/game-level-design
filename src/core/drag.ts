import { blockCells, cellKey, getBlock, isFloor } from './board';
import { inExitSpace, isExitOpen } from './exits';
import { coveredCells, isBlockHidden } from './shutter';
import type { BlockState, Cell, ExitDef, GameState, Side } from './types';
import { isGhostSolid } from './ghost';

/** Sürüklenen bloğun durumu. fx, fy bloğun sol üst köşesinin hücre biriminde ondalık konumu. */
export interface Drag {
  blockId: string;
  startX: number;
  startY: number;
  fx: number;
  fy: number;
  /** Sürükleme boyunca blok bir ghost hücresine değdi mi. */
  touchedGhost: boolean;
}

export interface MoveResult {
  state: GameState;
  /** Çıkış tamamlandıysa null: sürükleme bitti. */
  drag: Drag | null;
  exited: boolean;
  /** Çıkış tamamlandıysa hangi çıkıştan ve bloğun o andaki konumu (animasyon için). */
  exitInfo?: { exit: ExitDef; fx: number; fy: number };
}

export interface EndResult {
  state: GameState;
  moved: boolean;
  /** Hamle ghost'un öbür tarafında bitti mi. */
  ghostPass: boolean;
}

const EPS = 1e-9;
export const EXIT_THRESHOLD = 0.5;

const isInt = (v: number): boolean => Math.abs(v - Math.round(v)) < EPS;
const snapInt = (v: number): number => (isInt(v) ? Math.round(v) : v);

export function startDrag(state: GameState, blockId: string): Drag | null {
  if (state.status !== 'playing') return null;
  const block = state.blocks.find((b) => b.id === blockId);
  if (!block || block.exited) return null;
  if (isBlockHidden(state, block)) return null;
  return { blockId, startX: block.x, startY: block.y, fx: block.x, fy: block.y, touchedGhost: false };
}

export interface Ctx {
  state: GameState;
  block: BlockState;
  /** Diğer katı blokların hücreleri. */
  solid: Set<string>;
  /** Diğer ghost blokların hücreleri: geçilir ama üstünde durulmaz. */
  ghost: Set<string>;
  /** Kapalı Shutter hücreleri: duvar gibi. */
  covered: Set<string>;
  /** Bu eksen hareketinde bloğun dışarı itilebileceği çıkış. */
  exit: ExitDef | null;
}

export function makeCtx(state: GameState, block: BlockState): Ctx {
  const solid = new Set<string>();
  const ghost = new Set<string>();
  for (const b of state.blocks) {
    if (b.exited || b.id === block.id) continue;
    const target = b.ghost && !isGhostSolid(state, b) ? ghost : solid;
    for (const c of blockCells(b)) target.add(cellKey(c.x, c.y));
  }
  return { state, block, solid, ghost, covered: coveredCells(state), exit: null };
}

/** Bir ondalık konumdaki bloğun değdiği tüm tam hücreler. */
function coverCells(block: BlockState, fx: number, fy: number): Cell[] {
  const out: Cell[] = [];
  for (const s of block.shape) {
    const cx = s.x + fx;
    const cy = s.y + fy;
    const x0 = Math.floor(cx + EPS);
    const y0 = Math.floor(cy + EPS);
    const xs = isInt(cx) ? [x0] : [x0, x0 + 1];
    const ys = isInt(cy) ? [y0] : [y0, y0 + 1];
    for (const x of xs) for (const y of ys) out.push({ x, y });
  }
  return out;
}

/** Geçiş sırasında hücre kullanılabilir mi (ghost hücreleri boş sayılır). */
function passable(ctx: Ctx, c: Cell): boolean {
  if (isFloor(ctx.state.level, c.x, c.y)) {
    const key = cellKey(c.x, c.y);
    return !ctx.solid.has(key) && !ctx.covered.has(key);
  }
  return ctx.exit !== null && inExitSpace(ctx.exit, c);
}

export function validAt(ctx: Ctx, fx: number, fy: number): boolean {
  return coverCells(ctx.block, fx, fy).every((c) => passable(ctx, c));
}

/** Duruş konumu: zemin, boş ve ghost ile çakışmıyor. */
export function restingValid(ctx: Ctx, x: number, y: number): boolean {
  return blockCells({ ...ctx.block, x, y }).every((c) => {
    const key = cellKey(c.x, c.y);
    return isFloor(ctx.state.level, c.x, c.y) && !ctx.solid.has(key) && !ctx.covered.has(key) && !ctx.ghost.has(key);
  });
}

function touchesGhost(ctx: Ctx, fx: number, fy: number): boolean {
  return coverCells(ctx.block, fx, fy).some((c) => ctx.ghost.has(cellKey(c.x, c.y)));
}

/**
 * Hareket yönünde, bloğun renginde, açık ve bloğun izdüşümünü tamamen kapsayan çıkış.
 * Blok çıkış kenarının gerisinde olmalı: iç duvar çıkışının öbür tarafındaki blok o çıkıştan çıkamaz.
 * Aynı yönde birden çok uyan çıkış varsa (frame çıkışı ve iç duvar çıkışı aynı şeritte) hareket yönünde
 * en yakın olan seçilir; eşitlikte level'daki ilk çıkış.
 */
export function findExit(ctx: Ctx, side: Side, fx: number, fy: number): ExitDef | null {
  const cover = coverCells(ctx.block, fx, fy);
  const horizontal = side === 'left' || side === 'right';
  const lanes = new Set(cover.map((c) => (horizontal ? c.y : c.x)));
  let best: ExitDef | null = null;
  let bestProgress = -Infinity;
  for (const exit of ctx.state.level.exits) {
    if (exit.side !== side || exit.color !== ctx.block.color) continue;
    if (!isExitOpen(ctx.state, exit)) continue;
    const start = horizontal ? exit.y : exit.x;
    const fits = [...lanes].every((l) => l >= start && l < start + exit.length);
    if (!fits) continue;
    const progress = exitProgress(ctx.block, exit, fx, fy);
    if (progress > EXIT_THRESHOLD + EPS) continue;
    if (progress > bestProgress + EPS) {
      best = exit;
      bestProgress = progress;
    }
  }
  return best;
}

/** Bloğun ön kenarının çıkış kenarını ne kadar geçtiği (hücre). */
export function exitProgress(block: BlockState, exit: ExitDef, fx: number, fy: number): number {
  const maxSX = Math.max(...block.shape.map((s) => s.x));
  const maxSY = Math.max(...block.shape.map((s) => s.y));
  switch (exit.side) {
    case 'right':
      return maxSX + fx - exit.x;
    case 'left':
      return exit.x - fx;
    case 'bottom':
      return maxSY + fy - exit.y;
    case 'top':
      return exit.y - fy;
  }
}

/** Tek eksende hedefe doğru gidebildiği kadar kayar; yalnızca tam hücre sınırlarında durur. */
function slideAxis(ctx: Ctx, axis: 'x' | 'y', fx: number, fy: number, target: number): number {
  let pos = axis === 'x' ? fx : fy;
  const dir = Math.sign(target - pos);
  if (dir === 0 || Math.abs(target - pos) < EPS) return pos;
  const at = (p: number): [number, number] => (axis === 'x' ? [p, fy] : [fx, p]);
  while (Math.abs(target - pos) > EPS) {
    const atInt = isInt(pos);
    if (atInt) {
      const probe = Math.round(pos) + dir * 0.5;
      if (!validAt(ctx, ...at(probe))) break;
    }
    const next = atInt ? Math.round(pos) + dir : dir > 0 ? Math.ceil(pos) : Math.floor(pos);
    pos = dir > 0 ? Math.min(next, target) : Math.max(next, target);
    pos = snapInt(pos);
  }
  return pos;
}

/** Eksen boyunca a'dan b'ye kayarken ghost hücresine değildi mi. */
function sweptTouchesGhost(ctx: Ctx, axis: 'x' | 'y', fx: number, fy: number, a: number, b: number): boolean {
  if (ctx.ghost.size === 0) return false;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  for (let p = lo; p <= hi + EPS; p += 0.5) {
    const q = Math.min(p, hi);
    if (axis === 'x' ? touchesGhost(ctx, q, fy) : touchesGhost(ctx, fx, q)) return true;
  }
  return false;
}

export function commitExit(state: GameState, block: BlockState, ghostPass: boolean): GameState {
  const blocks = state.blocks.map((b) => (b.id === block.id ? { ...b, exited: true } : b));
  const allOut = blocks.every((b) => b.exited);
  return {
    ...state,
    blocks,
    exitedCount: state.exitedCount + 1,
    moves: state.moves + 1,
    ghostPasses: state.ghostPasses + (ghostPass ? 1 : 0),
    status: allOut ? 'won' : 'playing',
  };
}

export function moveDrag(state: GameState, drag: Drag, tx: number, ty: number): MoveResult {
  const block = getBlock(state, drag.blockId);
  const ctx = makeCtx(state, block);
  let { fx, fy, touchedGhost } = drag;
  for (let i = 0; i < 8; i++) {
    const startX = fx;
    const startY = fy;
    for (const axis of ['x', 'y'] as const) {
      const target = axis === 'x' ? tx : ty;
      const cur = axis === 'x' ? fx : fy;
      const dir = Math.sign(target - cur);
      if (dir === 0) continue;
      const side: Side = axis === 'x' ? (dir > 0 ? 'right' : 'left') : dir > 0 ? 'bottom' : 'top';
      ctx.exit = findExit(ctx, side, fx, fy);
      let next = slideAxis(ctx, axis, fx, fy, target);
      if (!touchedGhost) touchedGhost = sweptTouchesGhost(ctx, axis, fx, fy, cur, next);
      if (axis === 'x') fx = next;
      else fy = next;
      // Hizalama yardımı: eksende takıldıysa ve diğer eksendeki sapma küçükse en yakın hizaya çek, tekrar dene.
      if (Math.abs(target - next) > EPS) {
        const cross = axis === 'x' ? fy : fx;
        const snapped = Math.round(cross);
        const offset = Math.abs(snapped - cross);
        if (offset > EPS && offset < 0.5 && Math.abs(target - next) > offset) {
          const sx = axis === 'x' ? fx : snapped;
          const sy = axis === 'x' ? snapped : fy;
          ctx.exit = findExit(ctx, side, sx, sy);
          const retry = slideAxis(ctx, axis, sx, sy, target);
          if (Math.abs(retry - next) > EPS) {
            fx = sx;
            fy = sy;
            if (!touchedGhost) touchedGhost = sweptTouchesGhost(ctx, axis, fx, fy, next, retry);
            next = retry;
            if (axis === 'x') fx = next;
            else fy = next;
          } else {
            ctx.exit = findExit(ctx, side, fx, fy);
          }
        }
      }
      if (ctx.exit && exitProgress(block, ctx.exit, fx, fy) >= EXIT_THRESHOLD - EPS) {
        return {
          state: commitExit(state, block, touchedGhost),
          drag: null,
          exited: true,
          exitInfo: { exit: ctx.exit, fx, fy },
        };
      }
    }
    if (fx === startX && fy === startY) break;
  }
  return { state, drag: { ...drag, fx, fy, touchedGhost }, exited: false };
}

/** Tam hücre konumlarında 4 komşulu BFS. passableAt duruma göre geçişi belirler. */
export function bfsPositions(
  from: Cell,
  passableAt: (x: number, y: number) => boolean,
  visit: (x: number, y: number) => boolean,
  limit = 400,
): void {
  const seen = new Set<string>([cellKey(from.x, from.y)]);
  const queue: Cell[] = [from];
  while (queue.length > 0 && seen.size <= limit) {
    const cur = queue.shift()!;
    if (visit(cur.x, cur.y)) return;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = cellKey(nx, ny);
      if (seen.has(key) || !passableAt(nx, ny)) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
}

/** Geçiş konumu (ghost üstü dahil) olarak geçerli tam hücre konumu. */
export function transientValid(ctx: Ctx, x: number, y: number): boolean {
  return blockCells({ ...ctx.block, x, y }).every((c) => {
    const key = cellKey(c.x, c.y);
    return isFloor(ctx.state.level, c.x, c.y) && !ctx.solid.has(key) && !ctx.covered.has(key);
  });
}

/** Bırakılan ondalık konuma en yakın duruş konumu. Eşitlikte başlangıca yakın olan. */
function snapPosition(ctx: Ctx, drag: Drag): Cell {
  let best: { x: number; y: number; d: number; d0: number } | null = null;
  const consider = (x: number, y: number): void => {
    if (!restingValid(ctx, x, y)) return;
    const d = Math.hypot(x - drag.fx, y - drag.fy);
    const d0 = Math.hypot(x - drag.startX, y - drag.startY);
    if (!best || d < best.d - EPS || (Math.abs(d - best.d) <= EPS && d0 < best.d0)) best = { x, y, d, d0 };
  };
  const xs = [Math.floor(drag.fx + EPS), Math.ceil(drag.fx - EPS)];
  const ys = [Math.floor(drag.fy + EPS), Math.ceil(drag.fy - EPS)];
  for (const x of xs) for (const y of ys) consider(x, y);
  if (best) return best;
  // Köşelerin hepsi ghost üstünde: geçilebilir konumlar üzerinden en yakın duruş konumunu ara.
  const from = { x: Math.round(drag.fx), y: Math.round(drag.fy) };
  bfsPositions(
    from,
    (x, y) => transientValid(ctx, x, y),
    (x, y) => {
      consider(x, y);
      return false;
    },
  );
  if (best) return best;
  return { x: drag.startX, y: drag.startY };
}

/** Başlangıçtan hedefe ghost hücrelerine girmeden ulaşılabiliyor mu. */
function reachableWithoutGhost(ctx: Ctx, from: Cell, to: Cell): boolean {
  let found = false;
  bfsPositions(
    from,
    (x, y) => restingValid(ctx, x, y),
    (x, y) => {
      found = x === to.x && y === to.y;
      return found;
    },
  );
  return found;
}

export function endDrag(state: GameState, drag: Drag): EndResult {
  const block = getBlock(state, drag.blockId);
  const ctx = makeCtx(state, block);
  const { x, y } = snapPosition(ctx, drag);
  const moved = x !== drag.startX || y !== drag.startY;
  const ghostPass =
    moved && drag.touchedGhost && !reachableWithoutGhost(ctx, { x: drag.startX, y: drag.startY }, { x, y });
  const blocks = state.blocks.map((b) => (b.id === block.id ? { ...b, x, y } : b));
  return {
    state: {
      ...state,
      blocks,
      moves: state.moves + (moved ? 1 : 0),
      ghostPasses: state.ghostPasses + (ghostPass ? 1 : 0),
    },
    moved,
    ghostPass,
  };
}
