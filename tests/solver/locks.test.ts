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
  it('bütçe aşımı: tam tarama yerine en kısa yol boyunca kestirim (estimated), pay sayısal', () => {
    const r = scanLocks(counter, { maxStates: 20 });
    expect(r.status).toBe('estimated');
    expect(r.lockShare).not.toBeNull();
    expect(r.lockShare!).toBeGreaterThanOrEqual(0);
    expect(r.lockShare!).toBeLessThanOrEqual(1);
    expect(r.exitEdges).toBeGreaterThan(0);
  });
  it('kestirim bütçesi çok küçükse: çözülemeyen kontroller sayılmaz, hiçbiri çözülemezse partial', () => {
    const r = scanLocks(counter, { maxStates: 20, estimateMaxStates: 1 });
    expect(['estimated', 'partial']).toContain(r.status);
    expect(r.lockShare === null).toBe(r.status === 'partial');
  });

  it('köprü kilidi kestirimle yakalanır: sıkışmış katı hayaletin ardında kalan blok ölü durum', () => {
    // Sol bölme: A (kırmızı, çıkışı sağ üstte: geçiş zorunlu), B (mavi, çıkışı solda). Sağ bölme: C (yeşil, çıkışı sağda).
    // Sütun 2: üstte duvar, altta ghost G (sayaç 1), G'nin çıkışı altta Ice Door 3 (en son çıkar); köşeler duvar.
    const lvl = board(['A.#.C', 'B.#..', '..G..', '.#G#.'], { A: 'red', B: 'blue', C: 'green', G: 'purple' }, {
      ghosts: ['G'], ghostCounters: { G: 1 },
      exits: [exit('ea', 'red', 'right', 4, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 4, 1), exit('eg', 'purple', 'bottom', 2, 3, 1, 3)],
    });
    const r = scanLocks(lvl, { maxStates: 10, estimateMaxStates: 5 });
    expect(r.status).toBe('estimated');
    expect(r.lockShare!).toBeGreaterThan(0.2);
    expect(r.examples.some((e) => e.exits[0] === 'B' || e.exits[0] === 'C')).toBe(true);
  });
});
