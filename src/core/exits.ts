import { isFloor } from './board';
import type { Cell, ExitDef, GameState, LevelDef, Side } from './types';

/** Çıkışın bağlı olduğu zemin hücreleri. */
export function exitCells(exit: ExitDef): Cell[] {
  const cells: Cell[] = [];
  for (let i = 0; i < exit.length; i++) {
    if (exit.side === 'top' || exit.side === 'bottom') cells.push({ x: exit.x + i, y: exit.y });
    else cells.push({ x: exit.x, y: exit.y + i });
  }
  return cells;
}

export const sideDelta: Record<Side, Cell> = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** Çıkış hücrelerinin ötesindeki, tahta dışı sayılan alan. */
export function inExitSpace(exit: ExitDef, c: Cell): boolean {
  const span = exitCells(exit);
  switch (exit.side) {
    case 'right':
      return c.x > exit.x && span.some((s) => s.y === c.y);
    case 'left':
      return c.x < exit.x && span.some((s) => s.y === c.y);
    case 'bottom':
      return c.y > exit.y && span.some((s) => s.x === c.x);
    case 'top':
      return c.y < exit.y && span.some((s) => s.x === c.x);
  }
}

/** Çıkış şu an açık mı: Ice Door sayısı dolmuş olmalı; Flip Door yalnız tek sayıda çıkıştan sonra açıktır (RULES §7, §14). */
export function isExitOpen(state: GameState, exit: ExitDef): boolean {
  if (exit.flip) return state.exitedCount % 2 === 1;
  return exit.iceCount === undefined || state.exitedCount >= exit.iceCount;
}

/** Flip Door ve şu an kapalı: çizimde renk gizlenir. Flip Door değilse false. */
export function isFlipClosed(state: GameState, exit: ExitDef): boolean {
  return exit.flip === true && state.exitedCount % 2 === 0;
}

/** Ice Door üzerindeki sayı. Ice Door değilse 0. */
export function exitRemaining(state: GameState, exit: ExitDef): number {
  if (exit.iceCount === undefined) return 0;
  return Math.max(0, exit.iceCount - state.exitedCount);
}

export function validateExit(level: LevelDef, exit: ExitDef): void {
  if (exit.length < 1) throw new Error(`Çıkış ${exit.id} uzunluğu en az 1 olmalı`);
  if (exit.flip && exit.iceCount !== undefined) throw new Error(`Çıkış ${exit.id}: Flip Door ile Ice Door sayısı birlikte olamaz`);
  const d = sideDelta[exit.side];
  for (const c of exitCells(exit)) {
    if (!isFloor(level, c.x, c.y)) {
      throw new Error(`Çıkış ${exit.id} zemin olmayan hücreye bağlı: (${c.x},${c.y})`);
    }
    if (isFloor(level, c.x + d.x, c.y + d.y)) {
      throw new Error(`Çıkış ${exit.id} kenarda değil: (${c.x},${c.y}) hücresinin ${exit.side} tarafı zemin`);
    }
  }
}
