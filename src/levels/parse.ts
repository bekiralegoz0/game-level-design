// Sheet hücre kodlarını LevelRecord'a çevirir. Hatalar "Sekme!A1" adresiyle verilir.
// Hücre kodları sözlüğü README.md'de.
import type { BlockDef, Cell, Color, ExitDef, Side, ShutterDef } from '../core/types';
import { validateLevel, type Brief, type LevelRecord } from './schema';

export type SheetData = string[][];

export interface IndexRow {
  levelId: string;
  order: string;
  variant: string;
  version: string;
  status: string;
  sheet: string;
  width: string;
  height: string;
  timeLimitSec: string;
  section?: string;
  targetMedianAttempts?: string;
  targetFirstTryPass?: string;
  predictedIndex?: string;
  intent?: string;
  notes?: string;
}

export interface ParsedSheet {
  walls: Cell[];
  blocks: BlockDef[];
  exits: ExitDef[];
  shutters: ShutterDef[];
  errors: string[];
}

export interface ParseResult {
  levels: LevelRecord[];
  errors: string[];
  warnings: string[];
}

const COLOR_BY_LETTER: Record<string, Color> = { r: 'red', b: 'blue', g: 'green', y: 'yellow', p: 'purple' };
const DIR_SIDE: Record<string, Side> = { '>': 'right', '<': 'left', '^': 'top', v: 'bottom' };
const DIR_DELTA: Record<string, Cell> = { '>': { x: -1, y: 0 }, '<': { x: 1, y: 0 }, '^': { x: 0, y: 1 }, v: { x: 0, y: -1 } };

/** Izgara (sütun, satır) indeksini A1 gösterimine çevirir. */
export function cellAddress(col: number, row: number): string {
  let c = col + 1;
  let letters = '';
  while (c > 0) {
    const rem = (c - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    c = Math.floor((c - 1) / 26);
  }
  return `${letters}${row + 1}`;
}

// Blok: renk + numara, ghost için '*', sayaçlı ghost için '*N' (RULES §13).
const BLOCK_RE = /^([rbgyp])(\d+)(?:(\*)(\d*))?$/;
// Çıkış: (# iç duvar) renk (+ Ice Door sayısı) (+ ~ Flip Door, RULES §14) (+ yön oku).
const EXIT_RE = /^(#?)([rbgyp])(\d*)(~?)([<>^v]?)$/;
const SHUTTER_RE = /^S(\d+)([a-z]?)$/;

interface ExitCell {
  color: Color;
  ice: number | undefined;
  flip: boolean;
  side: Side;
  /** Bağlı olduğu zemin hücresi (tahta koordinatı). */
  x: number;
  y: number;
  addr: string;
}

export function parseSheet(sheetName: string, grid: SheetData, width: number, height: number): ParsedSheet {
  const errors: string[] = [];
  const walls: Cell[] = [];
  const blockCells = new Map<string, { color: Color; ghost: boolean | null; counter: number | undefined; cells: Cell[]; addr: string }>();
  const shutterCells = new Map<string, { count: number; cells: Cell[] }>();
  const exitCells: ExitCell[] = [];
  const at = (c: number, r: number): string => `${sheetName}!${cellAddress(c, r)}`;
  const rows = Math.max(grid.length, height + 2);
  const cols = Math.max(...grid.map((r) => r.length), width + 2);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const raw = (grid[r]?.[c] ?? '').trim();
      if (raw === '' || raw === '.') continue;
      const bx = c - 1;
      const by = r - 1;
      const inside = bx >= 0 && by >= 0 && bx < width && by < height;
      const onFrame = !inside && c >= 0 && r >= 0 && c <= width + 1 && r <= height + 1;
      const isCorner = (c === 0 || c === width + 1) && (r === 0 || r === height + 1);
      const tokens = raw.split(/\s+/);
      for (const token of tokens) {
        if (token === '.') continue;
        if (!inside) {
          if (!onFrame || isCorner || token === '#' || token.includes('*') || SHUTTER_RE.test(token)) {
            errors.push(`${at(c, r)}: '${token}' ${isCorner ? 'köşe hücresine' : 'tahta dışında'} yazılmış; tahta ${width}x${height}, B2'den başlar`);
            continue;
          }
          const m = EXIT_RE.exec(token);
          if (!m || m[1] === '#') {
            errors.push(`${at(c, r)}: çerçeveye yalnızca çıkış yazılabilir, '${token}' anlaşılmadı`);
            continue;
          }
          const dir = m[5] || (r === 0 ? '^' : r === height + 1 ? 'v' : c === 0 ? '<' : '>');
          const d = DIR_DELTA[dir]!;
          if (m[3] && m[4]) {
            errors.push(`${at(c, r)}: '${token}' hem Ice Door sayısı hem Flip Door olamaz`);
            continue;
          }
          exitCells.push({
            color: COLOR_BY_LETTER[m[2]!]!,
            ice: m[3] ? Number(m[3]) : undefined,
            flip: m[4] === '~',
            side: DIR_SIDE[dir]!,
            x: bx + d.x,
            y: by + d.y,
            addr: at(c, r),
          });
          continue;
        }
        if (token === '#') {
          walls.push({ x: bx, y: by });
          continue;
        }
        const bm = BLOCK_RE.exec(token);
        if (bm) {
          const id = `${bm[1]}${bm[2]}`;
          const ghost = bm[3] === '*';
          const counter = ghost && bm[4] ? Number(bm[4]) : undefined;
          if (counter !== undefined && counter < 1) {
            errors.push(`${at(c, r)}: blok ${id} ghost sayacı en az 1 olmalı`);
            continue;
          }
          const entry = blockCells.get(id);
          if (!entry) blockCells.set(id, { color: COLOR_BY_LETTER[bm[1]!]!, ghost, counter, cells: [{ x: bx, y: by }], addr: at(c, r) });
          else {
            if (entry.ghost !== ghost) {
              errors.push(`${at(c, r)}: blok ${id} ghost işareti (*) tüm hücrelerinde aynı olmalı`);
              entry.ghost = null;
            }
            if (entry.counter !== counter) {
              errors.push(`${at(c, r)}: blok ${id} ghost sayacı (*N) tüm hücrelerinde aynı olmalı`);
              entry.counter = undefined;
            }
            entry.cells.push({ x: bx, y: by });
          }
          continue;
        }
        const sm = SHUTTER_RE.exec(token);
        if (sm) {
          const entry = shutterCells.get(token) ?? { count: Number(sm[1]), cells: [] };
          entry.cells.push({ x: bx, y: by });
          shutterCells.set(token, entry);
          continue;
        }
        const em = EXIT_RE.exec(token);
        if (em && em[1] === '#') {
          walls.push({ x: bx, y: by });
          if (!em[5]) {
            errors.push(`${at(c, r)}: iç duvardaki çıkış için yön gerekli, örn. '#${em[2]}${em[3]}${em[4]}>'`);
            continue;
          }
          if (em[3] && em[4]) {
            errors.push(`${at(c, r)}: '${token}' hem Ice Door sayısı hem Flip Door olamaz`);
            continue;
          }
          const d = DIR_DELTA[em[5]]!;
          exitCells.push({
            color: COLOR_BY_LETTER[em[2]!]!,
            ice: em[3] ? Number(em[3]) : undefined,
            flip: em[4] === '~',
            side: DIR_SIDE[em[5]]!,
            x: bx + d.x,
            y: by + d.y,
            addr: at(c, r),
          });
          continue;
        }
        errors.push(`${at(c, r)}: '${token}' bilinmeyen kod. Zemin '.', duvar '#', blok 'r1', ghost 'r1*', sayaçlı ghost 'g1*3', Shutter 'S2', çıkış 'r' / 'r3' / 'r~' / '#r>'`);
      }
    }
  }

  const blocks: BlockDef[] = [...blockCells.entries()].map(([id, e]) => {
    const def: BlockDef = { id, color: e.color, cells: e.cells };
    if (e.ghost) def.ghost = true;
    if (e.ghost && e.counter !== undefined) def.ghostCounter = e.counter;
    return def;
  });

  const shutters: ShutterDef[] = [];
  for (const [id, s] of shutterCells) {
    const xs = s.cells.map((c) => c.x);
    const ys = s.cells.map((c) => c.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    const w = Math.max(...xs) - x + 1;
    const h = Math.max(...ys) - y + 1;
    if (w * h !== s.cells.length) {
      errors.push(`${sheetName}: Shutter ${id} bölgesi dikdörtgen değil (${s.cells.length} hücre, ${w}x${h} kutu)`);
      continue;
    }
    shutters.push({ id, x, y, w, h, count: s.count });
  }

  // Bitişik, aynı renk, aynı kenar, aynı Ice Door sayılı ve aynı Flip Door durumlu çıkış hücrelerini birleştir.
  const exits: ExitDef[] = [];
  const used = new Set<number>();
  const sorted = exitCells.map((e, i) => ({ e, i })).sort((a, b) => a.e.y - b.e.y || a.e.x - b.e.x);
  for (const { e, i } of sorted) {
    if (used.has(i)) continue;
    used.add(i);
    const horizontal = e.side === 'top' || e.side === 'bottom';
    let length = 1;
    for (;;) {
      const nx = horizontal ? e.x + length : e.x;
      const ny = horizontal ? e.y : e.y + length;
      const next = sorted.find(
        (o) => !used.has(o.i) && o.e.side === e.side && o.e.color === e.color && o.e.ice === e.ice && o.e.flip === e.flip && o.e.x === nx && o.e.y === ny,
      );
      if (!next) break;
      used.add(next.i);
      length++;
    }
    const def: ExitDef = { id: `e${exits.length + 1}`, color: e.color, side: e.side, x: e.x, y: e.y, length };
    if (e.ice !== undefined) def.iceCount = e.ice;
    if (e.flip) def.flip = true;
    exits.push(def);
  }

  return { walls, blocks, exits, shutters, errors };
}

function num(row: IndexRow, field: keyof IndexRow, errors: string[], label: string, required: boolean): number | undefined {
  const raw = (row[field] ?? '').toString().trim().replace(',', '.');
  if (raw === '') {
    if (required) errors.push(`${label}: '${field}' boş`);
    return undefined;
  }
  const v = Number(raw);
  if (!Number.isFinite(v)) {
    errors.push(`${label}: '${field}' sayı olmalı, '${raw}' yazılmış`);
    return undefined;
  }
  return v;
}

/** Hata metnindeki (x,y) tahta koordinatlarına Sheet adresini ekler. */
function withAddresses(message: string, sheetName: string): string {
  return message.replace(/\((\d+),(\d+)\)/g, (m, x: string, y: string) => `${m} = ${sheetName}!${cellAddress(Number(x) + 1, Number(y) + 1)}`);
}

export function parseLevels(index: IndexRow[], sheets: Record<string, SheetData>): ParseResult {
  const levels: LevelRecord[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  index.forEach((row, i) => {
    const levelId = (row.levelId ?? '').toString().trim();
    const variant = (row.variant ?? '').toString().trim() || 'a';
    const label = `index satır ${i + 2} (${levelId || '?'} ${variant})`;
    const rowErrors: string[] = [];
    if (!levelId) rowErrors.push(`${label}: 'levelId' boş`);
    const key = `${levelId}/${variant}`;
    if (seen.has(key)) rowErrors.push(`${label}: ${levelId} ${variant} tekrar ediyor`);
    seen.add(key);
    const order = num(row, 'order', rowErrors, label, true);
    const version = num(row, 'version', rowErrors, label, true);
    const width = num(row, 'width', rowErrors, label, true);
    const height = num(row, 'height', rowErrors, label, true);
    const timeLimitSec = num(row, 'timeLimitSec', rowErrors, label, true);
    const status = (row.status ?? '').toString().trim();
    if (status !== 'draft' && status !== 'live') rowErrors.push(`${label}: 'status' draft ya da live olmalı`);
    const sheetName = (row.sheet ?? '').toString().trim();
    const grid = sheets[sheetName];
    if (!grid) rowErrors.push(`${label}: '${sheetName}' adlı sekme yok`);
    if (rowErrors.length > 0 || !grid || width === undefined || height === undefined) {
      errors.push(...rowErrors);
      return;
    }
    const parsed = parseSheet(sheetName, grid, width, height);
    if (parsed.errors.length > 0) {
      errors.push(...parsed.errors);
      return;
    }
    const brief: Brief = {};
    const section = (row.section ?? '').toString().trim();
    if (section) brief.section = section;
    const tma = num(row, 'targetMedianAttempts', rowErrors, label, false);
    if (tma !== undefined) brief.targetMedianAttempts = tma;
    const tfp = num(row, 'targetFirstTryPass', rowErrors, label, false);
    if (tfp !== undefined) brief.targetFirstTryPass = tfp;
    const pi = num(row, 'predictedIndex', rowErrors, label, false);
    if (pi !== undefined) brief.predictedIndex = pi;
    const intent = (row.intent ?? '').toString().trim();
    if (intent) brief.intent = intent;
    const notes = (row.notes ?? '').toString().trim();
    if (notes) brief.notes = notes;
    const record: LevelRecord = {
      levelId,
      order: order ?? 0,
      variant,
      version: version ?? 0,
      status: status as 'draft' | 'live',
      width,
      height,
      walls: parsed.walls,
      blocks: parsed.blocks,
      exits: parsed.exits,
      shutters: parsed.shutters,
      timeLimitSec: timeLimitSec ?? 0,
      brief,
    };
    const v = validateLevel(record);
    errors.push(...rowErrors, ...v.errors.map((e) => withAddresses(e, sheetName)));
    warnings.push(...v.warnings);
    if (rowErrors.length === 0 && v.errors.length === 0) levels.push(record);
  });
  levels.sort((a, b) => a.order - b.order || a.variant.localeCompare(b.variant));
  return { levels, errors, warnings };
}
