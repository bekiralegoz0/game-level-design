import { describe, expect, it } from 'vitest';
import { escapeHtml, renderReportHtml } from '../../src/report/html';
import { buildReport } from '../../src/report/model';
import { SECTION_TITLES } from '../../src/report/sections';
import { input, rec } from './fixture';

const m = buildReport(input);

describe('rapor HTML', () => {
  it('kapak, 10 bölüm, print CSS, link', () => {
    const html = renderReportHtml({ ...m, gameUrl: 'https://ornek.netlify.app' });
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect((html.match(/id="b\d+"/g) ?? []).length).toBe(10);
    expect(html).toContain('@page');
    expect(html).toContain('size: A4 portrait');
    expect(html).toContain('https://ornek.netlify.app');
    expect(html).toContain('Block Out için bir level hattı');
    expect(SECTION_TITLES).toHaveLength(10);
    for (const t of SECTION_TITLES) expect(html).toContain(escapeHtml(t));
  });

  it('eksik veri yer tutucu', () => {
    const html = renderReportHtml(buildReport({ ...input, difficultyNoCounter: null, summaries: [], real: null }));
    // Önce/sonra, ajan karşılaştırması, üretici hunisi, gerçek veri.
    expect((html.match(/class="placeholder"/g) ?? []).length).toBe(4);
    expect(html).toContain('Henüz yok');
  });

  it('metin kaçırılır', () => {
    const html = renderReportHtml(buildReport({ ...input, levels: [{ ...input.levels[0]!, brief: { section: 'normal', intent: 'a < b & c' } }, ...input.levels.slice(1)] }));
    expect(html).toContain('a &lt; b &amp; c');
    expect(html).not.toContain('a < b & c');
  });

  it('devam sayfaları ayrı section: 9. bölümün ikinci yarısı ve 8 karttan sonrası', () => {
    const html = renderReportHtml(m);
    expect(html).not.toContain('class="pb"');
    const b9 = html.indexOf('id="b9"');
    const b10 = html.indexOf('id="b10"');
    expect(html.slice(b9, b10)).toContain('<section class="page cont">');
    const many = buildReport({ ...input, levels: Array.from({ length: 11 }, (_, i) => rec(`L${String(i + 1).padStart(2, '0')}`, i + 1)) });
    const h2 = renderReportHtml(many);
    const b7 = h2.indexOf('id="b7"');
    const b8 = h2.indexOf('id="b8"');
    expect((h2.slice(b7, b8).match(/<section class="page cont">/g) ?? []).length).toBe(1);
    expect((h2.slice(b7, b8).match(/class="card"/g) ?? []).length).toBe(11);
  });

  it('dokuzuncu bölüm: tablo, zincir, sahiplik', () => {
    const html = renderReportHtml(m);
    expect(html).toContain('id="b9"');
    expect(html).toContain('npm run levels:generate');
    expect(html).toContain('Block Out level hattını');
    expect((html.match(/class="big"/g) ?? []).length).toBeGreaterThanOrEqual(6);
  });
});
