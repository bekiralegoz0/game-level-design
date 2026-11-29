import { describe, expect, it } from 'vitest';
import { quickDead, scanLocks } from '../../src/solver/locks';
import { compileLevel, EXITED } from '../../src/engine';
import { applyMoveCopy, initialState } from '../../src/engine/state';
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
    // Tam taramada kenar payı (exactShare) > 0; kilit payının kendisi her durumda dikkatsiz sıra payıdır (tek tanım).
    expect(r.exactShare!).toBeGreaterThan(0);
    expect(r.exactShare!).toBeLessThan(1);
    expect(r.lockShare).not.toBeNull();
    expect(r.lockShare!).toBeGreaterThanOrEqual(0);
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
  it('bütçe aşımı: tam tarama yerine dikkatsiz oyun kestirimi (estimated), pay sayısal', () => {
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

  it('quickDead canlı durumu ölü saymaz: çıkış duvarla kısmen örtülse de kalan hücreden çıkılır', () => {
    // G yeşil ghost (sayaç 1), sıkışık; kırmızı çıkış sol kenarda 2 hücre, (0,1) G'nin hücresi ama (0,0) boş: B oradan çıkar.
    const lvl = board(['B#C', 'GG#'], { B: 'red', C: 'yellow', G: 'green' }, { ghosts: ['G'], ghostCounters: { G: 1 }, exits: [exit('eb', 'red', 'left', 0, 0, 2), exit('ec', 'yellow', 'top', 2, 0), exit('eg', 'green', 'right', 1, 1, 1, 2)] });
    const cl = compileLevel(lvl);
    const after = applyMoveCopy(cl, initialState(cl), cl.blockIds.indexOf('C'), EXITED);
    expect(quickDead(cl, after)).toBe(false);
    const r = scanLocks(lvl);
    expect(r.status).toBe('complete');
    expect(r.deadStates).toBe(0);
  });
  it('kestirimde dikkatsiz oyun çıkış kalmayınca rastgele yer değiştirir (oyunlar başlangıçta bitmez)', () => {
    // Açılışta hiç çıkış yok: A önce sağa kaymalı. Kestirim yine de oyun oynatmalı.
    const lvl = board(['A.B', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'bottom', 1, 1), exit('eb', 'blue', 'left', 0, 1)] });
    const withGhost = { ...lvl, blocks: lvl.blocks.map((b) => (b.id === 'B' ? { ...b, ghost: true, ghostCounter: 1 } : b)) };
    const r = scanLocks(withGhost, { maxStates: 5 });
    expect(r.status).toBe('estimated');
    expect(r.exitEdges).toBeGreaterThan(0);
  });
});

describe('scanLocks: Flip Door (parite kilidi)', () => {
  // A ve B soldan, C sağdaki Flip Door'dan çıkar. C ancak tek sayıda çıkıştan sonra çıkabilir: A→C→B ve B→C→A canlı, A→B(→C) ölü.
  const flipExits = [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 2, 0, 1, { flip: true })];
  const flip = board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, { exits: flipExits });

  it('kilitleyen öğe sayılır, kilit payı > 0 ve örnek dizi son blokta kapalı kapı', () => {
    const r = scanLocks(flip);
    expect(r.status).toBe('complete');
    expect(r.deadStates).toBeGreaterThan(0);
    expect(r.exactShare!).toBeGreaterThan(0);
    expect(r.lockShare!).toBeGreaterThan(0);
    expect(r.examples.some((ex) => ex.exits.length === 2 && !ex.exits.includes('C'))).toBe(true);
  });

  it('kapı normal çıkış olunca kilit yok', () => {
    const plain = board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, { exits: [flipExits[0]!, flipExits[1]!, exit('ec', 'green', 'right', 2, 0)] });
    expect(scanLocks(plain).status).toBe('none');
  });

  it('quickDead: iki blok kalmışken kapalı kapı ölü değildir, son blokta kapalı kapı ölüdür', () => {
    const cl = compileLevel(flip);
    const s0 = initialState(cl);
    expect(quickDead(cl, s0)).toBe(false);
    const a = cl.blockIds.indexOf('A');
    const b = cl.blockIds.indexOf('B');
    const afterA = applyMoveCopy(cl, s0, a, EXITED);
    expect(quickDead(cl, afterA)).toBe(false);
    const afterAB = applyMoveCopy(cl, afterA, b, EXITED);
    expect(quickDead(cl, afterAB)).toBe(true);
  });
});
