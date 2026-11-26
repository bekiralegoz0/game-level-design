import { describe, expect, it } from 'vitest';
import { scanLocks } from '../../src/solver/locks';
import { board, exit } from '../helpers';

// Zemin tek bir koridor: (0,1)-(0,0)-(1,0)-(2,0)-(2,1). G ghost iken bloklar yer değiştirebilir; ilk çıkıştan sonra G katılaşır
// ve G ile B birbirinin çıkış yolunda kalırsa kilit doğar (ör. A (2,0)'da, G (0,0)'da, B (1,0)'da iken A çıkarsa).
const exits = [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'left', 0, 1), exit('eg', 'green', 'bottom', 2, 1)];
const counter = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, { ghosts: ['G'], ghostCounters: { G: 1 }, exits });

describe('scanLocks (kilit payı)', () => {
  it('sayaçlı tahtada kilit payı > 0 ve örnekler blok kimliklerinden oluşur', () => {
    const r = scanLocks(counter);
    expect(r.status).toBe('complete');
    expect(r.deadStates).toBeGreaterThan(0);
    expect(r.lockShare!).toBeGreaterThan(0);
    expect(r.lockShare!).toBeLessThan(1);
    expect(r.examples.length).toBeGreaterThan(0);
    for (const ex of r.examples) {
      expect(ex.exits.length).toBeGreaterThan(0);
      for (const id of ex.exits) expect(['A', 'B', 'G']).toContain(id);
    }
    expect(r.deadSamples.length).toBeGreaterThan(0);
  });
  it('sayaçsız ghost: kilitleyen öğe yok, pay 0', () => {
    const plain = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, { ghosts: ['G'], exits });
    const r = scanLocks(plain);
    expect(r.status).toBe('none');
    expect(r.lockShare).toBe(0);
    expect(r.examples).toEqual([]);
  });
  it('sayaç blok sayısına eşit: hiç katılaşmaz, pay 0', () => {
    const never = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, { ghosts: ['G'], ghostCounters: { G: 3 }, exits });
    const r = scanLocks(never);
    expect(r.status).toBe('complete');
    expect(r.lockShare).toBe(0);
    expect(r.deadStates).toBe(0);
  });
  it('bütçe aşımı: partial ve pay null', () => {
    const r = scanLocks(counter, { maxStates: 1 });
    expect(r.status).toBe('partial');
    expect(r.lockShare).toBeNull();
  });
});
