// Hızlı kural aynası: level'ı analiz için statik tablolara derler.
// Kural tanımı src/core'dadır; burası aynı kuralların typed array karşılığıdır ve yalnız analiz
// araçlarında (çözücü, sıra taraması, simülasyon) kullanılır. Oyun bu modülü kullanmaz.
// Kural değişikliği önce core'a girer; tests/engine ikisinin eşit kaldığını doğrular.
import { createGame } from '../core/board';
import type { Cell, Color, LevelDef, Side } from '../core/types';
import { makeZobrist, type ZobristTable } from './hash';

/** Çıkmış bloğun konum değeri. */
export const EXITED = -1;
/** Kenar sırası core'daki ayrık hamle API'siyle aynı: çıkış seçenekleri bu sırayla üretilir. */
export const SIDES: readonly Side[] = ['left', 'right', 'top', 'bottom'];
export const SIDE_DX: readonly number[] = [-1, 1, 0, 0];
export const SIDE_DY: readonly number[] = [0, 0, -1, 1];
export const COLOR_INDEX: Record<Color, number> = { red: 0, blue: 1, green: 2, yellow: 3, purple: 4 };
export const COLOR_NAMES: readonly Color[] = ['red', 'blue', 'green', 'yellow', 'purple'];
/** Çıkışlar bit maskesinde tutulur. */
export const MAX_EXITS = 31;

export interface Shape {
  key: string;
  /** Sol üst köşeye göre ofsetler (min x ve min y sıfır). */
  offsets: Cell[];
  maxSX: number;
  maxSY: number;
  /** placements[p]: sol üst köşesi p hücresindeyken kapladığı hücre dizinleri; tahtaya sığmıyor ya da zemin dışıysa null. */
  placements: (Int16Array | null)[];
}

export interface ClassInfo {
  id: number;
  key: string;
  shape: Shape;
  colorIdx: number;
  ghost: boolean;
  /**
   * exitMask[p*4+side]: blok p konumundayken o yönde ön kenarı çıkış kenarında olan, rengi uyan ve
   * izdüşümünü tamamen kapsayan çıkışların bit maskesi (bit = çıkış dizini). Ice Door açıklığı koşu zamanında bakılır.
   */
  exitMask: Int32Array;
  /**
   * push[p*4+side]: yarım hücre itişte girilen tahta içi zemin hücreleri; koşu zamanında boş ve örtüsüz olmalı.
   * Ön kenar dışındaki bir hücre zemin dışına itiliyorsa itiş olanaksızdır: null.
   */
  push: (Int16Array | null)[];
}

export interface CompiledExit {
  index: number;
  id: string;
  colorIdx: number;
  /** SIDES dizini. */
  side: number;
  /** Ice Door için gereken çıkış sayısı; Ice Door değilse 0. */
  ice: number;
  /** Flip Door (RULES §14): yalnız tek sayıda çıkıştan sonra açık. */
  flip: boolean;
  /** Çıkış kenarının koordinatı: left/right için x, top/bottom için y. */
  edge: number;
  /** Şerit başlangıcı: left/right için y, top/bottom için x. */
  start: number;
  length: number;
}

export interface CompiledShutter {
  id: string;
  count: number;
  cells: Int16Array;
}

export interface CompiledLevel {
  level: LevelDef;
  width: number;
  height: number;
  cells: number;
  /** floor[c] = 1: zemin. */
  floor: Uint8Array;
  blockIds: string[];
  blockCount: number;
  classOf: Uint8Array;
  classes: ClassInfo[];
  ghost: Uint8Array;
  ghostCount: number;
  /** Sayaçlı Ghost (RULES §13): blok başına sayaç, 0 = sayaçsız. Ghost n çıkıştan sonra katıdır: exitedCount >= sayaç. */
  ghostCounter: Int16Array;
  /** Kilitleyebilen öğe var (sayaçlı ghost): teoreme dayalı budamalar kapalı olmalı. */
  hasLocking: boolean;
  startPos: Int16Array;
  exits: CompiledExit[];
  shutters: CompiledShutter[];
  /** coveredAt[n][c] = 1: n blok çıkmışken c hücresi kapalı Shutter altında. */
  coveredAt: Uint8Array[];
  zobrist: ZobristTable;
}

function buildShape(key: string, offsets: Cell[], width: number, height: number, floor: Uint8Array): Shape {
  const cells = width * height;
  const placements: (Int16Array | null)[] = new Array<Int16Array | null>(cells).fill(null);
  for (let p = 0; p < cells; p++) {
    const px = p % width;
    const py = (p - px) / width;
    const idx = new Int16Array(offsets.length);
    let ok = true;
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i]!;
      const x = px + o.x;
      const y = py + o.y;
      if (x >= width || y >= height || floor[y * width + x] !== 1) {
        ok = false;
        break;
      }
      idx[i] = y * width + x;
    }
    if (ok) placements[p] = idx;
  }
  return {
    key,
    offsets,
    maxSX: Math.max(...offsets.map((o) => o.x)),
    maxSY: Math.max(...offsets.map((o) => o.y)),
    placements,
  };
}

function buildClass(
  id: number,
  key: string,
  shape: Shape,
  colorIdx: number,
  ghost: boolean,
  width: number,
  height: number,
  floor: Uint8Array,
  exits: CompiledExit[],
): ClassInfo {
  const cells = width * height;
  const exitMask = new Int32Array(cells * 4);
  const push: (Int16Array | null)[] = new Array<Int16Array | null>(cells * 4).fill(null);
  for (let p = 0; p < cells; p++) {
    if (shape.placements[p] === null) continue;
    const px = p % width;
    const py = (p - px) / width;
    for (let side = 0; side < 4; side++) {
      const horizontal = side < 2;
      const lanes = new Set<number>();
      for (const o of shape.offsets) lanes.add(horizontal ? py + o.y : px + o.x);
      const leading = side === 0 ? px : side === 1 ? px + shape.maxSX : side === 2 ? py : py + shape.maxSY;
      let mask = 0;
      for (const e of exits) {
        if (e.side !== side || e.colorIdx !== colorIdx || e.edge !== leading) continue;
        let fits = true;
        for (const l of lanes) {
          if (l < e.start || l >= e.start + e.length) {
            fits = false;
            break;
          }
        }
        if (fits) mask |= 1 << e.index;
      }
      if (mask === 0) continue;
      exitMask[p * 4 + side] = mask;
      const dx = SIDE_DX[side]!;
      const dy = SIDE_DY[side]!;
      const list: number[] = [];
      let possible = true;
      for (const o of shape.offsets) {
        const x = px + o.x + dx;
        const y = py + o.y + dy;
        const inside = x >= 0 && y >= 0 && x < width && y < height;
        if (inside && floor[y * width + x] === 1) {
          list.push(y * width + x);
          continue;
        }
        // Zemin dışı: yalnız ön kenar hücreleri çıkış alanına girer.
        const isLeading = side === 0 ? o.x === 0 : side === 1 ? o.x === shape.maxSX : side === 2 ? o.y === 0 : o.y === shape.maxSY;
        if (!isLeading) {
          possible = false;
          break;
        }
      }
      if (possible) push[p * 4 + side] = Int16Array.from(list);
    }
  }
  return { id, key, shape, colorIdx, ghost, exitMask, push };
}

export function compileLevel(level: LevelDef): CompiledLevel {
  // createGame doğrular (zemin, çakışma, ghost sayısı, çıkış ve Shutter) ve blokları normalize eder.
  const game = createGame(level);
  const { width, height } = level;
  const cells = width * height;
  const floor = new Uint8Array(cells).fill(1);
  for (const w of level.walls) {
    if (w.x >= 0 && w.y >= 0 && w.x < width && w.y < height) floor[w.y * width + w.x] = 0;
  }
  if (level.exits.length > MAX_EXITS) throw new Error(`En fazla ${MAX_EXITS} çıkış desteklenir, ${level.exits.length} var`);
  const exits: CompiledExit[] = level.exits.map((e, index) => {
    const horizontal = e.side === 'left' || e.side === 'right';
    return {
      index,
      id: e.id,
      colorIdx: COLOR_INDEX[e.color],
      side: SIDES.indexOf(e.side),
      ice: e.iceCount ?? 0,
      flip: e.flip === true,
      edge: horizontal ? e.x : e.y,
      start: horizontal ? e.y : e.x,
      length: e.length,
    };
  });

  const shapes = new Map<string, Shape>();
  const classes: ClassInfo[] = [];
  const classIndex = new Map<string, number>();
  const blockCount = game.blocks.length;
  const classOf = new Uint8Array(blockCount);
  const ghost = new Uint8Array(blockCount);
  const ghostCounter = new Int16Array(blockCount);
  const startPos = new Int16Array(blockCount);
  let ghostCount = 0;
  game.blocks.forEach((b, i) => {
    const offsets = [...b.shape].sort((p, q) => p.y - q.y || p.x - q.x);
    const shapeKey = offsets.map((c) => `${c.x},${c.y}`).join(';');
    let shape = shapes.get(shapeKey);
    if (!shape) {
      shape = buildShape(shapeKey, offsets, width, height, floor);
      shapes.set(shapeKey, shape);
    }
    const key = `${shapeKey}|${b.color}|${b.ghost ? `g${b.ghostCounter ?? ''}` : ''}`;
    let cid = classIndex.get(key);
    if (cid === undefined) {
      cid = classes.length;
      classIndex.set(key, cid);
      classes.push(buildClass(cid, key, shape, COLOR_INDEX[b.color], b.ghost, width, height, floor, exits));
    }
    classOf[i] = cid;
    ghost[i] = b.ghost ? 1 : 0;
    ghostCounter[i] = b.ghost && b.ghostCounter !== undefined ? b.ghostCounter : 0;
    if (b.ghost) ghostCount++;
    startPos[i] = b.y * width + b.x;
  });

  const shutters: CompiledShutter[] = (level.shutters ?? []).map((s) => {
    const list: number[] = [];
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) list.push(y * width + x);
    return { id: s.id, count: s.count, cells: Int16Array.from(list) };
  });
  const coveredAt: Uint8Array[] = [];
  for (let n = 0; n <= blockCount; n++) {
    const cov = new Uint8Array(cells);
    for (const s of shutters) {
      if (n >= s.count) continue;
      for (let i = 0; i < s.cells.length; i++) cov[s.cells[i]!] = 1;
    }
    coveredAt.push(cov);
  }

  return {
    level,
    width,
    height,
    cells,
    floor,
    blockIds: game.blocks.map((b) => b.id),
    blockCount,
    classOf,
    classes,
    ghost,
    ghostCount,
    ghostCounter,
    hasLocking: Array.from(ghostCounter).some((c) => c > 0) || exits.some((e) => e.flip),
    startPos,
    exits,
    shutters,
    coveredAt,
    zobrist: makeZobrist(classes.length, cells + 1),
  };
}
