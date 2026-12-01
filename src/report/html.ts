// Sunum raporu: tek dosya HTML, print CSS (A4 dikey, her bölüm yeni sayfa), beyaz zemin, grafikler panelde.
import type { ReportModel } from './model';
import { renderSections, SECTION_TITLES } from './sections';

/** Kapak başlığı: çalışmanın tamamını söyler (hat, ölçüm, üretici, deneyler, otomasyon). */
export const REPORT_TITLE = 'Block Out için bir level hattı: üretim, ölçüm ve iki engel deneyi';
export const REPORT_SUBTITLE =
  "Ghost Block prototipiyle brief'ten yayına uçtan uca bir level hattı kurdum: üretici aday level'lar çıkarıyor, çözücü ve simüle oyuncular zorluğu ölçüyor, iki engel fikri aynı hattan geçip önce/sonra ölçümüyle karşılaştırılıyor, gerçek oyuncu verisi ve canlıda nelerin otomatikleşeceği haritası aynı dosyada.";

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const css = (): string => `
@page { size: A4 portrait; margin: 0; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #ffffff; color: #1c2038; font-family: -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 12px; line-height: 1.5; }
body { padding: 0; }
.page { break-after: page; page-break-after: always; min-height: 296mm; padding: 16mm 14mm; background: #ffffff; }
.page:last-child { break-after: auto; page-break-after: auto; }
@media screen { .page { max-width: 210mm; margin: 0 auto; } }
h1 { font-size: 36px; margin: 0 0 10px; line-height: 1.15; color: #1c2038; }
h2 { font-size: 26px; margin: 0 0 14px; color: #1f3a8a; }
h3 { font-size: 15px; margin: 18px 0 6px; color: #1f3a8a; }
p { margin: 0 0 9px; max-width: 170mm; }
.cover { display: flex; flex-direction: column; justify-content: center; }
.cover .sub { font-size: 17px; color: #3b4266; margin-bottom: 24px; max-width: 170mm; line-height: 1.5; }
.cover .meta { color: #5b6283; }
.cover a, .meta a { color: #1f5fbf; }
.claim { font-size: 17px; max-width: 170mm; margin-bottom: 18px; }
.bigs { display: flex; gap: 20px; margin: 14px 0 22px; }
.big { flex: 1; background: #f3f4f8; border-radius: 12px; padding: 14px 16px; }
.big .n { font-size: 56px; font-weight: 700; line-height: 1; color: #1f3a8a; }
.big .l { margin-top: 6px; color: #3b4266; font-size: 13px; }
.panel { background: #fff; border: 1px solid #e3e6ef; border-radius: 8px; padding: 8px; margin: 8px 0 14px; display: inline-block; }
.panel svg { display: block; max-width: 100%; height: auto; }
.row { display: flex; gap: 14px; align-items: flex-start; flex-wrap: wrap; }
table { border-collapse: collapse; width: 100%; max-width: 170mm; margin: 6px 0 12px; font-size: 11.5px; }
th, td { text-align: left; padding: 5px 8px; border-bottom: 1px solid #e3e6ef; vertical-align: top; }
th { color: #3b4266; font-weight: 600; }
code { font-family: "SF Mono", Menlo, monospace; font-size: 10.5px; background: #eef0f6; padding: 1px 5px; border-radius: 4px; }
ul { margin: 4px 0 10px; padding-left: 18px; }
li { margin: 3px 0; }
.placeholder { border: 1.5px dashed #8b5cf6; border-radius: 10px; padding: 14px 16px; margin: 10px 0; max-width: 170mm; }
.placeholder .t { font-weight: 700; color: #6d28d9; margin-bottom: 4px; }
.badge { display: inline-block; border-radius: 999px; padding: 2px 10px; font-size: 11px; font-weight: 600; background: #eef0f6; color: #8a6d00; }
.badge.on { color: #1a7f4b; }
.cards { display: flex; flex-wrap: wrap; gap: 8px; }
.card { background: #fff; border: 1px solid #e3e6ef; border-radius: 8px; padding: 6px; width: 40mm; }
.card svg { width: 100%; height: auto; display: block; }
.card .cap { color: #1c2038; font-size: 10px; margin-top: 4px; }
.obst { display: flex; gap: 12px; }
.obst .o { flex: 1; background: #f3f4f8; border-radius: 10px; padding: 12px 14px; }
.obst .o .n { font-size: 16px; font-weight: 700; margin-bottom: 4px; }
.nexts { display: flex; gap: 12px; }
.nexts .x { flex: 1; background: #f3f4f8; border-radius: 10px; padding: 10px 12px; font-size: 11px; }
.nexts .x .t { font-weight: 700; color: #1f3a8a; margin-bottom: 4px; }
.own { font-size: 15px; background: #f3f4f8; border-left: 4px solid #1a7f4b; padding: 12px 16px; border-radius: 0 10px 10px 0; max-width: 170mm; margin: 14px 0; }
.evidence { color: #3b4266; font-size: 11px; }
.mode-auto { color: #1a7f4b; font-weight: 600; }
.mode-manual { color: #8a6d00; font-weight: 600; }
`;

/** Tek dosya: <!doctype html>, <style>, kapak + 10 <section>. */
export function renderReportHtml(m: ReportModel): string {
  const date = m.generatedAt.toISOString().slice(0, 10);
  const cover = `<section class="page cover">
<h1>${escapeHtml(REPORT_TITLE)}</h1>
<div class="sub">${escapeHtml(REPORT_SUBTITLE)}</div>
<div class="meta">${escapeHtml(date)}${m.gameUrl ? ` · Oyun: <a href="${escapeHtml(m.gameUrl)}">${escapeHtml(m.gameUrl)}</a>` : ''}</div>
<div class="meta" style="margin-top:28px">${SECTION_TITLES.map((t, i) => `${i + 1}. ${escapeHtml(t)}`).join(' &nbsp;·&nbsp; ')}</div>
</section>`;
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>${escapeHtml(REPORT_TITLE)}</title>
<style>${css()}</style>
</head>
<body>
${cover}
${renderSections(m).join('\n')}
</body>
</html>
`;
}
