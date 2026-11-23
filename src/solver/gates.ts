// Kapı yapısı: Ice Door ve Shutter sayaçlarının bölge, arz ve borç analizi.
// Bölgeler duvar, ghost hücreleri ve kapalı Shutter hücreleri engel sayılarak doldurulur ("sabitlenmiş ghost" görünümü).
// Arz: aynı bölgede, kapı açılmadan çıkabilen bloklar (çıkış sırası grafiğinden). Borç = sayaç − bölgedeki arz:
// sıfırdan büyükse sayaç başka bölgelerin çıkışlarına muhtaçtır ("borçlu sayaç", L08 deseni); bu bir hata değil,
// tasarım bilgisidir. Hiçbir yerden yeterli çıkış yoksa kapı açılamaz (çözümsüz level).
import { exitCells } from '../core/exits';
import { shutterCells } from '../core/shutter';
import type { Color, LevelDef } from '../core/types';
import type { OrderGraph } from './orders';

export interface GateRegion {
  id: number;
  cells: number;
  blocks: string[];
  exits: string[];
}

export interface GateInfo {
  id: string;
  kind: 'ice' | 'shutter';
  count: number;
  color: Color | null;
  /** Bölge dizini; bilinmiyorsa -1. */
  region: number;
  /** Aynı bölgede, kapı açılmadan çıkabilen bloklar. */
  regionSupply: string[];
  /** max(0, sayaç − bölgedeki arz). */
  debt: number;
  /** Kapı açılmadan çıkabilen tüm bloklar. */
  globalSupply: string[];
  /** Yeterli çıkış var: kapı açılabilir. */
  reachable: boolean;
  /** Bu kapıya muhtaç bloklar: Ice Door için aynı renk ve bölgede kapı açılmadan çıkamayanlar; Shutter için örtü altındakiler. */
  blocksBehind: string[];
  /** Kapı açıldığı anda her sırada çıkmış olan bloklar. */
  mustExitBefore: string[];
  /** Kapı açıldığı anda çıkmış olabilecek bloklar. */
  mayExitBefore: string[];
}

export interface GateReport {
  regions: GateRegion[];
  gates: GateInfo[];
}

export function gateStructure(level: LevelDef, orders: OrderGraph): GateReport {
  const { width, height } = level;
  const cells = width * height;
  const barrier = new Uint8Array(cells);
  const floor = new Uint8Array(cells).fill(1);
  for (const w of level.walls) {
    if (w.x >= 0 && w.y >= 0 && w.x < width && w.y < height) {
      floor[w.y * width + w.x] = 0;
      barrier[w.y * width + w.x] = 1;
    }
  }
  for (const b of level.blocks) if (b.ghost) for (const c of b.cells) barrier[c.y * width + c.x] = 1;
  for (const s of level.shutters ?? []) for (const c of shutterCells(s)) barrier[c.y * width + c.x] = 1;

  const regionOf = new Int16Array(cells).fill(-1);
  const regions: GateRegion[] = [];
  for (let start = 0; start < cells; start++) {
    if (floor[start] === 0 || barrier[start] === 1 || regionOf[start]! >= 0) continue;
    const id = regions.length;
    const region: GateRegion = { id, cells: 0, blocks: [], exits: [] };
    regions.push(region);
    const stack = [start];
    regionOf[start] = id;
    while (stack.length > 0) {
      const c = stack.pop()!;
      region.cells++;
      const x = c % width;
      const y = (c - x) / width;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const n = ny * width + nx;
        if (floor[n] === 0 || barrier[n] === 1 || regionOf[n]! >= 0) continue;
        regionOf[n] = id;
        stack.push(n);
      }
    }
  }
  const neighbourRegion = (list: { x: number; y: number }[]): number => {
    for (const c of list) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = c.x + dx;
        const ny = c.y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const r = regionOf[ny * width + nx]!;
        if (r >= 0) return r;
      }
    }
    return -1;
  };
  const blockRegion = new Map<string, number>();
  for (const b of level.blocks) {
    const first = b.cells[0]!;
    const r = b.ghost ? neighbourRegion(b.cells) : regionOf[first.y * width + first.x]!;
    blockRegion.set(b.id, r);
    if (r >= 0) regions[r]!.blocks.push(b.id);
  }
  const exitRegion = new Map<string, number>();
  for (const e of level.exits) {
    let r = -1;
    for (const c of exitCells(e)) {
      const v = regionOf[c.y * width + c.x]!;
      if (v >= 0) {
        r = v;
        break;
      }
    }
    if (r < 0) r = neighbourRegion(exitCells(e));
    exitRegion.set(e.id, r);
    if (r >= 0) regions[r]!.exits.push(e.id);
  }

  const idx = new Map(orders.blockIds.map((id, i) => [id, i] as const));
  const earliest = (id: string): number | null => {
    const i = idx.get(id);
    return i === undefined ? null : (orders.earliestExit[i] ?? null);
  };
  const exitsBefore = (id: string, count: number): boolean => {
    const e = earliest(id);
    return e !== null && e < count;
  };
  const N = level.blocks.length;
  const atCount = (count: number): { must: string[]; may: string[] } => {
    if (count > N) return { must: [], may: [] };
    let must: Set<string> | null = null;
    const may = new Set<string>();
    for (const n of orders.nodes) {
      if (n.size !== count || !n.explored) continue;
      const ids = n.set.map((b) => orders.blockIds[b]!);
      for (const id of ids) may.add(id);
      if (must === null) must = new Set(ids);
      else for (const id of [...must]) if (!ids.includes(id)) must.delete(id);
    }
    return { must: [...(must ?? [])].sort(), may: [...may].sort() };
  };

  const gates: GateInfo[] = [];
  const build = (id: string, kind: 'ice' | 'shutter', count: number, color: Color | null, region: number, blocksBehind: string[]): GateInfo => {
    const behind = new Set(blocksBehind);
    const globalSupply = level.blocks.filter((b) => exitsBefore(b.id, count)).map((b) => b.id);
    const regionSupply = globalSupply.filter((b) => region >= 0 && blockRegion.get(b) === region && !behind.has(b));
    const { must, may } = atCount(count);
    return {
      id,
      kind,
      count,
      color,
      region,
      regionSupply,
      debt: Math.max(0, count - regionSupply.length),
      globalSupply,
      reachable: globalSupply.length >= count,
      blocksBehind,
      mustExitBefore: must,
      mayExitBefore: may,
    };
  };
  for (const e of level.exits) {
    if (!e.iceCount) continue;
    const region = exitRegion.get(e.id) ?? -1;
    const behind = level.blocks
      .filter((b) => b.color === e.color && (region < 0 || blockRegion.get(b.id) === region) && !exitsBefore(b.id, e.iceCount!))
      .map((b) => b.id);
    gates.push(build(e.id, 'ice', e.iceCount, e.color, region, behind));
  }
  for (const s of level.shutters ?? []) {
    const inside = new Set(shutterCells(s).map((c) => c.y * width + c.x));
    const behind = level.blocks.filter((b) => b.cells.some((c) => inside.has(c.y * width + c.x))).map((b) => b.id);
    gates.push(build(s.id, 'shutter', s.count, null, neighbourRegion(shutterCells(s)), behind));
  }
  return { regions, gates };
}
