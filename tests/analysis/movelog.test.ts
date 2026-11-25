import { describe, expect, it } from 'vitest';
import type { AnalysisEvent } from '../../src/analysis/metrics';
import { attemptLogs, attemptStats, exitDistance, levelMoveLogStats, wastedMoves } from '../../src/analysis/movelog';
import { normalizeEvent } from '../../src/analysis/metrics';
import type { MoveLogEntry } from '../../src/game/movelog';
import { board, exit } from '../helpers';

// A: kırmızı, sol çıkışa (0,0) bitişik; B: mavi, sağ çıkış (3,1); C: yeşil L blok, üst çıkış 1 genişlik (2,0).
const level = board(['A.CC', '..C.', 'B...'], { A: 'red', B: 'blue', C: 'green' }, {
  exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 3, 1), exit('ec', 'green', 'top', 2, 0)],
  timeLimitSec: 30,
});

function end(over: Partial<AnalysisEvent>): AnalysisEvent {
  return {
    ts: 1, playerId: 'p', sessionId: 's', build: 'b', isTest: false, experienced: true, event: 'level_end',
    levelId: 'test', levelVersion: 1, variant: 'a', order: 1, attemptNo: 1, result: 'win', preTouchMs: 500,
    durationMs: 10000, moves: 3, timeLeftMs: 20000, blocksLeft: 0, exitTimesMs: [], lastGateOpenMs: null, ghostPasses: 0,
    moveLogDropped: 0,
    ...over,
  };
}

const m = (t: number, b: string, from: [number, number], to: [number, number]): MoveLogEntry => ({ t, b, k: 'move', from, to });
const x = (t: number, b: string, from: [number, number], exitId: string): MoveLogEntry => ({ t, b, k: 'exit', from, to: from, exitId });
const n = (t: number, b: string, at: [number, number]): MoveLogEntry => ({ t, b, k: 'noop', from: at, to: at });

describe('çıkış uzaklığı', () => {
  it('eksenel + yanal, engeller yok sayılır', () => {
    expect(exitDistance(level, 'A', [0, 0])).toBe(0);
    expect(exitDistance(level, 'A', [1, 0])).toBe(1);
    expect(exitDistance(level, 'A', [1, 2])).toBe(3);
    expect(exitDistance(level, 'B', [0, 2])).toBe(4);
    expect(exitDistance(level, 'B', [3, 1])).toBe(0);
  });

  it('L blok: izdüşüm şeridi ve 1 genişlik çıkış', () => {
    // C'nin hücreleri (2,0),(3,0),(2,1); üst çıkış x=2. Sütun 2 örtüşüyor → yanal 0, eksenel 0.
    expect(exitDistance(level, 'C', [2, 0])).toBe(0);
    // Bir sağa kaymış: sütunlar 3–4, çıkış 2 → yanal 1; bir aşağı: eksenel 1.
    expect(exitDistance(level, 'C', [3, 1])).toBe(2);
    expect(exitDistance(level, 'Z', [0, 0])).toBeNull();
  });
});

describe('boşa hamle', () => {
  it('yerinde bırakma, uzaklaşma ve geri dönüş sayılır; yanal nötr', () => {
    const log: MoveLogEntry[] = [
      n(100, 'A', [0, 0]),           // noop
      m(200, 'A', [0, 0], [1, 0]),   // uzaklaşma (d 0 → 1)
      m(300, 'A', [1, 0], [0, 0]),   // geri dönüş (başlangıç hücresi)
      m(400, 'B', [0, 2], [0, 1]),   // yanal nötr? B: (0,2)→(0,1): eksenel 3 aynı, yanal 1→0 → yaklaşma
      m(500, 'B', [0, 1], [1, 1]),   // yaklaşma
      x(600, 'A', [0, 0], 'ea'),
    ];
    const w = wastedMoves(level, log);
    expect(w).toMatchObject({ entries: 6, noop: 1, away: 1, back: 1 });
    expect(w.ratio).toBeCloseTo(3 / 6, 10);
    expect(wastedMoves(level, []).ratio).toBeNull();
  });
});

describe('grup metrikleri', () => {
  const winLog: MoveLogEntry[] = [x(800, 'A', [0, 0], 'ea'), m(1500, 'B', [0, 2], [3, 2]), m(2300, 'B', [3, 2], [3, 1]), x(3000, 'B', [3, 1], 'eb'), x(5000, 'C', [2, 0], 'ec')];
  const lossLog: MoveLogEntry[] = [n(500, 'B', [0, 2]), m(1000, 'B', [0, 2], [1, 2]), m(1400, 'B', [1, 2], [0, 2]), m(2000, 'C', [2, 0], [2, 1])];
  const events: AnalysisEvent[] = [
    end({ playerId: 'p1', moveLog: winLog, moves: 5 }),
    end({ playerId: 'p2', moveLog: winLog, moves: 5 }),
    end({ playerId: 'p3', result: 'fail_time', blocksLeft: 3, durationMs: 30000, moveLog: lossLog, moves: 3 }),
    end({ playerId: 'p4', result: 'fail_time', blocksLeft: 3, durationMs: 30000, moveLog: [m(1000, 'A', [0, 0], [1, 0]), m(28000, 'A', [1, 0], [0, 0])], moves: 2 }),
    end({ playerId: 'p5', result: 'win', moveLog: winLog, moveLogDropped: 3 }), // kırpılmış: hamle dizisi dışında
    end({ playerId: 'p6', result: 'win', moveLog: null, moveLogDropped: -1 }),  // kota yüzünden silinmiş
    end({ playerId: 'p7', result: 'win' }),                                      // v1 satır: kayıt yok
  ];

  it('kayıt sayımı: tam, kırpılmış, silinmiş', () => {
    expect(attemptLogs(events)).toHaveLength(5);
    const s = levelMoveLogStats(events, level, { moves: 3, repositions: 0 })!;
    expect(s).toMatchObject({ attempts: 5, complete: 4, truncated: 1, shed: 1 });
    expect(levelMoveLogStats([end({ playerId: 'p7' })], level)).toBeNull();
  });

  it('ilk dokunuş, açıcılar, boşa hamle, hamle / en kısa, ilk çıkış', () => {
    const s = levelMoveLogStats(events, level, { moves: 3, repositions: 0 })!;
    // B sağ çıkışa 2. satırdan dolaşıp (3,1) üstünden ulaşabilir; L blok C 1 genişlik çıkışa sığmaz.
    expect(s.openers.sort()).toEqual(['A', 'B']);
    expect(s.firstTouch[0]).toEqual({ block: 'A', count: 3, share: 0.75, opener: true });
    expect(s.firstTouch[1]).toEqual({ block: 'B', count: 1, share: 0.25, opener: true });
    expect(s.wastedWin).toBe(0);
    // p3: noop + uzaklaşma + geri dönüş + C yaklaşma(?) → C (2,0)→(2,1) uzaklaşma: 3/4; p4: uzaklaşma + geri dönüş: 2/2 → medyan 0.875
    expect(s.wastedLoss).toBeCloseTo((3 / 4 + 1) / 2, 10);
    expect(s.excessMoves).toBeCloseTo(5 / 3, 10);
    expect(s.repositionExcess).toBe(2);
    expect(s.timeToFirstExitMs).toBe(800);
    expect(s.movesBeforeFirstExit).toBe(0);
  });

  it('takılma noktaları ve donma payı kayıplardan', () => {
    const s = levelMoveLogStats(events, level)!;
    expect(s.excessMoves).toBeNull();
    // p4: son bekleme 2000 ms (< %25), p3: 28000 ms (> %25) → donma payı 1/2
    expect(s.frozenShare).toBe(0.5);
    expect(s.stuckPoints[0]).toEqual({ key: 'C@2,1 (son)', count: 1, medianWaitMs: 28000 });
    expect(s.stuckPoints.some((p) => p.key === 'A@1,0' && p.medianWaitMs === 27000)).toBe(true);
    expect(s.stuckPoints).toHaveLength(3);
  });

  it('dokunuş ve park ısısı deneme başına', () => {
    const s = levelMoveLogStats(events, level)!;
    expect(s.touchHeat.A).toBeCloseTo((1 + 1 + 0 + 2) / 4, 10);
    expect(s.parkHeat['3,2']).toBe(2);
    expect(s.parkHeat['2,1']).toBe(1);
  });
});

describe('olay normalizasyonu', () => {
  it('Sheet hücresindeki JSON metni okunur, kırpılmış hücre null', () => {
    const e = normalizeEvent({ playerId: 'p', sessionId: 's', event: 'level_end', ts: 1, moveLog: '[{"t":5,"b":"A","k":"x","f":[0,0],"o":[0,0],"e":"ea"}]', moveLogDropped: '0', schemaVersion: '2' });
    expect(e.moveLog).toEqual([{ t: 5, b: 'A', k: 'exit', from: [0, 0], to: [0, 0], exitId: 'ea' }]);
    expect(e.moveLogDropped).toBe(0);
    expect(e.schemaVersion).toBe(2);
    expect(normalizeEvent({ playerId: 'p', sessionId: 's', event: 'level_end', ts: 1, moveLog: '[{"t":5…#truncated' }).moveLog).toBeNull();
    expect(normalizeEvent({ playerId: 'p', sessionId: 's', event: 'level_end', ts: 1, moveLog: '' }).moveLog).toBeUndefined();
    expect(normalizeEvent({ playerId: 'p', sessionId: 's', event: 'level_end', ts: 1 }).moveLog).toBeUndefined();
  });
});

describe('tek deneme özeti (tasarımcı modu)', () => {
  it('hamle / en kısa, boşa hamle, ilk çıkış, en uzun bekleme', () => {
    const log: MoveLogEntry[] = [m(500, 'B', [0, 2], [3, 2]), m(900, 'B', [3, 2], [3, 1]), x(1200, 'B', [3, 1], 'eb'), x(4000, 'A', [0, 0], 'ea')];
    const s = attemptStats(level, log, 3);
    expect(s).toMatchObject({ moves: 4, repositions: 2, exits: 2, timeToFirstExitMs: 1200, longestWaitMs: 2800, longestWaitAt: 'B@3,1', ghostPasses: 0 });
    expect(s.ratio).toBeCloseTo(4 / 3, 10);
    expect(s.wasted.ratio).toBe(0);
    const lost = attemptStats(level, log, null, 30000);
    expect(lost.ratio).toBeNull();
    expect(lost.longestWaitMs).toBe(26000);
    expect(lost.longestWaitAt).toBe('A@0,0 (son)');
    expect(attemptStats(level, [], 3).longestWaitMs).toBeNull();
  });
});
