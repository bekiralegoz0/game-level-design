// npm run analyze [--test] [--source olaylar.json]
// Olayları Sheet'ten (ya da yerel JSON'dan) çeker, isTest satırlarını ayırır,
// analysis/report.md, CSV'ler ve analysis/charts/*.svg üretir. --test: test satırlarını analiz eder.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { barChart, lineChart, scatterChart } from '../src/analysis/charts';
import { dedupeEvents, normalizeEvent, splitTest, groupKey, type AnalysisEvent } from '../src/analysis/metrics';
import { buildAnalysis, eventsCsv, levelsCsv, renderReport } from '../src/analysis/report';
import type { LevelRecord } from '../src/levels/schema';

const args = process.argv.slice(2);
const useTest = args.includes('--test');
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

async function loadEvents(): Promise<Record<string, unknown>[]> {
  if (source) {
    const raw = JSON.parse(readFileSync(resolve(source), 'utf8')) as unknown;
    return Array.isArray(raw) ? (raw as Record<string, unknown>[]) : ((raw as { events?: Record<string, unknown>[] }).events ?? []);
  }
  const url = sheetUrl();
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}action=events`, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { events?: Record<string, unknown>[]; error?: string };
  if (data.error) throw new Error(data.error);
  return data.events ?? [];
}

async function main(): Promise<void> {
  const levelsPath = resolve('levels/levels.json');
  const levels = existsSync(levelsPath) ? (JSON.parse(readFileSync(levelsPath, 'utf8')) as LevelRecord[]) : [];
  const rawEvents = await loadEvents();
  const events = dedupeEvents(rawEvents.map(normalizeEvent).filter((e) => e.playerId && e.event));
  const { real, test } = splitTest(events);
  const target: AnalysisEvent[] = useTest ? test : real;
  const analysis = buildAnalysis(target, useTest ? real.length : test.length, levels, new Date(), useTest ? 'gerçek' : 'test');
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
  writeFileSync(resolve(OUT, 'report.md'), renderReport(analysis, chartFiles) + (useTest ? '\n\n> Bu rapor `--test` ile yalnızca test satırlarından üretildi.\n' : '\n'));
  writeFileSync(resolve(OUT, 'levels.csv'), levelsCsv(analysis));
  writeFileSync(resolve(OUT, 'events.csv'), eventsCsv(target));
  console.log(`${rawEvents.length} satır okundu, ${events.length} tekil olay (${real.length} gerçek, ${test.length} test). ${useTest ? 'Test' : 'Gerçek'} satırlar analiz edildi: ${analysis.players} oyuncu, ${analysis.groups.length} level grubu.`);
  console.log('Yazıldı: analysis/report.md, analysis/levels.csv, analysis/events.csv, analysis/charts/');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
