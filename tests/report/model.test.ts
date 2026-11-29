import { describe, expect, it } from 'vitest';
import { realKey } from '../../src/analysis/csv';
import { buildReport, mechanicsPresent } from '../../src/report/model';
import { board, exit } from '../helpers';
import type { DifficultyFile } from '../../src/levels/difficulty';
import { dl, input, rec, row, summary } from './fixture';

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

  it('deneyler: sayaçlı ghost otomatik, sunum.json deneyleri dosyadan; Flip Door motorda', () => {
    expect(m.experiments.map((e) => e.name)).toEqual(['Sayaçlı Ghost']);
    expect(m.experiments[0]!.summary.deltaIndex).toBeCloseTo(2.2);
    const withFlip: DifficultyFile = { generatedAt: 't', weightsSource: 'default', levels: [dl('L13', 13, { index: 6, lockShare: 0.3, simPass: { noisy25: 0.4 } })] };
    const withoutFlip: DifficultyFile = { generatedAt: 't', weightsSource: 'default', levels: [dl('L13', 13, { index: 4, lockShare: 0, simPass: { noisy25: 0.9 } })] };
    const m2 = buildReport({ ...input, experiments: [{ name: 'Flip Door', obstacle: 'flip', with: withFlip, without: withoutFlip }] });
    expect(m2.experiments.map((e) => e.name)).toEqual(['Sayaçlı Ghost', 'Flip Door']);
    expect(m2.experiments[1]!.pairs[0]!.label).toBe('L13 a v1');
    expect(m2.experiments[1]!.summary.agents.find((a) => a.agent === 'noisy25')!.verdict).toBe('ayırt ediyor');
    expect(m2.obstacles.find((o) => o.key === 'flip')!.inEngine).toBe(true);
    expect(m2.automation.iterations.some((i) => i.title.includes('Flip Door') && i.result.includes('1 tahtada'))).toBe(true);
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
    expect(m.obstacles.map((o) => o.key)).toEqual(['flip', 'arrow', 'lockKey', 'fixed']);
    expect(m.obstacles.filter((o) => !o.inEngine).map((o) => o.key)).toEqual(['arrow', 'lockKey', 'fixed']);
    expect(m.pipeline[0]).toBe('Sheet');
  });
});
