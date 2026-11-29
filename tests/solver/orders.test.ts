import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import { applyExit, applyMove, blockMoves } from '../../src/core/moves';
import { compileLevel, fromCoreState } from '../../src/engine';
import { solveOptimal } from '../../src/solver/optimal';
import { scanOrders } from '../../src/solver/orders';
import { mulberry32, randInt } from '../../src/sim/rng';
import { board, exit, someRandomBoard } from '../helpers';

describe('çıkış sırası grafiği', () => {
  it('üç serbest blok: 8 makro durum, 6 sıra, tam serbestlik, ölü uç yok', () => {
    const level = board(['A..', 'B..', 'C..'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'left', 0, 2)],
    });
    const g = scanOrders(level);
    expect(g.status).toBe('complete');
    expect(g.macroStates).toBe(8);
    expect(g.edges).toBe(12);
    expect(g.exitOrdersTotal).toBe(6);
    expect(g.maxExitOrders).toBe(6);
    expect(g.orderFreedom).toBe(1);
    expect(g.deadEnds).toEqual([]);
    expect(g.forcedSteps).toBe(0);
    expect(g.earliestExit).toEqual([0, 0, 0]);
    expect(g.latestExit).toEqual([2, 2, 2]);
    expect(g.mustPrecede).toEqual([]);
  });

  it('Ice Door zinciri sırayı zorlar: öncelikler geçişli indirgenmiş, zorunlu adımlar sayılır', () => {
    const level = board(['A..', 'B..', 'C..'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1, 1, 1), exit('ec', 'green', 'left', 0, 2, 1, 2)],
    });
    const g = scanOrders(level);
    expect(g.exitOrdersTotal).toBe(1);
    expect(g.orderFreedom).toBe(0);
    expect(g.mustPrecede).toEqual([['A', 'B'], ['B', 'C']]);
    expect(g.forcedSteps).toBe(2);
    expect(g.earliestExit).toEqual([0, 1, 2]);
    expect(g.nodes[0]!.next.map((e) => g.blockIds[e.block])).toEqual(['A']);
  });

  it('yer değiştirme gereken tahta: kenar yer değiştirme sayısını taşır; sınır 0 ise ölü uç', () => {
    const level = board(['AB', '#.'], { A: 'blue', B: 'red' }, { exits: [exit('er', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 1, 0)] });
    const g = scanOrders(level, { maxRepos: 1 });
    expect(g.status).toBe('complete');
    const root = g.nodes[0]!;
    expect(root.next).toHaveLength(1);
    expect(g.blockIds[root.next[0]!.block]).toBe('A');
    expect(root.next[0]!.minRepos).toBe(1);
    expect(root.next[0]!.inherited).toBe(false);
    const afterA = g.nodes[root.next[0]!.to]!;
    expect(afterA.next[0]!.minRepos).toBe(0);
    expect(g.exitOrdersTotal).toBe(1);
    expect(g.mustPrecede).toEqual([['A', 'B']]);
    const strict = scanOrders(level, { maxRepos: 0 });
    expect(strict.deadEnds).toEqual([[]]);
    expect(strict.exitOrdersTotal).toBe(0);
  });

  it('miras: alt kümede çıkabilen blok üst kümede yeniden aranmaz', () => {
    const level = board(['A.B'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)] });
    const g = scanOrders(level);
    const afterA = g.nodes.find((n) => n.set.length === 1 && g.blockIds[n.set[0]!] === 'A')!;
    expect(afterA.next[0]!.inherited).toBe(true);
    expect(afterA.microStates).toBe(0);
    expect(g.exitOrdersTotal).toBe(2);
  });

  it('çözümsüz level: kök ölü uç, sıfır sıra', () => {
    const g = scanOrders(board(['A.'], { A: 'red' }, { exits: [exit('e', 'blue', 'right', 1, 0)] }), { maxRepos: 255 });
    expect(g.status).toBe('complete');
    expect(g.fullScan).toBe(true);
    expect(g.deadEnds).toEqual([[]]);
    expect(g.exitOrdersTotal).toBe(0);
    expect(g.earliestExit).toEqual([null]);
  });

  it('kilitleyen öğeli level\'da sıra taraması atlanır (tekdüzelik geçerli değil)', () => {
    const level = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, {
      ghosts: ['G'], ghostCounters: { G: 1 },
      exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'left', 0, 1), exit('eg', 'green', 'bottom', 2, 1)],
    });
    const g = scanOrders(level, { maxRepos: 255 });
    expect(g.status).toBe('skipped');
    expect(g.skippedReason).toBe('locking');
    expect(g.deadEnds).toEqual([]);
    expect(g.fullScan).toBe(false);
  });

  it('teorem sağlaması: çözülebilir rastgele tahtalarda tam taramada ölü uç yok', () => {
    const rng = mulberry32(77);
    let checked = 0;
    for (let n = 0; n < 150 && checked < 60; n++) {
      // Teorem kilitleyen öğesiz tahtalar içindir: Flip Door dışarıda.
      const level = someRandomBoard(rng, { maxSize: 4, maxBlocks: 4, flip: false });
      const opt = solveOptimal(level, { scan: false });
      if (opt.status !== 'solved') continue;
      const g = scanOrders(level, { maxRepos: 255, maxMicroPerNode: 50_000, maxMicro: 400_000 });
      if (g.status !== 'complete') continue;
      expect(g.fullScan).toBe(true);
      expect(g.deadEnds, `tahta ${n}`).toEqual([]);
      expect(g.exitOrdersTotal!, `tahta ${n}`).toBeGreaterThanOrEqual(1);
      expect(g.fullIndex).not.toBeNull();
      for (const e of g.earliestExit) expect(e).not.toBeNull();
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(30);
  });

  it('bileşen tekliği: rastgele yürüyüşte ulaşılan her durum kendi çıkmış kümesinin bileşeninde', () => {
    const rng = mulberry32(5);
    let states = 0;
    for (let n = 0; n < 40; n++) {
      const level = someRandomBoard(rng, { maxSize: 4, maxBlocks: 4 });
      const g = scanOrders(level, { maxRepos: 255, maxMicroPerNode: 50_000, maxMicro: 400_000, keepStates: true });
      if (g.status !== 'complete') continue;
      const cl = compileLevel(level);
      let state = createGame(level);
      for (let step = 0; step < 20; step++) {
        const fast = fromCoreState(cl, state);
        const set = state.blocks.map((b, i) => (b.exited ? i : -1)).filter((i) => i >= 0);
        const node = g.nodes.find((nd) => nd.key === set.join(','));
        expect(node, `tahta ${n} adım ${step}`).toBeDefined();
        if (node!.explored && node!.complete && node!.size < cl.blockCount) {
          expect(node!.states!.has(`${fast.hi},${fast.lo}`), `tahta ${n} adım ${step}: durum bileşende değil`).toBe(true);
          states++;
        }
        const options = state.blocks
          .filter((b) => !b.exited)
          .flatMap((b) => {
            const m = blockMoves(state, b.id);
            return [...m.exits.map(() => ({ id: b.id, exit: true, x: 0, y: 0 })), ...m.positions.map((p) => ({ id: b.id, exit: false, x: p.x, y: p.y }))];
          });
        if (options.length === 0) break;
        const o = options[randInt(rng, options.length)]!;
        state = o.exit ? applyExit(state, o.id) : applyMove(state, o.id, o.x, o.y);
      }
    }
    expect(states).toBeGreaterThan(100);
  });

  it('bütçe aşımı kısmi sonuç verir', () => {
    const level = board(['AB', '#.'], { A: 'blue', B: 'red' }, { exits: [exit('er', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 1, 0)] });
    const g = scanOrders(level, { maxRepos: 255, maxMicroPerNode: 1 });
    expect(g.status).toBe('partial');
    expect(g.exitOrdersTotal).toBeNull();
    expect(g.fullScan).toBe(false);
  });
});
