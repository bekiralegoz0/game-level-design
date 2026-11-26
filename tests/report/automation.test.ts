import { describe, expect, it } from 'vitest';
import { automationContent } from '../../src/report/automation';

describe('otomasyon haritası ve sahiplik', () => {
  it('sayılar metne girer, tablo 10 satır, sahiplik cümlesi dar', () => {
    const c = automationContent({ commits: 100, tests: 402, srcLines: 12304, firstCommit: '2026-11-21', lastCommit: '2026-11-26', days: 6 }, 2, ['Ghost', 'Sayaçlı Ghost']);
    expect(c.big.map((b) => b.value)).toEqual(['100', '402', '6']);
    expect(c.rows).toHaveLength(10);
    expect(c.rows.filter((r) => r.mode === 'otomatik')).toHaveLength(6);
    expect(c.rows[0]!.command).toBe('npm run levels:check -- --difficulty');
    expect(c.rows.filter((r) => r.mode === 'elle').every((r) => r.command === null)).toBe(true);
    expect(c.aiMethod[0]).toBe('Kod yazmadan 6 günde 100 commit, 402 test, 12 bin satır.');
    expect(c.chain).toHaveLength(5);
    expect(c.chain.map((s) => s.title)).toEqual(['Ölçüm', 'Teşhis', 'Tasarım', 'Yan etki', 'Sonuç']);
    expect(c.next).toHaveLength(3);
    expect(c.cycle).toHaveLength(4);
    expect(c.ownership).toContain('Block Out level hattını');
    expect(c.limits[0]).toBe('Gerçek veri: 2 oyuncu; ölçüm sistemi iddia ediliyor, ölçüm sonucu değil.');
    expect(c.limits[2]).toBe('Block Out sözlüğünün yalnız 2 mekaniği: Ghost, Sayaçlı Ghost.');
  });
});
