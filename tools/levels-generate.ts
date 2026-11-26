// npm run levels:generate -- --spec levels/specs/<ad>.json [--seed N] [--count N] [--keep N] [--rounds N] [--budget N] [--time MS] [--jobs N] [--out levels/generated]
// Brief'ten aday level üretir, çözücü ve simülasyonla eler, en iyi K adayı kartlarıyla ve huni özetiyle yazar.
// levels/levels.json ve Sheet'e yazmaz; seçimi proje sahibi yapar (levels:to-sheet → importLevels → levels:pull).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { difficultyFileFrom, renderCandidatesMarkdown, summarize, toRecords } from '../src/generate/output';
import { makeEvaluator } from '../src/generate/pool';
import { generate } from '../src/generate/search';
import { parseSpec, type GenSpec } from '../src/generate/spec';
import type { LevelRecord } from '../src/levels/schema';

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const specPath = opt('--spec');
if (!specPath) {
  console.error('Kullanım: npm run levels:generate -- --spec levels/specs/<ad>.json [--seed N] [--count N] [--keep N] [--rounds N] [--budget N] [--time MS] [--jobs N] [--out levels/generated]');
  process.exit(1);
}
if (!existsSync(resolve(specPath))) {
  console.error(`${specPath} yok.`);
  process.exit(1);
}
const raw = JSON.parse(readFileSync(resolve(specPath), 'utf8')) as GenSpec;
const override = (key: 'seed' | 'candidates' | 'keep' | 'rounds' | 'maxStates' | 'timeLimitMs', flag: string): void => {
  const v = opt(flag);
  if (v !== undefined) raw[key] = Number(v);
};
override('seed', '--seed');
override('candidates', '--count');
override('keep', '--keep');
override('rounds', '--rounds');
override('maxStates', '--budget');
override('timeLimitMs', '--time');
const { spec, errors } = parseSpec(raw);
if (!spec) {
  for (const e of errors) console.error(`HATA ${e}`);
  process.exit(1);
}
const jobs = Number(opt('--jobs') ?? Math.max(1, availableParallelism() - 1));
const outDir = resolve(opt('--out') ?? 'levels/generated');
const existing: LevelRecord[] = existsSync('levels/levels.json') ? (JSON.parse(readFileSync('levels/levels.json', 'utf8')) as LevelRecord[]) : [];

const evaluate = makeEvaluator(spec, { jobs, warn: (m) => console.warn(`Uyarı: ${m}`) });
const result = await generate(spec, { evaluate, log: (line) => console.log(line) });
await evaluate.close();

const f = result.funnel;
const funnelText = `schema ${f.schema.out} · solvable ${f.solvable.out} · optimal ${f.optimal.out} (doğrulanamadı ${result.unverified}) · locks ${f.locks.out} · bands ${f.bands.out} · sim ${f.sim.out}`;
if (result.kept.length === 0) {
  const last = [...Object.entries(f)].reverse().find(([, c]) => c.out > 0)?.[0] ?? 'schema';
  const top = Object.entries(result.rejections[last] ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v})`).join(', ');
  console.error(`Huni boş: ${last} aşamasında hepsi elendi; brief'i gevşet. Huni: ${funnelText}.${top ? ` En sık nedenler: ${top}.` : ''}`);
  process.exit(1);
}
const records = toRecords(result, existing);
const taken = existing.filter((l) => l.levelId === spec.levelId).map((l) => l.variant);
if (taken.length > 0) console.log(`Uyarı: Sheet'te ${spec.levelId} ${taken.join(', ')} var; yeni adaylar ${records.map((r) => r.variant).join(', ')} olarak adlandırıldı.`);
const generatedAt = new Date().toISOString();
const summary = summarize(result, records, generatedAt);
const base = `${spec.name}-${spec.seed}`;
const svgDir = resolve(outDir, base);
mkdirSync(svgDir, { recursive: true });
const { markdown, svgs } = renderCandidatesMarkdown(records, difficultyFileFrom(result, records), summary, base);
writeFileSync(resolve(outDir, `${base}.json`), JSON.stringify(records, null, 2) + '\n');
writeFileSync(resolve(outDir, `${base}.summary.json`), JSON.stringify(summary, null, 2) + '\n');
writeFileSync(resolve(outDir, `${base}.md`), markdown + '\n');
for (const s of svgs) writeFileSync(resolve(svgDir, s.name), s.svg);
const rel = outDir.replace(process.cwd() + '/', '');
console.log(`${spec.name} seed ${spec.seed}: ${result.candidates} aday, ${result.unique} tekil, ${records.length} seçildi (${(result.elapsedMs / 1000).toFixed(1)} s). Huni: ${funnelText}.`);
console.log(`Yazıldı: ${rel}/${base}.json, ${rel}/${base}.summary.json, ${rel}/${base}.md, ${rel}/${base}/*.svg`);
