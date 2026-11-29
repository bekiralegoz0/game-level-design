// Kilit taraması (RULES §5, §13): kilitleyen öğeli (sayaçlı ghost) level'da ulaşılabilir durum uzayını ileri BFS ile
// kurar, kazanılmış durumlardan geriye "canlı" yayar; kilit payı = canlı durumlardan yapılan çıkış hamlelerinin ölü
// (kazanılamaz) duruma götürenlerinin payı. Kilitleyen öğe yoksa tanım gereği 0 ('none').
import { hasLockingElements } from '../core/ghost';

import { compileLevel, createMoveList, createWorkspace, EXITED, generateMoves, StateTable, type CompiledLevel } from '../engine';
import { mulberry32 } from '../sim/rng';
import { applyMoveCopy, applyMoveInPlace, canonicalKey, cloneState, copyState, encodeMove, initialState, moveBlock, moveTo, restoreState, toCoreState, type FastState } from '../engine/state';
import { blockCells, createGame } from '../core/board';
import { exitCells } from '../core/exits';
import { isGhostSolid } from '../core/ghost';
import { blockMoves } from '../core/moves';
import type { BlockDef, Cell, ExitDef, GameState, LevelDef } from '../core/types';

export interface LockOptions {
  /** Tam tarama bütçesi; aşılırsa en kısa yol boyunca kestirime geçilir. */
  maxStates?: number;
  /** Kestirimde çıkış başına çözülebilirlik kontrolü bütçesi. */
  estimateMaxStates?: number;
  timeLimitMs?: number;
  now?: () => number;
}

export interface LockExample {
  /** Kilide götüren çıkış sırası (blok kimlikleri); son eleman kilitleyen çıkış. */
  exits: string[];
}

export interface LockReport {
  /** complete: tam tarama yapıldı (exactShare dolu); estimated: yalnız dikkatsiz oyunlar; partial: ölçülemedi; none: kilitleyen öğe yok. */
  status: 'complete' | 'estimated' | 'partial' | 'none';
  states: number;
  deadStates: number;
  /** Tam taramada: canlı durumlardan çıkan çıkış hamleleri ve ölü duruma götürenleri. Kestirimde: oynatılan oyun ve çözümsüz bitenler. */
  exitEdges: number;
  deadExitEdges: number;
  /** Kilit payı (tek tanım): tohumlu dikkatsiz oyunların (rastgele çıkış, çıkış yoksa rastgele yer değiştirme) çözümsüz biten payı; partial → null; none → 0. */
  lockShare: number | null;
  /** Yalnız tam taramada: canlı durumlardan yapılan çıkış hamlelerinin ölüye götüren payı (kenar payı). */
  exactShare: number | null;
  examples: LockExample[];
  /** İlk birkaç ölü durumun kanonik anahtarı (hata ayıklama ve rapor). */
  deadSamples: string[];
  elapsedMs: number;
}

const DEFAULTS = { maxStates: 200_000, estimateMaxStates: 50_000, timeLimitMs: 10_000 };
/** Kestirimde oynatılan dikkatsiz oyun sayısı ve tohumu (determinist). */
const PLAYOUTS = 32;
const PLAYOUT_SEED = 7;
/** Çıkış yokken ardışık rastgele yer değiştirme üst sınırı. */
const PLAYOUT_REPOS = 3;
const MAX_EXAMPLES = 3;

export function scanLocks(level: LevelDef, options: LockOptions = {}): LockReport {
  const opts = { ...DEFAULTS, now: Date.now, ...options };
  const t0 = opts.now();
  const empty = (status: LockReport['status'], lockShare: number | null): LockReport => ({ status, states: 0, deadStates: 0, exitEdges: 0, deadExitEdges: 0, lockShare, exactShare: lockShare, examples: [], deadSamples: [], elapsedMs: opts.now() - t0 });
  if (!hasLockingElements(level)) return empty('none', 0);
  const cl = compileLevel(level);
  const N = cl.blockCount;
  const table = new StateTable(Math.min(opts.maxStates * 2, 1 << 21));
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const cur = cloneState(initialState(cl));
  const succ = cloneState(cur);
  const root = table.insert(cur.hi, cur.lo, -1, 0, 0);
  const deadline = t0 + opts.timeLimitMs;
  // İleri BFS: durumlar ekleme sırasında genişletilir, ardıl listeleri CSR biçiminde (succStart[idx]..succStart[idx+1]).
  const succList: number[] = [];
  const succExit: number[] = [];
  const succStart: number[] = [0];
  const won: number[] = [];
  let head = 0;
  let partial = false;
  while (head < table.size) {
    if (table.size > opts.maxStates || ((head & 1023) === 0 && opts.now() > deadline)) {
      partial = true;
      break;
    }
    const idx = head++;
    restoreState(cl, table, idx, cur);
    if (cur.exitedCount === N) {
      won.push(idx);
      succStart.push(succList.length);
      continue;
    }
    generateMoves(cl, cur, ws, ml);
    for (let i = 0; i < ml.count; i++) {
      copyState(cur, succ);
      const block = ml.block[i]!;
      const to = ml.to[i]!;
      applyMoveInPlace(cl, succ, block, to);
      let j = table.find(succ.hi, succ.lo);
      if (j < 0) j = table.insert(succ.hi, succ.lo, idx, encodeMove(block, to), table.g[idx]! + 1);
      succList.push(j);
      succExit.push(to === EXITED ? 1 : 0);
    }
    succStart.push(succList.length);
  }
  if (partial) return estimateByPlayouts(cl, opts, t0, table.size);
  const states = table.size;
  // Geriye canlılık: ters komşuluk (CSR).
  const indeg = new Int32Array(states + 1);
  for (let s = 0; s < states; s++) {
    for (let e = succStart[s]!; e < succStart[s + 1]!; e++) {
      const t = succList[e]! + 1;
      indeg[t] = indeg[t]! + 1;
    }
  }
  for (let s = 0; s < states; s++) indeg[s + 1]! += indeg[s]!;
  const revList = new Int32Array(succList.length);
  const fill = indeg.slice(0, states);
  for (let s = 0; s < states; s++) {
    for (let e = succStart[s]!; e < succStart[s + 1]!; e++) {
      const t = succList[e]!;
      revList[fill[t]!] = s;
      fill[t] = fill[t]! + 1;
    }
  }
  const alive = new Uint8Array(states);
  const stack: number[] = [];
  for (const w of won) {
    alive[w] = 1;
    stack.push(w);
  }
  while (stack.length > 0) {
    const s = stack.pop()!;
    for (let e = indeg[s]!; e < indeg[s + 1]!; e++) {
      const p = revList[e]!;
      if (alive[p] === 0) {
        alive[p] = 1;
        stack.push(p);
      }
    }
  }
  let deadStates = 0;
  const deadSamples: string[] = [];
  for (let s = 0; s < states; s++) {
    if (alive[s] !== 0) continue;
    deadStates++;
    if (deadSamples.length < 5) {
      restoreState(cl, table, s, cur);
      deadSamples.push(`${canonicalKey(cl, cur)} (çıkmış ${cur.exitedCount})`);
    }
  }
  let exitEdges = 0;
  let deadExitEdges = 0;
  const candidates: { from: number; to: number }[] = [];
  for (let s = 0; s < states; s++) {
    if (alive[s] === 0) continue;
    for (let e = succStart[s]!; e < succStart[s + 1]!; e++) {
      if (succExit[e] !== 1) continue;
      exitEdges++;
      if (alive[succList[e]!] === 0) {
        deadExitEdges++;
        candidates.push({ from: s, to: succList[e]! });
      }
    }
  }
  candidates.sort((a, b) => table.g[a.from]! - table.g[b.from]!);
  const examples: LockExample[] = [];
  const seen = new Set<string>();
  const toState = cloneState(cur);
  for (const c of candidates) {
    const exits = exitPath(cl.blockIds, table, c.from);
    restoreState(cl, table, c.from, cur);
    restoreState(cl, table, c.to, toState);
    const block = exitingBlock(cur, toState, N);
    if (block < 0) continue;
    exits.push(cl.blockIds[block]!);
    const key = exits.join('>');
    if (seen.has(key)) continue;
    seen.add(key);
    examples.push({ exits });
    if (examples.length >= MAX_EXAMPLES) break;
  }
  const exactShare = exitEdges === 0 ? 0 : deadExitEdges / exitEdges;
  // Kilit payının kendisi tam taramada da dikkatsiz oyun payıdır (tek tanım, aynı bant); kenar payı ek bilgi.
  const play = playouts(cl, opts, t0);
  return { status: 'complete', states, deadStates, exitEdges, deadExitEdges, lockShare: play.played === 0 ? exactShare : play.dead / play.played, exactShare, examples: examples.length > 0 ? examples : play.examples, deadSamples, elapsedMs: opts.now() - t0 };
}

/** İki durum arasında çıkan blok: from'da tahtada, to'da çıkmış olan. */
function exitingBlock(from: FastState, to: FastState, blockCount: number): number {
  for (let b = 0; b < blockCount; b++) if (from.pos[b] !== EXITED && to.pos[b] === EXITED) return b;
  return -1;
}

/** Kökten bu duruma gelen yoldaki çıkışların blok kimlikleri. */
function exitPath(blockIds: string[], table: StateTable, idx: number): string[] {
  const out: string[] = [];
  let cur = idx;
  while (table.parent[cur]! >= 0) {
    const code = table.move[cur]!;
    if (moveTo(code) === EXITED) out.push(blockIds[moveBlock(code)]!);
    cur = table.parent[cur]!;
  }
  return out.reverse();
}

type Verdict = 'yes' | 'no' | 'unknown';

/** Bu durumdan kazanmak mümkün mü: kalan blok sayısına göre en iyi-önce arama (budama yok), bütçeli. */
function reachableWin(cl: CompiledLevel, start: FastState, maxStates: number): Verdict {
  const N = cl.blockCount;
  if (start.exitedCount === N) return 'yes';
  const table = new StateTable(Math.min(maxStates * 2, 1 << 20));
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const cur = cloneState(start);
  const succ = cloneState(start);
  const buckets: number[][] = Array.from({ length: N + 1 }, () => []);
  const root = table.insert(start.hi, start.lo, -1, 0, 0);
  buckets[N - start.exitedCount]!.push(root);
  let expanded = 0;
  for (;;) {
    let idx = -1;
    for (let r = 0; r <= N && idx < 0; r++) if (buckets[r]!.length > 0) idx = buckets[r]!.pop()!;
    if (idx < 0) return 'no';
    if (++expanded > maxStates) return 'unknown';
    restoreState(cl, table, idx, cur);
    generateMoves(cl, cur, ws, ml);
    for (let i = 0; i < ml.count; i++) {
      copyState(cur, succ);
      applyMoveInPlace(cl, succ, ml.block[i]!, ml.to[i]!);
      if (succ.exitedCount === N) return 'yes';
      if (table.find(succ.hi, succ.lo) >= 0) continue;
      const j = table.insert(succ.hi, succ.lo, idx, encodeMove(ml.block[i]!, ml.to[i]!), 0);
      buckets[N - succ.exitedCount]!.push(j);
    }
  }
}

/** Dikkatsiz oyuncu oyunları: her adımda rastgele bir çıkış; çıkış yoksa en çok PLAYOUT_REPOS rastgele yer değiştirme denenir.
 *  Oyun bitince durumun kazanılabilirliğine bakılır (ucuz ölü testi, sonra bütçeli arama). */
function playouts(cl: CompiledLevel, opts: Required<Pick<LockOptions, 'estimateMaxStates' | 'timeLimitMs'>> & { now: () => number }, t0: number): { played: number; dead: number; unknown: number; examples: LockExample[]; deadSamples: string[] } {
  const N = cl.blockCount;
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const rng = mulberry32(PLAYOUT_SEED);
  let played = 0;
  let dead = 0;
  let unknown = 0;
  const examples: LockExample[] = [];
  const deadSamples: string[] = [];
  for (let run = 0; run < PLAYOUTS; run++) {
    if (opts.now() - t0 > opts.timeLimitMs) break;
    let state = initialState(cl);
    const exitsSoFar: string[] = [];
    let repos = 0;
    for (;;) {
      if (state.exitedCount === N) break;
      generateMoves(cl, state, ws, ml);
      const exits: number[] = [];
      const moves: { block: number; to: number }[] = [];
      for (let i = 0; i < ml.count; i++) {
        if (ml.to[i] === EXITED) exits.push(ml.block[i]!);
        else moves.push({ block: ml.block[i]!, to: ml.to[i]! });
      }
      if (exits.length > 0) {
        const b = exits[Math.floor(rng() * exits.length)]!;
        exitsSoFar.push(cl.blockIds[b]!);
        state = applyMoveCopy(cl, state, b, EXITED);
        repos = 0;
        continue;
      }
      if (moves.length === 0 || repos >= PLAYOUT_REPOS) break;
      const m = moves[Math.floor(rng() * moves.length)]!;
      state = applyMoveCopy(cl, state, m.block, m.to);
      repos++;
    }
    const v = state.exitedCount === N ? 'yes' : quickDead(cl, state) ? 'no' : reachableWin(cl, state, opts.estimateMaxStates);
    if (v === 'unknown') {
      unknown++;
      continue;
    }
    played++;
    if (v === 'no') {
      dead++;
      const keyStr = exitsSoFar.join('>');
      if (examples.length < MAX_EXAMPLES && !examples.some((e) => e.exits.join('>') === keyStr)) examples.push({ exits: exitsSoFar.slice() });
      if (deadSamples.length < 5) deadSamples.push(`${canonicalKey(cl, state)} (çıkmış ${state.exitedCount})`);
    }
  }
  return { played, dead, unknown, examples, deadSamples };
}

/** Tam tarama bütçeye sığmadı: kilit payı yalnız dikkatsiz oyunlardan (status 'estimated'); hiç oyun değerlendirilemezse 'partial'. */
function estimateByPlayouts(cl: CompiledLevel, opts: Required<Pick<LockOptions, 'estimateMaxStates' | 'timeLimitMs'>> & { now: () => number }, t0: number, scanned: number): LockReport {
  const play = playouts(cl, opts, t0);
  if (play.played === 0) return { status: 'partial', states: scanned, deadStates: 0, exitEdges: 0, deadExitEdges: 0, lockShare: null, exactShare: null, examples: [], deadSamples: [], elapsedMs: opts.now() - t0 };
  return { status: 'estimated', states: scanned, deadStates: play.dead, exitEdges: play.played, deadExitEdges: play.dead, lockShare: play.dead / play.played, exactShare: null, examples: play.examples, deadSamples: play.deadSamples, elapsedMs: opts.now() - t0 };
}

/** Tek bloklu indirgenmiş tahtada bloğun hamleleri (diğer bloklar yok, verilen hücreler duvar); kurulamazsa null. */
export function soloMoves(level: LevelDef, b: { id: string; color: BlockDef['color']; cells: Cell[]; ghost?: boolean; ghostCounter?: number }, extraWalls: Cell[], exitedCount: number, openFlips = false): { exits: number; positions: number } | null {
  try {
    const wallSet = new Set(extraWalls.map((c) => `${c.x},${c.y}`));
    // Duvar sayılan hücrelere bağlı çıkış hücreleri kırpılır; kalan bitişik parçalar ayrı çıkış olur (uzun çıkışın boş kalan ucu kullanılabilir).
    // openFlips: Flip Door'lar normal çıkış sayılır (iyimser test: başka bir çıkış pariteyi döndürebilir).
    const exits: ExitDef[] = [];
    for (const e of level.exits) {
      const cells = exitCells(e);
      let seg: Cell[] = [];
      const flush = (): void => {
        if (seg.length > 0) {
          const { flip: _flip, ...rest } = e;
          exits.push({ ...(openFlips ? rest : e), id: `${e.id}_${exits.length}`, x: seg[0]!.x, y: seg[0]!.y, length: seg.length });
        }
        seg = [];
      };
      for (const c of cells) {
        if (wallSet.has(`${c.x},${c.y}`)) flush();
        else seg.push(c);
      }
      flush();
    }
    const reduced: LevelDef = { ...level, walls: [...level.walls, ...extraWalls], exits, blocks: [{ id: b.id, color: b.color, cells: b.cells, ...(b.ghost ? { ghost: true } : {}), ...(b.ghostCounter !== undefined ? { ghostCounter: b.ghostCounter } : {}) }], shutters: [] };
    const game: GameState = { ...createGame(reduced), exitedCount };
    const m = blockMoves(game, b.id);
    return { exits: m.exits.length, positions: m.positions.length };
  } catch {
    return null;
  }
}

/** Ucuz ölü-durum testi (köprü kilidi ve parite kilidi): sıkışmış (kıpırdayamayan) ve b'den önce çıkamayan katı hayaletler
 *  duvar sayılır; bir blok diğer bloklar yokken bile kendi çıkışına ulaşamıyorsa durum ölüdür. Flip Door: kalan blok ikiden
 *  azsa gerçek parite kesindir, değilse kapı açık sayılır (başka bir çıkış pariteyi döndürür). İyimser test: 'false' canlı demek değildir. */
export function quickDead(cl: CompiledLevel, s: FastState): boolean {
  const core = toCoreState(cl, s);
  const level = core.level;
  const N = cl.blockCount;
  const remaining = core.blocks.filter((b) => !b.exited);
  const optimistic = Math.max(s.exitedCount, N - 2);
  const openFlips = remaining.length >= 2;
  const def = (b: (typeof remaining)[number]) => ({ id: b.id, color: b.color, cells: blockCells(b), ghost: b.ghost, ghostCounter: b.ghostCounter });
  const obstacles: Cell[] = [];
  for (const g of remaining) {
    if (!isGhostSolid(core, g)) continue;
    const m = soloMoves(level, def(g), [], optimistic, openFlips);
    if (m && m.exits === 0 && m.positions === 0) obstacles.push(...blockCells(g));
  }
  // Son blok ve tek çıkışı kapalı Flip Door: tek başına bile çıkamıyorsa ölü (parite bir daha dönmez).
  if (remaining.length === 1 && level.exits.some((e) => e.flip)) {
    const m = soloMoves(level, def(remaining[0]!), obstacles, s.exitedCount, false);
    if (m && m.exits === 0) return true;
  }
  if (obstacles.length === 0) return false;
  const obstacleSet = new Set(obstacles.map((c) => `${c.x},${c.y}`));
  for (const b of remaining) {
    if (blockCells(b).some((c) => obstacleSet.has(`${c.x},${c.y}`))) continue;
    const m = soloMoves(level, def(b), obstacles, optimistic, openFlips);
    if (m && m.exits === 0) return true;
  }
  return false;
}
