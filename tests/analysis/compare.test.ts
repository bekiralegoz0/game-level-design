import { describe, expect, it } from 'vitest';
import { buildStats, compareGroups, playerOutcomes, variantComparisons, versionComparisons } from '../../src/analysis/compare';
import type { AnalysisEvent, AttemptResult } from '../../src/analysis/metrics';
import type { LevelRecord } from '../../src/levels/schema';
import { board } from '../helpers';

interface PlayerSpec {
  player: string;
  variant?: string;
  version?: number;
  levelId?: string;
  order?: number;
  /** Sırayla deneme sonuçları. */
  results: AttemptResult[];
  durationMs?: number;
  moves?: number;
}

/** Oyuncu başına level_start ve level_end dizisi üretir. */
function play(spec: PlayerSpec): AnalysisEvent[] {
  const base = { ts: 0, playerId: spec.player, sessionId: `s-${spec.player}`, build: 'b', isTest: false, experienced: true as boolean | null, levelId: spec.levelId ?? 'L07', levelVersion: spec.version ?? 1, variant: spec.variant ?? 'a', order: spec.order ?? 7, device: 'd' };
  const out: AnalysisEvent[] = [];
  spec.results.forEach((result, i) => {
    out.push({ ...base, ts: 1000 * (i + 1), event: 'level_start', attemptNo: i + 1, exitTimesMs: [] });
    out.push({ ...base, ts: 1000 * (i + 1) + 500, event: 'level_end', attemptNo: i + 1, result, durationMs: spec.durationMs ?? 10_000, moves: spec.moves ?? 8, timeLeftMs: 0, blocksLeft: result === 'win' ? 0 : 2, exitTimesMs: [], preTouchMs: null, lastGateOpenMs: null, ghostPasses: 0 });
  });
  return out;
}

function cohort(prefix: string, n: number, winOnFirst: number, over: Omit<PlayerSpec, 'player' | 'results'> & { laterWins?: boolean } = {}): AnalysisEvent[] {
  const { laterWins = true, ...rest } = over;
  const events: AnalysisEvent[] = [];
  for (let i = 0; i < n; i++) {
    const results: AttemptResult[] = i < winOnFirst ? ['win'] : laterWins ? ['fail_time', 'fail_time', 'win'] : ['fail_time', 'skip'];
    events.push(...play({ ...rest, player: `${prefix}${String(i).padStart(3, '0')}`, results, durationMs: (rest.durationMs ?? 10_000) + i * 100, moves: (rest.moves ?? 8) + (i % 3) }));
  }
  return events;
}

const level: LevelRecord = { ...board(['AB.', '...'], { A: 'red', B: 'blue' }), levelId: 'L07', order: 7, variant: 'a', version: 1, status: 'live', brief: { targetFirstTryPass: 0.7 } };

describe('oyuncu sonuçları', () => {
  it('ilk denemede geçme, çözüme kadar deneme, ilk kazançtaki süre ve hamle', () => {
    const events = [
      ...play({ player: 'a', results: ['fail_time', 'win', 'win'], durationMs: 20_000, moves: 12 }),
      ...play({ player: 'b', results: ['win'], durationMs: 5_000, moves: 6 }),
      ...play({ player: 'c', results: ['fail_time', 'skip'] }),
      ...play({ player: 'd', results: ['fail_time'] }),
    ];
    const o = playerOutcomes(events);
    expect(o.map((p) => p.playerId)).toEqual(['a', 'b', 'c', 'd']);
    expect(o[0]).toMatchObject({ firstTryWin: false, attemptsToResolve: 2, resolvedBy: 'win', firstWinDurationMs: 20_000, firstWinMoves: 12 });
    expect(o[1]).toMatchObject({ firstTryWin: true, attemptsToResolve: 1, firstWinDurationMs: 5_000 });
    expect(o[2]).toMatchObject({ firstTryWin: false, attemptsToResolve: 2, resolvedBy: 'skip', firstWinDurationMs: null });
    expect(o[3]).toMatchObject({ attemptsToResolve: null, resolvedBy: null });
  });
});

describe('grup karşılaştırması', () => {
  it('küçük örneklem: yalnız betimleyici, aralık ve p yok, uyarı var', () => {
    const block = compareGroups(
      [
        { label: 'a', version: 1, events: cohort('a', 5, 4, { variant: 'a' }) },
        { label: 'b', version: 1, events: cohort('b', 6, 1, { variant: 'b' }) },
      ],
      { kind: 'variant', levelId: 'L07' },
    );
    expect(block.tier).toBe('descriptive');
    expect(block.groups[0]!.firstTry).toMatchObject({ k: 4, n: 5, rate: 0.8, ci: null });
    expect(block.omnibus).toBeNull();
    expect(block.pairs[0]).toMatchObject({ a: 'a', b: 'b', ci: null, p: null, pAdj: null });
    expect(block.pairs[0]!.diff).toBeCloseTo(0.8 - 1 / 6, 10);
    expect(block.ordinal[0]!.pairs[0]!.p).toBeNull();
    expect(block.ordinal[0]!.pairs[0]!.medianA).toBe(1);
    expect(block.warnings[0]).toContain('betimleyici');
  });

  it('iki grup ve seyrek hücre: omnibus Fisher seçilir', () => {
    const block = compareGroups(
      [
        { label: 'a', version: 1, events: cohort('a', 10, 10, { variant: 'a' }) },
        { label: 'b', version: 1, events: cohort('b', 10, 3, { variant: 'b' }) },
      ],
      { kind: 'variant', levelId: 'L07' },
    );
    expect(block.tier).toBe('preliminary');
    expect(block.omnibus!.test).toBe('fisher');
    expect(block.omnibus!.p).toBeLessThan(0.01);
    expect(block.pairs[0]!.ci).not.toBeNull();
    expect(block.pairs[0]!.p).toBeCloseTo(block.omnibus!.p, 10);
    expect(block.pairs[0]!.pAdj).toBe(block.pairs[0]!.p);
    expect(block.srm!.flagged).toBe(false);
  });

  it('üç grup: ki-kare omnibus, Holm düzeltmesi, sıra testleri ve ilk kazanç kullanımı', () => {
    const block = compareGroups(
      [
        { label: 'a', version: 1, events: cohort('a', 40, 30, { variant: 'a', durationMs: 8_000 }) },
        { label: 'b', version: 1, events: cohort('b', 40, 28, { variant: 'b', durationMs: 8_000 }) },
        { label: 'c', version: 1, events: cohort('c', 40, 10, { variant: 'c', durationMs: 20_000 }) },
      ],
      { kind: 'variant', levelId: 'L07' },
    );
    expect(block.tier).toBe('full');
    expect(block.omnibus!.test).toBe('chi2');
    expect(block.omnibus!.df).toBe(2);
    expect(block.omnibus!.p).toBeLessThan(0.001);
    expect(block.pairs).toHaveLength(3);
    const ab = block.pairs.find((p) => p.a === 'a' && p.b === 'b')!;
    const ac = block.pairs.find((p) => p.a === 'a' && p.b === 'c')!;
    expect(ab.pAdj!).toBeGreaterThanOrEqual(ab.p!);
    expect(ac.pAdj!).toBeLessThan(0.01);
    expect(ab.pAdj!).toBeGreaterThan(0.5);
    const duration = block.ordinal.find((o) => o.metric === 'durationMs')!;
    const dAc = duration.pairs.find((p) => p.a === 'a' && p.b === 'c')!;
    // İlk kazançtaki süre: a'da ~8 s, c'de ~20 s; A < 0,5 ve HL negatif
    expect(dAc.A!).toBeLessThan(0.1);
    expect(dAc.hl!).toBeLessThan(-10_000);
    expect(dAc.hlCi!.hi).toBeLessThan(0);
    expect(dAc.pAdj!).toBeLessThan(0.001);
    const attempts = block.ordinal.find((o) => o.metric === 'attempts')!;
    expect(attempts.pairs[0]!.n1).toBe(40);
    expect(block.srm!.flagged).toBe(false);
  });

  it('atama dengesi bozuksa SRM uyarısı', () => {
    const block = compareGroups(
      [
        { label: 'a', version: 1, events: cohort('a', 200, 100, { variant: 'a' }) },
        { label: 'b', version: 1, events: cohort('b', 100, 50, { variant: 'b' }) },
      ],
      { kind: 'variant', levelId: 'L07' },
    );
    expect(block.srm!.flagged).toBe(true);
    expect(block.warnings.some((w) => w.includes('SRM'))).toBe(true);
  });

  it('örneklem planı: taban oran, saptanabilir fark, gereken n ve hedef', () => {
    const block = compareGroups(
      [
        { label: 'v1', version: 1, events: cohort('a', 50, 25, { version: 1 }) },
        { label: 'v2', version: 2, events: cohort('b', 50, 30, { version: 2 }) },
      ],
      { kind: 'version', levelId: 'L07', variant: 'a', targetFirstTryPass: 0.6 },
    );
    const s = block.sampleSize!;
    expect(s.baselineRate).toBe(0.5);
    expect(s.perGroupNow).toBe(50);
    expect(s.detectableDiff!).toBeGreaterThan(0.2);
    expect(s.needed.map((x) => x.diff)).toEqual([0.1, 0.15, 0.2]);
    expect(s.needed[0]!.n).toBe(388);
    expect(s.target!.n).toBe(388);
    expect(block.srm).toBeNull();
  });
});

describe('varyant ve sürüm blokları', () => {
  const events = [
    ...cohort('a', 15, 10, { variant: 'a', version: 1 }),
    ...cohort('a2', 15, 12, { variant: 'a', version: 2 }),
    ...cohort('b', 15, 5, { variant: 'b', version: 1 }),
    ...cohort('x', 20, 10, { levelId: 'L03', order: 3, variant: 'a', version: 1 }),
  ];

  it('varyantlar en yeni sürümle karşılaştırılır', () => {
    const blocks = variantComparisons(events, [level]);
    expect(blocks).toHaveLength(1);
    const b = blocks[0]!;
    expect(b.levelId).toBe('L07');
    expect(b.order).toBe(7);
    expect(b.groups.map((g) => [g.label, g.version, g.players])).toEqual([['a', 2, 15], ['b', 1, 15]]);
    expect(b.sampleSize!.target!.rate).toBe(0.7);
  });

  it('sürümler: en eski ve en yeni çifti', () => {
    const blocks = versionComparisons(events, [level]);
    expect(blocks).toHaveLength(1);
    const b = blocks[0]!;
    expect(b.kind).toBe('version');
    expect(b.variant).toBe('a');
    expect(b.groups.map((g) => g.label)).toEqual(['v1', 'v2']);
    expect(b.groups[0]!.firstTry.rate).toBeCloseTo(10 / 15, 10);
    expect(b.groups[1]!.firstTry.rate).toBeCloseTo(12 / 15, 10);
  });

  it('stats.json anahtarları ve JSON gidiş dönüşü', () => {
    const stats = buildStats(events, [level], new Date('2026-11-24T00:00:00Z'));
    expect(Object.keys(stats)).toEqual(['generatedAt', 'policy', 'variants', 'versions']);
    expect(stats.policy.multipleComparisons).toBe('Holm');
    const round = JSON.parse(JSON.stringify(stats)) as typeof stats;
    expect(round.variants[0]!.groups[0]!.firstTry.ci).not.toBeNull();
    expect(round).toEqual(stats);
  });
});
