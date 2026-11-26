import { describe, expect, it } from 'vitest';
import { makeEvaluator } from '../../src/generate/pool';
import { buildCandidate } from '../../src/generate/place';
import { parseSpec } from '../../src/generate/spec';
import { mulberry32 } from '../../src/sim/rng';

const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 5, height: 6, blocks: [8, 11], colors: [2, 2] }).spec!;

describe('makeEvaluator', () => {
  it('seri ve paralel aynı sonucu verir', async () => {
    const levels = [1, 2, 3, 4].map((s) => buildCandidate(mulberry32(s), spec)).filter((l): l is NonNullable<typeof l> => l !== null);
    expect(levels.length).toBeGreaterThan(0);
    const serial = makeEvaluator(spec, { jobs: 1, simRuns: 10, timeLimitMs: 5000 });
    const par = makeEvaluator(spec, { jobs: 2, simRuns: 10, timeLimitMs: 5000 });
    const a = await serial(levels);
    const b = await par(levels);
    await par.close();
    await serial.close();
    expect(b.map((e) => [e.stage, e.fitness, e.level.timeLimitSec])).toEqual(a.map((e) => [e.stage, e.fitness, e.level.timeLimitSec]));
  }, 30_000);
});
