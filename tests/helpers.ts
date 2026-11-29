import type { BlockDef, Cell, Color, ExitDef, LevelDef, ShutterDef } from '../src/core/types';

/**
 * ASCII tahta: '#' duvar, '.' zemin, harf = blok kimliği.
 * Aynı harfin hücreleri tek bloğu oluşturur.
 */
export function board(
  rows: string[],
  colors: Record<string, Color>,
  opts: { exits?: ExitDef[]; shutters?: ShutterDef[]; timeLimitSec?: number; ghosts?: string[]; ghostCounters?: Record<string, number> } = {},
): LevelDef {
  const height = rows.length;
  const width = Math.max(...rows.map((r) => r.length));
  const walls: Cell[] = [];
  const cellsById = new Map<string, Cell[]>();
  rows.forEach((row, y) => {
    for (let x = 0; x < width; x++) {
      const ch = row[x] ?? '#';
      if (ch === '#') walls.push({ x, y });
      else if (ch !== '.') {
        const list = cellsById.get(ch) ?? [];
        list.push({ x, y });
        cellsById.set(ch, list);
      }
    }
  });
  const blocks: BlockDef[] = [...cellsById.entries()].map(([id, cells]) => {
    const color = colors[id];
    if (!color) throw new Error(`Blok ${id} için renk verilmedi`);
    const def: BlockDef = { id, color, cells };
    if (opts.ghosts?.includes(id)) def.ghost = true;
    const counter = opts.ghostCounters?.[id];
    if (counter !== undefined) def.ghostCounter = counter;
    return def;
  });
  return {
    levelId: 'test',
    order: 1,
    variant: 'a',
    version: 1,
    status: 'draft',
    width,
    height,
    walls,
    blocks,
    exits: opts.exits ?? [],
    shutters: opts.shutters ?? [],
    timeLimitSec: opts.timeLimitSec ?? 30,
  };
}

export function exit(
  id: string,
  color: Color,
  side: ExitDef['side'],
  x: number,
  y: number,
  length = 1,
  ice?: number | { iceCount?: number; flip?: boolean },
): ExitDef {
  const def: ExitDef = { id, color, side, x, y, length };
  const opts = typeof ice === 'number' ? { iceCount: ice } : (ice ?? {});
  if (opts.iceCount !== undefined) def.iceCount = opts.iceCount;
  if (opts.flip) def.flip = true;
  return def;
}

export function shutter(id: string, x: number, y: number, w: number, h: number, count: number): ShutterDef {
  return { id, x, y, w, h, count };
}

import { createGame } from '../src/core/board';
import { pick, randInt, type Rng } from '../src/sim/rng';

const RANDOM_SHAPES: Cell[][] = [
  [{ x: 0, y: 0 }],
  [{ x: 0, y: 0 }, { x: 1, y: 0 }],
  [{ x: 0, y: 0 }, { x: 0, y: 1 }],
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }],
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }],
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
  [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }],
];
const RANDOM_COLORS: Color[] = ['red', 'blue', 'green', 'yellow', 'purple'];
const RANDOM_SIDES: ExitDef['side'][] = ['left', 'right', 'top', 'bottom'];
const SIDE_D: Record<ExitDef['side'], Cell> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 } };

export interface RandomBoardOptions {
  minSize?: number;
  maxSize?: number;
  maxBlocks?: number;
  ghosts?: boolean;
  walls?: boolean;
  ice?: boolean;
  /** Ice'siz çıkışların bir kısmı Flip Door (RULES §14). */
  flip?: boolean;
  shutters?: boolean;
  /** Ghost'ların yarısına sayaç [1, blok − 1] (sayaçlı Ghost, RULES §13). */
  ghostCounters?: boolean;
}

/**
 * Yalnız testler için küçük rastgele tahta. Level üretici değildir: dosya yazmaz, levels/ altına girmez,
 * tasarım amacı taşımaz; hızlı motoru core'a karşı doğrulamak içindir.
 * createGame'in reddettiği bir tahta çıkarsa null döner; çağıran yeniden dener.
 */
export function randomBoard(rng: Rng, opts: RandomBoardOptions = {}): LevelDef | null {
  const minSize = opts.minSize ?? 3;
  const maxSize = opts.maxSize ?? 6;
  const width = minSize + randInt(rng, maxSize - minSize + 1);
  const height = minSize + randInt(rng, maxSize - minSize + 1);
  const floor: boolean[][] = [];
  const walls: Cell[] = [];
  for (let y = 0; y < height; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < width; x++) {
      const wall = opts.walls !== false && rng() < 0.1;
      row.push(!wall);
      if (wall) walls.push({ x, y });
    }
    floor.push(row);
  }
  const isFloor = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < width && y < height && floor[y]![x]!;
  const occupied = new Set<string>();
  const blocks: BlockDef[] = [];
  const target = 1 + randInt(rng, opts.maxBlocks ?? 6);
  let ghosts = 0;
  for (let attempt = 0; attempt < target * 8 && blocks.length < target; attempt++) {
    const shape = pick(rng, RANDOM_SHAPES);
    const ox = randInt(rng, width);
    const oy = randInt(rng, height);
    const cells = shape.map((c) => ({ x: c.x + ox, y: c.y + oy }));
    if (cells.some((c) => !isFloor(c.x, c.y) || occupied.has(`${c.x},${c.y}`))) continue;
    const id = String.fromCharCode(65 + blocks.length);
    const def: BlockDef = { id, color: pick(rng, RANDOM_COLORS), cells };
    if (opts.ghosts !== false && ghosts < 2 && rng() < 0.3) {
      def.ghost = true;
      ghosts++;
      if (opts.ghostCounters && rng() < 0.5) def.ghostCounter = 1 + randInt(rng, Math.max(1, target - 1));
    }
    blocks.push(def);
    for (const c of cells) occupied.add(`${c.x},${c.y}`);
  }
  if (blocks.length === 0) return null;

  const candidates: { x: number; y: number; side: ExitDef['side'] }[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isFloor(x, y)) continue;
      for (const side of RANDOM_SIDES) {
        const d = SIDE_D[side];
        if (!isFloor(x + d.x, y + d.y)) candidates.push({ x, y, side });
      }
    }
  }
  if (candidates.length === 0) return null;
  const usedColors = [...new Set(blocks.map((b) => b.color))];
  const exits: ExitDef[] = [];
  const exitCount = 1 + randInt(rng, Math.min(4, candidates.length));
  for (let i = 0; i < exitCount; i++) {
    const c = pick(rng, candidates);
    const d = SIDE_D[c.side];
    const horizontal = c.side === 'left' || c.side === 'right';
    const want = 1 + randInt(rng, 2);
    let length = 1;
    while (length < want) {
      const nx = horizontal ? c.x : c.x + length;
      const ny = horizontal ? c.y + length : c.y;
      if (!isFloor(nx, ny) || isFloor(nx + d.x, ny + d.y)) break;
      length++;
    }
    const def: ExitDef = { id: `e${i + 1}`, color: rng() < 0.8 ? pick(rng, usedColors) : pick(rng, RANDOM_COLORS), side: c.side, x: c.x, y: c.y, length };
    if (opts.ice !== false && rng() < 0.25) def.iceCount = 1 + randInt(rng, 3);
    else if (opts.flip !== false && rng() < 0.15) def.flip = true;
    exits.push(def);
  }

  const shutters: ShutterDef[] = [];
  if (opts.shutters !== false && rng() < 0.3) {
    const w = 1 + randInt(rng, 2);
    const h = 1 + randInt(rng, 2);
    shutters.push({ id: 's1', x: randInt(rng, width - w + 1), y: randInt(rng, height - h + 1), w, h, count: 1 + randInt(rng, 2) });
  }

  const level: LevelDef = {
    levelId: 'random',
    order: 1,
    variant: 'a',
    version: 1,
    status: 'draft',
    width,
    height,
    walls,
    blocks,
    exits,
    shutters,
    timeLimitSec: 30,
  };
  try {
    createGame(level);
  } catch {
    return null;
  }
  return level;
}

/** Geçerli bir rastgele tahta bulana kadar dener. */
export function someRandomBoard(rng: Rng, opts: RandomBoardOptions = {}): LevelDef {
  for (let i = 0; i < 1000; i++) {
    const level = randomBoard(rng, opts);
    if (level) return level;
  }
  throw new Error('Rastgele tahta üretilemedi');
}
