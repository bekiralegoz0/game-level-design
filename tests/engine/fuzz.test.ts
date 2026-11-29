import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import { applyExit, applyMove, blockMoves } from '../../src/core/moves';
import { isBlockHidden } from '../../src/core/shutter';
import { EXITED, canonicalKey, compileLevel, createMoveList, createWorkspace, fromCoreState, generateMoves, hashPositions } from '../../src/engine';
import { mulberry32, randInt } from '../../src/sim/rng';
import { someRandomBoard } from '../helpers';
import { coreMoveSet, fastMoveSet } from './helpers';

describe('diferansiyel fuzz: hızlı motor = core', () => {
  it('300 rastgele tahta, 15 adımlık rastgele yürüyüş', () => {
    const rng = mulberry32(2024);
    const hashOfKey = new Map<string, string>();
    let boardsWithGhost = 0;
    let boardsWithCounter = 0;
    let boardsWithShutter = 0;
    let boardsWithFlip = 0;
    let exitsSeen = 0;
    for (let n = 0; n < 300; n++) {
      const level = someRandomBoard(rng, { ghostCounters: true });
      if (level.blocks.some((b) => b.ghost)) boardsWithGhost++;
      if (level.blocks.some((b) => b.ghostCounter !== undefined)) boardsWithCounter++;
      if ((level.shutters ?? []).length > 0) boardsWithShutter++;
      if (level.exits.some((e) => e.flip)) boardsWithFlip++;
      const cl = compileLevel(level);
      const ws = createWorkspace(cl);
      const out = createMoveList();
      let state = createGame(level);
      for (let step = 0; step < 15; step++) {
        const fast = fromCoreState(cl, state);
        const moves = generateMoves(cl, fast, ws, out);
        const label = `tahta ${n} adım ${step}`;
        expect(fastMoveSet(cl, moves), label).toEqual(coreMoveSet(state));
        expect(fast.exitedCount, label).toBe(state.exitedCount);
        expect(fast.exitedCount === cl.blockCount, label).toBe(state.status === 'won');
        // Gizli bloklar: core isBlockHidden ile aynı.
        for (let b = 0; b < cl.blockCount; b++) {
          const blk = state.blocks[b]!;
          if (blk.exited) continue;
          const anyMove = [...Array(moves.count).keys()].some((i) => moves.block[i] === b);
          if (isBlockHidden(state, blk)) expect(anyMove, `${label} gizli blok ${blk.id}`).toBe(false);
        }
        // Karma ⇔ kanonik anahtar (aynı yürüyüş içinde ve tahtalar arasında aynı anahtar aynı karma).
        const key = `${n}:${canonicalKey(cl, fast)}`;
        const h = `${fast.hi},${fast.lo}`;
        const prev = hashOfKey.get(key);
        if (prev !== undefined) expect(prev, label).toBe(h);
        else hashOfKey.set(key, h);
        expect(hashPositions(cl, fast.pos), label).toEqual({ hi: fast.hi, lo: fast.lo });

        const options = state.blocks
          .filter((b) => !b.exited)
          .flatMap((b) => {
            const m = blockMoves(state, b.id);
            return [...m.exits.map(() => ({ id: b.id, exit: true, x: 0, y: 0 })), ...m.positions.map((p) => ({ id: b.id, exit: false, x: p.x, y: p.y }))];
          });
        if (options.length === 0) break;
        const o = options[randInt(rng, options.length)]!;
        if (o.exit) exitsSeen++;
        state = o.exit ? applyExit(state, o.id) : applyMove(state, o.id, o.x, o.y);
      }
    }
    expect(boardsWithGhost).toBeGreaterThan(30);
    expect(boardsWithCounter).toBeGreaterThan(15);
    expect(boardsWithShutter).toBeGreaterThan(20);
    expect(boardsWithFlip).toBeGreaterThan(15);
    expect(exitsSeen).toBeGreaterThan(100);
  });

  it('aynı sınıftaki bloklar yer değiştirince karma aynı, anahtar aynı', () => {
    const rng = mulberry32(99);
    let checked = 0;
    for (let n = 0; n < 200 && checked < 20; n++) {
      const level = someRandomBoard(rng, { shutters: false });
      const cl = compileLevel(level);
      const pair = [...Array(cl.blockCount).keys()].flatMap((a) => [...Array(cl.blockCount).keys()].filter((b) => b > a && cl.classOf[a] === cl.classOf[b]).map((b) => [a, b] as const));
      if (pair.length === 0) continue;
      const [a, b] = pair[0]!;
      const pos = cl.startPos.slice();
      const swapped = pos.slice();
      swapped[a] = pos[b]!;
      swapped[b] = pos[a]!;
      expect(hashPositions(cl, swapped)).toEqual(hashPositions(cl, pos));
      expect(canonicalKey(cl, { pos: swapped, exitedCount: 0, hi: 0, lo: 0 })).toBe(canonicalKey(cl, { pos, exitedCount: 0, hi: 0, lo: 0 }));
      // Farklı sınıftan bir blokla takas farklı karma verir.
      const other = [...Array(cl.blockCount).keys()].find((c) => cl.classOf[c] !== cl.classOf[a]);
      if (other !== undefined) {
        const mixed = pos.slice();
        mixed[a] = pos[other]!;
        mixed[other] = pos[a]!;
        expect(hashPositions(cl, mixed)).not.toEqual(hashPositions(cl, pos));
      }
      checked++;
    }
    expect(checked).toBeGreaterThan(5);
    void EXITED;
  });
});
