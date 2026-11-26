import { describe, expect, it } from 'vitest';
import { evaluateCandidate } from '../../src/generate/evaluate';
import { difficultyFileFrom, nextVariants, renderCandidatesMarkdown, summarize, toRecords } from '../../src/generate/output';
import { buildCandidate } from '../../src/generate/place';
import { generate } from '../../src/generate/search';
import { parseSpec } from '../../src/generate/spec';
import type { LevelRecord } from '../../src/levels/schema';
import { mulberry32 } from '../../src/sim/rng';

const baseSpec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 5, height: 6, blocks: [8, 11], colors: [2, 3] }).spec!;
const lvl: LevelRecord = buildCandidate(mulberry32(1), baseSpec)!;

describe('output', () => {
  it('nextVariants mevcut varyantlardan sonra devam eder', () => {
    const ex = ['a', 'b', 'c'].map((v) => ({ ...lvl, levelId: 'L07', variant: v }));
    expect(nextVariants(ex, 'L07', 2)).toEqual(['d', 'e']);
    expect(nextVariants([], 'L13', 2)).toEqual(['a', 'b']);
  });
  it('toRecords, summarize ve renderCandidatesMarkdown', async () => {
    // Küçük tahta ve geniş bantlar: bir iki aday huniden geçsin.
    const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 5, height: 6, blocks: [8, 11], colors: [2, 3], candidates: 8, keep: 2, rounds: 0, targets: { repositions: [0, 4], indexBand: [0, 10], simNoisyPass: [0, 1], timeBand: [0, 100] } }).spec!;
    const result = await generate(spec, { evaluate: async (ls) => ls.map((level) => evaluateCandidate(level, spec, { simRuns: 10 })), now: () => 0 });
    expect(result.kept.length).toBeGreaterThan(0);
    const records = toRecords(result, []);
    expect(records.map((r) => r.variant)).toEqual(['a', 'b'].slice(0, records.length));
    expect(records[0]!.brief!.intent).toBe('üretici: t, seed 1');
    expect(records[0]!.brief!.notes).toContain('uygunluk');
    expect(records[0]!.status).toBe('draft');
    const summary = summarize(result, records, 'now');
    expect(summary.funnel['schema']!.in).toBe(result.candidates);
    expect(summary.kept.length).toBe(records.length);
    const difficulty = difficultyFileFrom(result, records);
    const { markdown, svgs } = renderCandidatesMarkdown(records, difficulty, summary, 't-1');
    expect(markdown).toContain('| Aşama |');
    expect(markdown).toContain('## 7. L07 a v1');
    expect(svgs.length).toBe(records.length);
    // Adaylar birbirinin A/B varyantı değil; kardeş karşılaştırma uyarısı çıkmamalı.
    expect(markdown).not.toContain('variant.diff');
  }, 30_000);
});
