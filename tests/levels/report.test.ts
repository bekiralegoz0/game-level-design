import { describe, expect, it } from 'vitest';
import { validateLevel } from '../../src/levels/schema';
import { renderReport, reportHasBlockingProblem, solverMismatch, type LevelReport } from '../../src/levels/report';
import { gateStructure } from '../../src/solver/gates';
import { solveOptimal, type OptimalResult } from '../../src/solver/optimal';
import { scanOrders } from '../../src/solver/orders';
import { solveLevel } from '../../src/solver/solve';
import { runAllAgents } from '../../src/sim/run';
import { board, exit } from '../helpers';

function reportFor(level: ReturnType<typeof board>, withOptimal: boolean, withOrders = false): LevelReport {
  const validation = validateLevel(level);
  const r: LevelReport = { levelId: level.levelId, order: level.order, variant: level.variant, version: level.version, status: level.status, validation, solve: solveLevel(level) };
  if (withOptimal) r.optimal = solveOptimal(level);
  if (withOrders) {
    r.orders = scanOrders(level);
    r.gates = gateStructure(level, r.orders);
  }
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

  it('sıra grafiği ve kapılar rapora girer; tam taramadaki ölü uç engeller', () => {
    const ice = board(['A..', 'B..'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0, 1, 1), exit('eb', 'blue', 'left', 0, 1)] });
    const r = reportFor(ice, true, true);
    const md = renderReport([r], new Date(0));
    expect(md).toContain('| Sıra serbestliği | Ölü uç |');
    expect(md).toContain('| 0% | 0 |');
    expect(md).toContain('- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 1 farklı sıra / en fazla 2;');
    expect(md).toContain('- Zorunlu öncelikler (her sırada): B → A');
    expect(md).toContain('- En erken çıkış (önce kaç blok çıkmalı): A 1');
    expect(md).toContain('- Kapılar (bölge sayısı 1):');
    expect(md).toContain('  - ea (Ice Door, kırmızı, sayaç 1): bölge 1, bölgede arz 1 (B), borç 0, açılabilir: evet; ardında: A; açıldığı anda her sırada çıkmış: B; çıkmış olabilir: B');
    expect(reportHasBlockingProblem([r])).toBe(false);
    const locked: LevelReport = { ...r, orders: { ...r.orders!, fullScan: true, deadEnds: [['B']] } };
    expect(reportHasBlockingProblem([locked])).toBe(true);
    expect(renderReport([locked], new Date(0))).toContain('HATA: kilit (tam taramada ölü uç): {B}');
    const bounded: LevelReport = { ...r, orders: { ...r.orders!, deadEnds: [['B']] } };
    expect(reportHasBlockingProblem([bounded])).toBe(false);
    expect(renderReport([bounded], new Date(0))).toContain("uyarı: 1 durumda 2'den çok yer değiştirme gerekiyor: {B}");
  });

  it('simüle oyuncu özetleri tabloya ve ayrıntılara girer', () => {
    const r = reportFor(level, true);
    r.sims = runAllAgents(level, { runs: 10, seed: 1, optimalMoves: 3 });
    const md = renderReport([r], new Date(0));
    expect(md).toContain('| Sim geçme (açgözlü / dalgın 25% / rastgele / ileri bakış 2 / temkinli) |');
    expect(md).toMatch(/\| 100% \/ \d+% \/ \d+% \/ 100% \/ 100% \|/);
    expect(md).toContain('- Simüle oyuncular (10 koşu, süre modeli varsayılan):');
    expect(md).toContain('  - açgözlü: geçme 100%, medyan hamle 3 (en kısadan +0), medyan süre');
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
