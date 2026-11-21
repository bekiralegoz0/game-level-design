// npm run levels:check [dosya] [--report dosya]
// levels.json'daki her level'ı doğrular ve çözer, levels/report.md yazar.
// Hatalı ya da çözülemeyen level varsa 1 ile çıkar.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { validateLevel } from '../src/levels/schema';
import { renderReport, reportHasBlockingProblem, type LevelReport } from '../src/levels/report';
import { solveLevel } from '../src/solver/solve';

const args = process.argv.slice(2);
let input = 'levels/levels.json';
let output = 'levels/report.md';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--report') output = args[++i] ?? output;
  else input = args[i]!;
}

const raw = JSON.parse(readFileSync(resolve(input), 'utf8')) as unknown;
const records: unknown[] = Array.isArray(raw) ? raw : (raw as { levels?: unknown[] }).levels ?? [raw];

const reports: LevelReport[] = [];
for (const rec of records) {
  const o = (typeof rec === 'object' && rec !== null ? rec : {}) as Record<string, unknown>;
  const validation = validateLevel(rec);
  const report: LevelReport = {
    levelId: typeof o.levelId === 'string' ? o.levelId : '?',
    order: typeof o.order === 'number' ? o.order : null,
    variant: typeof o.variant === 'string' ? o.variant : '',
    version: typeof o.version === 'number' ? o.version : null,
    status: typeof o.status === 'string' ? o.status : '',
    validation,
    solve: null,
  };
  if (validation.level) {
    const started = Date.now();
    report.solve = solveLevel(validation.level, { maxStates: 300_000, timeLimitMs: 20_000 });
    const ms = Date.now() - started;
    console.log(`${report.levelId} ${report.variant}: ${report.solve.status} (${report.solve.statesExplored} durum, ${ms} ms)`);
  } else {
    console.log(`${report.levelId} ${report.variant}: HATALI`);
    for (const e of validation.errors) console.log(`  - ${e}`);
  }
  reports.push(report);
}

mkdirSync(dirname(resolve(output)), { recursive: true });
writeFileSync(resolve(output), renderReport(reports, new Date()));
console.log(`Rapor yazıldı: ${output}`);
if (reportHasBlockingProblem(reports)) {
  console.error('Hatalı ya da çözülemeyen level var. Yayın durduruldu.');
  process.exit(1);
}
