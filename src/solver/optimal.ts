// En kısa çözüm çözücüsü. Hızlı motor (src/engine) üstünde A*: h = kalan blok sayısı (tutarlı sezgi), f kovaları.
//
// Teorem (docs/karar-gunlugu.md "Motor notları"): çıkışlar her zaman güvenlidir. Çıkan blok yalnız hücre açar,
// kapı sayaçları yalnız artar; bu yüzden mevcut bir çıkışı hemen almak en kısa çözümü hiçbir zaman uzatmaz.
// Sonuç: en kısa çözüm = N + k* (k*: en az yer değiştirme). Arama, çıkış olan durumlarda yalnız ilk çıkışı
// dallandırır; dallanma yalnız yer değiştirme gereken durumlarda olur. Karar noktaları da bu durumlardır.
import { createGame } from '../core/board';
import { applyExit, applyMove, blockMoves } from '../core/moves';
import type { LevelDef } from '../core/types';
import {
  BucketQueue,
  EXITED,
  StateTable,
  applyMoveInPlace,
  cloneState,
  compileLevel,
  copyState,
  createMoveList,
  createWorkspace,
  encodeMove,
  generateMoves,
  initialState,
  moveBlock,
  moveTo,
  restoreState,
  type CompiledLevel,
  type FastState,
} from '../engine';
import type { Step } from './solve';

export type OptimalStatus = 'solved' | 'unsolvable' | 'unverified' | 'invalid';

export interface OptimalOptions {
  /** A* genişletme bütçesi. */
  maxStates?: number;
  /** Optimal DAG taraması bütçesi (tüm dallanma, f ≤ M). */
  scanMaxStates?: number;
  timeLimitMs?: number;
  now?: () => number;
  /** false: yalnız en kısa çözüm, tarama yok. */
  scan?: boolean;
}

export interface StepMetrics {
  kind: 'move' | 'exit';
  blockId: string;
  /** Bu adımda çıkabilen blok sayısı. */
  exitsAvailable: number;
  /** Bu adımdaki toplam hamle seçeneği (çıkışlar dahil). */
  movesAvailable: number;
  /** En kısa çözümde kalan hamle seçeneği; tarama tamamlanmadıysa null. */
  optimalMoves: number | null;
  /** Çıkış yok: oyuncu doğru yer değiştirmeyi bulmalı. */
  decision: boolean;
  /** Tek bir hamle en kısa çözümde kalıyor. */
  forced: boolean | null;
  viaGhost: boolean;
}

export interface OptimalResult {
  /** Çıkış-önce budaması kullanıldı (kilitleyen öğe yok). */
  pruned: boolean;
  status: OptimalStatus;
  /** En kısa çözüm hamle sayısı (N + yer değiştirme). */
  moves: number | null;
  repositions: number | null;
  /** Doğrulanamadıysa alt sınır: en az bu kadar hamle. */
  lowerBound: number;
  /** Bulunan en kısa çözüm; gerçek blok kimlikleriyle, core üzerinde doğrulanmış. */
  path: Step[];
  statesExpanded: number;
  statesStored: number;
  elapsedMs: number;
  /** Optimal DAG taraması tamamlandı mı (sıra ve seçenek sayıları kesin). */
  scanComplete: boolean;
  scanStates: number;
  /** Herhangi bir en kısa çözüm üstündeki durum sayısı. */
  optimalStates: number | null;
  /** En kısa çözümlerde görülen farklı çıkış sırası sayısı (blok sınıfı dizisi); üst sınır olabilir. */
  optimalExitOrders: number | null;
  /** optimalExitOrders kesin mi (yer değiştirme yok ve her sınıfta tek blok). */
  exitOrdersExact: boolean;
  /** Olası en fazla çıkış sırası: N! / ∏ n_c!. */
  maxExitOrders: number;
  /** Sıra serbestliği: log(optimalExitOrders) / log(maxExitOrders), [0,1]; tek sıra 0, her sıra 1. Tarama yoksa null. */
  orderFreedom: number | null;
  ghostPassesInPath: number | null;
  /** Tüm en kısa çözümler içinde en az ghost geçişi. */
  minGhostPasses: number | null;
  steps: StepMetrics[];
  /** Çıkış olmayan adım sayısı: oyuncunun yer değiştirme bulması gereken noktalar. */
  decisionSteps: number;
  forcedShare: number | null;
  error?: string;
}

const DEFAULTS = { maxStates: 2_000_000, scanMaxStates: 1_000_000, timeLimitMs: 20_000 };
const CLOSED = 1;
const ORDER_CAP = 1e12;

interface SearchParams {
  maxStates: number;
  deadline: number;
  now: () => number;
  /** Çıkış varsa yalnız ilk çıkışı dallandır (teorem gereği kayıpsız). */
  exitFirst: boolean;
  /** İlk hedeften sonra f ≤ M olan tüm durumları kapat (optimal DAG). */
  drain: boolean;
  maxF: number;
}

interface Search {
  table: StateTable;
  rem: Uint8Array;
  expanded: number;
  M: number;
  goal: number;
  outcome: 'solved' | 'unsolvable' | 'unverified' | 'incomplete';
  lowerBound: number;
}

function astar(cl: CompiledLevel, start: FastState, p: SearchParams): Search {
  const N = cl.blockCount;
  const table = new StateTable(Math.min(p.maxStates * 2, 1 << 21));
  let rem = new Uint8Array(table.capacity);
  const open = new BucketQueue();
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const cur = cloneState(start);
  const succ = cloneState(start);
  const root = table.insert(start.hi, start.lo, -1, 0, 0);
  rem[root] = N - start.exitedCount;
  open.push(rem[root]!, root);
  let expanded = 0;
  let M = -1;
  let goal = -1;
  let lowerBound = rem[root]!;
  let outcome: Search['outcome'] = 'unsolvable';
  for (;;) {
    const idx = open.pop();
    if (idx < 0) {
      outcome = M >= 0 ? 'solved' : 'unsolvable';
      break;
    }
    const f = open.lastPriority;
    if (M >= 0 && f > M) {
      outcome = 'solved';
      break;
    }
    if (table.flags[idx]! & CLOSED) continue;
    const g = table.g[idx]!;
    if (g + rem[idx]! !== f) continue;
    if (expanded >= p.maxStates || ((expanded & 1023) === 0 && p.now() > p.deadline)) {
      outcome = M >= 0 ? 'incomplete' : 'unverified';
      lowerBound = f;
      break;
    }
    table.flags[idx] = CLOSED;
    expanded++;
    lowerBound = f;
    if (rem[idx] === 0) {
      if (M < 0) {
        M = g;
        goal = idx;
        if (!p.drain) {
          outcome = 'solved';
          break;
        }
      }
      continue;
    }
    restoreState(cl, table, idx, cur);
    generateMoves(cl, cur, ws, ml);
    let only = -1;
    if (p.exitFirst) {
      for (let i = 0; i < ml.count; i++) {
        if (ml.to[i] === EXITED) {
          only = i;
          break;
        }
      }
    }
    for (let i = 0; i < ml.count; i++) {
      if (only >= 0 && i !== only) continue;
      copyState(cur, succ);
      applyMoveInPlace(cl, succ, ml.block[i]!, ml.to[i]!);
      const h = N - succ.exitedCount;
      const f2 = g + 1 + h;
      if (f2 > p.maxF || (M >= 0 && f2 > M)) continue;
      const code = encodeMove(ml.block[i]!, ml.to[i]!);
      let j = table.find(succ.hi, succ.lo);
      if (j >= 0) {
        if (table.flags[j]! & CLOSED) continue;
        if (g + 1 < table.g[j]!) {
          table.g[j] = g + 1;
          table.parent[j] = idx;
          table.move[j] = code;
          open.push(f2, j);
        }
        continue;
      }
      j = table.insert(succ.hi, succ.lo, idx, code, g + 1);
      if (rem.length < table.capacity) {
        const next = new Uint8Array(table.capacity);
        next.set(rem);
        rem = next;
      }
      rem[j] = h;
      open.push(f2, j);
    }
  }
  return { table, rem, expanded, M, goal, outcome, lowerBound };
}

function chainOf(table: StateTable, idx: number): number[] {
  const codes: number[] = [];
  let cur = idx;
  while (table.parent[cur]! >= 0) {
    codes.push(table.move[cur]!);
    cur = table.parent[cur]!;
  }
  return codes.reverse();
}

function toSteps(cl: CompiledLevel, codes: number[]): Step[] {
  return codes.map((code) => {
    const b = moveBlock(code);
    const to = moveTo(code);
    const blockId = cl.blockIds[b]!;
    if (to === EXITED) return { blockId, kind: 'exit' };
    const x = to % cl.width;
    return { blockId, kind: 'move', x, y: (to - x) / cl.width };
  });
}

/** Yolu core üzerinde oynatır; her adımın gerçekten mümkün olduğunu doğrular. */
function verifyOnCore(level: LevelDef, path: Step[]): string | null {
  let state = createGame(level);
  for (const [i, st] of path.entries()) {
    const m = blockMoves(state, st.blockId);
    if (st.kind === 'exit') {
      if (m.exits.length === 0) return `adım ${i + 1}: ${st.blockId} çıkamaz`;
      state = applyExit(state, st.blockId);
    } else {
      if (!m.positions.some((p) => p.x === st.x && p.y === st.y)) return `adım ${i + 1}: ${st.blockId} (${st.x},${st.y}) konumuna gidemez`;
      state = applyMove(state, st.blockId, st.x!, st.y!);
    }
  }
  return state.status === 'won' ? null : 'yol sonunda level bitmedi';
}

function maxExitOrdersOf(cl: CompiledLevel): number {
  const counts = new Map<number, number>();
  for (let b = 0; b < cl.blockCount; b++) counts.set(cl.classOf[b]!, (counts.get(cl.classOf[b]!) ?? 0) + 1);
  let v = 1;
  for (let i = 2; i <= cl.blockCount; i++) v *= i;
  for (const n of counts.values()) for (let i = 2; i <= n; i++) v /= i;
  return Math.round(v);
}

/** log(sıra) / log(en fazla sıra); en fazla 1 ise 0. */
export function orderFreedom(orders: number, maxOrders: number): number {
  if (maxOrders <= 1 || orders <= 1) return 0;
  return Math.min(1, Math.log(orders) / Math.log(maxOrders));
}

function classKey(cl: CompiledLevel, s: FastState, extraClass = -1): string {
  const counts = new Array<number>(cl.classes.length).fill(0);
  for (let b = 0; b < cl.blockCount; b++) if (s.pos[b] === EXITED) counts[cl.classOf[b]!]!++;
  if (extraClass >= 0) counts[extraClass]!++;
  return counts.join(',');
}

interface ScanOut {
  optCount: Uint16Array;
  ghostMin: Uint8Array;
  optimalStates: number;
  exitOrders: number;
  find: (s: FastState) => number;
}

/** f ≤ M bölgesindeki kapalı durumlar üstünde geriye doğru "en kısa çözümde kalıyor mu" işaretlemesi. */
function scanOptimalDag(cl: CompiledLevel, s: Search): ScanOut {
  const { table, rem } = s;
  const M = s.M;
  const size = table.size;
  const onOpt = new Uint8Array(size);
  const optCount = new Uint16Array(size);
  const ghostMin = new Uint8Array(size).fill(255);
  const byG: number[][] = [];
  for (let i = 0; i < size; i++) {
    if (!(table.flags[i]! & CLOSED)) continue;
    if (rem[i] === 0) {
      onOpt[i] = 1;
      ghostMin[i] = 0;
      continue;
    }
    (byG[table.g[i]!] ??= []).push(i);
  }
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const cur = initialState(cl);
  const succ = cloneState(cur);
  const macro = new Map<string, { exited: number; children: Set<string> }>();
  const macroNode = (key: string, exited: number) => {
    let n = macro.get(key);
    if (!n) {
      n = { exited, children: new Set() };
      macro.set(key, n);
    }
    return n;
  };
  for (let g = M - 1; g >= 0; g--) {
    const list = byG[g];
    if (!list) continue;
    for (const e of list) {
      restoreState(cl, table, e, cur);
      generateMoves(cl, cur, ws, ml);
      let fromKey: string | null = null;
      for (let i = 0; i < ml.count; i++) {
        copyState(cur, succ);
        applyMoveInPlace(cl, succ, ml.block[i]!, ml.to[i]!);
        const j = table.find(succ.hi, succ.lo);
        if (j < 0 || table.g[j] !== g + 1 || onOpt[j] === 0) continue;
        onOpt[e] = 1;
        optCount[e]!++;
        const gm = ml.viaGhost[i]! + ghostMin[j]!;
        if (gm < ghostMin[e]!) ghostMin[e] = gm;
        if (ml.to[i] === EXITED) {
          fromKey ??= classKey(cl, cur);
          const toKey = classKey(cl, cur, cl.classOf[ml.block[i]!]!);
          macroNode(fromKey, cur.exitedCount).children.add(toKey);
          macroNode(toKey, cur.exitedCount + 1);
        }
      }
    }
  }
  // Makro DAG'da yol sayımı: çıkış sırası (sınıf dizisi) sayısı.
  const ordered = [...macro.entries()].sort((a, b) => a[1].exited - b[1].exited);
  const paths = new Map<string, number>();
  const rootKey = classKey(cl, initialState(cl));
  paths.set(rootKey, 1);
  for (const [key, node] of ordered) {
    const p = paths.get(key) ?? 0;
    if (p === 0) continue;
    for (const child of node.children) paths.set(child, Math.min(ORDER_CAP, (paths.get(child) ?? 0) + p));
  }
  const goalKey = new Array<number>(cl.classes.length).fill(0);
  for (let b = 0; b < cl.blockCount; b++) goalKey[cl.classOf[b]!]!++;
  let optimalStates = 0;
  for (let i = 0; i < size; i++) if (onOpt[i] === 1) optimalStates++;
  return {
    optCount,
    ghostMin,
    optimalStates,
    exitOrders: paths.get(goalKey.join(',')) ?? 0,
    find: (st) => table.find(st.hi, st.lo),
  };
}

export function solveOptimal(level: LevelDef, options: OptimalOptions = {}): OptimalResult {
  const opts = { ...DEFAULTS, now: Date.now, scan: true, ...options };
  const t0 = opts.now();
  const base: OptimalResult = {
    status: 'invalid',
    pruned: false,
    moves: null,
    repositions: null,
    lowerBound: 0,
    path: [],
    statesExpanded: 0,
    statesStored: 0,
    elapsedMs: 0,
    scanComplete: false,
    scanStates: 0,
    optimalStates: null,
    optimalExitOrders: null,
    exitOrdersExact: false,
    maxExitOrders: 1,
    orderFreedom: null,
    ghostPassesInPath: null,
    minGhostPasses: null,
    steps: [],
    decisionSteps: 0,
    forcedShare: null,
  };
  let cl: CompiledLevel;
  try {
    cl = compileLevel(level);
  } catch (e) {
    return { ...base, error: e instanceof Error ? e.message : String(e), elapsedMs: opts.now() - t0 };
  }
  const N = cl.blockCount;
  base.pruned = !cl.hasLocking;
  base.maxExitOrders = maxExitOrdersOf(cl);
  base.lowerBound = N;
  if (N === 0) {
    return { ...base, status: 'solved', moves: 0, repositions: 0, scanComplete: true, optimalStates: 1, optimalExitOrders: 1, exitOrdersExact: true, orderFreedom: 0, ghostPassesInPath: 0, minGhostPasses: 0, forcedShare: 0, elapsedMs: opts.now() - t0 };
  }
  const deadline = t0 + opts.timeLimitMs;
  const start = initialState(cl);
  // Kilitleyen öğe (sayaçlı ghost) varsa 'çıkışlar her zaman güvenlidir' teoremi geçerli değil: budama kapalı.
  const s1 = astar(cl, start, { maxStates: opts.maxStates, deadline, now: opts.now, exitFirst: !cl.hasLocking, drain: false, maxF: 255 });
  base.statesExpanded = s1.expanded;
  base.statesStored = s1.table.size;
  if (s1.outcome === 'unsolvable') return { ...base, status: 'unsolvable', elapsedMs: opts.now() - t0 };
  if (s1.outcome === 'unverified') return { ...base, status: 'unverified', lowerBound: Math.max(N, s1.lowerBound), elapsedMs: opts.now() - t0 };
  const M = s1.M;
  const codes = chainOf(s1.table, s1.goal);
  const path = toSteps(cl, codes);
  const verifyError = verifyOnCore(level, path);
  if (verifyError) return { ...base, status: 'invalid', error: `Çözücü yolu core ile uyuşmuyor: ${verifyError}`, elapsedMs: opts.now() - t0 };

  // Yol boyunca adım ölçütleri.
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const cur = cloneState(start);
  const pathStates: FastState[] = [];
  const steps: StepMetrics[] = [];
  let ghostPassesInPath = 0;
  for (const code of codes) {
    pathStates.push(cloneState(cur));
    generateMoves(cl, cur, ws, ml);
    const exitMark = new Uint8Array(N);
    let exitsAvailable = 0;
    let via = false;
    const b = moveBlock(code);
    const to = moveTo(code);
    for (let i = 0; i < ml.count; i++) {
      if (ml.to[i] === EXITED && exitMark[ml.block[i]!] === 0) {
        exitMark[ml.block[i]!] = 1;
        exitsAvailable++;
      }
      if (ml.block[i] === b && ml.to[i] === to && ml.viaGhost[i] === 1) via = true;
    }
    if (via) ghostPassesInPath++;
    steps.push({
      kind: to === EXITED ? 'exit' : 'move',
      blockId: cl.blockIds[b]!,
      exitsAvailable,
      movesAvailable: ml.count,
      optimalMoves: null,
      decision: exitsAvailable === 0,
      forced: null,
      viaGhost: via,
    });
    applyMoveInPlace(cl, cur, b, to);
  }
  const result: OptimalResult = {
    ...base,
    status: 'solved',
    moves: M,
    repositions: M - N,
    lowerBound: M,
    path,
    ghostPassesInPath,
    steps,
    decisionSteps: steps.filter((s) => s.decision).length,
  };

  if (opts.scan) {
    const s2 = astar(cl, start, { maxStates: opts.scanMaxStates, deadline, now: opts.now, exitFirst: false, drain: true, maxF: M });
    result.scanStates = s2.expanded;
    if (s2.outcome === 'solved' && s2.M === M) {
      const scan = scanOptimalDag(cl, s2);
      result.scanComplete = true;
      result.optimalStates = scan.optimalStates;
      result.optimalExitOrders = scan.exitOrders;
      result.exitOrdersExact = M === N && cl.classes.length === N;
      result.orderFreedom = orderFreedom(scan.exitOrders, result.maxExitOrders);
      result.minGhostPasses = scan.ghostMin[0]! === 255 ? null : scan.ghostMin[0]!;
      let forcedCount = 0;
      steps.forEach((st, i) => {
        const idx = scan.find(pathStates[i]!);
        const c = idx >= 0 ? scan.optCount[idx]! : 0;
        st.optimalMoves = c;
        st.forced = c === 1;
        if (c === 1) forcedCount++;
      });
      result.forcedShare = M > 0 ? forcedCount / M : 0;
    }
  }
  result.elapsedMs = opts.now() - t0;
  return result;
}
