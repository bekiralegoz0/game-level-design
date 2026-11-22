import { describe, expect, it } from 'vitest';
import type { AnalysisEvent } from '../../src/analysis/metrics';
import { buildAnalysis, renderReport, versionComparison } from '../../src/analysis/report';

function ev(over: Partial<AnalysisEvent>): AnalysisEvent {
  return {
    ts: 0, playerId: 'p', sessionId: 's', build: 'b', isTest: false, experienced: true, event: 'level_end',
    levelId: 'L03', levelVersion: 1, variant: 'a', order: 3, attemptNo: 1, result: 'win', preTouchMs: 1000,
    durationMs: 10000, moves: 5, timeLeftMs: 20000, blocksLeft: 0, exitTimesMs: [1000], lastGateOpenMs: null, ghostPasses: 0, device: 'd',
    ...over,
  };
}

const events: AnalysisEvent[] = [
  // v1: iki oyuncu, biri 3 denemede, biri geç
  ev({ playerId: 'a', event: 'level_start', result: undefined }),
  ev({ playerId: 'a', attemptNo: 1, result: 'fail_time', blocksLeft: 1 }),
  ev({ playerId: 'a', attemptNo: 2, result: 'fail_time', blocksLeft: 3 }),
  ev({ playerId: 'a', attemptNo: 3, result: 'win' }),
  ev({ playerId: 'b', event: 'level_start', result: undefined }),
  ev({ playerId: 'b', attemptNo: 1, result: 'fail_time', blocksLeft: 2 }),
  ev({ playerId: 'b', attemptNo: 2, result: 'skip' }),
  // v2: bir oyuncu, ilk denemede
  ev({ playerId: 'c', levelVersion: 2, event: 'level_start', result: undefined }),
  ev({ playerId: 'c', levelVersion: 2, attemptNo: 1, result: 'win' }),
];

describe('varyant karşılaştırması: süre ve hamle', () => {
  it('7. level varyantları için kazanırken medyan süre ve hamle tablosu yazılır', () => {
    const v = [
      ev({ playerId: 'a', levelId: 'L07', order: 7, variant: 'a', event: 'level_start', result: undefined }),
      ev({ playerId: 'a', levelId: 'L07', order: 7, variant: 'a', result: 'win', durationMs: 30000, moves: 12 }),
      ev({ playerId: 'b', levelId: 'L07', order: 7, variant: 'b', event: 'level_start', result: undefined }),
      ev({ playerId: 'b', levelId: 'L07', order: 7, variant: 'b', result: 'win', durationMs: 50000, moves: 17 }),
    ];
    const md = renderReport(buildAnalysis(v, 0, []), { tempo: {} });
    expect(md).toContain('Kazanırken medyan süre');
    expect(md).toMatch(/\| a( \*)? \| 1 \| 100% \| 1 \| 30\.0 s \| 12 \|/);
    expect(md).toMatch(/\| b( \*)? \| 1 \| 100% \| 1 \| 50\.0 s \| 17 \|/);
  });
});

describe('sürüm karşılaştırması (5. aşama)', () => {
  it('aynı level ve varyantın sürümleri yan yana gelir', () => {
    const a = buildAnalysis(events, 0, []);
    const cmp = versionComparison(a.groups);
    expect(cmp).toHaveLength(1);
    const set = cmp[0]!;
    expect(set.levelId).toBe('L03');
    expect(set.versions.map((v) => v.version)).toEqual([1, 2]);
    expect(set.versions[0]!.metrics.players).toBe(2);
    expect(set.versions[0]!.metrics.medianAttempts).toBe(2.5);
    expect(set.versions[0]!.metrics.nearMissLossRate).toBeCloseTo(2 / 3);
    expect(set.versions[1]!.metrics.players).toBe(1);
    expect(set.versions[1]!.metrics.firstTryPass).toBe(1);
  });

  it('tek sürümlü level karşılaştırmaya girmez', () => {
    const a = buildAnalysis(events.filter((e) => e.levelVersion === 1), 0, []);
    expect(versionComparison(a.groups)).toEqual([]);
  });

  it('rapor sürüm karşılaştırması bölümünü yazar', () => {
    const a = buildAnalysis(events, 0, []);
    const md = renderReport(a, { tempo: {} });
    expect(md).toContain('## Sürüm karşılaştırması');
    expect(md).toMatch(/\| v1( \*)? \|/);
    expect(md).toMatch(/\| v2( \*)? \|/);
  });
});
