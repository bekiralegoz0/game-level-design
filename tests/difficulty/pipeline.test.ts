import { describe, expect, it } from 'vitest';
import { attemptsTarget, DEFAULT_WEIGHTS, normalizeWeights, predictIndex } from '../../src/difficulty/index';
import { clamp01, FEATURE_NAMES, featurize } from '../../src/difficulty/features';
import { analyzeDifficulty } from '../../src/difficulty/pipeline';
import { board, exit, shutter } from '../helpers';

const fixtures = [
  board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] }),
  board(['AB', '#.'], { A: 'blue', B: 'red' }, { exits: [exit('er', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 1, 0)], timeLimitSec: 10 }),
  // G sıkışmış (sağı duvar), A'nın çıkışı G'nin altındaki iç duvar çıkışı: A yalnız G'nin içinden geçerek çıkar.
  board(['AG#'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('e', 'red', 'right', 1, 0), exit('eg', 'blue', 'left', 0, 0)] }),
  board(['A.B'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], shutters: [shutter('s', 2, 0, 1, 1, 1)] }),
];

describe('zorluk hattı', () => {
  it('tüm fixture tahtalarında özellikler 0–1, indeks 0–10, JSON gidiş dönüş', () => {
    for (const level of fixtures) {
      const e = analyzeDifficulty(level, { simRuns: 20, now: () => 0 });
      expect(e.index).not.toBeNull();
      expect(e.index!).toBeGreaterThanOrEqual(0);
      expect(e.index!).toBeLessThanOrEqual(10);
      for (const k of FEATURE_NAMES) {
        expect(e.features![k], k).toBeGreaterThanOrEqual(0);
        expect(e.features![k], k).toBeLessThanOrEqual(1);
      }
      const sum = FEATURE_NAMES.reduce((s, k) => s + e.contributions![k], 0);
      expect(sum).toBeCloseTo(e.index!, 6);
      expect(JSON.parse(JSON.stringify(e))).toEqual(JSON.parse(JSON.stringify(e)));
      expect(e.flags.filter((f) => f.startsWith('HATALI'))).toEqual([]);
    }
  });

  it('yer değiştirme gereken tahta daha zor; ghost zorunluluğu katkı verir', () => {
    const easy = analyzeDifficulty(fixtures[0]!, { simRuns: 20 });
    const repo = analyzeDifficulty(fixtures[1]!, { simRuns: 20 });
    expect(repo.features!.repo).toBeGreaterThan(easy.features!.repo);
    expect(repo.features!.decision).toBeGreaterThan(0);
    expect(repo.index!).toBeGreaterThan(easy.index!);
    const ghost = analyzeDifficulty(fixtures[2]!, { simRuns: 20 });
    expect(ghost.metrics!.ghostRequired).toBe(true);
    expect(ghost.metrics!.minGhostPasses).toBe(1);
    expect(ghost.features!.ghost).toBeGreaterThanOrEqual(0.6);
    const gated = analyzeDifficulty(fixtures[3]!, { simRuns: 20 });
    expect(gated.metrics!.gates).toBe(1);
    expect(gated.features!.gates).toBeGreaterThan(0);
  });

  it('indeks repo ve sim özelliklerinde monoton', () => {
    const base = analyzeDifficulty(fixtures[1]!, { simRuns: 20 });
    const m = base.metrics!;
    const f0 = featurize({ ...m, repositions: 0 });
    const f3 = featurize({ ...m, repositions: 3 });
    expect(predictIndex(f3).index).toBeGreaterThan(predictIndex(f0).index);
    const low = featurize({ ...m, simPass: { ...m.simPass, noisy25: 1 } });
    const high = featurize({ ...m, simPass: { ...m.simPass, noisy25: 0.2 } });
    expect(predictIndex(high).index).toBeGreaterThan(predictIndex(low).index);
  });

  it('çözümsüz ve hatalı level işaretlenir, indeks yok', () => {
    const unsolvable = analyzeDifficulty(board(['A.'], { A: 'red' }, { exits: [exit('e', 'blue', 'right', 1, 0)] }), { simRuns: 5 });
    expect(unsolvable.index).toBeNull();
    expect(unsolvable.flags).toContain('çözümsüz');
    const invalid = analyzeDifficulty(board(['AB'], { A: 'red', B: 'blue' }, { exits: [exit('e', 'red', 'right', 0, 0)] }), { simRuns: 5 });
    expect(invalid.flags[0]).toMatch(/^HATALI/);
  });

  it('ağırlık normalizasyonu ve hedef eşlemesi', () => {
    const w = normalizeWeights({ moves: 2, repo: 2, sim: -1 });
    expect(w.moves).toBeCloseTo(0.5);
    expect(w.repo).toBeCloseTo(0.5);
    expect(w.sim).toBe(0);
    expect(FEATURE_NAMES.reduce((s, k) => s + DEFAULT_WEIGHTS[k], 0)).toBeCloseTo(1);
    expect(attemptsTarget(1)).toBe(0);
    expect(attemptsTarget(8)).toBe(10);
    expect(attemptsTarget(2)).toBeCloseTo(10 / 3);
    expect(attemptsTarget(0)).toBe(0);
    expect(clamp01(1.5)).toBe(1);
    expect(clamp01(Number.NaN)).toBe(0);
  });
});

describe('timeLimitFor kancası', () => {
  it('süreyi değiştirir ve girişe yazar', () => {
    const level = board(['AB.', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 99 });
    const e = analyzeDifficulty({ ...level, brief: {} }, { sim: false, timeLimitFor: () => 12 });
    expect(e.timeLimitSec).toBe(12);
    expect(e.metrics!.timeLimitSec).toBe(12);
    const e2 = analyzeDifficulty({ ...level, brief: {} }, { sim: false });
    expect(e2.timeLimitSec).toBe(99);
  });
});

describe('açgözlü bütçe ve çözümsüzde erken durma', () => {
  const level = { ...board(['AB.', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 20 }), brief: {} };
  it('greedyMaxStates 1 ile açgözlü doğrulanamaz, en kısa çözüm yine bulunur', () => {
    const e = analyzeDifficulty(level, { sim: false, greedyMaxStates: 1 });
    expect(e.engine!.greedyStatus).toBe('unverified');
    expect(e.metrics!.optimalMoves).toBe(2);
  });
  it('stopOnUnsolvable: çözümsüz tahtada en kısa çözüm aranmaz', () => {
    // Kırmızı bloğun çıkışı yok → çözümsüz.
    const bad = { ...level, exits: [exit('eb', 'blue', 'right', 2, 0)] };
    const e = analyzeDifficulty({ ...bad, blocks: bad.blocks }, { sim: false, stopOnUnsolvable: true });
    expect(e.flags).toContain('çözümsüz');
    expect(e.engine!.optimalStatus).toBe('skipped');
  });
});

describe('sıra taraması bütçesi', () => {
  it('ordersMaxMicro 1 ile tarama eksik kalır, indeks yine hesaplanır', () => {
    const level = { ...board(['AB.', 'C..'], { A: 'red', B: 'blue', C: 'green' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0), exit('ec', 'green', 'bottom', 0, 1)], timeLimitSec: 30 }), brief: {} };
    const e = analyzeDifficulty(level, { sim: false, ordersMaxMicro: 1, ordersTimeLimitMs: 1 });
    expect(e.engine!.ordersStatus).toBe('partial');
    expect(e.index).not.toBeNull();
  });
});

describe('simOnlyIfSolved', () => {
  it('en kısa çözüm doğrulanamadıysa simülasyon koşmaz', () => {
    const level = { ...board(['AB.', 'C..'], { A: 'red', B: 'blue', C: 'green' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0), exit('ec', 'green', 'bottom', 0, 1)], timeLimitSec: 30 }), brief: {} };
    const e = analyzeDifficulty(level, { maxStates: 1, simRuns: 10, simOnlyIfSolved: true });
    expect(e.engine!.optimalStatus).toBe('unverified');
    expect(e.engine!.simRuns).toBe(0);
    expect(e.sims).toBeNull();
  });
});

describe('optimalFirst', () => {
  const ok = { ...board(['AB.', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 20 }), brief: {} };
  it('çözümsüz tahtada açgözlü hiç koşmaz', () => {
    const bad = { ...ok, exits: [exit('eb', 'blue', 'right', 2, 0)] };
    const e = analyzeDifficulty(bad, { sim: false, optimalFirst: true, stopOnUnsolvable: true });
    expect(e.flags).toContain('çözümsüz');
    expect(e.engine!.greedyStatus).toBe('skipped');
    expect(e.engine!.optimalStatus).toBe('unsolvable');
  });
  it('çözülen tahtada açgözlü sonradan koşar, açıcı sayılır', () => {
    const e = analyzeDifficulty(ok, { sim: false, optimalFirst: true });
    expect(e.engine!.greedyStatus).toBe('solved');
    expect(e.metrics!.openers).toBe(2);
    expect(e.metrics!.optimalMoves).toBe(2);
  });
});

describe('kilitleyen öğeli level', () => {
  it('sıra taraması atlanır ve HATALI: kilit bayrağı çıkmaz', () => {
    // Köprü deseni: dikkatsiz sıra A'yı kilitler → kilit payı > 0.
    const level = { ...board(['A.#.C', 'B.#..', '..G..', '.#G#.'], { A: 'red', B: 'blue', C: 'green', G: 'purple' }, {
      ghosts: ['G'], ghostCounters: { G: 1 },
      exits: [exit('ea', 'red', 'right', 4, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 4, 1), exit('eg', 'purple', 'bottom', 2, 3, 1, 3)],
    }), brief: {} };
    const e = analyzeDifficulty(level, { sim: false });
    expect(e.engine!.ordersStatus).toBe('skipped');
    expect(e.flags).not.toContain('HATALI: kilit');
    expect(e.metrics!.optimalMoves).toBeGreaterThanOrEqual(4);
    // Kilit payı ölçülür ve özelliğe girer.
    expect(e.metrics!.lockShare!).toBeGreaterThan(0);
    expect(e.metrics!.locksStatus).toBe('complete');
    expect(e.features!.lock).toBeGreaterThan(0);
    expect(e.engine!.locksMs).toBeGreaterThanOrEqual(0);
  });
  it('kilitleyen öğe yoksa kilit payı 0 ve lock özelliği 0', () => {
    const plain = { ...board(['AB.', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 20 }), brief: {} };
    const e = analyzeDifficulty(plain, { sim: false });
    expect(e.metrics!.lockShare).toBe(0);
    expect(e.metrics!.locksStatus).toBe('none');
    expect(e.features!.lock).toBe(0);
    expect(FEATURE_NAMES).toContain('lock');
  });
});

describe('kilitleyen level + Ice Door', () => {
  it('sıra taraması atlandığında kapı yapısı hesaplanmaz, "açılamayan kapı" bayrağı çıkmaz', () => {
    const level = { ...board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, {
      ghosts: ['G'], ghostCounters: { G: 1 },
      exits: [exit('ea', 'red', 'right', 2, 0, 1, 1), exit('eb', 'blue', 'left', 0, 1), exit('eg', 'green', 'bottom', 2, 1)],
    }), brief: {} };
    const e = analyzeDifficulty(level, { sim: false });
    expect(e.flags).not.toContain('açılamayan kapı');
    expect(e.gates).toBeNull();
    expect(e.metrics!.gatesUnreachable).toBe(0);
  });
});

describe('Flip Door zorluk hattı', () => {
  it('flipDoors sayılır, kilit payı ölçülür (complete), kapı yapısı yok', () => {
    const level = { ...board(['A.C', 'B..'], { A: 'red', B: 'blue', C: 'green' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 2, 0, 1, { flip: true })],
      timeLimitSec: 20,
    }), brief: {} };
    const e = analyzeDifficulty(level, { sim: false });
    expect(e.metrics!.flipDoors).toBe(1);
    expect(e.metrics!.locksStatus).toBe('complete');
    expect(e.metrics!.lockShare!).toBeGreaterThan(0);
    expect(e.features!.lock).toBeGreaterThan(0);
    expect(e.gates).toBeNull();
    expect(e.flags).not.toContain('açılamayan kapı');
  });
});

