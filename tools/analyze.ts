// npm run analyze [--test] [--source olaylar.json] [--strict]
// Olayları Sheet'ten (ya da yerel JSON'dan) çeker, veri kalite kontrollerini çalıştırır, isTest satırlarını
// ayırır, analysis/report.md, stats.json, checks.json, CSV'ler ve analysis/charts/*.svg üretir.
// --test: test satırlarını analiz eder. --strict: veri kalitesinde hata varsa rapor yazılır ve çıkış kodu 2 olur.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { barChart, lineChart, scatterChart } from '../src/analysis/charts';
import { buildCheckContext, hasBlocking, runChecks } from '../src/analysis/checks';
import { buildStats } from '../src/analysis/compare';
import { splitTest, groupKey, type AnalysisEvent } from '../src/analysis/metrics';
import { levelMoveLogStats, type MoveLogStats, type OptimalHint } from '../src/analysis/movelog';
import { buildAnalysis, eventsCsv, levelsCsv, renderReport } from '../src/analysis/report';
import type { LevelRecord } from '../src/levels/schema';

const args = process.argv.slice(2);
const useTest = args.includes('--test');
const strict = args.includes('--strict');
const srcIdx = args.indexOf('--source');
const source = srcIdx >= 0 ? args[srcIdx + 1] : undefined;
const OUT = resolve('analysis');
const CHARTS = resolve(OUT, 'charts');

function sheetUrl(): string {
  const p = resolve('levels/source.json');
  if (!existsSync(p)) throw new Error('levels/source.json yok');
  const u = (JSON.parse(readFileSync(p, 'utf8')) as { url?: string }).url;
  if (!u || u.includes('BURAYA')) throw new Error("levels/source.json içine Apps Script URL'sini yazın");
  return u;
}

interface Source {
  events: Record<string, unknown>[];
  /** Yerel dosya kendi level listesini taşıyabilir (test fixture'ı); yoksa levels/ kullanılır. */
  levels?: LevelRecord[];
}

async function loadSource(): Promise<Source> {
  if (source) {
    const raw = JSON.parse(readFileSync(resolve(source), 'utf8')) as unknown;
    if (Array.isArray(raw)) return { events: raw as Record<string, unknown>[] };
    const obj = raw as { events?: Record<string, unknown>[]; levels?: LevelRecord[] };
    return { events: obj.events ?? [], levels: obj.levels };
  }
  const url = sheetUrl();
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}action=events`, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { events?: Record<string, unknown>[]; error?: string };
  if (data.error) throw new Error(data.error);
  return { events: data.events ?? [] };
}

/** levels/levels.json ile levels/history altındaki yayınlanmış sürümlerin birleşimi. */
function loadLevels(): LevelRecord[] {
  const levelsPath = resolve('levels/levels.json');
  const current = existsSync(levelsPath) ? (JSON.parse(readFileSync(levelsPath, 'utf8')) as LevelRecord[]) : [];
  const historyDir = resolve('levels/history');
  const history = existsSync(historyDir)
    ? readdirSync(historyDir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(readFileSync(resolve(historyDir, f), 'utf8')) as LevelRecord)
    : [];
  const key = (l: LevelRecord): string => `${l.levelId}|${l.variant}|${l.version}`;
  const seen = new Set(current.map(key));
  return [...current, ...history.filter((l) => !seen.has(key(l)))];
}

/** levels/difficulty.json varsa en kısa çözüm ipuçları (levelId|variant anahtarıyla). */
function loadOptimalHints(): Map<string, OptimalHint> {
  const p = resolve('levels/difficulty.json');
  const map = new Map<string, OptimalHint>();
  if (!existsSync(p)) return map;
  try {
    const d = JSON.parse(readFileSync(p, 'utf8')) as { levels?: { levelId: string; variant: string; metrics: { optimalMoves: number | null; repositions: number | null } | null }[] };
    for (const l of d.levels ?? []) map.set(`${l.levelId}|${l.variant}`, { moves: l.metrics?.optimalMoves ?? null, repositions: l.metrics?.repositions ?? null });
  } catch {
    // ipucu yoksa metrikler null kalır
  }
  return map;
}

async function main(): Promise<void> {
  const src = await loadSource();
  const levels = src.levels ?? loadLevels();
  const now = new Date();
  const ctx = buildCheckContext(src.events, levels, now.getTime(), useTest ? 'test' : 'real');
  const findings = runChecks(ctx);
  const { real, test } = splitTest(ctx.everything);
  const target: AnalysisEvent[] = useTest ? test : real;
  const analysis = buildAnalysis(target, useTest ? real.length : test.length, levels, now, useTest ? 'gerçek' : 'test');
  const stats = buildStats(target, levels, now);
  // Yerel dosya kendi level'larını taşıyorsa difficulty.json başka tahtalara ait olabilir; ipucu alınmaz.
  const hints = src.levels ? new Map<string, OptimalHint>() : loadOptimalHints();
  const movelog: Record<string, MoveLogStats | null> = {};
  for (const g of analysis.groups) {
    const key = groupKey({ levelId: g.levelId, levelVersion: g.version ?? undefined, variant: g.variant } as AnalysisEvent);
    const level = levels.find((l) => l.levelId === g.levelId && l.variant === g.variant && l.version === g.version);
    const groupEvents = target.filter((e) => groupKey(e) === key);
    movelog[key] = level ? levelMoveLogStats(groupEvents, level, hints.get(`${g.levelId}|${g.variant}`)) : null;
  }
  mkdirSync(CHARTS, { recursive: true });

  const chartFiles: { tempo: Record<string, string>; attempts?: string; funnel?: string; predicted?: string } = { tempo: {} };
  const write = (name: string, svg: string): string => {
    writeFileSync(resolve(CHARTS, name), svg);
    return `charts/${name}`;
  };
  if (analysis.groups.length > 0) {
    chartFiles.attempts = write(
      'medyan-deneme.svg',
      barChart('Medyan deneme (level başına)', analysis.groups.map((g) => ({ label: `${g.levelId}${g.variant !== 'a' ? g.variant : ''}`, value: g.metrics.medianAttempts, faded: g.metrics.smallSample })), 'deneme'),
    );
  }
  if (analysis.funnel.length > 0) {
    chartFiles.funnel = write('huni.svg', barChart('Level\'a ulaşan oyuncu', analysis.funnel.map((f) => ({ label: f.levelId, value: f.players })), 'oyuncu'));
  }
  const predicted = analysis.groups.filter((g) => g.brief?.predictedIndex !== undefined && g.metrics.medianAttempts !== null);
  if (predicted.length > 0) {
    chartFiles.predicted = write(
      'tahmini-zorluk.svg',
      scatterChart('Tahmini zorluk ve medyan deneme', predicted.map((g) => ({ x: g.brief!.predictedIndex!, y: g.metrics.medianAttempts!, label: g.levelId, faded: g.metrics.smallSample })), 'predictedIndex', 'medyan deneme'),
    );
  }
  for (const g of analysis.groups) {
    if (g.tempo.length === 0) continue;
    const key = groupKey({ levelId: g.levelId, levelVersion: g.version ?? undefined, variant: g.variant } as AnalysisEvent);
    chartFiles.tempo[key] = write(`tempo-${g.levelId}-${g.variant}-v${g.version ?? 0}.svg`, lineChart(`Tempo ${g.levelId} ${g.variant}`, g.tempo.map((v) => v / 1000), 'çıkış sırası', 'saniye'));
  }
  writeFileSync(resolve(OUT, 'report.md'), renderReport(analysis, chartFiles, { checks: findings, stats, movelog }) + (useTest ? '\n\n> Bu rapor `--test` ile yalnızca test satırlarından üretildi.\n' : '\n'));
  writeFileSync(resolve(OUT, 'levels.csv'), levelsCsv(analysis));
  writeFileSync(resolve(OUT, 'events.csv'), eventsCsv(target));
  writeFileSync(resolve(OUT, 'checks.json'), JSON.stringify({ generatedAt: now.toISOString(), subset: ctx.subset, rows: src.events.length, events: ctx.everything.length, analyzed: ctx.events.length, findings }, null, 2) + '\n');
  writeFileSync(resolve(OUT, 'stats.json'), JSON.stringify(stats, null, 2) + '\n');
  writeFileSync(
    resolve(OUT, 'analysis.json'),
    JSON.stringify({ generatedAt: now.toISOString(), groups: analysis.groups.map((g) => ({ levelId: g.levelId, variant: g.variant, version: g.version, order: g.order, metrics: g.metrics, movelog: movelog[groupKey({ levelId: g.levelId, levelVersion: g.version ?? undefined, variant: g.variant } as AnalysisEvent)] ?? null })) }, null, 2) + '\n',
  );
  const errors = findings.filter((f) => f.severity === 'error' && f.count > 0);
  const warns = findings.filter((f) => f.severity === 'warn' && f.count > 0);
  console.log(`${src.events.length} satır okundu, ${ctx.everything.length} tekil olay (${real.length} gerçek, ${test.length} test). ${useTest ? 'Test' : 'Gerçek'} satırlar analiz edildi: ${analysis.players} oyuncu, ${analysis.groups.length} level grubu.`);
  console.log(`Veri kalitesi: ${errors.length} hata, ${warns.length} uyarı.${errors.length ? ' ' + errors.map((f) => `${f.name} (${f.count})`).join(', ') : ''}`);
  console.log(`Karşılaştırma: ${stats.variants.length} varyant bloğu, ${stats.versions.length} sürüm bloğu.`);
  console.log(`Hamle kaydı: ${Object.values(movelog).filter((m) => m !== null).length} grupta var.`);
  console.log('Yazıldı: analysis/report.md, analysis/stats.json, analysis/checks.json, analysis/analysis.json, analysis/levels.csv, analysis/events.csv, analysis/charts/');
  if (strict && hasBlocking(findings)) {
    console.error('--strict: veri kalitesinde hata var, çıkış kodu 2.');
    process.exit(2);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
