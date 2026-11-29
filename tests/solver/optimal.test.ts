import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import { applyExit, applyMove, blockMoves } from '../../src/core/moves';
import type { GameState, LevelDef } from '../../src/core/types';
import { solveOptimal } from '../../src/solver/optimal';
import { solveLevel } from '../../src/solver/solve';
import { mulberry32 } from '../../src/sim/rng';
import { board, exit, shutter, someRandomBoard } from '../helpers';

/** Kaba kuvvet: core API ile kimlik tabanlı katmanlı BFS. En kısa hamle sayısı; çözümsüzse null. */
function bruteForce(level: LevelDef, limit = 150_000): number | null {
  const key = (s: GameState): string => s.blocks.map((b) => (b.exited ? 'x' : `${b.x},${b.y}`)).join('|');
  const start = createGame(level);
  if (start.status === 'won') return 0;
  const seen = new Set([key(start)]);
  let frontier = [start];
  let depth = 0;
  while (frontier.length > 0) {
    depth++;
    const next: GameState[] = [];
    for (const s of frontier) {
      for (const b of s.blocks) {
        if (b.exited) continue;
        const m = blockMoves(s, b.id);
        const succs = [...(m.exits.length > 0 ? [applyExit(s, b.id)] : []), ...m.positions.map((p) => applyMove(s, b.id, p.x, p.y))];
        for (const t of succs) {
          const k = key(t);
          if (seen.has(k)) continue;
          seen.add(k);
          if (seen.size > limit) throw new Error('kaba kuvvet sınırı');
          if (t.status === 'won') return depth;
          next.push(t);
        }
      }
    }
    frontier = next;
  }
  return null;
}

describe('en kısa çözüm çözücüsü', () => {
  it('tek hamlelik level: 1 hamle, 0 yer değiştirme, tarama tam', () => {
    const r = solveOptimal(board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] }));
    expect(r.status).toBe('solved');
    expect(r.moves).toBe(1);
    expect(r.repositions).toBe(0);
    expect(r.path).toEqual([{ blockId: 'A', kind: 'exit' }]);
    expect(r.scanComplete).toBe(true);
    expect(r.optimalExitOrders).toBe(1);
    expect(r.exitOrdersExact).toBe(true);
    expect(r.maxExitOrders).toBe(1);
    expect(r.decisionSteps).toBe(0);
    expect(r.forcedShare).toBe(1);
    expect(r.steps[0]).toMatchObject({ kind: 'exit', blockId: 'A', exitsAvailable: 1, optimalMoves: 1, forced: true, decision: false });
  });

  it('önce yol açan blok çıkar: 2 hamle, tek sıra', () => {
    // A sağ çıkışa B'yi geçmeden ulaşamaz, alt satır duvarla kapalı; B aşağı inip çıkınca yol açılır.
    const level = board(['AB.', '#..'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'bottom', 1, 1)] });
    const r = solveOptimal(level);
    expect(r.moves).toBe(2);
    expect(r.repositions).toBe(0);
    expect(r.optimalExitOrders).toBe(1);
    expect(r.maxExitOrders).toBe(2);
    expect(r.steps[0]).toMatchObject({ blockId: 'B', kind: 'exit', exitsAvailable: 1, optimalMoves: 1, forced: true, decision: false });
    expect(r.steps[0]!.movesAvailable).toBeGreaterThan(1);
    // Alt satır açıksa A dolaşarak da çıkabilir: iki sıra.
    const open = solveOptimal(board(['AB.', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'bottom', 1, 1)] }));
    expect(open.optimalExitOrders).toBe(2);
  });

  it('yer değiştirme gereken tahta: 3 hamle = 2 blok + 1; ilk adım karar adımı; açgözlüden kısa ya da eşit', () => {
    const level = board(['AB', '#.'], { A: 'blue', B: 'red' }, { exits: [exit('er', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 1, 0)] });
    const r = solveOptimal(level);
    expect(r.status).toBe('solved');
    expect(r.moves).toBe(3);
    expect(r.repositions).toBe(1);
    expect(r.path[0]).toEqual({ blockId: 'B', kind: 'move', x: 1, y: 1 });
    expect(r.decisionSteps).toBe(1);
    expect(r.steps[0]).toMatchObject({ decision: true, exitsAvailable: 0, movesAvailable: 1, optimalMoves: 1, forced: true });
    expect(r.steps[1]).toMatchObject({ kind: 'exit', blockId: 'A', exitsAvailable: 1 });
    const greedy = solveLevel(level);
    expect(greedy.status).toBe('solved');
    expect(r.moves!).toBeLessThanOrEqual(greedy.path.length);
  });

  it('iki bağımsız blok: 2 çıkış sırası; Ice Door sırayı zorlayınca 1', () => {
    const free = solveOptimal(board(['A.B'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)] }));
    expect(free.moves).toBe(2);
    expect(free.optimalExitOrders).toBe(2);
    expect(free.exitOrdersExact).toBe(true);
    expect(free.orderFreedom).toBe(1);
    expect(free.steps[0]).toMatchObject({ exitsAvailable: 2, optimalMoves: 2, forced: false, decision: false });
    expect(free.forcedShare).toBe(0.5);
    const ice = solveOptimal(board(['A.B'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0, 1, 1)] }));
    expect(ice.optimalExitOrders).toBe(1);
    expect(ice.orderFreedom).toBe(0);
    expect(ice.path.map((s) => s.blockId)).toEqual(['A', 'B']);
  });

  it('Shutter altındaki blok örtü kalkınca çıkar; Ice Door son çıkışı belirler', () => {
    const sh = solveOptimal(board(['A.B'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)],
      shutters: [shutter('s', 2, 0, 1, 1, 1)],
    }));
    expect(sh.moves).toBe(2);
    expect(sh.optimalExitOrders).toBe(1);
    const ice = solveOptimal(board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 2, 0, 1, 2)],
    }));
    expect(ice.moves).toBe(3);
    expect(ice.path.at(-1)).toEqual({ blockId: 'C', kind: 'exit' });
    expect(ice.optimalExitOrders).toBe(2);
  });

  it('çözümsüz level ve durum sınırı', () => {
    expect(solveOptimal(board(['A.'], { A: 'red' }, { exits: [exit('e', 'blue', 'right', 1, 0)] })).status).toBe('unsolvable');
    const r = solveOptimal(board(['A.B'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)] }), { maxStates: 1 });
    expect(r.status).toBe('unverified');
    expect(r.moves).toBeNull();
    expect(r.lowerBound).toBeGreaterThanOrEqual(2);
  });

  it('ghost geçişi: zorunluysa en az 1, alternatif varsa 0', () => {
    const forced = solveOptimal(board(['AG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('ea', 'red', 'right', 2, 0), exit('eg', 'blue', 'left', 0, 0)] }));
    expect(forced.moves).toBe(2);
    expect(forced.minGhostPasses).toBe(1);
    expect(forced.ghostPassesInPath).toBe(1);
    // Alt satırdan dolaşınca ghost'a değmeden aynı çıkışa ulaşılır: geçiş zorunlu değil.
    const optional = solveOptimal(board(['AG.', '...'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('ea', 'red', 'right', 2, 0), exit('eg', 'blue', 'left', 0, 0)] }));
    expect(optional.moves).toBe(2);
    expect(optional.minGhostPasses).toBe(0);
    expect(optional.ghostPassesInPath).toBe(0);
  });

  it('sayaçlı ghost: çıkış-önce budaması kapalı, kaba kuvvet BFS ile aynı uzunluk; sayaçsızda pruned true', () => {
    const rng = mulberry32(93);
    let checked = 0;
    for (let n = 0; n < 400 && checked < 15; n++) {
      const level = someRandomBoard(rng, { maxSize: 4, maxBlocks: 3, ghostCounters: true });
      if (!level.blocks.some((b) => b.ghostCounter !== undefined)) continue;
      let brute: number | null;
      try {
        brute = bruteForce(level);
      } catch {
        continue;
      }
      const r = solveOptimal(level);
      expect(r.pruned, `tahta ${n}`).toBe(false);
      if (brute === null) expect(r.status, `tahta ${n}`).toBe('unsolvable');
      else {
        expect(r.status, `tahta ${n}`).toBe('solved');
        expect(r.moves, `tahta ${n}`).toBe(brute);
      }
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(8);
    const plain = board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] });
    expect(solveOptimal(plain).pruned).toBe(true);
  });

  it('rastgele küçük tahtalarda kaba kuvvet BFS ile aynı en kısa uzunluk', () => {
    const rng = mulberry32(31);
    let checked = 0;
    let solvable = 0;
    for (let n = 0; n < 60 && checked < 25; n++) {
      const level = someRandomBoard(rng, { maxSize: 4, maxBlocks: 3 });
      let brute: number | null;
      try {
        brute = bruteForce(level);
      } catch {
        continue;
      }
      const r = solveOptimal(level);
      expect(r.status, `tahta ${n}`).not.toBe('invalid');
      if (brute === null) {
        expect(r.status, `tahta ${n}`).toBe('unsolvable');
      } else {
        expect(r.status, `tahta ${n}`).toBe('solved');
        expect(r.moves, `tahta ${n}`).toBe(brute);
        expect(r.repositions).toBe(brute - level.blocks.length);
        expect(r.scanComplete).toBe(true);
        expect(r.optimalExitOrders!).toBeGreaterThanOrEqual(1);
        expect(r.optimalExitOrders!).toBeLessThanOrEqual(r.maxExitOrders);
        for (const st of r.steps) expect(st.optimalMoves!).toBeGreaterThanOrEqual(1);
        solvable++;
      }
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(20);
    expect(solvable).toBeGreaterThanOrEqual(5);
  });

  it('geçersiz level', () => {
    const r = solveOptimal(board(['AB'], { A: 'red', B: 'blue' }, { exits: [exit('e', 'red', 'right', 0, 0)] }));
    expect(r.status).toBe('invalid');
    expect(r.error).toMatch(/kenarda/);
  });
});

describe('solveOptimal: Flip Door', () => {
  it('kapı sırayı zorlar: C ancak tek sayıda çıkıştan sonra çıkar, en kısa çözüm 3 hamle ve çıkış-önce budaması kapalı', () => {
    const level = board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 2, 0, 1, { flip: true })],
    });
    const r = solveOptimal(level);
    expect(r.status).toBe('solved');
    expect(r.moves).toBe(3);
    expect(r.pruned).toBe(false);
    const order = r.path.filter((p) => p.kind === 'exit').map((p) => p.blockId);
    expect(order[1]).toBe('C');
  });
});
