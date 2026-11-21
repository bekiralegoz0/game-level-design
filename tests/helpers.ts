import type { BlockDef, Cell, Color, ExitDef, LevelDef, ShutterDef } from '../src/core/types';

/**
 * ASCII tahta: '#' duvar, '.' zemin, harf = blok kimliği.
 * Aynı harfin hücreleri tek bloğu oluşturur.
 */
export function board(
  rows: string[],
  colors: Record<string, Color>,
  opts: { exits?: ExitDef[]; shutters?: ShutterDef[]; timeLimitSec?: number; ghosts?: string[] } = {},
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
  iceCount?: number,
): ExitDef {
  const def: ExitDef = { id, color, side, x, y, length };
  if (iceCount !== undefined) def.iceCount = iceCount;
  return def;
}

export function shutter(id: string, x: number, y: number, w: number, h: number, count: number): ShutterDef {
  return { id, x, y, w, h, count };
}
