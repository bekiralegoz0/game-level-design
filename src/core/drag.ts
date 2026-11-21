import { blockCells, cellKey, getBlock, isFloor } from './board';
import { inExitSpace, isExitOpen } from './exits';
import type { BlockState, Cell, ExitDef, GameState, Side } from './types';

/** Sürüklenen bloğun durumu. fx, fy bloğun sol üst köşesinin hücre biriminde ondalık konumu. */
export interface Drag {
  blockId: string;
  startX: number;
  startY: number;
  fx: number;
  fy: number;
}

export interface MoveResult {
  state: GameState;
  /** Çıkış tamamlandıysa null: sürükleme bitti. */
  drag: Drag | null;
  exited: boolean;
  /** Çıkış tamamlandıysa hangi çıkıştan ve bloğun o andaki konumu (animasyon için). */
  exitInfo?: { exit: ExitDef; fx: number; fy: number };
}

const EPS = 1e-9;

const isInt = (v: number): boolean => Math.abs(v - Math.round(v)) < EPS;
const snapInt = (v: number): number => (isInt(v) ? Math.round(v) : v);

export function startDrag(state: GameState, blockId: string): Drag | null {
  if (state.status !== 'playing') return null;
  const block = state.blocks.find((b) => b.id === blockId);
  if (!block || block.exited) return null;
  return { blockId, startX: block.x, startY: block.y, fx: block.x, fy: block.y };
}

/** Diğer katı blokların kapladığı hücreler. */
function solidOccupancy(state: GameState, excludeId: string): Set<string> {
  const occ = new Set<string>();
  for (const b of state.blocks) {
    if (b.exited || b.id === excludeId) continue;
    for (const c of blockCells(b)) occ.add(cellKey(c.x, c.y));
  }
  return occ;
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

interface Ctx {
  state: GameState;
  block: BlockState;
  solid: Set<string>;
  /** Bu eksen hareketinde bloğun dışarı itilebileceği çıkış. */
  exit: ExitDef | null;
}

function passable(ctx: Ctx, c: Cell): boolean {
  if (isFloor(ctx.state.level, c.x, c.y)) return !ctx.solid.has(cellKey(c.x, c.y));
  return ctx.exit !== null && inExitSpace(ctx.exit, c);
}

const EXIT_THRESHOLD = 0.5;

/** Hareket yönünde, bloğun renginde, açık ve bloğun izdüşümünü tamamen kapsayan çıkış. */
function findExit(ctx: Ctx, side: Side, fx: number, fy: number): ExitDef | null {
  const cover = coverCells(ctx.block, fx, fy);
  const horizontal = side === 'left' || side === 'right';
  const lanes = new Set(cover.map((c) => (horizontal ? c.y : c.x)));
  for (const exit of ctx.state.level.exits) {
    if (exit.side !== side || exit.color !== ctx.block.color) continue;
    if (!isExitOpen(ctx.state, exit)) continue;
    const start = horizontal ? exit.y : exit.x;
    const fits = [...lanes].every((l) => l >= start && l < start + exit.length);
    if (fits) return exit;
  }
  return null;
}

/** Bloğun ön kenarının çıkış kenarını ne kadar geçtiği (hücre). */
function exitProgress(block: BlockState, exit: ExitDef, fx: number, fy: number): number {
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

function validAt(ctx: Ctx, fx: number, fy: number): boolean {
  return coverCells(ctx.block, fx, fy).every((c) => passable(ctx, c));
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

function commitExit(state: GameState, block: BlockState): GameState {
  const blocks = state.blocks.map((b) => (b.id === block.id ? { ...b, exited: true } : b));
  const allOut = blocks.every((b) => b.exited);
  return {
    ...state,
    blocks,
    exitedCount: state.exitedCount + 1,
    moves: state.moves + 1,
    status: allOut ? 'won' : 'playing',
  };
}

export function moveDrag(state: GameState, drag: Drag, tx: number, ty: number): MoveResult {
  const block = getBlock(state, drag.blockId);
  const ctx: Ctx = { state, block, solid: solidOccupancy(state, block.id), exit: null };
  let { fx, fy } = drag;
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
      const next = slideAxis(ctx, axis, fx, fy, target);
      if (axis === 'x') fx = next;
      else fy = next;
      if (ctx.exit && exitProgress(block, ctx.exit, fx, fy) >= EXIT_THRESHOLD - EPS) {
        return {
          state: commitExit(state, block),
          drag: null,
          exited: true,
          exitInfo: { exit: ctx.exit, fx, fy },
        };
      }
    }
    if (fx === startX && fy === startY) break;
  }
  return { state, drag: { ...drag, fx, fy }, exited: false };
}

function restingValid(ctx: Ctx, x: number, y: number): boolean {
  return blockCells({ ...ctx.block, x, y }).every((c) => passable(ctx, c));
}

export interface EndResult {
  state: GameState;
  moved: boolean;
}

export function endDrag(state: GameState, drag: Drag): EndResult {
  const block = getBlock(state, drag.blockId);
  const ctx: Ctx = { state, block, solid: solidOccupancy(state, block.id), exit: null };
  const xs = [Math.floor(drag.fx + EPS), Math.ceil(drag.fx - EPS)];
  const ys = [Math.floor(drag.fy + EPS), Math.ceil(drag.fy - EPS)];
  let best: { x: number; y: number; d: number; d0: number } | null = null;
  for (const x of xs) {
    for (const y of ys) {
      if (!restingValid(ctx, x, y)) continue;
      const d = Math.hypot(x - drag.fx, y - drag.fy);
      const d0 = Math.hypot(x - drag.startX, y - drag.startY);
      if (!best || d < best.d - EPS || (Math.abs(d - best.d) <= EPS && d0 < best.d0)) {
        best = { x, y, d, d0 };
      }
    }
  }
  const x = best ? best.x : drag.startX;
  const y = best ? best.y : drag.startY;
  const moved = x !== drag.startX || y !== drag.startY;
  const blocks = state.blocks.map((b) => (b.id === block.id ? { ...b, x, y } : b));
  return { state: { ...state, blocks, moves: state.moves + (moved ? 1 : 0) }, moved };
}
