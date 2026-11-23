// npm run levels:check [dosya] [--report dosya] [--difficulty]
// levels.json'daki her level'ı doğrular ve çözer, levels/report.md yazar.
// --difficulty: en kısa çözümü (A*) ve karar adımlarını da hesaplar, rapora ekler.
// Hatalı ya da çözülemeyen level varsa 1 ile çıkar.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { validateLevel } from '../src/levels/schema';
import { renderReport, reportHasBlockingProblem, type LevelReport } from '../src/levels/report';
import { gateStructure } from '../src/solver/gates';
import { solveOptimal } from '../src/solver/optimal';
import { scanOrders } from '../src/solver/orders';
import { solveLevel } from '../src/solver/solve';
import { runAllAgents } from '../src/sim/run';

const args = process.argv.slice(2);
let input = 'levels/levels.json';
let output = 'levels/report.md';
let difficulty = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--report') output = args[++i] ?? output;
  else if (args[i] === '--difficulty') difficulty = true;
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
    if (difficulty) {
      const o = solveOptimal(validation.level, { maxStates: 2_000_000, scanMaxStates: 1_000_000, timeLimitMs: 30_000 });
      report.optimal = o;
      const summary =
        o.status === 'solved'
          ? `${o.moves} hamle, ${o.repositions} yer değiştirme, ${o.decisionSteps} karar adımı${o.scanComplete ? '' : ', tarama eksik'}`
          : o.status === 'unverified'
            ? `doğrulanamadı, en az ${o.lowerBound} hamle`
            : o.status;
      console.log(`  en kısa: ${summary} (${o.statesExpanded}+${o.scanStates} durum, ${Math.round(o.elapsedMs)} ms)`);
      let orders = scanOrders(validation.level, { maxRepos: 2, maxMicro: 6_000_000, timeLimitMs: 30_000 });
      if (orders.status === 'partial') {
        const narrower = scanOrders(validation.level, { maxRepos: 1, maxMicro: 6_000_000, timeLimitMs: 30_000 });
        if (narrower.status === 'complete') orders = narrower;
      }
      report.orders = orders;
      report.gates = gateStructure(validation.level, orders);
      const freedom = orders.orderFreedom === null ? '?' : `${Math.round(orders.orderFreedom * 100)}%`;
      console.log(
        `  sıra: ${orders.status === 'complete' ? `${orders.exitOrdersTotal} sıra` : 'tarama eksik'}, serbestlik ${freedom}, R=${orders.maxRepos}, ölü uç ${orders.deadEnds.length}, kapı ${report.gates.gates.length} (${orders.macroStates} makro, ${orders.microStates} mikro, ${Math.round(orders.elapsedMs)} ms)`,
      );
      const simStart = Date.now();
      report.sims = runAllAgents(validation.level, { runs: 200, seed: 1, optimalMoves: o.status === 'solved' ? o.moves : null });
      console.log(`  sim: ${report.sims.map((x) => `${x.label} ${Math.round(x.passRate * 100)}%`).join(', ')} (${Date.now() - simStart} ms)`);
    }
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
