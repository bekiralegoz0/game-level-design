import { describe, expect, it } from 'vitest';
import { discrimination, discriminationConclusion, readExperiment, renderExperimentsMarkdown, type Experiment } from '../../src/report/discrimination';
import { dl } from './fixture';

const pair = (label: string, before: Parameters<typeof dl>[2], after: Parameters<typeof dl>[2]) => ({ label, before: dl('L13', 13, before), after: dl('L13', 13, after) });

describe('ayırt etme gücü', () => {
  const exp: Experiment = {
    name: 'Flip Door',
    obstacle: 'flip',
    pairs: [
      pair('L13 a', { index: 3, repositions: 1, lockShare: 0, simPass: { noisy25: 0.9, randomValid: 0.08, cautious: 0.95 } }, { index: 5, repositions: 2, lockShare: 0.3, simPass: { noisy25: 0.5, randomValid: 0.05, cautious: 0.9 } }),
      pair('L13 b', { index: 3, repositions: 1, lockShare: 0, simPass: { noisy25: 0.8, randomValid: 0.06, cautious: 0.9 } }, { index: 4, repositions: 1, lockShare: 0.2, simPass: { noisy25: 0.6, randomValid: 0.06, cautious: 0.9 } }),
    ],
  };
  const s = discrimination(exp);

  it('deney özeti: ortalama farklar ve ajan hükümleri', () => {
    expect(s.pairs).toBe(2);
    expect(s.deltaIndex).toBeCloseTo(1.5);
    expect(s.deltaRepositions).toBeCloseTo(0.5);
    expect(s.deltaLock).toBeCloseTo(0.25);
    expect(s.facts?.cellCode).toBe('r~');
    const noisy = s.agents.find((a) => a.agent === 'noisy25')!;
    expect(noisy.deltaPass).toBeCloseTo(-0.3);
    expect(noisy.verdict).toBe('ayırt ediyor');
    expect(noisy.agrees).toBe(true);
    const random = s.agents.find((a) => a.agent === 'randomValid')!;
    expect(random.verdict).toBe('ayırt etmiyor');
    expect(random.agrees).toBeNull();
    expect(s.agents.find((a) => a.agent === 'greedyExit')!.verdict).toBe('veri yok');
    expect(s.discriminating).toBe(1);
  });

  it('yön çözücüyle ters olursa işaretlenir', () => {
    const odd = discrimination({ ...exp, pairs: [pair('x', { index: 3, simPass: { noisy25: 0.5 } }, { index: 5, simPass: { noisy25: 0.9 } })] });
    expect(odd.agents.find((a) => a.agent === 'noisy25')!.agrees).toBe(false);
  });

  it('sonuç cümleleri: hepsinde, hiçbirinde, yalnız birinde', () => {
    const other = discrimination({ name: 'Sayaçlı Ghost', obstacle: 'counterGhost', pairs: [pair('L11 a', { index: 4.5, simPass: { noisy25: 0.87, randomValid: 0.1, cautious: 0.9 } }, { index: 5.8, simPass: { noisy25: 0.22, randomValid: 0.05, cautious: 0.4 } })] });
    const lines = discriminationConclusion([other, s]);
    expect(lines.some((l) => l.startsWith('Dalgın (%25)') && l.includes('hepsinde'))).toBe(true);
    expect(lines.some((l) => l.startsWith('Rastgele') && l.includes('tabanda'))).toBe(true);
    expect(lines.some((l) => l.startsWith('Temkinli') && l.includes('Sayaçlı Ghost deneyinde farkı görüyor'))).toBe(true);
    const ceiling = discrimination({ ...exp, pairs: [pair('x', { index: 3, simPass: { lookahead2: 1 } }, { index: 5, simPass: { lookahead2: 0.97 } })] });
    expect(discriminationConclusion([ceiling]).some((l) => l.startsWith('2 adım ileri bakan') && l.includes('iki durumda da buluyor'))).toBe(true);
  });

  it('deney okuması: kilit değişmediyse sıra ve yer değiştirme cümlesi', () => {
    expect(readExperiment(s)).toContain('Kilit payı 25 puan arttı');
    const noLock = discrimination({ ...exp, pairs: [pair('x', { index: 3, lockShare: 0, simPass: { noisy25: 1 } }, { index: 5, lockShare: 0, simPass: { noisy25: 0.2 } })] });
    expect(readExperiment(noLock)).toContain('Kilit payı değişmedi');
    expect(readExperiment(noLock)).toContain('geçme oranı 80 puan düştü');
  });

  it('markdown: iki tablo ve eşik notu; deney yoksa yer tutucu', () => {
    const md = renderExperimentsMarkdown([s]);
    expect(md).toContain('| Adım | Flip Door |');
    expect(md).toContain('| Hücre kodu | `r~` |');
    expect(md).toContain('| Dalgın (%25) | -30 puan | ayırt ediyor |');
    expect(md).toContain('Eşik');
    expect(renderExperimentsMarkdown([])).toContain('Henüz deney ölçümü yok');
  });
});
