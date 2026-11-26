// Çıkış sırası grafiği (makro tarama). Düğüm = çıkmış blok kümesi S; kenar = S'den çıkabilen blok.
//
// Dayanak (docs/karar-gunlugu.md "Motor notları"):
// - Yer değiştirme tersinir, çıkış yalnız hücre açar. Bu yüzden S çıkmışken ulaşılabilen tüm yerleşimler tek bir
//   bağlı bileşendir ve "başlangıç yerleşimi eksi S" bu bileşenin içindedir: bileşen oradan taranır.
// - Tekdüzelik: b bloğu S çıkmışken çıkabiliyorsa, S'yi kapsayan her kümede de çıkabilir. Üst kümelerde yalnız yeni
//   çıkabilen bloklar aranır; kalan her blok çıkabilir olunca tarama erken durur.
// - Tam bileşen taraması büyük tahtalarda olanaksız (sürgülü bulmaca uzayı). Bu yüzden tarama adım başına en fazla
//   `maxRepos` yer değiştirmeyle sınırlıdır: kenar = "S çıkmışken temiz yerleşimden en fazla R yer değiştirmeyle çıkabilen
//   blok". Ölü uç = o sırada R'den çok yer değiştirme gerekiyor (uyarı). Sınırsız (maxRepos ≥ 255) tam taramada ölü uç
//   teorem gereği olamaz; testler bunu küçük tahtalarda doğrular.
import type { LevelDef } from '../core/types';
import {
  EXITED,
  IntQueue,
  StateTable,
  applyMoveInPlace,
  cloneState,
  compileLevel,
  copyState,
  createMoveList,
  createWorkspace,
  generateMoves,
  initialState,
  restoreState,
  type CompiledLevel,
  type FastState,
} from '../engine';
import { orderFreedom } from './optimal';
import { hasLockingElements } from '../core/ghost';

export interface OrderOptions {
  /** Adım başına (temiz yerleşimden) en fazla yer değiştirme; 255 = sınırsız (tam bileşen). */
  maxRepos?: number;
  /** En fazla makro düğüm (çıkmış küme). */
  maxMacro?: number;
  /** Toplam mikro durum bütçesi. */
  maxMicro?: number;
  /** Düğüm başına mikro durum bütçesi. */
  maxMicroPerNode?: number;
  timeLimitMs?: number;
  now?: () => number;
  /** Test: her düğümün bileşen durumlarını (karma) sakla. */
  keepStates?: boolean;
}

export interface OrderEdge {
  block: number;
  /** Hedef düğüm dizini. */
  to: number;
  /** Başlangıç yerleşiminden (S çıkmış) bu bloğu çıkarmak için gereken en az yer değiştirme; miras alındıysa üst sınır. */
  minRepos: number;
  /** Alt kümeden miras alındı, bu düğümde yeniden bulunmadı. */
  inherited: boolean;
}

export interface OrderNode {
  key: string;
  /** Çıkmış blok dizinleri (artan). */
  set: number[];
  size: number;
  next: OrderEdge[];
  /** Bileşen tam tarandı (eksik kenar olamaz). */
  complete: boolean;
  /** Hiç taranmadı (bütçe bitti). */
  explored: boolean;
  microStates: number;
  alive: boolean;
  /** Kökten bu düğüme ulaşan çıkış sırası sayısı. */
  paths: number;
  states?: Set<string>;
}

export interface OrderGraph {
  status: 'complete' | 'partial' | 'invalid' | 'skipped';
  error?: string;
  /** 'skipped': kilitleyen öğe (sayaçlı ghost) var; tekdüzelik ve tek bileşen önermeleri geçerli değil. */
  skippedReason?: 'locking';
  blockIds: string[];
  nodes: OrderNode[];
  fullIndex: number | null;
  macroStates: number;
  edges: number;
  /** Tüm oyunda mümkün farklı çıkış sırası sayısı (blok kimliğiyle); tarama eksikse null. */
  exitOrdersTotal: number | null;
  /** N! */
  maxExitOrders: number;
  orderFreedom: number | null;
  /** Ölü uç kümeler: bu bloklar çıkmışken hiçbir blok maxRepos yer değiştirmeyle çıkamıyor. Tam taramada (sınırsız) boş olmalı. */
  deadEnds: string[][];
  /** Tarama sınırsız ve tamsa true: deadEnds o zaman teorem sağlamasıdır. */
  fullScan: boolean;
  maxRepos: number;
  /** Her blok için en erken / en geç çıkış sırası (önce kaç blok çıkmış olmalı); hiç çıkamıyorsa null. */
  earliestExit: (number | null)[];
  latestExit: (number | null)[];
  /** [a, b]: a her sırada b'den önce çıkar (geçişli indirgeme uygulanmış). */
  mustPrecede: [string, string][];
  /** Tek çıkış seçeneği olan canlı makro durum sayısı (son blok hariç: o zaten tek seçeneklidir). */
  forcedSteps: number;
  microStates: number;
  microComplete: boolean;
  componentSizes: { min: number; median: number; max: number };
  elapsedMs: number;
}

const DEFAULTS = { maxRepos: 2, maxMacro: 60_000, maxMicro: 3_000_000, maxMicroPerNode: 200_000, timeLimitMs: 30_000 };
const ORDER_CAP = 1e12;

function setKey(set: number[]): string {
  return set.join(',');
}

function seedState(cl: CompiledLevel, set: number[], out: FastState): void {
  copyState(initialState(cl), out);
  for (const b of set) applyMoveInPlace(cl, out, b, EXITED);
}

export function scanOrders(level: LevelDef, options: OrderOptions = {}): OrderGraph {
  const opts = { ...DEFAULTS, now: Date.now, keepStates: false, ...options };
  const t0 = opts.now();
  const deadline = t0 + opts.timeLimitMs;
  if (hasLockingElements(level)) {
    return {
      status: 'skipped',
      skippedReason: 'locking',
      blockIds: level.blocks.map((b) => b.id),
      nodes: [],
      fullIndex: null,
      macroStates: 0,
      edges: 0,
      exitOrdersTotal: null,
      maxExitOrders: 1,
      orderFreedom: null,
      deadEnds: [],
      fullScan: false,
      maxRepos: opts.maxRepos,
      earliestExit: [],
      latestExit: [],
      mustPrecede: [],
      forcedSteps: 0,
      microStates: 0,
      microComplete: false,
      componentSizes: { min: 0, median: 0, max: 0 },
      elapsedMs: opts.now() - t0,
    };
  }
  const base: OrderGraph = {
    status: 'invalid',
    blockIds: [],
    nodes: [],
    fullIndex: null,
    macroStates: 0,
    edges: 0,
    exitOrdersTotal: null,
    maxExitOrders: 1,
    orderFreedom: null,
    deadEnds: [],
    fullScan: false,
    maxRepos: opts.maxRepos,
    earliestExit: [],
    latestExit: [],
    mustPrecede: [],
    forcedSteps: 0,
    microStates: 0,
    microComplete: true,
    componentSizes: { min: 0, median: 0, max: 0 },
    elapsedMs: 0,
  };
  let cl: CompiledLevel;
  try {
    cl = compileLevel(level);
  } catch (e) {
    return { ...base, error: e instanceof Error ? e.message : String(e), elapsedMs: opts.now() - t0 };
  }
  const N = cl.blockCount;
  base.blockIds = [...cl.blockIds];
  let fact = 1;
  for (let i = 2; i <= N; i++) fact *= i;
  base.maxExitOrders = fact;

  const nodes: OrderNode[] = [];
  const index = new Map<string, number>();
  const nodeFor = (set: number[]): number => {
    const key = setKey(set);
    let i = index.get(key);
    if (i === undefined) {
      i = nodes.length;
      index.set(key, i);
      nodes.push({ key, set, size: set.length, next: [], complete: true, explored: false, microStates: 0, alive: false, paths: 0 });
    }
    return i;
  };
  nodeFor([]);

  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const table = new StateTable(1 << 12);
  const queue = new IntQueue(1 << 10);
  const seed = initialState(cl);
  const cur = cloneState(seed);
  const succ = cloneState(seed);
  let microTotal = 0;
  let status: OrderGraph['status'] = 'complete';
  const sizes: number[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!;
    if (node.size === N) {
      node.explored = true;
      continue;
    }
    if (nodes.length > opts.maxMacro || microTotal >= opts.maxMicro || opts.now() > deadline) {
      status = 'partial';
      break;
    }
    node.explored = true;
    const inSet = new Uint8Array(N);
    for (const b of node.set) inSet[b] = 1;
    // Alt kümelerden miras: her S\{x} düğümünün kenarları.
    const inheritedRepos = new Int32Array(N).fill(-1);
    for (const x of node.set) {
      const parentKey = setKey(node.set.filter((b) => b !== x));
      const pi = index.get(parentKey);
      if (pi === undefined) continue;
      for (const e of nodes[pi]!.next) {
        if (inSet[e.block] === 1) continue;
        const bound = e.minRepos;
        if (inheritedRepos[e.block]! < 0 || bound < inheritedRepos[e.block]!) inheritedRepos[e.block] = bound;
      }
    }
    let remaining = 0;
    let known = 0;
    for (let b = 0; b < N; b++) {
      if (inSet[b] === 1) continue;
      remaining++;
      if (inheritedRepos[b]! >= 0) known++;
    }
    // Bileşen taraması: yalnız yer değiştirme hamleleri, başlangıç eksi S'den.
    const found = new Int32Array(N).fill(-1);
    seedState(cl, node.set, seed);
    table.clear();
    queue.clear();
    let complete = true;
    const states = opts.keepStates ? new Set<string>() : undefined;
    const explore = known < remaining || opts.keepStates;
    if (explore) {
      queue.push(table.insert(seed.hi, seed.lo, -1, 0, 0));
      if (states) states.add(`${seed.hi},${seed.lo}`);
    }
    // keepStates (test): erken durma yok, bileşenin tamamı saklanır.
    while (explore && (known < remaining || opts.keepStates)) {
      const idx = queue.shift();
      if (idx < 0) break;
      if (table.size >= opts.maxMicroPerNode || microTotal + table.size >= opts.maxMicro) {
        complete = false;
        break;
      }
      restoreState(cl, table, idx, cur, seed);
      const depth = table.g[idx]!;
      generateMoves(cl, cur, ws, ml);
      for (let m = 0; m < ml.count; m++) {
        const b = ml.block[m]!;
        if (ml.to[m] === EXITED) {
          if (found[b]! < 0) {
            found[b] = depth;
            if (inheritedRepos[b]! < 0) known++;
          }
          continue;
        }
        if (depth >= opts.maxRepos) continue;
        copyState(cur, succ);
        applyMoveInPlace(cl, succ, b, ml.to[m]!);
        if (table.find(succ.hi, succ.lo) >= 0) continue;
        const j = table.insert(succ.hi, succ.lo, idx, 0, Math.min(255, depth + 1));
        table.move[j] = (b << 16) | ((ml.to[m]! + 1) & 0xffff);
        if (states) states.add(`${succ.hi},${succ.lo}`);
        queue.push(j);
      }
    }
    if (known < remaining && queue.length > 0 && complete) complete = false;
    node.complete = complete;
    node.microStates = table.size;
    if (states) node.states = states;
    microTotal += table.size;
    sizes.push(table.size);
    for (let b = 0; b < N; b++) {
      if (inSet[b] === 1) continue;
      const f = found[b]!;
      const inh = inheritedRepos[b]!;
      if (f < 0 && inh < 0) continue;
      const child = nodeFor([...node.set, b].sort((p, q) => p - q));
      node.next.push({ block: b, to: child, minRepos: f >= 0 ? f : inh, inherited: f < 0 });
    }
  }

  // Canlılık (geriye doğru), kilitler, yol sayımı.
  let fullIndex: number | null = null;
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]!;
    if (n.size === N) {
      n.alive = true;
      fullIndex = i;
      continue;
    }
    n.alive = n.next.some((e) => nodes[e.to]!.alive);
  }
  const deadEnds: string[][] = [];
  for (const n of nodes) {
    if (n.size === N || !n.explored || !n.complete || n.next.length > 0) continue;
    deadEnds.push(n.set.map((b) => cl.blockIds[b]!));
  }
  nodes[0]!.paths = 1;
  for (const n of nodes) {
    if (n.paths === 0) continue;
    for (const e of n.next) nodes[e.to]!.paths = Math.min(ORDER_CAP, nodes[e.to]!.paths + n.paths);
  }
  const earliest: (number | null)[] = new Array<number | null>(N).fill(null);
  const latest: (number | null)[] = new Array<number | null>(N).fill(null);
  const always: (Uint8Array | null)[] = new Array<Uint8Array | null>(N).fill(null);
  let edges = 0;
  for (const n of nodes) {
    for (const e of n.next) {
      edges++;
      const b = e.block;
      if (earliest[b] === null || n.size < earliest[b]!) earliest[b] = n.size;
      if (latest[b] === null || n.size > latest[b]!) latest[b] = n.size;
      const mask = new Uint8Array(N);
      for (const x of n.set) mask[x] = 1;
      const acc = always[b] ?? null;
      if (acc === null) always[b] = mask;
      else for (let x = 0; x < N; x++) if (mask[x] === 0) acc[x] = 0;
    }
  }
  const precede: boolean[][] = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  for (let b = 0; b < N; b++) {
    const acc = always[b] ?? null;
    if (acc === null) continue;
    for (let a = 0; a < N; a++) if (a !== b && acc[a] === 1) precede[a]![b] = true;
  }
  const mustPrecede: [string, string][] = [];
  for (let a = 0; a < N; a++) {
    for (let b = 0; b < N; b++) {
      if (!precede[a]![b]) continue;
      let redundant = false;
      for (let c = 0; c < N && !redundant; c++) if (c !== a && c !== b && precede[a]![c] && precede[c]![b]) redundant = true;
      if (!redundant) mustPrecede.push([cl.blockIds[a]!, cl.blockIds[b]!]);
    }
  }
  const sorted = [...sizes].sort((p, q) => p - q);
  const complete = status === 'complete' && nodes.every((n) => n.explored && n.complete);
  const total = !complete ? null : fullIndex !== null ? nodes[fullIndex]!.paths : 0;
  return {
    ...base,
    status: complete ? 'complete' : 'partial',
    nodes,
    fullIndex,
    macroStates: nodes.length,
    edges,
    exitOrdersTotal: total,
    orderFreedom: total === null ? null : orderFreedom(total, fact),
    deadEnds,
    fullScan: complete && opts.maxRepos >= 255,
    earliestExit: earliest,
    latestExit: latest,
    mustPrecede,
    forcedSteps: nodes.filter((n) => n.alive && n.size < N - 1 && n.next.length === 1).length,
    microStates: microTotal,
    microComplete: complete,
    componentSizes: sorted.length === 0 ? { min: 0, median: 0, max: 0 } : { min: sorted[0]!, median: sorted[Math.floor(sorted.length / 2)]!, max: sorted[sorted.length - 1]! },
    elapsedMs: opts.now() - t0,
  };
}
