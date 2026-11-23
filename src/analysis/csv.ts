// Küçük CSV okuyucu (tırnak ve çift tırnak kaçışı). analysis/levels.csv'den gerçek medyanları almak için.

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  const head = rows.shift() ?? [];
  return rows
    .filter((r) => r.some((c) => c !== ''))
    .map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

export interface RealLevelStats {
  levelId: string;
  variant: string;
  version: number;
  players: number;
  attempts: number;
  medianAttempts: number | null;
  firstTryPass: number | null;
  winDurationMedianMs: number | null;
  winMovesMedian: number | null;
  smallSample: boolean;
}

const num = (v: string | undefined): number | null => (v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);

/** analysis/levels.csv satırlarını levelId/variant/version anahtarıyla okur. */
export function realLevelStats(text: string): Map<string, RealLevelStats> {
  const out = new Map<string, RealLevelStats>();
  for (const r of parseCsv(text)) {
    if (!r.levelId) continue;
    const version = num(r.version) ?? 0;
    const stats: RealLevelStats = {
      levelId: r.levelId,
      variant: r.variant ?? '',
      version,
      players: num(r.players) ?? 0,
      attempts: num(r.attempts) ?? 0,
      medianAttempts: num(r.medianAttempts),
      firstTryPass: num(r.firstTryPass),
      winDurationMedianMs: num(r.winDurationMedianMs),
      winMovesMedian: num(r.winMovesMedian),
      smallSample: r.smallSample === 'true',
    };
    out.set(realKey(stats.levelId, stats.variant, version), stats);
  }
  return out;
}

export const realKey = (levelId: string, variant: string, version: number): string => `${levelId}/${variant}/${version}`;
