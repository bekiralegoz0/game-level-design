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
  if (spec.walls === 'corridor') {
    const y = 2 + randInt(rng, spec.height - 4);
    const gap = randInt(rng, spec.width);
    const walls: Cell[] = [];
    for (let x = 0; x < spec.width; x++) if (x !== gap) walls.push({ x, y });
    return walls;
  }
  if (spec.walls === 'bridge') {
    // Dikey duvar sütunu; en alttaki k hücre boş kalır (köprü hayaleti), alt köşeler duvar: hayalet kıpırdayamaz.
    const x = 2 + randInt(rng, Math.max(1, spec.width - 4));
    const k = 2 + randInt(rng, 2);
    const walls: Cell[] = [];
    for (let y = 0; y < spec.height - k; y++) walls.push({ x, y });
    walls.push({ x: x - 1, y: spec.height - 1 }, { x: x + 1, y: spec.height - 1 });
    return walls;
  }
  return [];
}

/** Köprü şablonu: hayaletin dolduracağı sütun ve satır aralığı; köprü yoksa null. */
export function bridgeOf(spec: ResolvedSpec, walls: Cell[]): { x: number; rows: [number, number] } | null {
  if (spec.walls !== 'bridge') return null;
  const has = (x: number, y: number): boolean => walls.some((w) => w.x === x && w.y === y);
  for (let x = 1; x < spec.width - 1; x++) {
    if (!has(x, 0) || !has(x - 1, spec.height - 1) || !has(x + 1, spec.height - 1)) continue;
    let y = 0;
    while (y < spec.height && has(x, y)) y++;
    return { x, rows: [y, spec.height - 1] };
  }
  return null;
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
  cols: [number, number];
  sides: Side[];
}

/** Koridor: duvar satırları tahtayı yatayda böler. Köprü: duvar sütunu dikeyde böler. Her bölme kendi kenarlarını kullanır. */
function compartments(spec: ResolvedSpec, walls: Cell[]): Compartment[] {
  const bridge = bridgeOf(spec, walls);
  if (bridge) {
    return [
      { rows: [0, spec.height - 1], cols: [0, bridge.x - 1], sides: ['left', 'top', 'bottom'] },
      { rows: [0, spec.height - 1], cols: [bridge.x + 1, spec.width - 1], sides: ['right', 'top', 'bottom'] },
    ];
  }
  const wallRows = [...new Set(walls.map((w) => w.y))].sort((a, b) => a - b);
  const cols: [number, number] = [0, spec.width - 1];
  if (wallRows.length === 0) return [{ rows: [0, spec.height - 1], cols, sides: SIDES }];
  const out: Compartment[] = [];
  let start = 0;
  for (const y of wallRows) {
    if (y > start) out.push({ rows: [start, y - 1], cols, sides: ['left', 'right', ...(start === 0 ? ['top' as Side] : [])] });
    start = y + 1;
  }
  if (start <= spec.height - 1) out.push({ rows: [start, spec.height - 1], cols, sides: ['left', 'right', 'bottom'] });
  return out;
}

/** Her bölmedeki her renge o bölmenin kenarında en az bir çıkış; çoğunlukla kenara değen bir bloğa yaslanır.
 *  Geçit hayaleti varsa, tek bölmede ve 1 genişlikli olan renklerin çıkışı çoğunlukla öbür bölmeye konur (geçiş zorunlu olsun). */
/** crossing.lane: köprüde geçiş renginin çıkışı öbür bölmenin dikey kenarında, hayalet satırlarında olur (tek sürüklemeyle hayaletin içinden geçip çıkma, L05 gibi). */
function placeExits(rng: Rng, spec: ResolvedSpec, floor: boolean[][], blocks: BlockDef[], walls: Cell[], crossing: { narrow: (b: BlockDef) => boolean; lane?: [number, number] } | null = null, skipColor: Color | null = null): ExitDef[] | null {
  const exits: ExitDef[] = [];
  const used = new Set<string>();
  const comps = compartments(spec, walls);
  const compOf = (b: BlockDef): Compartment | null => comps.find((c) => b.cells.every((cell) => cell.y >= c.rows[0] && cell.y <= c.rows[1] && cell.x >= c.cols[0] && cell.x <= c.cols[1])) ?? null;
  const jobs: { color: Color; comp: Compartment; anchors: BlockDef[]; lane?: [number, number] }[] = [];
  for (const color of new Set(blocks.map((b) => b.color))) {
    if (color === skipColor) continue;
    const mine = blocks.filter((b) => b.color === color);
    const homes = [...new Set(mine.map(compOf).filter((c): c is Compartment => c !== null))];
    const narrow = crossing !== null && mine.every(crossing.narrow);
    const other = homes.length === 1 ? comps.find((c) => c !== homes[0]) : undefined;
    if (crossing && other && narrow && rng() < CROSS_EXIT_BIAS) {
      jobs.push({ color, comp: other, anchors: [], ...(crossing.lane ? { lane: crossing.lane } : {}) });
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
      const laneSide = job.lane ? comp.sides.find((sd) => sd === 'left' || sd === 'right') : undefined;
      const side = laneSide ?? (anchor ? anchor.side : pick(rng, comp.sides));
      const horizontal = side === 'top' || side === 'bottom';
      const len = Math.max(...blocks.filter((b) => b.color === color).map((b) => (horizontal ? box(b.cells).w : box(b.cells).h)));
      const lo0 = horizontal ? comp.cols[0] : job.lane ? job.lane[0] : comp.rows[0];
      const hi0 = horizontal ? comp.cols[1] : job.lane ? job.lane[1] : comp.rows[1];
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
  // Ayrılmış parça: koridorda geçit hücresi (1x1), köprüde duvar sütununun alt boşluğu (1xk dikey). Hayalet oraya konur.
  const gap = corridorGap(spec, walls);
  const bridge = bridgeOf(spec, walls);
  const gapGhost = gap !== null && spec.obstacles.ghost[1] > 0 && rng() < GAP_GHOST_BIAS;
  const reserved: Cell[] | null = bridge ? Array.from({ length: bridge.rows[1] - bridge.rows[0] + 1 }, (_, i) => ({ x: bridge.x, y: bridge.rows[0] + i })) : gapGhost ? [gap!] : null;
  const reservedSet = new Set((reserved ?? []).map(key));
  const tilingFloor = reserved ? floor.map((row, y) => row.map((f, x) => f && !reservedSet.has(key({ x, y })))) : floor;
  let pieces: Cell[][] | null = null;
  for (let attempt = 0; attempt < 30 && !pieces; attempt++) {
    const tiled = tileFloor(rng, tilingFloor, { singleMax: spec.singleMax, attempts: 10 });
    if (!tiled) continue;
    const range: [number, number] = reserved ? [Math.max(1, spec.blocks[0] - 1), Math.max(1, spec.blocks[1] - 1)] : spec.blocks;
    const fitted = spec.emptyCells ? thinToRange(rng, tiled, range) : mergeToRange(rng, tiled, range);
    pieces = fitted && reserved ? [...fitted, reserved] : fitted;
  }
  if (!pieces) {
    why?.push('döşeme blok aralığına sığmadı');
    return null;
  }
  const n = pieces.length;
  const reservedIdx = reserved ? n - 1 : -1;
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
  // Geçiş deseni: ayrılmış hayalet iki bölmeyi bağlar. Geçebilecek bloklar (koridorda 1 genişlik, köprüde hayalet boyunu aşmayan yükseklik)
  // bir bölmede özel bir "geçiş rengi" alır ve çıkışı öbür bölmeye konur. Köprü hayaletinin rengi de yalnız ona aittir.
  const narrowFor = (cells: Cell[]): boolean => (bridge ? box(cells).h <= bridge.rows[1] - bridge.rows[0] + 1 : box(cells).w === 1);
  const sideOf = (cells: Cell[]): 'a' | 'b' | null => {
    if (bridge) return cells.every((c) => c.x < bridge.x) ? 'a' : cells.every((c) => c.x > bridge.x) ? 'b' : null;
    if (gap) return cells.every((c) => c.y < gap.y) ? 'a' : cells.every((c) => c.y > gap.y) ? 'b' : null;
    return null;
  };
  let ghostColor: Color | null = null;
  if (reserved && colorCount >= 2) {
    const exclusive = (color: Color, keep: Set<number>): void => {
      const others = palette.filter((c) => c !== color && c !== ghostColor);
      for (let i = 0; i < n; i++) if (colorOf[i] === color && !keep.has(i)) colorOf[i] = pick(rng, others);
      for (const i of keep) colorOf[i] = color;
    };
    if (bridge) {
      ghostColor = palette[colorCount - 1]!;
      exclusive(ghostColor, new Set([reservedIdx]));
    }
    const crossSlot = bridge ? colorCount - 2 : colorCount - 1;
    if (crossSlot >= 1) {
      const side = rng() < 0.5 ? 'a' : 'b';
      const touchesGhost = (cells: Cell[]): boolean => cells.some((c) => reservedSet.has(key({ x: c.x + 1, y: c.y })) || reservedSet.has(key({ x: c.x - 1, y: c.y })) || reservedSet.has(key({ x: c.x, y: c.y + 1 })) || reservedSet.has(key({ x: c.x, y: c.y - 1 })));
      const eligible = pieces.map((_, i) => i).filter((i) => i !== reservedIdx && narrowFor(pieces[i]!) && sideOf(pieces[i]!) === side);
      // Hayalete bitişik dar bloklar önce: tek sürüklemeyle geçip çıkabilsinler (L05 deseni); yoksa bölmedeki herhangi dar blok.
      const adjacent = eligible.filter((i) => touchesGhost(pieces[i]!));
      const narrowIdx = adjacent.length > 0 ? adjacent : eligible;
      if (narrowIdx.length > 0) {
        for (let i = narrowIdx.length - 1; i > 0; i--) {
          const j = randInt(rng, i + 1);
          [narrowIdx[i], narrowIdx[j]] = [narrowIdx[j]!, narrowIdx[i]!];
        }
        const k = 1 + randInt(rng, Math.min(2, narrowIdx.length));
        exclusive(palette[crossSlot]!, new Set(narrowIdx.slice(0, k)));
      }
    }
  }
  const counters: Partial<Record<Color, number>> = {};
  const blocks: BlockDef[] = pieces.map((cells, i) => {
    const color = colorOf[i]!;
    const c = (counters[color] ?? 0) + 1;
    counters[color] = c;
    return { id: `${LETTER[color]}${c}`, color, cells: cells.slice().sort((a, b) => a.y - b.y || a.x - b.x) };
  });
  const exits = placeExits(rng, spec, floor, blocks, walls, reserved ? { narrow: (b) => narrowFor(b.cells), ...(bridge ? { lane: bridge.rows } : {}) } : null, ghostColor);
  if (!exits) {
    why?.push('çıkış yerleşmedi');
    return null;
  }
  if (bridge && ghostColor) {
    // Köprü hayaletinin kendi çıkışı: sütunun altında, Ice Door ile en sona (n − 1 çıkış) kilitli; hayalet kıpırdayamaz, geçiş zorunlu olur.
    exits.push({ id: `e${exits.length + 1}`, color: ghostColor, side: 'bottom', x: bridge.x, y: spec.height - 1, length: 1, iceCount: Math.max(1, n - 1) });
  }
  // Köprü hayaletinin Ice Door'u brief'teki ice bandına sayılır.
  const iceCount = Math.max(0, Math.min(between(rng, spec.obstacles.ice), exits.length) - (bridge && ghostColor ? 1 : 0));
  const iceIdx = exits.map((_, i) => i).filter((i) => exits[i]!.iceCount === undefined);
  for (let i = 0; i < Math.min(iceCount, iceIdx.length); i++) {
    const j = i + randInt(rng, iceIdx.length - i);
    [iceIdx[i], iceIdx[j]] = [iceIdx[j]!, iceIdx[i]!];
    exits[iceIdx[i]!]!.iceCount = 1 + randInt(rng, Math.max(1, n - 1));
  }
  // Flip Door (RULES §14): brief bandı kapılı RENK sayısıdır; seçilen rengin bütün çıkışları kapı olur (başka çıkışı
  // kalan renk kapıyı beklemez, kilit doğmaz). Renk: hayalet rengi değil, çıkışları Ice Door'suz; çok bloklu renk önde
  // (son kalan bloklar o renkten olursa parite kilidi doğar), eşitlikte tohumlu karışım.
  const flipColors = between(rng, spec.obstacles.flip);
  if (flipColors > 0) {
    const ranked = [...new Set(exits.map((e) => e.color))]
      .filter((c) => c !== ghostColor && exits.filter((e) => e.color === c).every((e) => e.iceCount === undefined))
      .map((c) => ({ c, k: blocks.filter((b) => b.color === c).length, r: rng() }))
      .sort((a, b) => b.k - a.k || a.r - b.r);
    if (ranked.length === 0) {
      why?.push('flip kapı için uygun renk yok');
      return null;
    }
    const chosen = new Set(ranked.slice(0, Math.min(flipColors, ranked.length)).map((x) => x.c));
    for (const e of exits) if (chosen.has(e.color)) e.flip = true;
  }
  const shutters = placeShutters(rng, spec, blocks, between(rng, spec.obstacles.shutter));
  if (!shutters) {
    why?.push('shutter yerleşmedi');
    return null;
  }
  const ghostCount = Math.min(Math.max(reserved ? 1 : 0, between(rng, spec.obstacles.ghost)), n, 2);
  const ghostIdx = blocks.map((_, i) => i);
  if (reserved) {
    // Ayrılmış parça son eklendi: ilk hayalet o olsun (sayaç da ona gider).
    [ghostIdx[0], ghostIdx[reservedIdx]] = [ghostIdx[reservedIdx]!, ghostIdx[0]!];
  }
  for (let i = reserved ? 1 : 0; i < ghostCount; i++) {
    const j = i + randInt(rng, ghostIdx.length - i);
    [ghostIdx[i], ghostIdx[j]] = [ghostIdx[j]!, ghostIdx[i]!];
  }
  for (let i = 0; i < ghostCount; i++) blocks[ghostIdx[i]!]!.ghost = true;
  // Sayaçlı Ghost (RULES §13): ghost'ların bir kısmına sayaç [1, N − 2]; sayaç diğer blok sayısından az kalsın ki katılaşabilsin.
  const counterCount = Math.min(between(rng, spec.obstacles.counterGhost), ghostCount);
  // Köprüde sayaç yüksek aralıktan [n − 5, n − 2]: dikkatsiz sıraların çoğu yine kazansın, kilit payı bantta kalsın.
  for (let i = 0; i < counterCount; i++) blocks[ghostIdx[i]!]!.ghostCounter = bridge ? Math.max(1, n - 5) + randInt(rng, Math.max(1, Math.min(4, n - 2))) : 1 + randInt(rng, Math.max(1, n - 2));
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
