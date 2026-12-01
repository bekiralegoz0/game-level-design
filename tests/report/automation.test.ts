import { describe, expect, it } from 'vitest';
import { automationContent } from '../../src/report/automation';

describe('otomasyon haritası ve sahiplik', () => {
  const c = automationContent({ commits: 100, tests: 402, srcLines: 12304, firstCommit: '2026-11-21', lastCommit: '2026-11-26', days: 6 }, 2, ['Ghost', 'Sayaçlı Ghost']);

  it('büyük sayılar: test, otomatik adım, elle adım; süre ve yapay zeka geçmez', () => {
    expect(c.big.map((b) => b.label)).toEqual(['otomatik kontrol (test)', 'otomatik adım', 'elle adım']);
    expect(c.big.map((b) => b.value)).toEqual(['402', String(c.rows.filter((r) => r.mode === 'otomatik').length), String(c.rows.filter((r) => r.mode === 'elle').length)]);
    const text = JSON.stringify(c).toLowerCase();
    // Proje süresi ve yapay zeka ifadeleri geçmez; 'gün' yalnız büyük sayı etiketi olarak yasak.
    expect(text).not.toMatch(/yapay zeka|kod yazmadan|günde|commit/);
    expect(c.big.some((b) => b.label === 'gün')).toBe(false);
  });

  it('bugünkü tablo 10 satır, komutlar yerinde', () => {
    expect(c.rows).toHaveLength(10);
    expect(c.rows.filter((r) => r.mode === 'otomatik')).toHaveLength(6);
    expect(c.rows[0]!.command).toBe('npm run levels:check -- --difficulty');
    expect(c.rows.filter((r) => r.mode === 'elle').every((r) => r.command === null)).toBe(true);
  });

  it('canlıda otomasyon haritası: en az 6 madde, her biri tetik / bugün / canlıda / ölçüt taşır', () => {
    expect(c.production.length).toBeGreaterThanOrEqual(6);
    for (const p of c.production) {
      expect(p.title.length).toBeGreaterThan(5);
      expect(p.trigger.length).toBeGreaterThan(5);
      expect(p.today.length).toBeGreaterThan(5);
      expect(p.live.length).toBeGreaterThan(5);
      expect(p.measure.length).toBeGreaterThan(5);
    }
    expect(c.production.map((p) => p.title)).toContain('Yayın kapısı');
  });

  it('yapılanlar ve iterasyonlar: en az 6 adım, her adımda neden ve sonuç', () => {
    expect(c.iterations.length).toBeGreaterThanOrEqual(6);
    for (const i of c.iterations) {
      expect(i.title.length).toBeGreaterThan(3);
      expect(i.why.length).toBeGreaterThan(10);
      expect(i.result.length).toBeGreaterThan(10);
    }
    expect(c.iterations.some((i) => i.title.includes('Sayaçlı Ghost'))).toBe(true);
    expect(c.iterations.some((i) => i.title.includes('Üretici'))).toBe(true);
  });

  it('sahiplik cümlesi ve dürüst sınırlar', () => {
    expect(c.ownership).toContain('Block Out level hattını');
    expect(c.limits[0]).toBe('Gerçek oyuncu verisi şimdilik 2 oyuncudan ibaret. Bu dosyada iddia ettiğim şey ölçüm sistemi, henüz ölçüm sonucu değil.');
    expect(c.limits.some((l) => l.includes('Ghost, Sayaçlı Ghost'))).toBe(true);
  });
});
