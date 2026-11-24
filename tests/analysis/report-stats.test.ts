import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCheckContext, hasBlocking, runChecks, type Finding } from '../../src/analysis/checks';
import { buildStats, compareGroups } from '../../src/analysis/compare';
import { splitTest, type AnalysisEvent } from '../../src/analysis/metrics';
import { buildAnalysis, renderReport } from '../../src/analysis/report';
import { fmtP, renderChecksSection, renderComparisonBlock } from '../../src/analysis/report-stats';
import type { LevelRecord } from '../../src/levels/schema';

const fixture = JSON.parse(readFileSync(resolve('tests/fixtures/events-sample.json'), 'utf8')) as { levels: LevelRecord[]; events: Record<string, unknown>[] };

describe('CI fixture: tests/fixtures/events-sample.json', () => {
  const ctx = buildCheckContext(fixture.events, fixture.levels, Date.parse('2030-01-01T00:00:00Z'));
  const findings = runChecks(ctx);

  it('temiz: hata ve uyarı yok, --strict 0 ile çıkar', () => {
    expect(hasBlocking(findings)).toBe(false);
    expect(findings.filter((f) => f.severity === 'warn' && f.count > 0)).toEqual([]);
  });

  it('varyant ve sürüm karşılaştırması üretir', () => {
    const { real } = splitTest(ctx.everything);
    const stats = buildStats(real, fixture.levels, new Date('2026-11-24T00:00:00Z'));
    expect(stats.variants.map((b) => b.levelId)).toEqual(['L02']);
    expect(stats.versions.map((b) => [b.levelId, b.variant])).toEqual([['L01', 'a']]);
    expect(stats.variants[0]!.tier).toBe('preliminary');
    const md = renderReport(buildAnalysis(real, 0, fixture.levels, new Date('2026-11-24T00:00:00Z')), { tempo: {} }, { checks: findings, stats });
    const order = ['## Veri kalitesi', '## Level bazında', '## Kesitler', '## Varyant karşılaştırması', '## Sürüm karşılaştırması', '## Huni', '## Level içi tempo'].map((h) => md.indexOf(h));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(md).toContain('Temiz: hata ve uyarı yok.');
    expect(md).toContain('### L02 (sıra 2): a, b — katman: ön sonuç');
    expect(md).toContain('En eski (v1) ve en yeni (v2) sürüm:');
    expect(md).toContain('Gerekli oyuncu sayısı');
  });
});

describe('rapor bölümleri', () => {
  const f = (over: Partial<Finding>): Finding => ({ name: 'x.y', title: 'Başlık', severity: 'error', count: 0, total: 10, examples: [], ...over });

  it('veri kalitesi: hata sayısı, durum etiketleri ve örnekler', () => {
    const md = renderChecksSection([f({ count: 2, examples: ['abc12345 L01a#1 ts=1 (eksik: order)'] }), f({ name: 'w', severity: 'warn', count: 1 }), f({ name: 'i', severity: 'info', note: 'bilgi notu' }), f({ name: 'ok' })]).join('\n');
    expect(md).toContain('1 hata, 1 uyarı');
    expect(md).toContain('| **HATA** | 2 / 10 | örnek: abc12345 L01a#1 ts=1 (eksik: order) |');
    expect(md).toContain('| uyarı | 1 / 10 |');
    expect(md).toContain('| bilgi | 0 / 10 | bilgi notu |');
    expect(md).toContain('| temiz | 0 / 10 |');
    expect(md).toContain('--strict');
  });

  it('betimleyici blokta aralık ve p yerine tire, uyarı satırı', () => {
    const ev = (player: string, result: 'win' | 'fail_time', variant: string): AnalysisEvent[] => [
      { ts: 1, playerId: player, sessionId: 's', build: 'b', isTest: false, experienced: null, event: 'level_start', levelId: 'L05', levelVersion: 1, variant, order: 5, attemptNo: 1, exitTimesMs: [] },
      { ts: 2, playerId: player, sessionId: 's', build: 'b', isTest: false, experienced: null, event: 'level_end', levelId: 'L05', levelVersion: 1, variant, order: 5, attemptNo: 1, result, durationMs: 5000, moves: 3, timeLeftMs: 0, blocksLeft: result === 'win' ? 0 : 1, exitTimesMs: [], preTouchMs: null, lastGateOpenMs: null, ghostPasses: 0 },
    ];
    const block = compareGroups(
      [
        { label: 'a', version: 1, events: [...ev('p1', 'win', 'a'), ...ev('p2', 'fail_time', 'a')] },
        { label: 'b', version: 1, events: [...ev('p3', 'win', 'b')] },
      ],
      { kind: 'variant', levelId: 'L05', order: 5 },
    );
    const md = renderComparisonBlock(block).join('\n');
    expect(md).toContain('katman: yalnızca betimleyici');
    expect(md).toContain('| a | v1 | 2 | 50% (1/2) | – |');
    expect(md).toContain('| a – b | -50 puan | – | – | – |');
    expect(md).toContain('> En küçük grupta 1 oyuncu');
    expect(md).not.toContain('Fisher kesin testi');
  });

  it('p değeri biçimi', () => {
    expect(fmtP(null)).toBe('–');
    expect(fmtP(0.0004)).toBe('< 0.001');
    expect(fmtP(0.0456)).toBe('0.046');
  });
});
