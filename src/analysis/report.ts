// Analiz raporu: level/sürüm/varyant tabloları, kesitler, huni; Markdown ve CSV.
import type { LevelRecord } from '../levels/schema';
import type { Finding } from './checks';
import type { StatsJson } from './compare';
import { analyzeLevel, funnel, groupKey, tempoCurve, type AnalysisEvent, type LevelMetrics } from './metrics';
import type { MoveLogStats } from './movelog';
import { renderChecksSection, renderComparisonBlock, renderMoveLogSection } from './report-stats';

export interface ReportExtras {
  /** Veri kalitesi bulguları; verilirse rapor bu bölümle başlar. */
  checks?: Finding[];
  /** Varyant ve sürüm karşılaştırma istatistikleri. */
  stats?: StatsJson;
  /** Grup anahtarına (groupKey) göre hamle kaydı metrikleri. */
  movelog?: Record<string, MoveLogStats | null>;
}

export interface GroupRow {
  levelId: string;
  version: number | null;
  variant: string;
  order: number | null;
  metrics: LevelMetrics;
  tempo: number[];
  brief?: LevelRecord['brief'];
}

export interface Analysis {
  generatedAt: string;
  totalEvents: number;
  /** Ayrılan satır sayısı ve ne oldukları (test ya da gerçek). */
  testEvents: number;
  excludedLabel: string;
  players: number;
  groups: GroupRow[];
  byExperience: { experienced: GroupRow[]; fresh: GroupRow[] };
  funnel: ReturnType<typeof funnel>;
}

export function groupEvents(events: AnalysisEvent[], levels: LevelRecord[]): GroupRow[] {
  const map = new Map<string, AnalysisEvent[]>();
  for (const e of events) {
    if (e.event !== 'level_start' && e.event !== 'level_end') continue;
    const k = groupKey(e);
    const list = map.get(k) ?? [];
    list.push(e);
    map.set(k, list);
  }
  const rows: GroupRow[] = [];
  for (const list of map.values()) {
    const first = list[0]!;
    const level = levels.find((l) => l.levelId === first.levelId && l.variant === (first.variant ?? 'a') && l.version === first.levelVersion)
      ?? levels.find((l) => l.levelId === first.levelId && l.variant === (first.variant ?? 'a'));
    rows.push({
      levelId: first.levelId ?? '?',
      version: first.levelVersion ?? null,
      variant: first.variant ?? '',
      order: first.order ?? level?.order ?? null,
      metrics: analyzeLevel(list),
      tempo: tempoCurve(list),
      brief: level?.brief,
    });
  }
  return rows.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.variant.localeCompare(b.variant) || (a.version ?? 0) - (b.version ?? 0));
}

export function buildAnalysis(real: AnalysisEvent[], testCount: number, levels: LevelRecord[], generatedAt = new Date(), excludedLabel = 'test'): Analysis {
  return {
    generatedAt: generatedAt.toISOString(),
    totalEvents: real.length + testCount,
    testEvents: testCount,
    excludedLabel,
    players: new Set(real.map((e) => e.playerId)).size,
    groups: groupEvents(real, levels),
    byExperience: {
      experienced: groupEvents(real.filter((e) => e.experienced === true), levels),
      fresh: groupEvents(real.filter((e) => e.experienced === false), levels),
    },
    funnel: funnel(real),
  };
}

export interface VersionSet {
  levelId: string;
  variant: string;
  versions: GroupRow[];
}

/** Aynı level ve varyantın birden fazla sürümü varsa yan yana. */
export function versionComparison(groups: GroupRow[]): VersionSet[] {
  const map = new Map<string, GroupRow[]>();
  for (const g of groups) {
    const k = `${g.levelId}|${g.variant}`;
    const list = map.get(k) ?? [];
    list.push(g);
    map.set(k, list);
  }
  return [...map.values()]
    .filter((list) => new Set(list.map((g) => g.version)).size > 1)
    .map((list) => ({
      levelId: list[0]!.levelId,
      variant: list[0]!.variant,
      versions: [...list].sort((a, b) => (a.version ?? 0) - (b.version ?? 0)),
    }));
}

const fmt = (v: number | null, digits = 2): string => (v === null ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(digits));
const pct = (v: number | null): string => (v === null ? '–' : `${Math.round(v * 100)}%`);
const sec = (v: number | null): string => (v === null ? '–' : `${(v / 1000).toFixed(1)} s`);
const label = (g: GroupRow): string => `${g.levelId} ${g.variant} v${g.version ?? '?'}`;

function metricsTable(rows: GroupRow[]): string[] {
  const out = [
    '| Sıra | Level | Oyuncu | Deneme | Medyan deneme | Hedef | İlk denemede geçme | Hedef | Kazanırken kalan süre (medyan / %10) | Orta faz payı | Az kaldı kayıpları | Ghost kullanımı | İnceleme süresi | Geç oranı |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  for (const g of rows) {
    const m = g.metrics;
    const star = m.smallSample ? ' *' : '';
    out.push(
      `| ${g.order ?? '-'} | ${label(g)}${star} | ${m.players} | ${m.attempts} | ${fmt(m.medianAttempts, 1)} | ${fmt(g.brief?.targetMedianAttempts ?? null, 1)} | ${pct(m.firstTryPass)} | ${pct(g.brief?.targetFirstTryPass ?? null)} | ${sec(m.timeLeftOnWin.median)} / ${sec(m.timeLeftOnWin.p10)} | ${pct(m.midPhaseShare)} | ${pct(m.nearMissLossRate)} | ${pct(m.ghostUseRate)} | ${sec(m.preTouchMedian)} | ${pct(m.skipRate)} |`,
    );
  }
  return out;
}

export function renderReport(a: Analysis, chartFiles: { tempo: Record<string, string>; attempts?: string; funnel?: string; predicted?: string }, extras: ReportExtras = {}): string {
  const L: string[] = [];
  L.push('# Analiz raporu', '', `Üretim: ${a.generatedAt}`, '');
  L.push(`Toplam ${a.totalEvents} olay; ${a.testEvents} ${a.excludedLabel} satırı ayrıldı. Analiz edilen oyuncu: ${a.players}.`, '');
  L.push("`*` işareti küçük örneklem: level'a ulaşan oyuncu sayısı 10'un altında.", '');
  if (extras.checks) L.push(...renderChecksSection(extras.checks));
  L.push('## Level bazında', '');
  if (a.groups.length === 0) L.push('Henüz gerçek olay yok.', '');
  else L.push(...metricsTable(a.groups), '');
  L.push(
    `Tanımlar: medyan deneme = oyuncu başına level'ı geçene ya da "geç" diyene kadarki deneme sayısının medyanı. İlk denemede geçme = ilk denemesi kazanç olan oyuncular / level'a başlayan oyuncular. Orta faz payı = son Ice Door ya da Shutter'ın açılma zamanı / deneme süresi. Az kaldı = 2 ya da daha az blok kalmış süre bitimi kayıpları / tüm kayıplar. Ghost kullanımı = en az bir ghost geçişi olan denemeler. İnceleme süresi = ilk dokunuştan önceki süre (medyan).`,
    '',
  );
  if (chartFiles.attempts) L.push(`![Medyan deneme](${chartFiles.attempts})`, '');
  L.push('## Kesitler', '', '### Deneyimli oyuncular', '');
  L.push(...(a.byExperience.experienced.length ? metricsTable(a.byExperience.experienced) : ['Veri yok.']), '');
  L.push('### Yeni oyuncular', '');
  L.push(...(a.byExperience.fresh.length ? metricsTable(a.byExperience.fresh) : ['Veri yok.']), '');
  const multi = new Map<number, GroupRow[]>();
  for (const g of a.groups) {
    if (g.order === null) continue;
    const list = multi.get(g.order) ?? [];
    list.push(g);
    multi.set(g.order, list);
  }
  const variantSets = [...multi.entries()].filter(([, rows]) => new Set(rows.map((r) => r.variant)).size > 1);
  L.push('### Varyantlar yan yana', '');
  if (variantSets.length === 0) L.push('Birden fazla varyantı olan level için henüz veri yok.', '');
  for (const [order, rows] of variantSets) {
    L.push(`Sıra ${order}:`, '', ...metricsTable(rows), '');
    L.push('| Varyant | Oyuncu | İlk denemede geçme | Medyan deneme | Kazanırken medyan süre | Kazanırken medyan hamle |', '|---|---|---|---|---|---|');
    for (const g of rows) {
      const m = g.metrics;
      L.push(`| ${g.variant}${m.smallSample ? ' *' : ''} | ${m.players} | ${pct(m.firstTryPass)} | ${fmt(m.medianAttempts, 1)} | ${sec(m.winDurationMedian)} | ${fmt(m.winMovesMedian, 1)} |`);
    }
    L.push('');
  }
  L.push('### Tahmini zorluk ve medyan deneme', '');
  const predicted = a.groups.filter((g) => g.brief?.predictedIndex !== undefined && g.metrics.medianAttempts !== null);
  if (predicted.length === 0) L.push('`predictedIndex` ve medyan deneme birlikte olan level yok.', '');
  else {
    L.push('| Level | predictedIndex | Medyan deneme |', '|---|---|---|');
    for (const g of predicted) L.push(`| ${label(g)}${g.metrics.smallSample ? ' *' : ''} | ${g.brief!.predictedIndex} | ${fmt(g.metrics.medianAttempts, 1)} |`);
    L.push('');
    if (chartFiles.predicted) L.push(`![Tahmini zorluk](${chartFiles.predicted})`, '');
  }
  if (extras.stats) {
    L.push('## Varyant karşılaştırması', '');
    L.push(`Gözlem birimi oyuncu: ilk denemede geçme, çözüme kadar deneme, ilk kazançtaki süre ve hamle. Her varyant için oynanan en yeni sürüm alınır. Güven aralığı %${Math.round(extras.stats.policy.confidence * 100)}, çoklu karşılaştırmada ${extras.stats.policy.multipleComparisons}. ${extras.stats.policy.tiers.preliminary} oyuncu altı yalnız betimleyici, ${extras.stats.policy.tiers.full} altı ön sonuç.`, '');
    if (extras.stats.variants.length === 0) L.push('Birden fazla varyantı oynanmış level yok.', '');
    for (const block of extras.stats.variants) L.push(...renderComparisonBlock(block));
  }
  L.push('## Sürüm karşılaştırması', '');
  const cmp = versionComparison(a.groups);
  if (cmp.length === 0) L.push('Birden fazla sürümü oynanmış level yok.', '');
  for (const set of cmp) {
    L.push(`### ${set.levelId} ${set.variant}`, '', '| Sürüm | Oyuncu | Deneme | Medyan deneme | İlk denemede geçme | Geç oranı | Az kaldı kayıpları | Kazanırken kalan süre (medyan) |', '|---|---|---|---|---|---|---|---|');
    for (const g of set.versions) {
      const m = g.metrics;
      L.push(`| v${g.version ?? '?'}${m.smallSample ? ' *' : ''} | ${m.players} | ${m.attempts} | ${fmt(m.medianAttempts, 1)} | ${pct(m.firstTryPass)} | ${pct(m.skipRate)} | ${pct(m.nearMissLossRate)} | ${sec(m.timeLeftOnWin.median)} |`);
    }
    L.push('');
    const block = extras.stats?.versions.find((b) => b.levelId === set.levelId && b.variant === set.variant);
    if (block) L.push(`En eski (v${block.groups[0]?.version ?? '?'}) ve en yeni (v${block.groups[1]?.version ?? '?'}) sürüm:`, '', ...renderComparisonBlock(block, { heading: false }));
  }
  if (extras.movelog) {
    L.push(...renderMoveLogSection(a.groups.map((g) => ({ label: label(g), stats: extras.movelog![groupKey({ levelId: g.levelId, levelVersion: g.version ?? undefined, variant: g.variant } as AnalysisEvent)] ?? null }))));
  }
  L.push('## Huni', '');
  if (a.funnel.length === 0) L.push('Veri yok.', '');
  else {
    L.push('| Sıra | Level | Ulaşan oyuncu |', '|---|---|---|');
    for (const f of a.funnel) L.push(`| ${f.order} | ${f.levelId} | ${f.players} |`);
    L.push('');
    if (chartFiles.funnel) L.push(`![Huni](${chartFiles.funnel})`, '');
  }
  L.push('## Level içi tempo', '', 'Kazanılan denemelerde çıkış sırasına göre çıkışlar arası medyan süre. Uzun aralık düşünme anını, kısa aralık akışı gösterir.', '');
  for (const g of a.groups) {
    if (g.tempo.length === 0) continue;
    L.push(`### ${label(g)}`, '', `Aralıklar (s): ${g.tempo.map((v) => (v / 1000).toFixed(1)).join(' → ')}`, '');
    const file = chartFiles.tempo[groupKey({ levelId: g.levelId, levelVersion: g.version ?? undefined, variant: g.variant } as AnalysisEvent)];
    if (file) L.push(`![Tempo ${label(g)}](${file})`, '');
  }
  return L.join('\n');
}

const csvCell = (v: unknown): string => {
  const s = v === null || v === undefined ? '' : Array.isArray(v) ? JSON.stringify(v) : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function levelsCsv(a: Analysis): string {
  const head = ['order', 'levelId', 'variant', 'version', 'players', 'attempts', 'medianAttempts', 'targetMedianAttempts', 'firstTryPass', 'targetFirstTryPass', 'timeLeftMedianMs', 'timeLeftP10Ms', 'winDurationMedianMs', 'winMovesMedian', 'midPhaseShare', 'nearMissLossRate', 'ghostUseRate', 'preTouchMedianMs', 'skipRate', 'predictedIndex', 'smallSample'];
  const rows = a.groups.map((g) => [
    g.order, g.levelId, g.variant, g.version, g.metrics.players, g.metrics.attempts, g.metrics.medianAttempts, g.brief?.targetMedianAttempts, g.metrics.firstTryPass, g.brief?.targetFirstTryPass,
    g.metrics.timeLeftOnWin.median, g.metrics.timeLeftOnWin.p10, g.metrics.winDurationMedian, g.metrics.winMovesMedian, g.metrics.midPhaseShare, g.metrics.nearMissLossRate, g.metrics.ghostUseRate, g.metrics.preTouchMedian, g.metrics.skipRate, g.brief?.predictedIndex, g.metrics.smallSample,
  ]);
  return [head.join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n') + '\n';
}

export function eventsCsv(events: AnalysisEvent[]): string {
  const head = ['ts', 'playerId', 'sessionId', 'build', 'isTest', 'experienced', 'event', 'levelId', 'levelVersion', 'variant', 'order', 'attemptNo', 'result', 'preTouchMs', 'durationMs', 'moves', 'timeLeftMs', 'blocksLeft', 'exitTimesMs', 'lastGateOpenMs', 'ghostPasses', 'device'] as const;
  const rows = events.map((e) => head.map((h) => csvCell(e[h])));
  return [head.join(','), ...rows.map((r) => r.join(','))].join('\n') + '\n';
}
