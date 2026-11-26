import { describe, expect, it } from 'vitest';
import { parseCsv, realKey, realLevelStats } from '../../src/analysis/csv';
import { DEFAULT_WEIGHTS } from '../../src/difficulty/index';
import { analyzeDifficulty } from '../../src/difficulty/pipeline';
import { difficultyCharts, renderDifficultyReport, stripCounters, toDifficultyJson, type DifficultyMeta } from '../../src/difficulty/report';
import { DEFAULT_TIME_MODEL } from '../../src/sim/timeModel';
import { board, exit } from '../helpers';

const meta: DifficultyMeta = { generatedAt: new Date(0), weights: DEFAULT_WEIGHTS, weightsSource: 'varsayılan', timeModel: DEFAULT_TIME_MODEL, simRuns: 10, realSource: null, calibration: null };

describe('zorluk raporu', () => {
  const level = { ...board(['AB', '#.'], { A: 'blue', B: 'red' }, { exits: [exit('er', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 1, 0)] }), brief: { section: 'normal', targetMedianAttempts: 2, intent: 'yer değiştirme' } };

  it('tablo, özellik tablosu, level bölümü ve gerçek veri satırı', () => {
    const e = analyzeDifficulty(level, { simRuns: 10, now: () => 0 });
    e.real = { levelId: 'test', variant: 'a', version: 1, players: 4, attempts: 9, medianAttempts: 2, firstTryPass: 0.5, winDurationMedianMs: null, winMovesMedian: null, smallSample: true };
    const md = renderDifficultyReport([e], meta);
    expect(md).toContain('| 1 | test a v1 | ');
    expect(md).toContain('| 2 | 2* (n=4) | 3 / 1 |');
    expect(md).toContain('| moves | 0.07 | En kısa çözüm uzunluğu |');
    expect(md).toContain('## test (a) v1 — indeks ');
    expect(md).toContain('- Bölüm: normal; niyet: yer değiştirme');
    expect(md).toContain('- Karar adımları: adım 1 B: 1 seçenekten 1 en kısada');
    expect(md).toContain('- Gerçek veri (v1): 4 oyuncu, medyan deneme 2, ilk denemede geçme 50% (küçük örneklem).');
    const charts = difficultyCharts([e]);
    expect(Object.keys(charts).sort()).toEqual(['difficulty-curve.svg', 'difficulty-vs-attempts.svg', 'sim-pass.svg']);
    expect(charts['sim-pass.svg']).toContain('<svg');
    const j = toDifficultyJson([e], meta) as { levels: { index: number }[] };
    expect(JSON.parse(JSON.stringify(j))).toEqual(j);
    expect(j.levels[0]!.index).toBe(e.index);
  });

  it('doğrulanamayan ve çözümsüz level durum sütununda görünür', () => {
    const e = analyzeDifficulty(level, { simRuns: 5, maxStates: 1 });
    expect(e.flags).toContain('doğrulanamadı');
    const md = renderDifficultyReport([e], meta);
    expect(md).toContain('| doğrulanamadı |');
    expect(md).toContain('- uyarı: doğrulanamadı');
    expect(md).toMatch(/- En kısa çözüm doğrulanamadı: en az \d+ hamle\./);
    const u = analyzeDifficulty(board(['A.'], { A: 'red' }, { exits: [exit('e', 'blue', 'right', 1, 0)] }), { simRuns: 5 });
    expect(renderDifficultyReport([u], meta)).toContain('| ÇÖZÜMSÜZ |');
  });

  it('CSV okuyucu tırnak ve anahtar', () => {
    const rows = parseCsv('a,b,c\n1,"x, y","he said ""hi"""\n\n2,,z\n');
    expect(rows).toEqual([{ a: '1', b: 'x, y', c: 'he said "hi"' }, { a: '2', b: '', c: 'z' }]);
    const stats = realLevelStats('order,levelId,variant,version,players,attempts,medianAttempts,firstTryPass,smallSample\n1,L01,a,2,12,20,1.5,0.4,false\n');
    const s = stats.get(realKey('L01', 'a', 2))!;
    expect(s).toMatchObject({ players: 12, medianAttempts: 1.5, firstTryPass: 0.4, smallSample: false });
    expect(stats.get(realKey('L01', 'a', 1))).toBeUndefined();
  });
});

describe('stripCounters (önce/sonra ölçümü)', () => {
  it('ghostCounter alanlarını siler, başka alanı değiştirmez', () => {
    const lv = board(['AG'], { A: 'red', G: 'blue' }, { ghosts: ['G'], ghostCounters: { G: 2 }, exits: [exit('e', 'red', 'left', 0, 0), exit('g', 'blue', 'right', 1, 0)] });
    const rec = { ...lv, levelId: 'L08', order: 8, variant: 'a', version: 1, status: 'draft' as const, brief: { section: 'hard', intent: 'x' } };
    const out = stripCounters([rec]);
    expect(out[0]!.blocks.find((b) => b.id === 'G')!.ghostCounter).toBeUndefined();
    expect(out[0]!.blocks.find((b) => b.id === 'G')!.ghost).toBe(true);
    expect(out[0]!.brief).toEqual(rec.brief);
    expect(rec.blocks.find((b) => b.id === 'G')!.ghostCounter).toBe(2);
  });
});
