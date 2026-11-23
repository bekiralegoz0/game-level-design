import { describe, expect, it } from 'vitest';
import { validateLevel } from '../../src/levels/schema';
import { renderReport, reportHasBlockingProblem, solverMismatch, type LevelReport } from '../../src/levels/report';
import { solveOptimal, type OptimalResult } from '../../src/solver/optimal';
import { solveLevel } from '../../src/solver/solve';
import { board, exit } from '../helpers';

function reportFor(level: ReturnType<typeof board>, withOptimal: boolean): LevelReport {
  const validation = validateLevel(level);
  const r: LevelReport = { levelId: level.levelId, order: level.order, variant: level.variant, version: level.version, status: level.status, validation, solve: solveLevel(level) };
  if (withOptimal) r.optimal = solveOptimal(level);
  return r;
}

describe('levels:check raporu ve en kısa çözüm', () => {
  const level = board(['AB', '#.'], { A: 'blue', B: 'red' }, { exits: [exit('er', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 1, 0)] });

  it('--difficulty olmadan tablo eski sütunlarla kalır', () => {
    const md = renderReport([reportFor(level, false)], new Date(0));
    expect(md).not.toContain('En kısa');
    expect(md).toContain('| Taranan durum |');
  });

  it('--difficulty ile yeni sütunlar ve ayrıntılar gelir', () => {
    const md = renderReport([reportFor(level, true)], new Date(0));
    expect(md).toContain('| En kısa (hamle / yer değ.) | Karar adımı |');
    expect(md).toContain('| 3 / 1 | 1 |');
    expect(md).toContain('- En kısa çözüm: 3 hamle (1 yer değiştirme)');
    expect(md).toContain('- Karar adımı (çıkış yokken yer değiştirme): 1;');
    expect(md).toContain('- En kısa yol: B→(1,1), A↗, B↗');
    expect(md).toContain('- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 0/1/1 → 1/');
  });

  it('doğrulanamayan en kısa çözüm uyarıdır, engellemez; uyuşmazlık engeller', () => {
    const r = reportFor(level, true);
    const unverified: OptimalResult = { ...r.optimal!, status: 'unverified', moves: null, lowerBound: 2, path: [] };
    expect(reportHasBlockingProblem([{ ...r, optimal: unverified }])).toBe(false);
    expect(renderReport([{ ...r, optimal: unverified }], new Date(0))).toContain('- En kısa çözüm doğrulanamadı: en az 2 hamle');
    const mismatch: LevelReport = { ...r, optimal: { ...r.optimal!, status: 'unsolvable', moves: null, path: [] } };
    expect(solverMismatch(mismatch)).toBe(true);
    expect(reportHasBlockingProblem([mismatch])).toBe(true);
    expect(renderReport([mismatch], new Date(0))).toContain('HATA: açgözlü çözücü ile en kısa çözücü çözülebilirlikte uyuşmuyor');
  });
});
