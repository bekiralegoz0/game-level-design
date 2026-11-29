// npm run levels:difficulty [dosya] [--out levels/difficulty.md] [--json levels/difficulty.json] [--sim-runs 200] [--strip-counter] [--strip-flip]
//   [--no-sim] [--budget 2000000] [--time 30000] [--real analysis/levels.csv] [--calibrate] [--write-weights]
// Her level için en kısa çözüm, sıra grafiği, kapılar, simülasyon, özellikler ve zorluk indeksi; Markdown, JSON, grafik.
// Level yerleşimine dokunmaz; yalnız ölçer ve işaretler.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { realKey, realLevelStats } from '../src/analysis/csv';
import { fitWeights, QUICK_FEATURES } from '../src/difficulty/calibrate';
import { FEATURE_NAMES } from '../src/difficulty/features';
import { attemptsTarget, DEFAULT_WEIGHTS, normalizeWeights, predictIndex, type Weights } from '../src/difficulty/index';
import { analyzeDifficulty, type DifficultyEntry } from '../src/difficulty/pipeline';
import { difficultyCharts, renderDifficultyReport, stripCounters, stripFlips, toDifficultyJson, type DifficultyMeta } from '../src/difficulty/report';
import { validateLevel } from '../src/levels/schema';
import { DEFAULT_TIME_MODEL } from '../src/sim/timeModel';

const args = process.argv.slice(2);
let input = 'levels/levels.json';
let out = 'levels/difficulty.md';
let json = 'levels/difficulty.json';
let stripCounter = false;
let stripFlip = false;
let simRuns = 200;
let sim = true;
let budget = 2_000_000;
let timeMs = 30_000;
let real: string | null = existsSync('analysis/levels.csv') ? 'analysis/levels.csv' : null;
let calibrate = false;
let writeWeights = false;
const WEIGHTS_FILE = 'levels/difficulty.weights.json';
for (let i = 0; i < args.length; i++) {
  const a = args[i]!;
  if (a === '--strip-counter') stripCounter = true;
  else if (a === '--strip-flip') stripFlip = true;
  else if (a === '--out') out = args[++i] ?? out;
  else if (a === '--json') json = args[++i] ?? json;
  else if (a === '--sim-runs') simRuns = Number(args[++i]);
  else if (a === '--no-sim') sim = false;
  else if (a === '--budget') budget = Number(args[++i]);
  else if (a === '--time') timeMs = Number(args[++i]);
  else if (a === '--real') real = args[++i] ?? real;
  else if (a === '--calibrate') calibrate = true;
  else if (a === '--write-weights') {
    calibrate = true;
    writeWeights = true;
  } else input = a;
}

let weights: Weights = DEFAULT_WEIGHTS;
let weightsSource = 'varsayılan';
if (existsSync(WEIGHTS_FILE)) {
  const saved = JSON.parse(readFileSync(WEIGHTS_FILE, 'utf8')) as { weights?: Partial<Weights> };
  if (saved.weights) {
    weights = normalizeWeights(saved.weights);
    weightsSource = WEIGHTS_FILE;
  }
}

const raw = JSON.parse(readFileSync(resolve(input), 'utf8')) as unknown;
let records: unknown[] = Array.isArray(raw) ? raw : ((raw as { levels?: unknown[] }).levels ?? [raw]);
if (stripCounter) {
  // Önce/sonra ölçümü: sayaçlar silinir, çıktılar ayrı dosyaya gider (varsayılan adlar değiştirilmediyse).
  records = stripCounters(records as { blocks: { ghostCounter?: number }[] }[]);
  if (out === 'levels/difficulty.md') out = 'levels/difficulty-sayacsiz.md';
  if (json === 'levels/difficulty.json') json = 'levels/difficulty-sayacsiz.json';
}
if (stripFlip) {
  // Önce/sonra ölçümü (Flip Door): kapılar normal çıkışa döner.
  records = stripFlips(records as { exits: { flip?: true }[] }[]);
  if (out === 'levels/difficulty.md') out = 'levels/difficulty-flipsiz.md';
  if (json === 'levels/difficulty.json') json = 'levels/difficulty-flipsiz.json';
}
const realStats = real && existsSync(real) ? realLevelStats(readFileSync(real, 'utf8')) : null;
if (real && !realStats) console.log(`Gerçek veri dosyası yok: ${real}`);

const entries: DifficultyEntry[] = [];
for (const rec of records) {
  const v = validateLevel(rec);
  const o = (typeof rec === 'object' && rec !== null ? rec : {}) as Record<string, unknown>;
  if (!v.level) {
    entries.push({
      levelId: String(o.levelId ?? '?'),
      variant: String(o.variant ?? ''),
      version: Number(o.version ?? 0),
      order: Number(o.order ?? 0),
      status: String(o.status ?? ''),
      timeLimitSec: Number(o.timeLimitSec ?? 0),
      brief: null,
      index: null,
      contributions: null,
      features: null,
      metrics: null,
      real: null,
      flags: v.errors.map((e) => `HATALI: ${e}`),
      path: [],
      gates: null,
      sims: null,
      engine: null,
    });
    console.log(`${o.levelId} ${o.variant}: HATALI`);
    continue;
  }
  const started = Date.now();
  const entry = analyzeDifficulty(v.level, { weights, simRuns, sim, maxStates: budget, timeLimitMs: timeMs });
  entry.real = realStats?.get(realKey(entry.levelId, entry.variant, entry.version)) ?? null;
  entries.push(entry);
  const m = entry.metrics;
  console.log(
    `${entry.levelId} ${entry.variant}: indeks ${entry.index === null ? '-' : entry.index.toFixed(1)}, en kısa ${m?.optimalMoves ?? '-'}/${m?.repositions ?? '-'}, karar ${m?.decisionSteps ?? '-'}, serbestlik ${
      m?.orderFreedom === null || m?.orderFreedom === undefined ? '-' : `${Math.round(m.orderFreedom * 100)}%`
    }, dalgın ${m ? `${Math.round((Object.entries(m.simPass).find(([k]) => k.startsWith('noisy'))?.[1] ?? 0) * 100)}%` : '-'}${entry.flags.length ? ` [${entry.flags.join('; ')}]` : ''} (${Date.now() - started} ms)`,
  );
}

let calibration: DifficultyMeta['calibration'] = null;
if (calibrate) {
  const rows = entries
    .filter((e) => e.features && e.real && e.real.medianAttempts !== null)
    .map((e) => ({ label: `${e.levelId} ${e.variant} v${e.version}`, features: e.features!, target: attemptsTarget(e.real!.medianAttempts!) }));
  if (rows.length < 3) {
    console.log(`Kalibrasyon için gerçek veri yok ya da yetersiz (${rows.length} satır, en az 3 gerekir). 'npm run analyze' sonrası analysis/levels.csv kullanılır.`);
  } else {
    const full = fitWeights(rows, 1);
    const quick = fitWeights(rows, 1, QUICK_FEATURES);
    const recommended: 'full' | 'quick' = rows.length >= 30 ? 'full' : 'quick';
    calibration = { full, quick, recommended };
    const show = (name: string, c: typeof full): void =>
      console.log(`Kalibrasyon ${name}: Spearman ${c.spearman === null ? '-' : c.spearman.toFixed(2)}, RMSE ${c.rmse.toFixed(2)}; ağırlıklar ${FEATURE_NAMES.filter((k) => c.weights[k] > 0).map((k) => `${k} ${c.weights[k].toFixed(2)}`).join(', ')}`);
    show('tam', full);
    show('3 özellik', quick);
    console.log(`Önerilen: ${recommended === 'quick' ? '3 özellikli uyum (30 satırdan az veri)' : 'tam uyum'}.`);
    if (writeWeights) {
      const chosen = recommended === 'quick' ? quick : full;
      writeFileSync(resolve(WEIGHTS_FILE), JSON.stringify({ writtenAt: new Date().toISOString(), rows: rows.length, fit: recommended, spearman: chosen.spearman, weights: chosen.weights }, null, 2) + '\n');
      console.log(`Ağırlıklar yazıldı: ${WEIGHTS_FILE}. Yeniden hesaplanıyor…`);
      weights = chosen.weights;
      weightsSource = WEIGHTS_FILE;
      for (const e of entries) {
        if (!e.features || e.index === null) continue;
        const r = predictIndex(e.features, weights);
        e.index = r.index;
        e.contributions = r.contributions;
      }
    }
  }
}

const meta: DifficultyMeta = { generatedAt: new Date(), weights, weightsSource, timeModel: DEFAULT_TIME_MODEL, simRuns: sim ? simRuns : 0, realSource: realStats ? real : null, calibration };
mkdirSync(dirname(resolve(out)), { recursive: true });
writeFileSync(resolve(out), renderDifficultyReport(entries, meta));
writeFileSync(resolve(json), JSON.stringify(toDifficultyJson(entries, meta), null, 2) + '\n');
const chartsDir = resolve(dirname(out), stripCounter ? 'charts-sayacsiz' : stripFlip ? 'charts-flipsiz' : 'charts');
mkdirSync(chartsDir, { recursive: true });
for (const [name, svg] of Object.entries(difficultyCharts(entries))) writeFileSync(resolve(chartsDir, name), svg);
console.log(`Yazıldı: ${out}, ${json}, ${chartsDir}/`);
if (entries.some((e) => e.flags.some((f) => f.startsWith('HATALI')) || e.flags.includes('çözümsüz'))) {
  console.error('Hatalı ya da çözümsüz level var.');
  process.exit(1);
}
