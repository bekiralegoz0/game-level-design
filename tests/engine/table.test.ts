import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import {
  BucketQueue,
  EXITED,
  IntQueue,
  StateTable,
  applyMoveInPlace,
  canonicalKey,
  cloneState,
  compileLevel,
  copyState,
  createMoveList,
  createWorkspace,
  encodeMove,
  fromCoreState,
  generateMoves,
  hashPositions,
  initialState,
  moveBlock,
  moveTo,
  restoreState,
  type CompiledLevel,
} from '../../src/engine';
import { mulberry32 } from '../../src/sim/rng';
import { board, exit, someRandomBoard } from '../helpers';

/** Düz BFS: tablo ve kuyrukla tüm ulaşılabilir durumları sayar. */
function bfsCount(cl: CompiledLevel, exactKeys: boolean, limit = 20000): { stored: number; expanded: number; won: boolean } {
  const table = new StateTable(1024, exactKeys);
  const queue = new IntQueue(16);
  const ws = createWorkspace(cl);
  const ml = createMoveList(8);
  const init = initialState(cl);
  const cur = cloneState(init);
  const succ = cloneState(init);
  queue.push(table.insert(init.hi, init.lo, -1, 0, 0, canonicalKey(cl, init)));
  let expanded = 0;
  let won = false;
  for (;;) {
    const idx = queue.shift();
    if (idx < 0 || expanded >= limit) break;
    restoreState(cl, table, idx, cur);
    expanded++;
    generateMoves(cl, cur, ws, ml);
    for (let i = 0; i < ml.count; i++) {
      copyState(cur, succ);
      applyMoveInPlace(cl, succ, ml.block[i]!, ml.to[i]!);
      const key = canonicalKey(cl, succ);
      if (table.find(succ.hi, succ.lo, key) >= 0) continue;
      const j = table.insert(succ.hi, succ.lo, idx, encodeMove(ml.block[i]!, ml.to[i]!), table.g[idx]! + 1, key);
      if (succ.exitedCount === cl.blockCount) won = true;
      queue.push(j);
    }
  }
  return { stored: table.size, expanded, won };
}

describe('StateTable', () => {
  it('ekler, bulur, büyür; yoklama zinciri korunur', () => {
    const t = new StateTable(1024);
    const n = 5000;
    for (let i = 0; i < n; i++) {
      expect(t.find(i * 7919, i * 104729)).toBe(-1);
      t.insert(i * 7919, i * 104729, i - 1, i, i % 200);
    }
    expect(t.size).toBe(n);
    expect(t.capacity).toBeGreaterThanOrEqual(n);
    for (let i = 0; i < n; i++) {
      const idx = t.find(i * 7919, i * 104729);
      expect(idx).toBe(i);
      expect(t.parent[idx]).toBe(i - 1);
      expect(t.move[idx]).toBe(i);
      expect(t.g[idx]).toBe(i % 200);
    }
    expect(t.find(1, 1)).toBe(-1);
  });

  it('hamle kodu gidiş dönüş (çıkış dahil)', () => {
    expect(moveBlock(encodeMove(5, 17))).toBe(5);
    expect(moveTo(encodeMove(5, 17))).toBe(17);
    expect(moveTo(encodeMove(0, EXITED))).toBe(EXITED);
    expect(moveBlock(encodeMove(300, EXITED))).toBe(300);
  });

  it('restoreState ebeveyn zincirinden durumu kurar', () => {
    const level = board(['A..', 'B..'], { A: 'red', B: 'blue' }, { exits: [exit('e', 'red', 'right', 2, 0)] });
    const cl = compileLevel(level);
    const t = new StateTable();
    const s0 = initialState(cl);
    const root = t.insert(s0.hi, s0.lo, -1, 0, 0);
    const s1 = cloneState(s0);
    applyMoveInPlace(cl, s1, 0, 2);
    const i1 = t.insert(s1.hi, s1.lo, root, encodeMove(0, 2), 1);
    const s2 = cloneState(s1);
    applyMoveInPlace(cl, s2, 0, EXITED);
    const i2 = t.insert(s2.hi, s2.lo, i1, encodeMove(0, EXITED), 2);
    const out = cloneState(s0);
    restoreState(cl, t, i2, out);
    expect([...out.pos]).toEqual([...s2.pos]);
    expect(out.exitedCount).toBe(1);
    expect(out.hi).toBe(s2.hi);
    expect(hashPositions(cl, out.pos)).toEqual({ hi: s2.hi, lo: s2.lo });
    restoreState(cl, t, root, out);
    expect([...out.pos]).toEqual([...s0.pos]);
  });

  it('aynı sınıftan iki çıkmış blok sıfır karma vermez ve tek çıkmıştan farklıdır', () => {
    const level = board(['A', 'B'], { A: 'red', B: 'red' }, { exits: [exit('e', 'red', 'right', 0, 0, 2)] });
    const cl = compileLevel(level);
    const one = fromCoreState(cl, createGame(level));
    const s = cloneState(one);
    applyMoveInPlace(cl, s, 0, EXITED);
    const both = cloneState(s);
    applyMoveInPlace(cl, both, 1, EXITED);
    expect(both.hi !== 0 || both.lo !== 0).toBe(true);
    expect([both.hi, both.lo]).not.toEqual([s.hi, s.lo]);
    expect([both.hi, both.lo]).not.toEqual([one.hi, one.lo]);
  });

  it('exactKeys modu ile karma modu aynı sayıda durum saklar ve genişletir', () => {
    const rng = mulberry32(5);
    for (let n = 0; n < 25; n++) {
      const cl = compileLevel(someRandomBoard(rng, { maxSize: 4, maxBlocks: 4 }));
      const a = bfsCount(cl, false);
      const b = bfsCount(cl, true);
      expect(a).toEqual(b);
    }
  });
});

describe('kuyruklar', () => {
  it('IntQueue FIFO sırasını büyürken ve sararken korur', () => {
    const q = new IntQueue(16);
    for (let i = 0; i < 10; i++) q.push(i);
    for (let i = 0; i < 6; i++) expect(q.shift()).toBe(i);
    for (let i = 10; i < 40; i++) q.push(i);
    const out: number[] = [];
    for (let v = q.shift(); v >= 0; v = q.shift()) out.push(v);
    expect(out).toEqual([...Array(34).keys()].map((i) => i + 6));
    expect(q.length).toBe(0);
  });

  it('BucketQueue en düşük önceliği önce, kova içinde FIFO verir; sonradan düşük öncelik gelebilir', () => {
    const q = new BucketQueue();
    q.push(5, 50);
    q.push(3, 30);
    q.push(5, 51);
    expect(q.pop()).toBe(30);
    expect(q.lastPriority).toBe(3);
    q.push(2, 20);
    expect(q.pop()).toBe(20);
    expect(q.lastPriority).toBe(2);
    expect(q.pop()).toBe(50);
    expect(q.pop()).toBe(51);
    expect(q.pop()).toBe(-1);
    expect(q.size).toBe(0);
  });
});
