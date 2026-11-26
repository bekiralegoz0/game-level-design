import { describe, expect, it } from 'vitest';
import { realKey, type RealLevelStats } from '../../src/analysis/csv';
import type { DifficultyFile, DifficultyLevel } from '../../src/levels/difficulty';
import type { LevelRecord } from '../../src/levels/schema';
import { buildReport, mechanicsPresent, type GeneratedSummary, type ReportInput } from '../../src/report/model';
import { board, exit } from '../helpers';

const rec = (levelId: string, order: number, over: Partial<LevelRecord> = {}, boardOpts: Parameters<typeof board>[2] = {}): LevelRecord => ({
  ...board(['A..', 'CB.'], { A: 'red', B: 'blue', C: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 1)], timeLimitSec: 30, ...boardOpts }),
  levelId,
  order,
  variant: 'a',
  version: 1,
  status: 'draft',
  brief: { section: 'normal', targetMedianAttempts: 2, intent: 'Deneme.' },
  ...over,
});

const ghostLevel = (levelId: string, order: number, counter?: number): LevelRecord => rec(levelId, order, {}, { ghosts: ['B'], ghostCounters: counter ? { B: counter } : undefined });

const levels: LevelRecord[] = [rec('L01', 1), ghostLevel('L05', 5), ghostLevel('L08', 8, 2)];

const dl = (levelId: string, order: number, over: Partial<DifficultyLevel['metrics']> & { index?: number }): DifficultyLevel => ({
  levelId, variant: 'a', version: 1, order, status: 'draft', index: over.index ?? 2, flags: [], contributions: null, features: null, brief: null, real: null,
  metrics: { blocks: 3, exits: 2, ghosts: 0, iceDoors: 0, shutters: 0, timeLimitSec: 30, openers: 2, solvable: true, ghostRequired: false, optimalMoves: 4, repositions: 1, lowerBound: 4, decisionSteps: 1, forcedShare: 0.5, minGhostPasses: 0, orderFreedom: 0.6, exitOrdersTotal: 4, deadEnds: 0, gates: 0, gateDebt: 0, gatesUnreachable: 0, estimatedOptimalSec: 6, timeBudgetRatio: 5, simPass: { noisy25: 0.9, randomValid: 0.4 }, ...over },
  gates: { gates: [] },
});
const difficulty: DifficultyFile = { generatedAt: 't', weightsSource: 'default', levels: [dl('L05', 5, { ghosts: 1, repositions: 0, simPass: { noisy25: 1, randomValid: 0.5 } }), dl('L08', 8, { ghosts: 1, index: 5.2, lockShare: 0.2 })] };
const difficultyNoCounter: DifficultyFile = { generatedAt: 't', weightsSource: 'default', levels: [dl('L08', 8, { ghosts: 1, index: 3, lockShare: 0 })] };

const summary: GeneratedSummary = {
  name: 'L07', seed: 1, candidates: 1255, unique: 1144, rounds: 8, elapsedMs: 12000, unverified: 118,
  funnel: { schema: { in: 1255, out: 111 }, solvable: { in: 1144, out: 265 }, optimal: { in: 879, out: 118 }, locks: { in: 761, out: 122 }, bands: { in: 639, out: 600 }, sim: { in: 39, out: 3 }, diversity: { in: 36, out: 31 } },
};
const row: RealLevelStats = { levelId: 'L01', variant: 'a', version: 1, players: 12, attempts: 20, medianAttempts: 1, firstTryPass: 0.7, winDurationMedianMs: 20000, winMovesMedian: 4, smallSample: false };
const input: ReportInput = {
  levels, difficulty, difficultyNoCounter, summaries: [summary], real: new Map([[realKey('L01', 'a', 1), row]]),
  repo: { commits: 100, tests: 402, srcLines: 12304, firstCommit: '2026-11-21', lastCommit: '2026-11-26', days: 6 },
  gameUrl: null, generatedAt: new Date(0),
};
const m = buildReport(input);

describe('rapor modeli', () => {
  it('başlık sayıları ve mekanikler', () => {
    expect(m.headline.candidates).toBe(1255);
    expect(m.headline.draftLevels).toBe(3);
    expect(m.headline.liveLevels).toBe(0);
    expect(m.headline.mechanics).toEqual(['Ghost', 'Sayaçlı Ghost']);
    const withIce = [rec('L02', 2, { exits: [exit('ea', 'red', 'left', 0, 0, 1, 2), exit('eb', 'blue', 'right', 2, 1)] })];
    expect(mechanicsPresent(withIce)).toEqual(['Ice Door']);
  });

  it("ghost tablosu yalnız ghost'lu level'lar", () => {
    expect(m.ghost.map((r) => r.label)).toEqual(['L05 a v1', 'L08 a v1']);
    expect(m.ghost[0]!.noisyPass).toBe(1);
    expect(m.ghost[0]!.repositions).toBe(0);
  });

  it('sayaçsız rapor yoksa counterGhost null; varsa çift', () => {
    expect(buildReport({ ...input, difficultyNoCounter: null }).counterGhost).toBeNull();
    expect(m.counterGhost!.pairs.map((p) => p.label)).toEqual(['L08 a v1']);
    expect(m.counterGhost!.pairs[0]!.before.index).toBe(3);
    expect(m.counterGhost!.pairs[0]!.after.index).toBe(5.2);
  });

  it('huni: aşamalar ve kalan', () => {
    expect(m.funnel!.stages.map((s) => s.label)).toEqual(['Şema', 'Çözülebilir', 'En kısa çözüm', 'Kilit', 'Bantlar', 'Simülasyon', 'Çeşitlilik']);
    expect(m.funnel!.stages[0]!.count).toBe(1255);
    expect(m.funnel!.kept).toBe(5);
    expect(m.funnel!.highlighted).toBe(summary);
    expect(buildReport({ ...input, summaries: [] }).funnel).toBeNull();
  });

  it('gerçek veri katmanı', () => {
    expect(buildReport({ ...input, real: null }).real).toBeNull();
    expect(m.real).toMatchObject({ players: 12, tier: 'preliminary', label: 'ön sonuç' });
    const two = new Map([[realKey('L01', 'a', 1), { ...row, players: 2 }]]);
    expect(buildReport({ ...input, real: two }).real).toMatchObject({ players: 2, tier: 'descriptive', label: 'yalnızca betimleyici' });
    const zero = new Map([[realKey('L01', 'a', 1), { ...row, players: 0 }]]);
    expect(buildReport({ ...input, real: zero }).real).toBeNull();
  });

  it('paket: kartlar ve eğri; engeller planlı', () => {
    expect(m.pack.cards).toHaveLength(3);
    expect(m.pack.curve).toHaveLength(3);
    expect(m.obstacles.map((o) => o.key)).toEqual(['arrow', 'lockKey', 'fixed']);
    expect(m.obstacles.every((o) => !o.inEngine)).toBe(true);
    expect(m.pipeline[0]).toBe('Sheet');
  });
});
