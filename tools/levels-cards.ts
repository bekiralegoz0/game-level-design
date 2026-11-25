// npm run levels:cards [levels/levels.json] [--out levels/cards.md] [--dir levels/cards]
// Her level için inceleme kartı: tahta SVG'si, brief, çözücü metrikleri (levels/difficulty.json varsa),
// gerçek veri (analysis/levels.csv varsa), dokunuş ısısı (analysis/analysis.json varsa) ve anti-pattern uyarıları.
// Kapı açılamıyorsa ya da çözücü hata işaretliyse çıkış kodu 1. Level'ları değiştirmez.
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { realLevelStats, type RealLevelStats } from '../src/analysis/csv';
import { buildCards, cardsHaveBlocking, renderCardsMarkdown, renderCurveSvg } from '../src/levels/cards';
import { parseDifficulty } from '../src/levels/difficulty';
import type { LevelRecord } from '../src/levels/schema';

const args = process.argv.slice(2);
const positional = args.filter((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1]!.startsWith('--')));
const opt = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const levelsPath = resolve(positional[0] ?? 'levels/levels.json');
const outPath = resolve(opt('--out') ?? 'levels/cards.md');
const dir = resolve(opt('--dir') ?? 'levels/cards');

if (!existsSync(levelsPath)) {
  console.error(`${levelsPath} yok. Önce 'npm run levels:pull'.`);
  process.exit(1);
}
const levels = JSON.parse(readFileSync(levelsPath, 'utf8')) as LevelRecord[];
const difficultyPath = resolve('levels/difficulty.json');
const difficulty = existsSync(difficultyPath) ? parseDifficulty(readFileSync(difficultyPath, 'utf8')) : null;
const realPath = resolve('analysis/levels.csv');
const real: Map<string, RealLevelStats> | null = existsSync(realPath) ? realLevelStats(readFileSync(realPath, 'utf8')) : null;
const analysisPath = resolve('analysis/analysis.json');
let heat: Map<string, Record<string, number>> | null = null;
if (existsSync(analysisPath)) {
  const a = JSON.parse(readFileSync(analysisPath, 'utf8')) as { groups?: { levelId: string; variant: string; version: number | null; movelog: { touchHeat: Record<string, number> } | null }[] };
  heat = new Map();
  for (const g of a.groups ?? []) if (g.movelog && Object.keys(g.movelog.touchHeat).length > 0) heat.set(`${g.levelId}|${g.version ?? ''}|${g.variant}`, g.movelog.touchHeat);
}

const cards = buildCards({ levels, difficulty, real, heat });
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (f.endsWith('.svg')) unlinkSync(resolve(dir, f));
for (const c of cards) {
  writeFileSync(resolve(dir, `${c.fileBase}.svg`), c.svg);
  if (c.heatSvg) writeFileSync(resolve(dir, `${c.fileBase}-isi.svg`), c.heatSvg);
}
const curveName = 'zorluk-egrisi.svg';
writeFileSync(resolve(dir, curveName), renderCurveSvg(cards));
const rel = dir.startsWith(resolve(outPath, '..')) ? dir.slice(resolve(outPath, '..').length + 1) : dir;
writeFileSync(outPath, renderCardsMarkdown(cards, { generatedAt: new Date().toISOString(), svgDir: rel, curveFile: `${rel}/${curveName}` }) + '\n');

const errors = cards.flatMap((c) => c.warnings.filter((w) => w.severity === 'error').map((w) => `${c.level.levelId} ${c.level.variant}: ${w.message}`));
const warns = cards.reduce((n, c) => n + c.warnings.filter((w) => w.severity === 'warn').length, 0);
console.log(`${cards.length} kart yazıldı: ${outPath.replace(process.cwd() + '/', '')}, ${rel}/*.svg. ${errors.length} hata, ${warns} uyarı.${difficulty ? '' : ' Çözücü verisi yok (npm run levels:difficulty).'}${real ? '' : ' Gerçek veri yok (npm run analyze).'}`);
for (const e of errors) console.error(`  HATA ${e}`);
if (cardsHaveBlocking(cards)) process.exit(1);
