import { blockCells, cellKey } from './board';
import type { BlockState, Cell, GameState, LevelDef, ShutterDef } from './types';

export function shutterCells(s: ShutterDef): Cell[] {
  const cells: Cell[] = [];
  for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) cells.push({ x, y });
  return cells;
}

export function isShutterOpen(state: GameState, s: ShutterDef): boolean {
  return state.exitedCount >= s.count;
}

/** Örtü üzerindeki sayı. */
export function shutterRemaining(state: GameState, s: ShutterDef): number {
  return Math.max(0, s.count - state.exitedCount);
}

/** Kapalı örtülerin kapattığı hücreler. */
export function coveredCells(state: GameState): Set<string> {
  const out = new Set<string>();
  for (const s of state.level.shutters ?? []) {
    if (isShutterOpen(state, s)) continue;
    for (const c of shutterCells(s)) out.add(cellKey(c.x, c.y));
  }
  return out;
}

export function isBlockHidden(state: GameState, block: BlockState): boolean {
  const covered = coveredCells(state);
  return blockCells(block).some((c) => covered.has(cellKey(c.x, c.y)));
}

export function validateShutter(level: LevelDef, s: ShutterDef, blocks: BlockState[]): void {
  if (s.w < 1 || s.h < 1) throw new Error(`Shutter ${s.id} boyutu en az 1x1 olmalı`);
  if (s.x < 0 || s.y < 0 || s.x + s.w > level.width || s.y + s.h > level.height) {
    throw new Error(`Shutter ${s.id} tahta dışına taşıyor: (${s.x},${s.y}) ${s.w}x${s.h}`);
  }
  const region = new Set(shutterCells(s).map((c) => cellKey(c.x, c.y)));
  for (const b of blocks) {
    const cells = blockCells(b);
    const inside = cells.filter((c) => region.has(cellKey(c.x, c.y))).length;
    if (inside > 0 && inside < cells.length) {
      throw new Error(`Blok ${b.id} Shutter ${s.id} bölgesinin yarısında kalıyor; blok tamamen içeride ya da dışarıda olmalı`);
    }
  }
}
