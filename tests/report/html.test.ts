import { describe, expect, it } from 'vitest';
import { escapeHtml, renderReportHtml } from '../../src/report/html';
import { buildReport } from '../../src/report/model';
import { SECTION_TITLES } from '../../src/report/sections';
import { input } from './fixture';

const m = buildReport(input);

describe('rapor HTML', () => {
  it('kapak, 10 bölüm, print CSS, link', () => {
    const html = renderReportHtml({ ...m, gameUrl: 'https://ornek.netlify.app' });
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect((html.match(/<section class="page"/g) ?? []).length).toBe(10);
    expect(html).toContain('@page');
    expect(html).toContain('size: A4 portrait');
    expect(html).toContain('https://ornek.netlify.app');
    expect(html).toContain('Ghost Block: level hattı');
    expect(SECTION_TITLES).toHaveLength(10);
    for (const t of SECTION_TITLES) expect(html).toContain(escapeHtml(t));
  });

  it('eksik veri yer tutucu', () => {
    const html = renderReportHtml(buildReport({ ...input, difficultyNoCounter: null, summaries: [], real: null }));
    expect((html.match(/class="placeholder"/g) ?? []).length).toBe(3);
    expect(html).toContain('Henüz yok');
  });

  it('metin kaçırılır', () => {
    const html = renderReportHtml(buildReport({ ...input, levels: [{ ...input.levels[0]!, brief: { section: 'normal', intent: 'a < b & c' } }, ...input.levels.slice(1)] }));
    expect(html).toContain('a &lt; b &amp; c');
    expect(html).not.toContain('a < b & c');
  });

  it('dokuzuncu bölüm: tablo, zincir, sahiplik', () => {
    const html = renderReportHtml(m);
    expect(html).toContain('id="b9"');
    expect(html).toContain('npm run levels:generate');
    expect(html).toContain('Block Out level hattını');
    expect((html.match(/class="big"/g) ?? []).length).toBeGreaterThanOrEqual(6);
  });
});
