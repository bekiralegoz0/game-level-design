// levels:check raporu. Çözücü sonuçlarını Markdown tabloya döker.
import type { OptimalResult } from '../solver/optimal';
import type { SolveResult } from '../solver/solve';
import type { LevelRecord, ValidationResult } from './schema';

export interface LevelReport {
  levelId: string;
  order: number | null;
  variant: string;
  version: number | null;
  status: string;
  validation: ValidationResult;
  solve: SolveResult | null;
  /** levels:check --difficulty ile dolar. */
  optimal?: OptimalResult | null;
}

/** Açgözlü çözücü ile en kısa çözücü çözülebilirlikte uyuşmuyor (ikisi de kesin sonuç verdiyse). */
export function solverMismatch(r: LevelReport): boolean {
  const o = r.optimal;
  const s = r.solve;
  if (!o || !s) return false;
  if (o.status === 'unverified' || s.status === 'unverified') return false;
  return (o.status === 'solved') !== (s.status === 'solved');
}

const fmtShare = (v: number | null): string => (v === null ? '-' : `${Math.round(v * 100)}%`);
const fmtOrders = (o: OptimalResult): string => {
  if (o.optimalExitOrders === null) return '-';
  const n = o.optimalExitOrders >= 1e12 ? '≥ 1e12' : String(o.optimalExitOrders);
  return `${n}${o.exitOrdersExact ? '' : ' (üst sınır)'} / en fazla ${o.maxExitOrders}`;
};

function optimalCell(o: OptimalResult | null | undefined): string {
  if (!o) return '-';
  switch (o.status) {
    case 'solved':
      return `${o.moves} / ${o.repositions}`;
    case 'unverified':
      return `≥ ${o.lowerBound}`;
    case 'unsolvable':
      return 'ÇÖZÜLEMİYOR';
    case 'invalid':
      return 'HATALI';
  }
}

const yesNo = (v: boolean | null): string => (v === null ? 'doğrulanamadı' : v ? 'evet' : 'hayır');

function statusText(r: LevelReport): string {
  if (r.validation.errors.length > 0) return 'HATALI';
  if (!r.solve) return '-';
  switch (r.solve.status) {
    case 'solved':
      return 'çözülebilir';
    case 'unsolvable':
      return 'ÇÖZÜLEMİYOR';
    case 'unverified':
      return 'doğrulanamadı';
    case 'invalid':
      return 'HATALI';
  }
}

export function renderReport(reports: LevelReport[], generatedAt: Date): string {
  const lines: string[] = [];
  lines.push('# Level raporu');
  lines.push('');
  lines.push(`Üretim: ${generatedAt.toISOString()}`);
  lines.push('');
  const withOptimal = reports.some((r) => r.optimal);
  lines.push(
    '| Sıra | Level | Varyant | Sürüm | Durum | Sonuç | Hamle | Açılışta çıkabilen | Ghost zorunlu | Taranan durum |' +
      (withOptimal ? ' En kısa (hamle / yer değ.) | Karar adımı |' : ''),
  );
  lines.push('|---|---|---|---|---|---|---|---|---|---|' + (withOptimal ? '---|---|' : ''));
  for (const r of reports) {
    const s = r.solve;
    const o = r.optimal;
    lines.push(
      `| ${r.order ?? '-'} | ${r.levelId} | ${r.variant} | ${r.version ?? '-'} | ${r.status} | ${statusText(r)} | ${
        s?.status === 'solved' ? s.path.length : '-'
      } | ${s ? s.openingExitable : '-'} | ${s ? yesNo(s.ghostRequired) : '-'} | ${s ? s.statesExplored : '-'} |` +
        (withOptimal ? ` ${optimalCell(o)} | ${o?.status === 'solved' ? o.decisionSteps : '-'} |` : ''),
    );
  }
  const fmtStep = (p: { blockId: string; kind: string; x?: number; y?: number }): string => (p.kind === 'exit' ? `${p.blockId}↗` : `${p.blockId}→(${p.x},${p.y})`);
  for (const r of reports) {
    const details: string[] = [];
    for (const e of r.validation.errors) details.push(`- HATA: ${e}`);
    for (const w of r.validation.warnings) details.push(`- uyarı: ${w}`);
    if (solverMismatch(r)) details.push('- HATA: açgözlü çözücü ile en kısa çözücü çözülebilirlikte uyuşmuyor; kural motoru ya da çözücü hatası.');
    if (r.solve?.status === 'solved') {
      details.push(`- Seçenek eğrisi (her hamleden önce çıkabilen blok): ${r.solve.optionCurve.join(' → ')}`);
      details.push(`- Çözüm: ${r.solve.path.map(fmtStep).join(', ')}`);
    }
    if (r.solve?.status === 'unverified') details.push(`- Çözücü sınırı aşıldı (${r.solve.statesExplored} durum). Level doğrulanamadı.`);
    const o = r.optimal;
    if (o?.status === 'solved') {
      const greedy = r.solve?.status === 'solved' ? `; açgözlü çözüm ${r.solve.path.length} hamle` : '';
      details.push(`- En kısa çözüm: ${o.moves} hamle (${o.repositions} yer değiştirme)${greedy}. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.`);
      if (o.scanComplete) {
        details.push(
          `- Karar adımı (çıkış yokken yer değiştirme): ${o.decisionSteps}; zorunlu hamle payı ${fmtShare(o.forcedShare)}; en az ghost geçişi ${o.minGhostPasses ?? '-'}; sıra serbestliği ${fmtShare(o.orderFreedom)} (farklı çıkış sırası ${fmtOrders(o)}); en kısa çözümde kalan durum ${o.optimalStates}.`,
        );
      } else {
        details.push(`- Karar adımı (çıkış yokken yer değiştirme): ${o.decisionSteps}. Optimal DAG taraması tamamlanamadı (${o.scanStates} durum); sıra ve seçenek sayıları yok.`);
      }
      details.push(`- En kısa yol: ${o.path.map(fmtStep).join(', ')}`);
      details.push(`- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): ${o.steps.map((st) => `${st.exitsAvailable}/${st.movesAvailable}/${st.optimalMoves ?? '?'}`).join(' → ')}`);
    }
    if (o?.status === 'unverified') details.push(`- En kısa çözüm doğrulanamadı: en az ${o.lowerBound} hamle (${o.statesExpanded} durum).`);
    if (o?.status === 'invalid') details.push(`- HATA: en kısa çözücü: ${o.error ?? ''}`);
    if (details.length > 0) {
      lines.push('');
      lines.push(`## ${r.levelId} (${r.variant})`);
      lines.push('');
      lines.push(...details);
    }
  }
  lines.push('');
  return lines.join('\n');
}

export function reportHasBlockingProblem(reports: LevelReport[]): boolean {
  return reports.some(
    (r) =>
      r.validation.errors.length > 0 ||
      r.solve?.status === 'unsolvable' ||
      r.solve?.status === 'invalid' ||
      r.optimal?.status === 'unsolvable' ||
      r.optimal?.status === 'invalid' ||
      solverMismatch(r),
  );
}

export function recordLabel(level: LevelRecord): string {
  return `${level.levelId}${level.variant ? ` (${level.variant})` : ''}`;
}
