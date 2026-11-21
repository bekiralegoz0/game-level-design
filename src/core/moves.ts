// Ayrık hamle API'si: çözücü ve raporlar için. Sürükleme motoruyla aynı geçiş kurallarını kullanır.
import { getBlock } from './board';
import {
  EXIT_THRESHOLD,
  bfsPositions,
  commitExit,
  exitProgress,
  findExit,
  makeCtx,
  restingValid,
  transientValid,
  validAt,
} from './drag';
import { sideDelta } from './exits';
import { isBlockHidden } from './shutter';
import type { Cell, ExitDef, GameState, Side } from './types';

const SIDES: Side[] = ['left', 'right', 'top', 'bottom'];
const BFS_LIMIT = 4000;

function movable(state: GameState, blockId: string) {
  const block = getBlock(state, blockId);
  if (block.exited || state.status !== 'playing' || isBlockHidden(state, block)) return null;
  return block;
}

/** Bloğun tek hamlede ulaşabileceği duruş konumları (mevcut konum hariç). */
export function reachablePositions(state: GameState, blockId: string): Cell[] {
  const block = movable(state, blockId);
  if (!block) return [];
  const ctx = makeCtx(state, block);
  const out: Cell[] = [];
  bfsPositions(
    { x: block.x, y: block.y },
    (x, y) => transientValid(ctx, x, y),
    (x, y) => {
      if ((x !== block.x || y !== block.y) && restingValid(ctx, x, y)) out.push({ x, y });
      return false;
    },
    BFS_LIMIT,
  );
  return out;
}

export interface ExitOption {
  /** Bloğun dışarı itildiği konum (ghost üstü olabilir). */
  from: Cell;
  exit: ExitDef;
}

/** Bloğun tek hamlede ulaşıp çıkabileceği çıkışlar. */
export function exitOptions(state: GameState, blockId: string): ExitOption[] {
  const block = movable(state, blockId);
  if (!block) return [];
  const ctx = makeCtx(state, block);
  const out: ExitOption[] = [];
  const seen = new Set<string>();
  bfsPositions(
    { x: block.x, y: block.y },
    (x, y) => transientValid(ctx, x, y),
    (x, y) => {
      for (const side of SIDES) {
        const exit = findExit(ctx, side, x, y);
        if (!exit) continue;
        ctx.exit = exit;
        const d = sideDelta[side];
        const px = x + d.x * 0.5;
        const py = y + d.y * 0.5;
        const ok = validAt(ctx, px, py) && exitProgress(block, exit, px, py) >= EXIT_THRESHOLD - 1e-9;
        ctx.exit = null;
        if (!ok) continue;
        const key = `${exit.id}@${x},${y}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ from: { x, y }, exit });
      }
      return false;
    },
    BFS_LIMIT,
  );
  return out;
}

export interface BlockMoves {
  positions: Cell[];
  exits: ExitOption[];
}

/** Tek BFS ile hem duruş konumları hem çıkış seçenekleri. Çözücü için. */
export function blockMoves(state: GameState, blockId: string): BlockMoves {
  const block = movable(state, blockId);
  if (!block) return { positions: [], exits: [] };
  const ctx = makeCtx(state, block);
  const positions: Cell[] = [];
  const exits: ExitOption[] = [];
  const seen = new Set<string>();
  bfsPositions(
    { x: block.x, y: block.y },
    (x, y) => transientValid(ctx, x, y),
    (x, y) => {
      if ((x !== block.x || y !== block.y) && restingValid(ctx, x, y)) positions.push({ x, y });
      for (const side of SIDES) {
        const exit = findExit(ctx, side, x, y);
        if (!exit) continue;
        ctx.exit = exit;
        const d = sideDelta[side];
        const px = x + d.x * 0.5;
        const py = y + d.y * 0.5;
        const ok = validAt(ctx, px, py) && exitProgress(block, exit, px, py) >= EXIT_THRESHOLD - 1e-9;
        ctx.exit = null;
        if (!ok) continue;
        const key = `${exit.id}@${x},${y}`;
        if (seen.has(key)) continue;
        seen.add(key);
        exits.push({ from: { x, y }, exit });
      }
      return false;
    },
    BFS_LIMIT,
  );
  return { positions, exits };
}

/** Şu an çıkabilen blokların kimlikleri. */
export function exitableBlocks(state: GameState): string[] {
  return state.blocks.filter((b) => !b.exited && exitOptions(state, b.id).length > 0).map((b) => b.id);
}

export function applyMove(state: GameState, blockId: string, x: number, y: number): GameState {
  const blocks = state.blocks.map((b) => (b.id === blockId ? { ...b, x, y } : b));
  return { ...state, blocks, moves: state.moves + 1 };
}

export function applyExit(state: GameState, blockId: string): GameState {
  return commitExit(state, getBlock(state, blockId), false);
}
