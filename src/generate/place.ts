// Aday kurulumu: duvar şablonu → tam dolu döşeme → blok sayısına ulaşmak için komşu parça birleştirme →
// renk → her renge çıkış → Ice Door, Shutter, Ghost. Geçersiz çıkarsa null; çağıran yeniden dener.
import type { BlockDef, Cell, Color, ExitDef, ShutterDef, Side } from '../core/types';
import { COLORS, validateLevel, type LevelRecord } from '../levels/schema';
import { type Rng, pick, randInt } from '../sim/rng';
import type { ResolvedSpec } from './spec';
import { SHAPES, tileFloor } from './tiling';

export const PROVISIONAL_SEC_PER_BLOCK = 7;
/** Blok şekilleri sabittir (RULES §2 paleti): iki parça ancak birleşimi paletten bir şekilse birleşir (1x1+1x1 → 1x2, L+1x1 → 2x2 gibi). */
const PALETTE = new Set(SHAPES.map((sh) => shapeKey(sh)));
const LETTER: Record<Color, string> = { red: 'r', blue: 'b', green: 'g', yellow: 'y', purple: 'p' };
const SIDES: Side[] = ['top', 'bottom', 'left', 'right'];
/** Çıkışın kenara değen bir bloğa yaslanma olasılığı. */
const EDGE_BIAS = 0.8;
/** Koridor + ghost: hayaletin geçit hücresine konma olasılığı (L05 deseni: iki bölmeyi yalnız hayalet bağlar). */
const GAP_GHOST_BIAS = 0.85;
/** Geçit hayaleti varken 1 genişlikli bir rengin çıkışının öbür bölmeye konma olasılığı (geçiş zorunlu olsun). */
const CROSS_EXIT_BIAS = 0.8;

const key = (c: Cell): string => `${c.x},${c.y}`;
const between = (rng: Rng, [a, b]: [number, number]): number => a + randInt(rng, b - a + 1);

/** 'none' boş; 'corridor' tahtayı yatayda iki bölmeye ayıran, 1 hücrelik geçit bırakan duvar satırı. */
export function wallsFor(rng: Rng, spec: ResolvedSpec): Cell[] {
  if (spec.walls !== 'corridor') return [];
  const y = 2 + randInt(rng, spec.height - 4);
  const gap = randInt(rng, spec.width);
  const walls: Cell[] = [];
  for (let x = 0; x < spec.width; x++) if (x !== gap) walls.push({ x, y });
  return walls;
}

function shapeKey(cells: Cell[]): string {
  const mx = Math.min(...cells.map((c) => c.x));
  const my = Math.min(...cells.map((c) => c.y));
  return cells.map((c) => `${c.x - mx},${c.y - my}`).sort().join(' ');
}

/** Koridor duvar satırındaki geçit hücresi; koridor yoksa null. */
function corridorGap(spec: ResolvedSpec, walls: Cell[]): Cell | null {
  if (walls.length === 0) return null;
  const y = walls[0]!.y;
  for (let x = 0; x < spec.width; x++) if (!walls.some((w) => w.x === x && w.y === y)) return { x, y };
  return null;
}

function box(cells: Cell[]): { w: number; h: number } {
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  return { w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
}

function adjacent(a: Cell[], b: Cell[]): boolean {
  const set = new Set(a.map(key));
  return b.some((c) => set.has(key({ x: c.x + 1, y: c.y })) || set.has(key({ x: c.x - 1, y: c.y })) || set.has(key({ x: c.x, y: c.y + 1 })) || set.has(key({ x: c.x, y: c.y - 1 })));
}

/** Boş hücreli tahta: döşemeden rastgele parçalar atılır, hedef sayı kalır (ısınma/tanıtım/nefes; RULES §1). */
function thinToRange(rng: Rng, pieces: Cell[][], range: [number, number]): Cell[][] | null {
  const target = Math.max(1, between(rng, range));
  if (pieces.length < range[0]) return null;
  const out = pieces.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out.slice(0, Math.min(target, out.length));
}

/** Parça sayısını aralıktan seçilen bir hedefe indirmek için komşu parçaları birleştirir; aralığa giremezse null. */
function mergeToRange(rng: Rng, pieces: Cell[][], range: [number, number]): Cell[][] | null {
  const out = pieces.map((p) => p.slice());
  const target = Math.max(range[0], Math.min(range[1], between(rng, range)));
  let guard = 0;
  while (out.length > target && guard++ < 500) {
    const i = randInt(rng, out.length);
    const a = out[i]!;
    const partners = out.map((p, j) => j).filter((j) => j !== i && adjacent(a, out[j]!));
    if (partners.length === 0) continue;
    const j = pick(rng, partners);
    const union = a.concat(out[j]!);
    if (!PALETTE.has(shapeKey(union))) continue;
    out[i] = union;
    out.splice(j, 1);
  }
  return out.length >= range[0] && out.length <= range[1] ? out : null;
}

interface Compartment {
  rows: [number, number];
  sides: Side[];
}

/** Koridor duvarı tahtayı yatayda böler; her bölme kendi kenarlarını (sol/sağ ve üst ya da alt) kullanır. */
function compartments(spec: ResolvedSpec, walls: Cell[]): Compartment[] {
  const wallRows = [...new Set(walls.map((w) => w.y))].sort((a, b) => a - b);
  if (wallRows.length === 0) return [{ rows: [0, spec.height - 1], sides: SIDES }];
  const out: Compartment[] = [];
  let start = 0;
  for (const y of wallRows) {
    if (y > start) out.push({ rows: [start, y - 1], sides: ['left', 'right', ...(start === 0 ? ['top' as Side] : [])] });
    start = y + 1;
  }
  if (start <= spec.height - 1) out.push({ rows: [start, spec.height - 1], sides: ['left', 'right', 'bottom'] });
  return out;
}

/** Her bölmedeki her renge o bölmenin kenarında en az bir çıkış; çoğunlukla kenara değen bir bloğa yaslanır.
 *  Geçit hayaleti varsa, tek bölmede ve 1 genişlikli olan renklerin çıkışı çoğunlukla öbür bölmeye konur (geçiş zorunlu olsun). */
function placeExits(rng: Rng, spec: ResolvedSpec, floor: boolean[][], blocks: BlockDef[], walls: Cell[], gapGhost = false): ExitDef[] | null {
  const exits: ExitDef[] = [];
  const used = new Set<string>();
  const comps = compartments(spec, walls);
  const compOf = (b: BlockDef): Compartment | null => comps.find((c) => b.cells.every((cell) => cell.y >= c.rows[0] && cell.y <= c.rows[1])) ?? null;
  const jobs: { color: Color; comp: Compartment; anchors: BlockDef[] }[] = [];
  for (const color of new Set(blocks.map((b) => b.color))) {
    const mine = blocks.filter((b) => b.color === color);
    const homes = [...new Set(mine.map(compOf).filter((c): c is Compartment => c !== null))];
    const narrow = mine.every((b) => box(b.cells).w === 1);
    const other = homes.length === 1 ? comps.find((c) => c !== homes[0]) : undefined;
    if (gapGhost && other && narrow && rng() < CROSS_EXIT_BIAS) {
      jobs.push({ color, comp: other, anchors: [] });
      continue;
    }
    for (const comp of homes) jobs.push({ color, comp, anchors: mine.filter((b) => compOf(b) === comp) });
    if (homes.length === 0) jobs.push({ color, comp: comps[0]!, anchors: [] });
  }
  for (const job of jobs) {
    const { color, comp } = job;
    let placed = false;
    for (let attempt = 0; attempt < 40 && !placed; attempt++) {
      const touching = job.anchors.flatMap((b) => comp.sides.filter((sd) => b.cells.some((c) => (sd === 'top' ? c.y === 0 : sd === 'bottom' ? c.y === spec.height - 1 : sd === 'left' ? c.x === 0 : c.x === spec.width - 1))).map((sd) => ({ block: b, side: sd })));
      const anchor = touching.length > 0 && rng() < EDGE_BIAS ? pick(rng, touching) : null;
      const side = anchor ? anchor.side : pick(rng, comp.sides);
      const horizontal = side === 'top' || side === 'bottom';
      const len = Math.max(...blocks.filter((b) => b.color === color).map((b) => (horizontal ? box(b.cells).w : box(b.cells).h)));
      const lo0 = horizontal ? 0 : comp.rows[0];
      const hi0 = horizontal ? spec.width - 1 : comp.rows[1];
      const span = hi0 - lo0 + 1;
      if (len > span) continue;
      let start = lo0 + randInt(rng, span - len + 1);
      if (anchor) {
        const lo = Math.min(...anchor.block.cells.map((c) => (horizontal ? c.x : c.y)));
        const hi = Math.max(...anchor.block.cells.map((c) => (horizontal ? c.x : c.y)));
        start = Math.min(Math.max(lo0, hi - len + 1), lo, hi0 - len + 1);
      }
      const cells: Cell[] = [];
      for (let i = 0; i < len; i++) {
        cells.push(horizontal ? { x: start + i, y: side === 'top' ? 0 : spec.height - 1 } : { x: side === 'left' ? 0 : spec.width - 1, y: start + i });
      }
      if (cells.some((c) => !floor[c.y]![c.x] || used.has(`${side}:${key(c)}`))) continue;
      for (const c of cells) used.add(`${side}:${key(c)}`);
      exits.push({ id: `e${exits.length + 1}`, color, side, x: cells[0]!.x, y: cells[0]!.y, length: len });
      placed = true;
    }
    if (!placed) return null;
  }
  return exits;
}

/** Shutter dikdörtgeni bloklardan türetilir: bir bloktan başlar, kutuya yarım giren blokları ekleyerek kapanana kadar büyür. */
function placeShutters(rng: Rng, spec: ResolvedSpec, blocks: BlockDef[], count: number): ShutterDef[] | null {
  const shutters: ShutterDef[] = [];
  const covered = new Set<string>();
  const cellsIn = (x: number, y: number, w: number, h: number): Set<string> => {
    const r = new Set<string>();
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) r.add(key({ x: xx, y: yy }));
    return r;
  };
  for (let s = 0; s < count; s++) {
    let placed = false;
    for (let attempt = 0; attempt < 80 && !placed; attempt++) {
      const chosen = new Set<number>([randInt(rng, blocks.length)]);
      // Rastgele bir komşu daha ekle ki en az iki blok olsun.
      const seedCells = blocks[[...chosen][0]!]!.cells;
      const neighbours = blocks.map((b, i) => i).filter((i) => !chosen.has(i) && adjacent(seedCells, blocks[i]!.cells));
      if (neighbours.length === 0) continue;
      chosen.add(pick(rng, neighbours));
      let rect: { x: number; y: number; w: number; h: number } | null = null;
      for (let grow = 0; grow < 16; grow++) {
        const cells = [...chosen].flatMap((i) => blocks[i]!.cells);
        const xs = cells.map((c) => c.x);
        const ys = cells.map((c) => c.y);
        const x = Math.min(...xs);
        const y = Math.min(...ys);
        const w = Math.max(...xs) - x + 1;
        const h = Math.max(...ys) - y + 1;
        if (w > 5 || h > 5 || chosen.size > blocks.length - 2) break;
        const region = cellsIn(x, y, w, h);
        let partial = false;
        blocks.forEach((b, i) => {
          if (chosen.has(i)) return;
          const n = b.cells.filter((c) => region.has(key(c))).length;
          if (n > 0) {
            partial = true;
            chosen.add(i);
          }
        });
        if (!partial) {
          rect = { x, y, w, h };
          break;
        }
      }
      if (!rect) continue;
      const region = cellsIn(rect.x, rect.y, rect.w, rect.h);
      if ([...region].some((k) => covered.has(k))) continue;
      const inside = chosen.size;
      if (inside < 2 || inside >= blocks.length) continue;
      const cnt = 1 + randInt(rng, blocks.length - inside);
      shutters.push({ id: `S${cnt}${s > 0 ? String.fromCharCode(96 + s) : ''}`, x: rect.x, y: rect.y, w: rect.w, h: rect.h, count: cnt });
      for (const k of region) covered.add(k);
      placed = true;
    }
    if (!placed) return null;
  }
  return shutters;
}

/** Tam bir aday; validateLevel hata verirse null. timeLimitSec = blok × PROVISIONAL_SEC_PER_BLOCK (ölçümden sonra yeniden türetilir). */
export function buildCandidate(rng: Rng, spec: ResolvedSpec, variant = 'a', why?: string[]): LevelRecord | null {
  const walls = wallsFor(rng, spec);
  const wallSet = new Set(walls.map(key));
  const floor: boolean[][] = Array.from({ length: spec.height }, (_, y) => Array.from({ length: spec.width }, (_, x) => !wallSet.has(key({ x, y }))));
  // Koridor + ghost: geçit hücresi tek başına 1x1 parça olur ve (çoğunlukla) hayalet oraya konur.
  const gap = corridorGap(spec, walls);
  const gapGhost = gap !== null && spec.obstacles.ghost[1] > 0 && rng() < GAP_GHOST_BIAS;
  const tilingFloor = gapGhost ? floor.map((row, y) => row.map((f, x) => f && !(x === gap!.x && y === gap!.y))) : floor;
  let pieces: Cell[][] | null = null;
  for (let attempt = 0; attempt < 30 && !pieces; attempt++) {
    const tiled = tileFloor(rng, tilingFloor, { singleMax: spec.singleMax, attempts: 10 });
    if (!tiled) continue;
    const range: [number, number] = gapGhost ? [Math.max(1, spec.blocks[0] - 1), Math.max(1, spec.blocks[1] - 1)] : spec.blocks;
    const fitted = spec.emptyCells ? thinToRange(rng, tiled, range) : mergeToRange(rng, tiled, range);
    pieces = fitted && gapGhost ? [...fitted, [gap!]] : fitted;
  }
  if (!pieces) {
    why?.push('döşeme blok aralığına sığmadı');
    return null;
  }
  const n = pieces.length;
  const colorCount = Math.min(between(rng, spec.colors), COLORS.length, Math.max(1, Math.floor(n / 2)));
  const palette = COLORS.slice().sort(() => 0).slice(0, colorCount);
  const order = pieces.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const colorOf: Color[] = new Array(n);
  order.forEach((idx, k) => {
    colorOf[idx] = k < 2 * colorCount ? palette[k % colorCount]! : pick(rng, palette);
  });
  // Geçit hayaleti varsa bir bölmedeki 1 genişlikli bloklara özel bir "geçiş rengi" verilir: çıkışı öbür bölmeye konur.
  if (gapGhost && colorCount >= 2) {
    const wallY = gap!.y;
    const upper = rng() < 0.5;
    const narrowIdx = pieces.map((cells, i) => i).filter((i) => {
      const cells = pieces[i]!;
      if (cells.length === 1 && cells[0]!.x === gap!.x && cells[0]!.y === gap!.y) return false;
      return box(cells).w === 1 && cells.every((c) => (upper ? c.y < wallY : c.y > wallY));
    });
    if (narrowIdx.length > 0) {
      const crossColor = palette[colorCount - 1]!;
      const others = palette.slice(0, colorCount - 1);
      for (let i = 0; i < n; i++) if (colorOf[i] === crossColor) colorOf[i] = pick(rng, others);
      const k = 1 + randInt(rng, Math.min(3, narrowIdx.length));
      for (let i = narrowIdx.length - 1; i > 0; i--) {
        const j = randInt(rng, i + 1);
        [narrowIdx[i], narrowIdx[j]] = [narrowIdx[j]!, narrowIdx[i]!];
      }
      for (const i of narrowIdx.slice(0, k)) colorOf[i] = crossColor;
    }
  }
  const counters: Partial<Record<Color, number>> = {};
  const blocks: BlockDef[] = pieces.map((cells, i) => {
    const color = colorOf[i]!;
    const c = (counters[color] ?? 0) + 1;
    counters[color] = c;
    return { id: `${LETTER[color]}${c}`, color, cells: cells.slice().sort((a, b) => a.y - b.y || a.x - b.x) };
  });
  const exits = placeExits(rng, spec, floor, blocks, walls, gapGhost);
  if (!exits) {
    why?.push('çıkış yerleşmedi');
    return null;
  }
  const iceCount = Math.min(between(rng, spec.obstacles.ice), exits.length);
  const iceIdx = exits.map((_, i) => i);
  for (let i = 0; i < iceCount; i++) {
    const j = i + randInt(rng, iceIdx.length - i);
    [iceIdx[i], iceIdx[j]] = [iceIdx[j]!, iceIdx[i]!];
    exits[iceIdx[i]!]!.iceCount = 1 + randInt(rng, Math.max(1, n - 1));
  }
  const shutters = placeShutters(rng, spec, blocks, between(rng, spec.obstacles.shutter));
  if (!shutters) {
    why?.push('shutter yerleşmedi');
    return null;
  }
  const ghostCount = Math.min(Math.max(gapGhost ? 1 : 0, between(rng, spec.obstacles.ghost)), n, 2);
  const ghostIdx = blocks.map((_, i) => i);
  if (gapGhost) {
    // Geçit parçası son eklendi: ilk hayalet o olsun (sayaç da ona gider).
    const gi = blocks.findIndex((b) => b.cells.length === 1 && b.cells[0]!.x === gap!.x && b.cells[0]!.y === gap!.y);
    if (gi >= 0) [ghostIdx[0], ghostIdx[gi]] = [ghostIdx[gi]!, ghostIdx[0]!];
  }
  for (let i = gapGhost ? 1 : 0; i < ghostCount; i++) {
    const j = i + randInt(rng, ghostIdx.length - i);
    [ghostIdx[i], ghostIdx[j]] = [ghostIdx[j]!, ghostIdx[i]!];
  }
  for (let i = 0; i < ghostCount; i++) blocks[ghostIdx[i]!]!.ghost = true;
  // Sayaçlı Ghost (RULES §13): ghost'ların bir kısmına sayaç [1, N − 2]; sayaç diğer blok sayısından az kalsın ki katılaşabilsin.
  const counterCount = Math.min(between(rng, spec.obstacles.counterGhost), ghostCount);
  for (let i = 0; i < counterCount; i++) blocks[ghostIdx[i]!]!.ghostCounter = 1 + randInt(rng, Math.max(1, n - 2));
  const level: LevelRecord = {
    levelId: spec.levelId,
    order: spec.order,
    variant,
    version: 1,
    status: 'draft',
    width: spec.width,
    height: spec.height,
    walls,
    blocks,
    exits,
    shutters,
    timeLimitSec: n * PROVISIONAL_SEC_PER_BLOCK,
    brief: {
      section: spec.section,
      ...(spec.targets.attempts ? { targetMedianAttempts: spec.targets.attempts[0] } : {}),
      intent: `üretici: ${spec.name}`,
    },
  };
  const v = validateLevel(level);
  if (v.errors.length > 0) {
    why?.push(`doğrulama: ${v.errors[0]}`);
    return null;
  }
  return level;
}
