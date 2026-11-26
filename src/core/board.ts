import { validateExit } from './exits';
import { validateShutter } from './shutter';
import type { BlockState, Cell, GameState, LevelDef } from './types';

export const cellKey = (x: number, y: number): string => `${x},${y}`;

export function isFloor(level: LevelDef, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= level.width || y >= level.height) return false;
  return !level.walls.some((w) => w.x === x && w.y === y);
}

function toBlockState(def: LevelDef['blocks'][number]): BlockState {
  if (def.cells.length === 0) throw new Error(`Blok ${def.id} hücresiz`);
  const minX = Math.min(...def.cells.map((c) => c.x));
  const minY = Math.min(...def.cells.map((c) => c.y));
  return {
    id: def.id,
    color: def.color,
    ghost: def.ghost ?? false,
    ...(def.ghostCounter !== undefined ? { ghostCounter: def.ghostCounter } : {}),
    shape: def.cells.map((c) => ({ x: c.x - minX, y: c.y - minY })),
    x: minX,
    y: minY,
    exited: false,
  };
}

/** Bloğun şu an kapladığı mutlak hücreler. */
export function blockCells(block: BlockState): Cell[] {
  return block.shape.map((c) => ({ x: block.x + c.x, y: block.y + c.y }));
}

export function createGame(level: LevelDef): GameState {
  const blocks = level.blocks.map(toBlockState);
  const occupied = new Map<string, string>();
  for (const block of blocks) {
    for (const c of blockCells(block)) {
      if (!isFloor(level, c.x, c.y)) {
        throw new Error(`Blok ${block.id} zemin olmayan hücrede: (${c.x},${c.y})`);
      }
      const other = occupied.get(cellKey(c.x, c.y));
      if (other) {
        throw new Error(`Blok ${block.id} ile ${other} üst üste: (${c.x},${c.y})`);
      }
      occupied.set(cellKey(c.x, c.y), block.id);
    }
  }
  for (const b of level.blocks) {
    if (b.ghostCounter !== undefined && (!b.ghost || !Number.isInteger(b.ghostCounter) || b.ghostCounter < 1)) {
      throw new Error(`Blok ${b.id}: ghostCounter yalnız ghost blokta ve en az 1 olabilir`);
    }
  }
  const ghosts = blocks.filter((b) => b.ghost);
  if (ghosts.length > 2) {
    throw new Error(`Bir tahtada en fazla iki ghost olabilir, ${ghosts.length} var: ${ghosts.map((g) => g.id).join(', ')}`);
  }
  for (const exit of level.exits) validateExit(level, exit);
  for (const s of level.shutters ?? []) validateShutter(level, s, blocks);
  return { level, blocks, exitedCount: 0, moves: 0, ghostPasses: 0, status: 'playing' };
}

export function getBlock(state: GameState, id: string): BlockState {
  const block = state.blocks.find((b) => b.id === id);
  if (!block) throw new Error(`Blok yok: ${id}`);
  return block;
}
