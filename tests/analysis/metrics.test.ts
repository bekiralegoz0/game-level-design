import { describe, expect, it } from 'vitest';
import {
  analyzeLevel,
  dedupeEvents,
  funnel,
  groupKey,
  median,
  normalizeEvent,
  percentile,
  splitTest,
  tempoCurve,
  type AnalysisEvent,
} from '../../src/analysis/metrics';

function ev(over: Partial<AnalysisEvent>): AnalysisEvent {
  return {
    ts: 0, playerId: 'p', sessionId: 's', build: 'b', isTest: false, experienced: true, event: 'level_end',
    levelId: 'L01', levelVersion: 1, variant: 'a', order: 1, attemptNo: 1, result: 'win', preTouchMs: 1000,
    durationMs: 10000, moves: 5, timeLeftMs: 20000, blocksLeft: 0, exitTimesMs: [1000, 3000, 6000], lastGateOpenMs: null, ghostPasses: 0, device: 'd',
    ...over,
  };
}

describe('normalizeEvent', () => {
  it('Sheet satırındaki metin ve sayıları tipli olaya çevirir', () => {
    const e = normalizeEvent({ ts: '1700000000000', playerId: 'p', sessionId: 's', build: 'b', isTest: 'TRUE', experienced: 'FALSE', event: 'level_end', levelId: 'L01', levelVersion: '2', variant: 'a', order: '1', attemptNo: '3', result: 'win', preTouchMs: '', durationMs: '1200', moves: '4', timeLeftMs: '100', blocksLeft: '0', exitTimesMs: '[100,200]', lastGateOpenMs: '150', ghostPasses: '1', device: 'ios' });
    expect(e).toMatchObject({ ts: 1700000000000, isTest: true, experienced: false, levelVersion: 2, attemptNo: 3, preTouchMs: null, durationMs: 1200, exitTimesMs: [100, 200], lastGateOpenMs: 150, ghostPasses: 1 });
  });

  it('boole değerler true/false olarak da gelebilir', () => {
    const e = normalizeEvent({ isTest: true, experienced: false, event: 'session_start', playerId: 'p', sessionId: 's', ts: 1 });
    expect(e.isTest).toBe(true);
    expect(e.experienced).toBe(false);
  });
});

describe('tekilleştirme', () => {
  it('yeniden gönderimden gelen aynı olay bir kez sayılır', () => {
    const a = ev({ playerId: 'p', sessionId: 's', ts: 100, event: 'session_start', result: undefined });
    const b = ev({ playerId: 'p', sessionId: 's', ts: 100, event: 'session_start', result: undefined });
    const c = ev({ playerId: 'p', sessionId: 's', ts: 101, event: 'level_start', result: undefined });
    expect(dedupeEvents([a, b, c])).toHaveLength(2);
  });
});

describe('istatistik yardımcıları', () => {
  it('medyan ve yüzdelik', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNull();
    expect(percentile([10, 20, 30, 40, 50, 60, 70, 80, 90, 100], 10)).toBe(19);
  });

  it('test satırları ayrılır', () => {
    const { real, test } = splitTest([ev({ isTest: true }), ev({}), ev({ playerId: 'q' })]);
    expect(test).toHaveLength(1);
    expect(real).toHaveLength(2);
  });

  it('grup anahtarı level, sürüm ve varyanttan oluşur', () => {
    expect(groupKey(ev({ levelVersion: 2, variant: 'b' }))).toBe('L01|2|b');
  });
});

describe('level metrikleri', () => {
  const events: AnalysisEvent[] = [
    // p1: ilk denemede kazanır
    ev({ playerId: 'p1', event: 'level_start', result: undefined }),
    ev({ playerId: 'p1', attemptNo: 1, result: 'win', timeLeftMs: 30000, exitTimesMs: [1000, 2000, 4000], lastGateOpenMs: 2000, durationMs: 10000, preTouchMs: 500 }),
    // p2: 2 kayıp (biri az kaldı), 3. denemede kazanır
    ev({ playerId: 'p2', event: 'level_start', result: undefined }),
    ev({ playerId: 'p2', attemptNo: 1, result: 'fail_time', blocksLeft: 1, timeLeftMs: 0, ghostPasses: 2, preTouchMs: 1500 }),
    ev({ playerId: 'p2', attemptNo: 2, result: 'fail_time', blocksLeft: 4, timeLeftMs: 0 }),
    ev({ playerId: 'p2', attemptNo: 3, result: 'win', timeLeftMs: 10000, exitTimesMs: [2000, 3000, 7000], lastGateOpenMs: 3000, durationMs: 20000 }),
    // p3: kaybeder ve geçer
    ev({ playerId: 'p3', event: 'level_start', result: undefined, experienced: false }),
    ev({ playerId: 'p3', attemptNo: 1, result: 'fail_time', blocksLeft: 5, timeLeftMs: 0, experienced: false }),
    ev({ playerId: 'p3', attemptNo: 2, result: 'skip', experienced: false }),
    // p4: başlar, hiç bitirmez (yarım)
    ev({ playerId: 'p4', event: 'level_start', result: undefined }),
    ev({ playerId: 'p4', attemptNo: 1, result: 'quit', timeLeftMs: 5000 }),
  ];

  it('oyuncu sayısı, medyan deneme, ilk denemede geçme', () => {
    const m = analyzeLevel(events);
    expect(m.players).toBe(4);
    expect(m.resolvedPlayers).toBe(3);
    // Çözüme kadar deneme: p1=1, p2=3, p3=2 (geç dahil) → medyan 2
    expect(m.medianAttempts).toBe(2);
    expect(m.firstTryPass).toBeCloseTo(1 / 4);
    expect(m.skipRate).toBeCloseTo(1 / 4);
    expect(m.smallSample).toBe(true);
  });

  it('kalan süre, orta faz payı, az kaldı kayıpları, ghost kullanımı, inceleme süresi', () => {
    const m = analyzeLevel(events);
    expect(m.timeLeftOnWin.median).toBe(20000);
    expect(m.timeLeftOnWin.p10).toBe(12000);
    // Orta faz payı: 2000/10000=0.2, 3000/20000=0.15 → medyan 0.175
    expect(m.midPhaseShare).toBeCloseTo(0.175);
    // fail_time: 3 tane, blocksLeft<=2 olan 1
    expect(m.nearMissLossRate).toBeCloseTo(1 / 3);
    // ghost geçişi olan deneme: 1 / 6 biten deneme
    expect(m.ghostUseRate).toBeCloseTo(1 / 6);
    expect(m.preTouchMedian).toBe(1000);
    expect(m.attempts).toBe(6);
    // Kazanan denemeler: p1 (10000 ms, 5 hamle) ve p2 (20000 ms, 5 hamle)
    expect(m.winDurationMedian).toBe(15000);
    expect(m.winMovesMedian).toBe(5);
  });

  it('tempo eğrisi: çıkış sırasına göre aralık medyanı', () => {
    const curve = tempoCurve(events);
    // 1. çıkış: [1000, 2000] → 1500; 2. çıkış aralığı: [1000, 1000] → 1000; 3.: [2000, 4000] → 3000
    expect(curve).toEqual([1500, 1000, 3000]);
  });

  it('huni: level\'a ulaşan oyuncu sayısı', () => {
    const f = funnel([...events, ev({ playerId: 'p1', event: 'level_start', levelId: 'L02', order: 2 })]);
    expect(f).toEqual([
      { levelId: 'L01', order: 1, players: 4 },
      { levelId: 'L02', order: 2, players: 1 },
    ]);
  });

  it('deneyimli ve yeni oyuncular ayrı hesaplanır', () => {
    const exp = analyzeLevel(events.filter((e) => e.experienced === true));
    const fresh = analyzeLevel(events.filter((e) => e.experienced === false));
    expect(exp.players).toBe(3);
    expect(fresh.players).toBe(1);
    expect(fresh.skipRate).toBe(1);
  });
});
