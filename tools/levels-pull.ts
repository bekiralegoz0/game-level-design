// npm run levels:pull
// Sheet'ten (Apps Script web uygulaması) level'ları çeker, doğrular, levels/levels.json yazar.
// Yayındaki bir level değişmiş ama version artmamışsa durur. Yayınlanan sürümleri levels/history/ altına kopyalar.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseLevels, type IndexRow, type SheetData } from '../src/levels/parse';
import { checkVersions, historyKey, layoutFingerprint } from '../src/levels/pull';
import type { LevelRecord } from '../src/levels/schema';

const LEVELS_PATH = resolve('levels/levels.json');
const HISTORY_DIR = resolve('levels/history');
const SOURCE_PATH = resolve('levels/source.json');

function sourceUrl(): string {
  if (process.env.LEVELS_URL) return process.env.LEVELS_URL;
  if (!existsSync(SOURCE_PATH)) {
    console.error('levels/source.json yok. İçeriği: {"url": "https://script.google.com/macros/s/.../exec"}');
    process.exit(1);
  }
  const src = JSON.parse(readFileSync(SOURCE_PATH, 'utf8')) as { url?: string };
  if (!src.url || src.url.includes('BURAYA')) {
    console.error("levels/source.json içine Apps Script web uygulamasının URL'sini yazın. Adımlar: README.md, 'Google Sheet ve Apps Script'.");
    process.exit(1);
  }
  return src.url;
}

function readPrevious(): LevelRecord[] {
  if (!existsSync(LEVELS_PATH)) return [];
  return JSON.parse(readFileSync(LEVELS_PATH, 'utf8')) as LevelRecord[];
}

function readHistory(): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(HISTORY_DIR)) return out;
  for (const file of readdirSync(HISTORY_DIR)) {
    if (!file.endsWith('.json')) continue;
    const level = JSON.parse(readFileSync(resolve(HISTORY_DIR, file), 'utf8')) as LevelRecord;
    out[file.replace(/\.json$/, '')] = layoutFingerprint(level);
  }
  return out;
}

async function main(): Promise<void> {
  const url = sourceUrl();
  const sep = url.includes('?') ? '&' : '?';
  console.log(`Sheet okunuyor: ${url}`);
  const res = await fetch(`${url}${sep}action=levels`, { redirect: 'follow' });
  if (!res.ok) {
    console.error(`İstek başarısız: HTTP ${res.status}`);
    process.exit(1);
  }
  const data = (await res.json()) as { error?: string; index?: IndexRow[]; sheets?: Record<string, SheetData> };
  if (data.error) {
    console.error(`Apps Script hatası: ${data.error}`);
    process.exit(1);
  }
  const parsed = parseLevels(data.index ?? [], data.sheets ?? {});
  for (const w of parsed.warnings) console.warn(`uyarı: ${w}`);
  if (parsed.errors.length > 0) {
    console.error('Level hataları:');
    for (const e of parsed.errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  const versionErrors = checkVersions(readPrevious(), parsed.levels, readHistory());
  if (versionErrors.length > 0) {
    console.error('Sürüm hataları:');
    for (const e of versionErrors) console.error(`  - ${e}`);
    process.exit(1);
  }
  mkdirSync(resolve('levels'), { recursive: true });
  writeFileSync(LEVELS_PATH, JSON.stringify(parsed.levels, null, 2) + '\n');
  mkdirSync(HISTORY_DIR, { recursive: true });
  let copied = 0;
  for (const level of parsed.levels) {
    if (level.status !== 'live') continue;
    const path = resolve(HISTORY_DIR, `${historyKey(level)}.json`);
    if (existsSync(path)) continue;
    writeFileSync(path, JSON.stringify(level, null, 2) + '\n');
    copied++;
  }
  const live = parsed.levels.filter((l) => l.status === 'live').length;
  console.log(`${parsed.levels.length} level yazıldı (${live} live), ${copied} yeni sürüm history'ye kopyalandı: levels/levels.json`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
