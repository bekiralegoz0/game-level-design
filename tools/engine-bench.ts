// npm run bench:engine [dosya] [--budget N] [--time ms] [--core]
// levels.json'daki her level için hızlı motorla düz BFS yapar ve saniyede işlenen durum sayısını yazar.
// --core ile aynı ölçümü core'un ayrık hamle API'siyle de yapar (daha küçük bütçeyle).
// Her level'da başlangıç hamle kümelerinin core ile birebir olduğunu da doğrular; fark varsa 1 ile çıkar.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import { createGame } from '../src/core/board';
import { applyExit, applyMove, blockMoves } from '../src/core/moves';
import type { GameState, LevelDef } from '../src/core/types';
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
  encodeMove,
  fromCoreState,
  generateMoves,
  initialState,
  restoreState,
  type CompiledLevel,
  type MoveList,
} from '../src/engine';
import { validateLevel } from '../src/levels/schema';

const args = process.argv.slice(2);
let input = 'levels/levels.json';
let budget = 200_000;
let timeMs = 5_000;
let withCore = false;
for (let i = 0; i < args.length; i++) {
  const a = args[i]!;
  if (a === '--budget') budget = Number(args[++i]);
  else if (a === '--time') timeMs = Number(args[++i]);
  else if (a === '--core') withCore = true;
  else input = a;
}

function coreMoveSet(state: GameState): string[] {
  const out: string[] = [];
  for (const b of state.blocks) {
    if (b.exited) continue;
    const m = blockMoves(state, b.id);
    for (const p of m.positions) out.push(`${b.id}>${p.x},${p.y}`);
    for (const e of m.exits) out.push(`${b.id}x${e.exit.id}@${e.from.x},${e.from.y}`);
  }
  return out.sort();
}

function fastMoveSet(cl: CompiledLevel, moves: MoveList): string[] {
  const out: string[] = [];
  const xy = (p: number): string => `${p % cl.width},${(p - (p % cl.width)) / cl.width}`;
  for (let i = 0; i < moves.count; i++) {
    const id = cl.blockIds[moves.block[i]!]!;
    if (moves.to[i] === EXITED) out.push(`${id}x${cl.exits[moves.exit[i]!]!.id}@${xy(moves.from[i]!)}`);
    else out.push(`${id}>${xy(moves.to[i]!)}`);
  }
  return out.sort();
}

function benchFast(level: LevelDef): { expanded: number; generated: number; stored: number; ms: number; won: boolean } {
  const cl = compileLevel(level);
  const ws = createWorkspace(cl);
  const ml = createMoveList();
  const table = new StateTable(Math.min(budget * 2, 1 << 22));
  const queue = new IntQueue(1 << 12);
  const init = initialState(cl);
  queue.push(table.insert(init.hi, init.lo, -1, 0, 0));
  const cur = cloneState(init);
  const succ = cloneState(init);
  let expanded = 0;
  let generated = 0;
  let won = false;
  const t0 = performance.now();
  for (;;) {
    const idx = queue.shift();
    if (idx < 0 || expanded >= budget || performance.now() - t0 > timeMs) break;
    restoreState(cl, table, idx, cur);
    expanded++;
    generateMoves(cl, cur, ws, ml);
    generated += ml.count;
    for (let i = 0; i < ml.count; i++) {
      copyState(cur, succ);
      applyMoveInPlace(cl, succ, ml.block[i]!, ml.to[i]!);
      if (table.find(succ.hi, succ.lo) >= 0) continue;
      const j = table.insert(succ.hi, succ.lo, idx, encodeMove(ml.block[i]!, ml.to[i]!), Math.min(255, table.g[idx]! + 1));
      if (succ.exitedCount === cl.blockCount) won = true;
      queue.push(j);
    }
  }
  return { expanded, generated, stored: table.size, ms: performance.now() - t0, won };
}

function benchCore(level: LevelDef): { expanded: number; ms: number } {
  const coreBudget = Math.max(1000, Math.floor(budget / 20));
  const seen = new Set<string>();
  const key = (s: GameState): string => s.blocks.map((b) => (b.exited ? 'x' : `${b.x},${b.y}`)).join('|');
  const queue: GameState[] = [createGame(level)];
  seen.add(key(queue[0]!));
  let head = 0;
  let expanded = 0;
  const t0 = performance.now();
  while (head < queue.length && expanded < coreBudget && performance.now() - t0 < timeMs) {
    const state = queue[head++]!;
    expanded++;
    for (const b of state.blocks) {
      if (b.exited) continue;
      const m = blockMoves(state, b.id);
      const succs = [...m.exits.map(() => applyExit(state, b.id)), ...m.positions.map((p) => applyMove(state, b.id, p.x, p.y))];
      for (const s of succs) {
        const k = key(s);
        if (seen.has(k)) continue;
        seen.add(k);
        queue.push(s);
      }
    }
  }
  return { expanded, ms: performance.now() - t0 };
}

const raw = JSON.parse(readFileSync(resolve(input), 'utf8')) as unknown;
const records: unknown[] = Array.isArray(raw) ? raw : ((raw as { levels?: unknown[] }).levels ?? [raw]);
let mismatch = false;
const rows: string[] = [];
rows.push('| Level | Blok | Durum | Üretilen hamle | Süre (ms) | Durum/s | Çözüm görüldü |' + (withCore ? ' Core durum/s |' : ''));
rows.push('|---|---|---|---|---|---|---|' + (withCore ? '---|' : ''));
for (const rec of records) {
  const v = validateLevel(rec);
  if (!v.level) {
    console.log(`Atlandı (geçersiz): ${JSON.stringify((rec as { levelId?: string }).levelId)}`);
    continue;
  }
  const level = v.level;
  const cl = compileLevel(level);
  const initMoves = generateMoves(cl, fromCoreState(cl, createGame(level)), createWorkspace(cl), createMoveList());
  const fast = fastMoveSet(cl, initMoves);
  const core = coreMoveSet(createGame(level));
  if (fast.join('\n') !== core.join('\n')) {
    mismatch = true;
    console.error(`UYUŞMAZLIK ${level.levelId} ${level.variant}: motor ${fast.length} hamle, core ${core.length} hamle`);
  }
  const r = benchFast(level);
  const perSec = Math.round((r.expanded / r.ms) * 1000);
  let coreCol = '';
  if (withCore) {
    const c = benchCore(level);
    coreCol = ` ${Math.round((c.expanded / c.ms) * 1000)} |`;
  }
  rows.push(`| ${level.levelId} ${level.variant} | ${level.blocks.length} | ${r.expanded} | ${r.generated} | ${Math.round(r.ms)} | ${perSec} | ${r.won ? 'evet' : 'hayır'} |${coreCol}`);
  console.log(`${level.levelId} ${level.variant}: ${r.expanded} durum, ${Math.round(r.ms)} ms, ${perSec} durum/s${coreCol ? `, core${coreCol.replace(' |', '')} durum/s` : ''}`);
}
console.log('');
console.log(rows.join('\n'));
if (mismatch) {
  console.error('Motor ile core hamle kümeleri uyuşmuyor.');
  process.exit(1);
}
