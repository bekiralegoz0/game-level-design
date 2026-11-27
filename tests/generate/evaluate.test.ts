import { describe, expect, it } from 'vitest';
import { bandDistance, evaluateCandidate, TIME_SAFETY_FACTOR } from '../../src/generate/evaluate';
import { parseSpec } from '../../src/generate/spec';
import { board, exit } from '../helpers';

const easy = { ...board(['AB.', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 14 }), brief: {} };
// İki bloklu tahtanın indeksi normal bandının (1.5–4) altında kalır; test bant dışı kalmamak için indeks bandını açar.
const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 6, height: 8, targets: { repositions: [0, 0], indexBand: [0, 10] } }).spec!;

describe('evaluateCandidate', () => {
  it('bandDistance', () => {
    expect(bandDistance(2, [1, 3])).toBe(0);
    expect(bandDistance(5, [1, 3])).toBe(1);
    expect(bandDistance(null, [1, 3])).toBe(1);
  });
  it('kolay tahta kept, süre en kısadan türetilir', () => {
    const e = evaluateCandidate(easy, spec, { simRuns: 20 });
    expect(e.stage).toBe('kept');
    expect(e.fitness).not.toBeNull();
    expect(e.level.timeLimitSec).toBeGreaterThanOrEqual(8);
    expect(e.level.timeLimitSec).toBeLessThanOrEqual(20);
    expect(e.entry!.metrics!.simPass['noisy25']).toBeDefined();
    expect(Object.keys(e.entry!.metrics!.simPass).length).toBe(2);
  });
  it('bant dışı: yer değiştirme bandı [3, 4] eler ve nedeni yazar', () => {
    const s2 = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, targets: { repositions: [3, 4], indexBand: [0, 10] } }).spec!;
    const e = evaluateCandidate(easy, s2, { simRuns: 10 });
    expect(e.stage).toBe('bands');
    expect(e.reasons.some((r) => r.includes('yer değiştirme'))).toBe(true);
    // Bant dışı adayın uygunluğu bantlara uzaklıktır; arama bunu ebeveyn seçiminde kullanır.
    expect(e.fitness).not.toBeNull();
    expect(e.fitness!).toBeGreaterThan(0);
  });
  it('durum bütçesi bağlayıcı, süre yalnız emniyet: çok kısa timeLimitMs kolay tahtayı elemez', () => {
    const e = evaluateCandidate(easy, spec, { timeLimitMs: 5, simRuns: 10 });
    expect(e.stage).toBe('kept');
    expect(TIME_SAFETY_FACTOR).toBeGreaterThanOrEqual(10);
  });
  it('kilit payı: normal bölümde locks aşamasında elenir, hard bölümde bant içindeyse geçer', () => {
    // Köprü deseni: dikkatsiz sıra (önce B ya da C çıkınca hayalet katılaşır) A'yı kilitler → kilit payı > 0.
    const lock = { ...board(['A.#.C', 'B.#..', '..G..', '.#G#.'], { A: 'red', B: 'blue', C: 'green', G: 'purple' }, { ghosts: ['G'], ghostCounters: { G: 1 }, exits: [exit('ea', 'red', 'right', 4, 0), exit('eb', 'blue', 'left', 0, 1), exit('ec', 'green', 'right', 4, 1), exit('eg', 'purple', 'bottom', 2, 3, 1, 3)], timeLimitSec: 40 }), brief: {} };
    const normal = parseSpec({ name: 't', section: 'normal', levelId: 'L08', order: 8, width: 5, height: 6, obstacles: { ghost: [1, 1], counterGhost: [1, 1] }, targets: { repositions: [0, 4], indexBand: [0, 10], simNoisyPass: [0, 1], timeBand: [0, 100] } }).spec!;
    const e1 = evaluateCandidate(lock, normal, { simRuns: 10 });
    expect(e1.stage).toBe('locks');
    expect(e1.reasons[0]).toContain('kilit payı');
    const hard = parseSpec({ name: 't', section: 'hard', levelId: 'L08', order: 8, width: 5, height: 6, obstacles: { ghost: [1, 1], counterGhost: [1, 1] }, targets: { repositions: [0, 4], indexBand: [0, 10], simNoisyPass: [0, 1], timeBand: [0, 100], openersMax: 9, lockShare: [0.05, 1] } }).spec!;
    const e2 = evaluateCandidate(lock, hard, { simRuns: 10 });
    expect(['bands', 'sim', 'kept']).toContain(e2.stage);
    expect(e2.entry!.metrics!.lockShare!).toBeGreaterThan(0);
  });
  it('bütçe aşımı optimal aşamasında, unverified işaretli', () => {
    const e = evaluateCandidate(easy, spec, { maxStates: 1, simRuns: 10 });
    expect(e.stage).toBe('optimal');
    expect(e.unverified).toBe(true);
  });
  it('şema hatası schema aşamasında', () => {
    const e = evaluateCandidate({ ...easy, blocks: [{ id: 'A', color: 'red', cells: [] }] }, spec);
    expect(e.stage).toBe('schema');
    expect(e.entry).toBeNull();
  });
});
