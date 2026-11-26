// Çözücü: kural motorunun ayrık hamle API'sini kullanır. Açgözlü en-iyi-önce arama:
// en çok bloğu çıkarmış durumlar önce genişletilir, eşitlikte az hamleli olan.
import { createGame } from '../core/board';
import { applyExit, applyMove, blockMoves, exitableBlocks } from '../core/moves';
import type { GameState, LevelDef } from '../core/types';

export type SolveStatus = 'solved' | 'unsolvable' | 'unverified' | 'invalid';

export interface Step {
  blockId: string;
  kind: 'move' | 'exit';
  x?: number;
  y?: number;
}

export interface SolveOptions {
  maxStates?: number;
  timeLimitMs?: number;
  now?: () => number;
}

export interface SolveResult {
  status: SolveStatus;
  /** Bulunan çözüm. En kısa olmayabilir. */
  path: Step[];
  statesExplored: number;
  /** Açılışta çıkabilen blok sayısı. */
  openingExitable: number;
  /** Çözüm boyunca her hamleden önce çıkabilen blok sayısı. */
  optionCurve: number[];
  /** Ghost katı sayıldığında çözülemiyorsa true; ghost yoksa false; doğrulanamadıysa null. */
  ghostRequired: boolean | null;
  error?: string;
}

const DEFAULTS = { maxStates: 200_000, timeLimitMs: 10_000 };

/** Aynı şekil, renk ve ghost sayacındaki bloklar eşdeğerdir: anahtar kimlikten bağımsızdır. */
export function stateKey(state: GameState): string {
  return state.blocks
    .map((b) => {
      const shape = b.shape.map((c) => `${c.x}.${c.y}`).join('');
      return `${shape}${b.color[0]}${b.ghost ? `g${b.ghostCounter ?? ''}` : ''}:${b.exited ? 'x' : `${b.x},${b.y}`}`;
    })
    .sort()
    .join('|');
}

interface Node {
  state: GameState;
  depth: number;
}

interface SearchOutcome {
  status: SolveStatus;
  path: Step[];
  statesExplored: number;
}

function search(initial: GameState, opts: Required<Pick<SolveOptions, 'maxStates' | 'timeLimitMs'>> & { now: () => number }): SearchOutcome {
  const startedAt = opts.now();
  const parents = new Map<string, { parent: string | null; step: Step | null }>();
  const buckets: Node[][] = [];
  const push = (node: Node): void => {
    const n = node.state.exitedCount;
    (buckets[n] ??= []).push(node);
  };
  const pop = (): Node | undefined => {
    for (let i = buckets.length - 1; i >= 0; i--) {
      const b = buckets[i];
      if (b && b.length > 0) return b.shift();
    }
    return undefined;
  };

  const initKey = stateKey(initial);
  parents.set(initKey, { parent: null, step: null });
  push({ state: initial, depth: 0 });
  let explored = 0;

  const reconstruct = (key: string): Step[] => {
    const path: Step[] = [];
    let cur: string | null = key;
    while (cur !== null) {
      const entry: { parent: string | null; step: Step | null } = parents.get(cur)!;
      if (entry.step) path.push(entry.step);
      cur = entry.parent;
    }
    return path.reverse();
  };

  for (;;) {
    const node = pop();
    if (!node) return { status: 'unsolvable', path: [], statesExplored: explored };
    explored++;
    if (explored > opts.maxStates || opts.now() - startedAt > opts.timeLimitMs) {
      return { status: 'unverified', path: [], statesExplored: explored };
    }
    const key = stateKey(node.state);
    const successors: { state: GameState; step: Step }[] = [];
    const moves = node.state.blocks.filter((b) => !b.exited).map((b) => ({ id: b.id, ...blockMoves(node.state, b.id) }));
    for (const m of moves) {
      if (m.exits.length > 0) successors.push({ state: applyExit(node.state, m.id), step: { blockId: m.id, kind: 'exit' } });
    }
    for (const m of moves) {
      for (const p of m.positions) {
        successors.push({ state: applyMove(node.state, m.id, p.x, p.y), step: { blockId: m.id, kind: 'move', x: p.x, y: p.y } });
      }
    }
    for (const s of successors) {
      const k = stateKey(s.state);
      if (parents.has(k)) continue;
      parents.set(k, { parent: key, step: s.step });
      if (s.state.status === 'won') {
        return { status: 'solved', path: reconstruct(k), statesExplored: explored };
      }
      push({ state: s.state, depth: node.depth + 1 });
    }
  }
}

function replayCurve(initial: GameState, path: Step[]): number[] {
  const curve: number[] = [];
  let state = initial;
  for (const step of path) {
    curve.push(exitableBlocks(state).length);
    state = step.kind === 'exit' ? applyExit(state, step.blockId) : applyMove(state, step.blockId, step.x!, step.y!);
  }
  return curve;
}

export function solveLevel(level: LevelDef, options: SolveOptions = {}): SolveResult {
  const opts = { ...DEFAULTS, now: Date.now, ...options };
  let initial: GameState;
  try {
    initial = createGame(level);
  } catch (e) {
    return {
      status: 'invalid',
      path: [],
      statesExplored: 0,
      openingExitable: 0,
      optionCurve: [],
      ghostRequired: null,
      error: e instanceof Error ? e.message : String(e),
    };
  }
  const outcome = search(initial, opts);
  const result: SolveResult = {
    status: outcome.status,
    path: outcome.path,
    statesExplored: outcome.statesExplored,
    openingExitable: exitableBlocks(initial).length,
    optionCurve: outcome.status === 'solved' ? replayCurve(initial, outcome.path) : [],
    ghostRequired: null,
  };
  const hasGhost = level.blocks.some((b) => b.ghost);
  if (!hasGhost) result.ghostRequired = false;
  else if (outcome.status === 'solved') {
    const solidLevel: LevelDef = { ...level, blocks: level.blocks.map(({ ghostCounter: _c, ...b }) => ({ ...b, ghost: false })) };
    const solid = search(createGame(solidLevel), opts);
    result.ghostRequired = solid.status === 'unsolvable' ? true : solid.status === 'solved' ? false : null;
  }
  return result;
}
