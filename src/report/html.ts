// Sunum raporu: tek dosya HTML, print CSS (A4 dikey, her bölüm yeni sayfa), koyu zemin, grafikler açık panelde.
import { BOARD_COLORS, COLORS } from '../game/palette';
import type { ReportModel } from './model';
import { renderSections, SECTION_TITLES } from './sections';

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const css = (): string => `
@page { size: A4 portrait; margin: 0; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: ${BOARD_COLORS.wall}; color: #eef1ff; font-family: -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 12px; line-height: 1.45; }
body { padding: 0; }
.page { break-after: page; page-break-after: always; min-height: 296mm; padding: 14mm 12mm; }
.page:last-child { break-after: auto; page-break-after: auto; }
@media screen { .page { max-width: 210mm; margin: 0 auto; } }
h1 { font-size: 40px; margin: 0 0 8px; line-height: 1.1; }
h2 { font-size: 28px; margin: 0 0 14px; color: ${COLORS.yellow}; }
h3 { font-size: 15px; margin: 18px 0 6px; color: ${COLORS.blue}; }
p { margin: 0 0 8px; max-width: 170mm; }
.cover { display: flex; flex-direction: column; justify-content: center; }
.cover .sub { font-size: 20px; color: #b9c0e6; margin-bottom: 24px; }
.cover .meta { color: #8e96c4; }
.cover a, .meta a { color: ${COLORS.green}; }
.claim { font-size: 17px; max-width: 170mm; margin-bottom: 18px; }
.bigs { display: flex; gap: 24px; margin: 14px 0 22px; }
.big { flex: 1; background: ${BOARD_COLORS.floorInner}; border-radius: 12px; padding: 14px 16px; }
.big .n { font-size: 64px; font-weight: 700; line-height: 1; color: ${COLORS.green}; }
.big .l { margin-top: 6px; color: #b9c0e6; font-size: 13px; }
.panel { background: #fff; border-radius: 8px; padding: 8px; margin: 8px 0 14px; display: inline-block; }
.panel svg { display: block; max-width: 100%; height: auto; }
.row { display: flex; gap: 14px; align-items: flex-start; flex-wrap: wrap; }
table { border-collapse: collapse; width: 100%; max-width: 170mm; margin: 6px 0 12px; font-size: 11.5px; }
th, td { text-align: left; padding: 5px 8px; border-bottom: 1px solid #2f3660; vertical-align: top; }
th { color: #b9c0e6; font-weight: 600; }
code { font-family: "SF Mono", Menlo, monospace; font-size: 10.5px; background: ${BOARD_COLORS.floorInner}; padding: 1px 5px; border-radius: 4px; }
ul { margin: 4px 0 10px; padding-left: 18px; }
li { margin: 2px 0; }
.placeholder { border: 1.5px dashed ${COLORS.purple}; border-radius: 10px; padding: 14px 16px; margin: 10px 0; max-width: 170mm; }
.placeholder .t { font-weight: 700; color: ${COLORS.purple}; margin-bottom: 4px; }
.badge { display: inline-block; border-radius: 999px; padding: 2px 10px; font-size: 11px; font-weight: 600; background: ${BOARD_COLORS.floorInner}; color: ${COLORS.yellow}; }
.badge.on { color: ${COLORS.green}; }
.cards { display: flex; flex-wrap: wrap; gap: 8px; }
.card { background: #fff; border-radius: 8px; padding: 6px; width: 40mm; }
.card svg { width: 100%; height: auto; display: block; }
.card .cap { color: #1c2038; font-size: 10px; margin-top: 4px; }
.obst { display: flex; gap: 12px; }
.obst .o { flex: 1; background: ${BOARD_COLORS.floorInner}; border-radius: 10px; padding: 12px 14px; }
.obst .o .n { font-size: 16px; font-weight: 700; margin-bottom: 4px; }
.nexts { display: flex; gap: 12px; }
.nexts .x { flex: 1; background: ${BOARD_COLORS.floorInner}; border-radius: 10px; padding: 10px 12px; font-size: 11px; }
.nexts .x .t { font-weight: 700; color: ${COLORS.blue}; margin-bottom: 4px; }
.own { font-size: 15px; background: ${BOARD_COLORS.floorInner}; border-left: 4px solid ${COLORS.green}; padding: 12px 16px; border-radius: 0 10px 10px 0; max-width: 170mm; margin: 14px 0; }
.evidence { color: #b9c0e6; font-size: 11px; }
.pb { break-before: page; page-break-before: always; }
.mode-auto { color: ${COLORS.green}; font-weight: 600; }
.mode-manual { color: ${COLORS.yellow}; font-weight: 600; }
`;

/** Tek dosya: <!doctype html>, <style>, kapak + 10 <section>. */
export function renderReportHtml(m: ReportModel): string {
  const date = m.generatedAt.toISOString().slice(0, 10);
  const cover = `<section class="page cover">
<h1>Ghost Block: level hattı</h1>
<div class="sub">Brief'ten yayına, ölçümden ayara</div>
<div class="meta">${escapeHtml(date)}${m.gameUrl ? ` · Oyun: <a href="${escapeHtml(m.gameUrl)}">${escapeHtml(m.gameUrl)}</a>` : ''}</div>
<div class="meta" style="margin-top:28px">${SECTION_TITLES.map((t, i) => `${i + 1}. ${escapeHtml(t)}`).join(' &nbsp;·&nbsp; ')}</div>
</section>`;
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Ghost Block: level hattı</title>
<style>${css()}</style>
</head>
<body>
${cover}
${renderSections(m).join('\n')}
</body>
</html>
`;
}
