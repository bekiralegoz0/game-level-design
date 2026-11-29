// LevelRecord → Sheet hücre kodları (parse.ts'nin tersi). İçe aktarma ve taslak dönüştürme için.
import type { Color } from '../core/types';
import { sideDelta } from '../core/exits';
import { exitCells } from '../core/exits';
import type { IndexRow, SheetData } from './parse';
import type { LevelRecord } from './schema';

const LETTER: Record<Color, string> = { red: 'r', blue: 'b', green: 'g', yellow: 'y', purple: 'p' };
const ARROW = { right: '>', left: '<', top: '^', bottom: 'v' } as const;

/** Çerçeve dahil ızgara: (height+2) satır × (width+2) sütun. Tahta B2'den başlar. */
export function encodeLevel(level: LevelRecord): SheetData {
  const rows = level.height + 2;
  const cols = level.width + 2;
  const grid: string[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ''));
  const put = (x: number, y: number, token: string): void => {
    const gx = x + 1;
    const gy = y + 1;
    if (gy < 0 || gy >= rows || gx < 0 || gx >= cols) throw new Error(`${level.levelId}: hücre tahta dışında (${x},${y})`);
    const cur = grid[gy]![gx]!;
    grid[gy]![gx] = cur ? `${cur} ${token}` : token;
  };
  for (const w of level.walls) put(w.x, w.y, '#');
  const counters: Partial<Record<Color, number>> = {};
  for (const b of level.blocks) {
    const n = (counters[b.color] ?? 0) + 1;
    counters[b.color] = n;
    const code = `${LETTER[b.color]}${n}${b.ghost ? `*${b.ghostCounter ?? ''}` : ''}`;
    for (const c of b.cells) put(c.x, c.y, code);
  }
  const usedShutter = new Set<string>();
  for (const s of level.shutters ?? []) {
    let token = /^S\d+[a-z]?$/.test(s.id) ? s.id : `S${s.count}`;
    let suffix = 'a'.charCodeAt(0);
    while (usedShutter.has(token)) token = `S${s.count}${String.fromCharCode(suffix++)}`;
    usedShutter.add(token);
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) put(x, y, token);
  }
  for (const e of level.exits) {
    const d = sideDelta[e.side];
    const base = `${LETTER[e.color]}${e.iceCount ?? ''}${e.flip ? '~' : ''}`;
    for (const c of exitCells(e)) {
      const bx = c.x + d.x;
      const by = c.y + d.y;
      const outside = bx < 0 || by < 0 || bx >= level.width || by >= level.height;
      if (outside) {
        grid[by + 1]![bx + 1] = base;
      } else {
        // İç duvar: '#' zaten yazılmış olabilir; duvar + çıkış + yön tek kod olur.
        grid[by + 1]![bx + 1] = `#${base}${ARROW[e.side]}`;
      }
    }
  }
  return grid;
}

export interface SheetPayload {
  index: IndexRow[];
  sheets: Record<string, SheetData>;
}

/** Apps Script importLevels için: index satırları ve sekme ızgaraları. */
export function toSheetPayload(levels: LevelRecord[]): SheetPayload {
  const index: IndexRow[] = [];
  const sheets: Record<string, SheetData> = {};
  const str = (v: unknown): string => (v === undefined || v === null ? '' : String(v));
  for (const lv of levels) {
    const siblings = levels.filter((o) => o.levelId === lv.levelId).length;
    const sheet = siblings > 1 || lv.variant !== 'a' ? `${lv.levelId}${lv.variant}` : lv.levelId;
    index.push({
      levelId: lv.levelId,
      order: str(lv.order),
      variant: lv.variant,
      version: str(lv.version),
      status: lv.status,
      sheet,
      width: str(lv.width),
      height: str(lv.height),
      timeLimitSec: str(lv.timeLimitSec),
      section: str(lv.brief?.section),
      targetMedianAttempts: str(lv.brief?.targetMedianAttempts),
      targetFirstTryPass: str(lv.brief?.targetFirstTryPass),
      predictedIndex: str(lv.brief?.predictedIndex),
      intent: str(lv.brief?.intent),
      notes: str(lv.brief?.notes),
    });
    sheets[sheet] = encodeLevel(lv);
  }
  return { index, sheets };
}
