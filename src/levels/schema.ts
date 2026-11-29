// levels.json kayıtlarının doğrulanması. Hatalar hücre ve blok kimliğiyle verilir.
import { createGame } from '../core/board';
import type { BlockDef, Cell, Color, ExitDef, LevelDef, Side } from '../core/types';

export const COLORS: Color[] = ['red', 'blue', 'green', 'yellow', 'purple'];
const SIDES: Side[] = ['top', 'bottom', 'left', 'right'];

export interface Brief {
  section?: string;
  targetMedianAttempts?: number;
  targetFirstTryPass?: number;
  predictedIndex?: number;
  intent?: string;
  notes?: string;
}

export type LevelRecord = LevelDef & { brief?: Brief };

export interface ValidationResult {
  errors: string[];
  warnings: string[];
  level?: LevelRecord;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

function isCell(v: unknown): v is Cell {
  return isObj(v) && isInt(v.x) && isInt(v.y);
}

/** Hücreler kenardan bitişik tek parça mı. */
function shapeConnected(cells: Cell[]): boolean {
  const key = (c: Cell): string => `${c.x},${c.y}`;
  const all = new Set(cells.map(key));
  const seen = new Set<string>([key(cells[0]!)]);
  const queue = [cells[0]!];
  while (queue.length > 0) {
    const c = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = { x: c.x + dx, y: c.y + dy };
      if (all.has(key(n)) && !seen.has(key(n))) {
        seen.add(key(n));
        queue.push(n);
      }
    }
  }
  return seen.size === cells.length;
}

export function validateLevel(input: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!isObj(input)) return { errors: ['Level bir nesne değil'], warnings };
  const o = input;
  const id = typeof o.levelId === 'string' ? o.levelId : '?';

  const reqInt = (field: string): number | null => {
    if (!isInt(o[field])) {
      errors.push(`${id}: '${field}' tam sayı olmalı`);
      return null;
    }
    return o[field] as number;
  };
  if (typeof o.levelId !== 'string' || o.levelId === '') errors.push(`'levelId' boş olamaz`);
  const width = reqInt('width');
  const height = reqInt('height');
  reqInt('order');
  reqInt('version');
  if (typeof o.variant !== 'string') errors.push(`${id}: 'variant' metin olmalı`);
  if (o.status !== 'draft' && o.status !== 'live') errors.push(`${id}: 'status' draft ya da live olmalı`);
  if (typeof o.timeLimitSec !== 'number' || o.timeLimitSec <= 0) errors.push(`${id}: 'timeLimitSec' sıfırdan büyük olmalı`);
  if (!Array.isArray(o.walls) || !o.walls.every(isCell)) errors.push(`${id}: 'walls' hücre listesi olmalı`);
  if (!Array.isArray(o.blocks)) errors.push(`${id}: 'blocks' liste olmalı`);
  if (!Array.isArray(o.exits)) errors.push(`${id}: 'exits' liste olmalı`);
  if (o.shutters !== undefined && !Array.isArray(o.shutters)) errors.push(`${id}: 'shutters' liste olmalı`);
  if (errors.length > 0) return { errors, warnings };

  if (width !== null && (width < 5 || width > 6)) warnings.push(`${id}: genişlik ${width}, prototip aralığı 5–6`);
  if (height !== null && (height < 6 || height > 9)) warnings.push(`${id}: yükseklik ${height}, prototip aralığı 6–9`);

  const blocks = o.blocks as unknown[];
  const exits = o.exits as unknown[];
  const shutters = (o.shutters ?? []) as unknown[];
  const ids = new Set<string>();

  blocks.forEach((b, i) => {
    if (!isObj(b) || typeof b.id !== 'string') {
      errors.push(`${id}: ${i + 1}. blok kimliksiz`);
      return;
    }
    if (ids.has(b.id)) errors.push(`${id}: blok kimliği tekrar ediyor: ${b.id}`);
    ids.add(b.id);
    if (!COLORS.includes(b.color as Color)) errors.push(`${id}: blok ${b.id} rengi geçersiz: ${String(b.color)}`);
    if (!Array.isArray(b.cells) || b.cells.length === 0 || !b.cells.every(isCell)) {
      errors.push(`${id}: blok ${b.id} hücre listesi geçersiz`);
      return;
    }
    if (!shapeConnected(b.cells as Cell[])) {
      errors.push(`${id}: blok ${b.id} hücreleri bitişik değil; bir blok tek parça olmalı`);
    }
    if (b.ghost !== undefined && typeof b.ghost !== 'boolean') errors.push(`${id}: blok ${b.id} 'ghost' true/false olmalı`);
    if (b.ghostCounter !== undefined) {
      if (b.ghost !== true) errors.push(`${id}: blok ${b.id} 'ghostCounter' yalnız ghost blokta olabilir`);
      else if (!isInt(b.ghostCounter) || b.ghostCounter < 1) errors.push(`${id}: blok ${b.id} 'ghostCounter' en az 1 olan tam sayı olmalı`);
      else if (b.ghostCounter > blocks.length - 1) warnings.push(`${id}: blok ${b.id} sayacı ${b.ghostCounter}, diğer blok sayısı ${blocks.length - 1}: hayalet hiç katılaşmaz`);
    }
  });

  exits.forEach((e, i) => {
    if (!isObj(e) || typeof e.id !== 'string') {
      errors.push(`${id}: ${i + 1}. çıkış kimliksiz`);
      return;
    }
    if (!COLORS.includes(e.color as Color)) errors.push(`${id}: çıkış ${e.id} rengi geçersiz: ${String(e.color)}`);
    if (!SIDES.includes(e.side as Side)) errors.push(`${id}: çıkış ${e.id} kenarı geçersiz: ${String(e.side)}`);
    if (!isInt(e.x) || !isInt(e.y)) errors.push(`${id}: çıkış ${e.id} konumu tam sayı olmalı`);
    if (!isInt(e.length) || e.length < 1) errors.push(`${id}: çıkış ${e.id} uzunluğu en az 1 olmalı`);
    if (e.iceCount !== undefined && (!isInt(e.iceCount) || e.iceCount < 1)) errors.push(`${id}: çıkış ${e.id} Ice Door sayısı en az 1 olmalı`);
    if (e.flip !== undefined && e.flip !== true) errors.push(`${id}: çıkış ${e.id} flip yalnız true olabilir`);
    if (e.flip === true && e.iceCount !== undefined) errors.push(`${id}: çıkış ${e.id} hem Flip Door hem Ice Door olamaz`);
  });

  shutters.forEach((s, i) => {
    if (!isObj(s) || typeof s.id !== 'string') {
      errors.push(`${id}: ${i + 1}. Shutter kimliksiz`);
      return;
    }
    for (const f of ['x', 'y', 'w', 'h', 'count']) {
      if (!isInt(s[f])) errors.push(`${id}: Shutter ${s.id} '${f}' tam sayı olmalı`);
    }
    if (isInt(s.count) && s.count < 1) errors.push(`${id}: Shutter ${s.id} sayısı en az 1 olmalı`);
  });
  if (errors.length > 0) return { errors, warnings };

  const level = o as unknown as LevelRecord;
  for (const b of level.blocks as BlockDef[]) {
    if (!(level.exits as ExitDef[]).some((e) => e.color === b.color)) {
      errors.push(`${id}: blok ${b.id} (${b.color}) için ${b.color} çıkış yok`);
    }
  }
  try {
    createGame(level);
  } catch (e) {
    errors.push(`${id}: ${e instanceof Error ? e.message : String(e)}`);
  }
  return errors.length > 0 ? { errors, warnings } : { errors, warnings, level };
}
