// levels:check raporu. Çözücü sonuçlarını Markdown tabloya döker.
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
  lines.push('| Sıra | Level | Varyant | Sürüm | Durum | Sonuç | Hamle | Açılışta çıkabilen | Ghost zorunlu | Taranan durum |');
  lines.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const r of reports) {
    const s = r.solve;
    lines.push(
      `| ${r.order ?? '-'} | ${r.levelId} | ${r.variant} | ${r.version ?? '-'} | ${r.status} | ${statusText(r)} | ${
        s?.status === 'solved' ? s.path.length : '-'
      } | ${s ? s.openingExitable : '-'} | ${s ? yesNo(s.ghostRequired) : '-'} | ${s ? s.statesExplored : '-'} |`,
    );
  }
  for (const r of reports) {
    const details: string[] = [];
    for (const e of r.validation.errors) details.push(`- HATA: ${e}`);
    for (const w of r.validation.warnings) details.push(`- uyarı: ${w}`);
    if (r.solve?.status === 'solved') {
      details.push(`- Seçenek eğrisi (her hamleden önce çıkabilen blok): ${r.solve.optionCurve.join(' → ')}`);
      details.push(`- Çözüm: ${r.solve.path.map((p) => (p.kind === 'exit' ? `${p.blockId}↗` : `${p.blockId}→(${p.x},${p.y})`)).join(', ')}`);
    }
    if (r.solve?.status === 'unverified') details.push(`- Çözücü sınırı aşıldı (${r.solve.statesExplored} durum). Level doğrulanamadı.`);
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
  return reports.some((r) => r.validation.errors.length > 0 || r.solve?.status === 'unsolvable' || r.solve?.status === 'invalid');
}

export function recordLabel(level: LevelRecord): string {
  return `${level.levelId}${level.variant ? ` (${level.variant})` : ''}`;
}
