import { describe, expect, it } from 'vitest';
import { decorativeBlocks, detectAntiPatterns, variantsDifferOnlyByGhost } from '../../src/levels/antipatterns';
import type { DifficultyLevel, DifficultyMetrics } from '../../src/levels/difficulty';
import type { LevelRecord } from '../../src/levels/schema';
import { normalizeSection, sectionSpec } from '../../src/levels/sections';
import { board, exit } from '../helpers';

function record(def: ReturnType<typeof board>, over: Partial<LevelRecord> = {}): LevelRecord {
  return { ...def, levelId: 'L05', order: 5, variant: 'a', version: 1, status: 'draft', brief: { section: 'normal', targetMedianAttempts: 2, intent: 'Sıra fikri.' }, ...over };
}

function metrics(over: Partial<DifficultyMetrics> = {}): DifficultyMetrics {
  return {
    blocks: 2, exits: 2, ghosts: 0, iceDoors: 0, shutters: 0, timeLimitSec: 30, openers: 2, solvable: true, ghostRequired: false,
    optimalMoves: 2, repositions: 0, lowerBound: 2, decisionSteps: 0, forcedShare: 1, minGhostPasses: 0, orderFreedom: 1, exitOrdersTotal: 2,
    deadEnds: 0, gates: 0, gateDebt: 0, gatesUnreachable: 0, estimatedOptimalSec: 2, timeBudgetRatio: 15, simPass: {},
    ...over,
  };
}

function diff(over: Partial<DifficultyLevel> = {}, m: Partial<DifficultyMetrics> = {}): DifficultyLevel {
  return { levelId: 'L05', variant: 'a', version: 1, order: 5, status: 'draft', index: 2, flags: [], contributions: null, features: null, metrics: metrics(m), brief: null, real: null, gates: null, ...over };
}

const codes = (w: { code: string }[]): string[] => w.map((x) => x.code).sort();

describe('bölüm sözlüğü', () => {
  it('yazım varyantlarını tek anahtara indirger', () => {
    expect(normalizeSection('ısınma')).toBe('isinma');
    expect(normalizeSection('Isinma')).toBe('isinma');
    expect(normalizeSection('Süper Hard')).toBe('superHard');
    expect(normalizeSection('super_hard')).toBe('superHard');
    expect(normalizeSection('Tanıtım')).toBe('tanitim');
    expect(normalizeSection('referans')).toBe('reference');
    expect(normalizeSection('bilinmez')).toBeNull();
    expect(normalizeSection(undefined)).toBeNull();
    expect(sectionSpec('hard')!.targetAttempts).toEqual([3, 4]);
  });
});

describe('anti-pattern kuralları', () => {
  // A ve B açılışta çıkabilir; C mavi çıkışa B'nin durduğu şeritten geçerek gider.
  const simple = board(['A..', 'CB.'], { A: 'red', B: 'blue', C: 'blue' }, {
    exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 1)],
    timeLimitSec: 30,
  });

  it('temiz level uyarı vermez', () => {
    const w = detectAntiPatterns(record(simple), { difficulty: diff({}, { optimalMoves: 4, openers: 2 }) });
    // 30 s / (4 × 2,5 s) = 3× → normal bandı içinde
    expect(w.filter((x) => x.code !== 'block.decorative')).toEqual([]);
  });

  it('brief.missing ve brief.inconsistent; referans muaf', () => {
    expect(codes(detectAntiPatterns(record(simple, { brief: {} })))).toContain('brief.missing');
    expect(codes(detectAntiPatterns(record(simple, { brief: { section: 'hard', targetMedianAttempts: 1, intent: 'x' } })))).toContain('brief.inconsistent');
    expect(codes(detectAntiPatterns(record(simple, { brief: { section: 'reference' } })))).toEqual([]);
    expect(detectAntiPatterns(record(simple, { brief: { section: 'çok çok zor', intent: 'x', targetMedianAttempts: 2 } }))[0]!.message).toContain('tanınmadı');
  });

  it('door.unreachable: borç ve açılamaz kapı hata; borçlu ama açılabilir kapı bilgi', () => {
    const gate = { id: 'e1', kind: 'ice' as const, count: 3, color: 'purple', regionSupply: ['A'], debt: 2, reachable: true, blocksBehind: ['C'], mustExitBefore: [] };
    const info = detectAntiPatterns(record(simple), { difficulty: diff({ gates: { gates: [gate] } }, { optimalMoves: 4 }) });
    expect(info.find((w) => w.code === 'gate.debt')!.severity).toBe('info');
    const err = detectAntiPatterns(record(simple), { difficulty: diff({ gates: { gates: [{ ...gate, reachable: false }] } }, { optimalMoves: 4 }) });
    expect(err.find((w) => w.code === 'door.unreachable')!.severity).toBe('error');
    const tooBig = detectAntiPatterns(record(simple), { difficulty: diff({ gates: { gates: [{ ...gate, count: 99, debt: 0, reachable: true }] } }, { optimalMoves: 4 }) });
    expect(tooBig.find((w) => w.code === 'door.unreachable')!.message).toContain('hiç açılamaz');
  });

  it('ghost.unpinned: brief hayalet diyor ama hayalet gerekmiyor; not susturur', () => {
    const ghosted = board(['AG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('ea', 'red', 'right', 2, 0)], timeLimitSec: 10 });
    const lv = record(ghosted, { brief: { section: 'normal', targetMedianAttempts: 2, intent: 'Hayaletin içinden geçerek çıkar.' } });
    expect(codes(detectAntiPatterns(lv, { difficulty: diff({}, { ghostRequired: false, optimalMoves: 1 }) }))).toContain('ghost.unpinned');
    expect(codes(detectAntiPatterns(lv, { difficulty: diff({}, { ghostRequired: true, optimalMoves: 1 }) }))).not.toContain('ghost.unpinned');
    const silenced = record(ghosted, { brief: { ...lv.brief, notes: 'Geçiş zorunlu değil.' } });
    expect(codes(detectAntiPatterns(silenced, { difficulty: diff({}, { ghostRequired: false, optimalMoves: 1 }) }))).not.toContain('ghost.unpinned');
  });

  it('openers.tooMany bölüme göre; block.decorative ısınmada susar', () => {
    const w = detectAntiPatterns(record(simple, { brief: { section: 'hard', targetMedianAttempts: 3, intent: 'x' } }), { difficulty: diff({}, { openers: 5, optimalMoves: 4 }) });
    expect(w.find((x) => x.code === 'openers.tooMany')!.message).toContain('üst sınır 3');
    // A kırmızı: hiçbir bloğun şeridinde değil → süs adayı. B mavi: C'nin şeridinde → değil.
    expect(decorativeBlocks(simple)).toEqual(['A']);
    expect(codes(detectAntiPatterns(record(simple), { difficulty: diff({}, { optimalMoves: 4 }) }))).toContain('block.decorative');
    expect(codes(detectAntiPatterns(record(simple, { brief: { section: 'ısınma', targetMedianAttempts: 1, intent: 'x' } }), { difficulty: diff({}, { optimalMoves: 4 }) }))).not.toContain('block.decorative');
  });

  it('time.budget bant dışı; gerçek veriden hamle başına saniye', () => {
    const w = detectAntiPatterns(record(simple), { difficulty: diff({}, { optimalMoves: 2 }) });
    expect(w.find((x) => x.code === 'time.budget')!.message).toContain('6.0×');
    expect(codes(detectAntiPatterns(record(simple), { difficulty: diff({}, { optimalMoves: 2 }), secPerMove: 5 }))).not.toContain('time.budget');
  });

  it('variant.diff: kardeşler yalnız ghost bayrağıyla ayrılmalı', () => {
    const a = record(simple);
    const b = record(board(['A..', 'CB.'], { A: 'red', B: 'blue', C: 'blue' }, { ghosts: ['C'], exits: simple.exits, timeLimitSec: 30 }), { variant: 'b' });
    const c = record(board(['A..', 'C.B'], { A: 'red', B: 'blue', C: 'blue' }, { exits: simple.exits, timeLimitSec: 30 }), { variant: 'c' });
    expect(variantsDifferOnlyByGhost(a, b)).toBe(true);
    expect(variantsDifferOnlyByGhost(a, c)).toBe(false);
    const w = detectAntiPatterns(a, { siblings: [a, b, c], difficulty: diff({}, { optimalMoves: 4 }) });
    expect(w.filter((x) => x.code === 'variant.diff')).toHaveLength(1);
    expect(w.find((x) => x.code === 'variant.diff')!.message).toContain('Varyant c');
  });

  it('solver.unverified, solver.invalid, order.deadEnd, real.offTarget', () => {
    expect(codes(detectAntiPatterns(record(simple), { difficulty: diff({ flags: ['doğrulanamadı'] }, { optimalMoves: null }) }))).toContain('solver.unverified');
    expect(detectAntiPatterns(record(simple), { difficulty: diff({ flags: ['HATALI: ölü uç'] }, { optimalMoves: 4 }) })[0]!.severity).toBe('error');
    expect(codes(detectAntiPatterns(record(simple), { difficulty: diff({}, { optimalMoves: 4, deadEnds: 2 }) }))).toContain('order.deadEnd');
    const real = { levelId: 'L05', variant: 'a', version: 1, players: 40, attempts: 90, medianAttempts: 4, firstTryPass: 0.2, winDurationMedianMs: null, winMovesMedian: null, smallSample: false };
    expect(codes(detectAntiPatterns(record(simple), { real, difficulty: diff({}, { optimalMoves: 4 }) }))).toContain('real.offTarget');
    expect(codes(detectAntiPatterns(record(simple), { real: { ...real, smallSample: true }, difficulty: diff({}, { optimalMoves: 4 }) }))).not.toContain('real.offTarget');
  });
});

describe('kilit payı bandı', () => {
  const lvl = board(['AG.', 'B#.'], { A: 'red', G: 'green', B: 'blue' }, {
    ghosts: ['G'], ghostCounters: { G: 1 },
    exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'left', 0, 1), exit('eg', 'green', 'bottom', 2, 1)],
  });
  it('normal bölümde kilit payı > 0 uyarı, hard bölümde %30 altı temiz', () => {
    const normal = { ...lvl, levelId: 'L06', order: 6, variant: 'a', version: 1, status: 'draft' as const, brief: { section: 'normal', targetMedianAttempts: 2, intent: 'Kilit.' } };
    const w = detectAntiPatterns(normal, { difficulty: diff({}, { ghosts: 1, lockShare: 0.2, locksStatus: 'complete' }) });
    expect(codes(w)).toContain('lock.offBand');
    const hard = { ...normal, brief: { section: 'hard', targetMedianAttempts: 3, intent: 'Kilit.' } };
    expect(codes(detectAntiPatterns(hard, { difficulty: diff({}, { ghosts: 1, lockShare: 0.2, locksStatus: 'complete' }) }))).not.toContain('lock.offBand');
    expect(codes(detectAntiPatterns(hard, { difficulty: diff({}, { ghosts: 1, lockShare: 0.5, locksStatus: 'complete' }) }))).toContain('lock.offBand');
  });
  it('kilit payı doğrulanamadıysa solver.unverified', () => {
    const normal = { ...lvl, levelId: 'L06', order: 6, variant: 'a', version: 1, status: 'draft' as const, brief: { section: 'normal', intent: 'Kilit.' } };
    expect(codes(detectAntiPatterns(normal, { difficulty: diff({}, { ghosts: 1, lockShare: null, locksStatus: 'partial' }) }))).toContain('solver.unverified');
  });
});
