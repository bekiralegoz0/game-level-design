// npm run report:pdf [--out docs/sunum/block-out-level-hatti.html] [--pdf docs/sunum/block-out-level-hatti.pdf] [--no-pdf]
//   [--chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] [--url https://…]
// Repodaki çıktılardan (levels.json, difficulty.json, difficulty-sayacsiz.json, levels/generated/*.summary.json,
// analysis/levels.csv, git) sunum HTML'ini yazar; Chrome ile A4 PDF'e basar. Eksik girdi hata değildir, ilgili
// bölüm "Henüz yok" çıkar. Yalnız levels/levels.json zorunludur. Hiçbir veri dosyasını değiştirmez.
import { renderExperimentsMarkdown } from '../src/report/discrimination';
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { realLevelStats } from '../src/analysis/csv';
import { parseDifficulty } from '../src/levels/difficulty';
import type { LevelRecord } from '../src/levels/schema';
import { renderReportHtml } from '../src/report/html';
import { buildReport, type ExperimentInput, type GeneratedSummary, type ReportInput, type RepoFacts } from '../src/report/model';

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const outPath = resolve(opt('--out') ?? 'docs/sunum/block-out-level-hatti.html');
const pdfPath = resolve(opt('--pdf') ?? 'docs/sunum/block-out-level-hatti.pdf');
const noPdf = args.includes('--no-pdf');
const chrome = opt('--chrome') ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const configPath = resolve('docs/sunum/sunum.json');

const rel = (p: string): string => p.replace(process.cwd() + '/', '');

// Girdiler
const levelsPath = resolve('levels/levels.json');
if (!existsSync(levelsPath)) {
  console.error(`${rel(levelsPath)} yok. Önce 'npm run levels:pull'.`);
  process.exit(1);
}
const levels = JSON.parse(readFileSync(levelsPath, 'utf8')) as LevelRecord[];
const readDifficulty = (p: string) => (existsSync(p) ? parseDifficulty(readFileSync(p, 'utf8')) : null);
const difficulty = readDifficulty(resolve('levels/difficulty.json'));
const difficultyNoCounter = readDifficulty(resolve('levels/difficulty-sayacsiz.json'));

const summaries: GeneratedSummary[] = [];
const genDir = resolve('levels/generated');
if (existsSync(genDir)) {
  for (const f of readdirSync(genDir).filter((n) => n.endsWith('.summary.json')).sort()) {
    try {
      const s = JSON.parse(readFileSync(resolve(genDir, f), 'utf8')) as Partial<GeneratedSummary>;
      if (typeof s.candidates !== 'number' || !s.funnel) throw new Error('alanlar eksik');
      summaries.push(s as GeneratedSummary);
    } catch (e) {
      console.warn(`Uyarı: ${f} okunamadı, atlandı (${(e as Error).message}).`);
    }
  }
}

const realPath = resolve('analysis/levels.csv');
// Sunumda gerçek oyuncu verisi bölümü yok; model alanı boş kalır.
const real = null as ReturnType<typeof realLevelStats> | null;
void realPath;

// Repo bilgisi: git ve dosya taraması. Git yoksa sıfır ve uyarı.
function repoFacts(): RepoFacts {
  const today = new Date().toISOString().slice(0, 10);
  let commits = 0;
  let firstCommit = today;
  let lastCommit = today;
  try {
    commits = Number(execSync('git rev-list --count HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim());
    const dates = execSync('git log --reverse --format=%ad --date=short', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split('\n');
    firstCommit = dates[0] ?? today;
    lastCommit = dates[dates.length - 1] ?? today;
  } catch {
    console.warn('Uyarı: git bilgisi alınamadı; commit sayısı 0.');
  }
  const days = Math.round((Date.parse(lastCommit) - Date.parse(firstCommit)) / 86_400_000) + 1;
  const walk = (dir: string, out: string[] = []): string[] => {
    for (const n of readdirSync(dir)) {
      const p = resolve(dir, n);
      if (statSync(p).isDirectory()) walk(p, out);
      else if (n.endsWith('.ts')) out.push(p);
    }
    return out;
  };
  const tests = walk(resolve('tests')).reduce((n, p) => n + (readFileSync(p, 'utf8').match(/^\s*(it|test)\(/gm) ?? []).length, 0);
  const srcLines = [...walk(resolve('src')), ...walk(resolve('tools'))].reduce((n, p) => n + readFileSync(p, 'utf8').split('\n').length, 0);
  return { commits, tests, srcLines, firstCommit, lastCommit, days };
}

let gameUrl: string | null = opt('--url') ?? null;
const experiments: ExperimentInput[] = [];
if (existsSync(configPath)) {
  try {
    const cfg = JSON.parse(readFileSync(configPath, 'utf8')) as { gameUrl?: string | null; experiments?: { name: string; obstacle: string; with: string; without: string }[] };
    if (!gameUrl) gameUrl = cfg.gameUrl ?? null;
    // Deney listesi: aynı tahtaların engelli (with) ve engelsiz (without) zorluk dosyaları (levels:difficulty --strip-*).
    for (const x of cfg.experiments ?? []) {
      const w = readDifficulty(resolve(x.with));
      const wo = readDifficulty(resolve(x.without));
      if (!w || !wo) {
        console.warn(`Uyarı: deney '${x.name}' için dosya yok (${!w ? x.with : x.without}); bölüm yer tutucu kalır.`);
        continue;
      }
      experiments.push({ name: x.name, obstacle: x.obstacle, with: w, without: wo });
    }
  } catch (e) {
    console.error(`${rel(configPath)} okunamadı: ${(e as Error).message}. Örnek içerik: { "gameUrl": "https://…" }`);
    process.exit(1);
  }
}

const input: ReportInput = { levels, difficulty, difficultyNoCounter, experiments, summaries, real, repo: repoFacts(), gameUrl, generatedAt: new Date() };
const model = buildReport(input);
const html = renderReportHtml(model);
writeFileSync(resolve('docs/sunum/deneyler.md'), renderExperimentsMarkdown(model.experiments.map((e) => e.summary)));
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, html);
const missing = [difficulty ? null : 'difficulty.json', difficultyNoCounter ? null : 'difficulty-sayacsiz.json', summaries.length ? null : 'üretici özeti'].filter(Boolean);
console.log(`HTML yazıldı: ${rel(outPath)}${missing.length ? ` (yer tutucu: ${missing.join(', ')})` : ''}.`);

if (noPdf) process.exit(0);
if (!existsSync(chrome)) {
  console.error(`PDF üretilemedi: Chrome bulunamadı (${chrome}). Yol için --chrome, yalnız HTML için --no-pdf.`);
  process.exit(1);
}
try {
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdfPath}`, `file://${outPath}`], { stdio: 'pipe' });
  if (!existsSync(pdfPath)) throw new Error('dosya oluşmadı');
  console.log(`PDF yazıldı: ${rel(pdfPath)}.`);
} catch (e) {
  console.error(`PDF üretilemedi: ${(e as Error).message}. HTML hazır: ${rel(outPath)}. Yol için --chrome, yalnız HTML için --no-pdf.`);
  process.exit(1);
}
