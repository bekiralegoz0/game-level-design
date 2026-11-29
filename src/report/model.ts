// Sunum raporu modeli: repodaki çıktıları (levels.json, difficulty.json, üretici özetleri, analiz CSV'si, git)
// tek bir yapıya indirger. Yalnız okur; eksik girdi hata değil, ilgili bölüm null olur (HTML'de "Henüz yok").
import type { FunnelStage } from '../analysis/charts';
import type { CurvePoint } from '../analysis/charts';
import type { RealLevelStats } from '../analysis/csv';
import { tier, TIER_LABELS, type Tier } from '../analysis/stats';
import { buildCards, curvePoints, type Card } from '../levels/cards';
import { findDifficulty, type DifficultyFile, type DifficultyLevel } from '../levels/difficulty';
import type { LevelRecord } from '../levels/schema';
import { automationContent, type AutomationContent } from './automation';
import { discrimination, type Experiment, type ExperimentPair, type ExperimentSummary } from './discrimination';
import { MECHANICS, type Mechanic, type RepoFacts } from './types';

export type { Mechanic, RepoFacts } from './types';
export { MECHANICS } from './types';

export interface GeneratedSummary {
  name: string;
  seed: number;
  candidates: number;
  unique: number;
  rounds: number;
  elapsedMs: number;
  unverified: number;
  /** Aşama → giren ve o aşamada elenen sayısı. */
  funnel: Record<string, { in: number; out: number }>;
}

export interface ReportInput {
  levels: LevelRecord[];
  difficulty: DifficultyFile | null;
  /** levels/difficulty-sayacsiz.json: aynı level'lar ghostCounter atılarak ölçülmüş. */
  difficultyNoCounter: DifficultyFile | null;
  /** Diğer engel deneyleri (docs/sunum/sunum.json): aynı tahtaların engelli (with) ve engelsiz (without) ölçümü. */
  experiments?: ExperimentInput[];
  summaries: GeneratedSummary[];
  /** Anahtar realKey(levelId, variant, version). */
  real: Map<string, RealLevelStats> | null;
  repo: RepoFacts;
  gameUrl: string | null;
  generatedAt: Date;
}

export interface ExperimentInput {
  name: string;
  obstacle: string;
  with: DifficultyFile;
  without: DifficultyFile;
}

/** Level verisinde geçen mekanikler: Ice Door sayaçlı çıkış, Shutter listesi, ghost bloğu, sayaçlı ghost, Flip Door. */
export function mechanicsPresent(levels: LevelRecord[]): Mechanic[] {
  const has: Record<Mechanic, boolean> = { 'Ice Door': false, Shutter: false, Ghost: false, 'Sayaçlı Ghost': false, 'Flip Door': false };
  for (const l of levels) {
    if (l.exits.some((e) => (e.iceCount ?? 0) > 0)) has['Ice Door'] = true;
    if (l.exits.some((e) => e.flip === true)) has['Flip Door'] = true;
    if ((l.shutters?.length ?? 0) > 0) has.Shutter = true;
    for (const b of l.blocks) {
      if (b.ghost) has.Ghost = true;
      if (b.ghostCounter !== undefined) has['Sayaçlı Ghost'] = true;
    }
  }
  return MECHANICS.filter((m) => has[m]);
}

export interface GhostRow {
  label: string;
  index: number | null;
  repositions: number | null;
  ghostRequired: boolean | null;
  noisyPass: number | null;
}

export type CounterPair = ExperimentPair;

export interface ExperimentModel extends Experiment {
  summary: ExperimentSummary;
}

export interface ObstaclePlan {
  key: 'flip' | 'arrow' | 'lockKey' | 'fixed';
  name: string;
  rule: string;
  inEngine: boolean;
}

export const FUNNEL_LABELS: Record<string, string> = {
  schema: 'Şema',
  solvable: 'Çözülebilir',
  optimal: 'En kısa çözüm',
  locks: 'Kilit',
  bands: 'Bantlar',
  sim: 'Simülasyon',
  diversity: 'Çeşitlilik',
};

export interface ReportModel {
  generatedAt: Date;
  gameUrl: string | null;
  repo: RepoFacts;
  headline: { candidates: number; liveLevels: number; draftLevels: number; mechanics: Mechanic[] };
  pipeline: string[];
  generatorLoop: string[];
  ghost: GhostRow[];
  /** İlk deney (Sayaçlı Ghost); geriye uyum. */
  counterGhost: { pairs: CounterPair[] } | null;
  /** Tüm engel deneyleri, ölçüm sırasıyla. */
  experiments: ExperimentModel[];
  obstacles: ObstaclePlan[];
  funnel: { summaries: GeneratedSummary[]; highlighted: GeneratedSummary | null; stages: FunnelStage[]; kept: number } | null;
  pack: { cards: Card[]; curve: CurvePoint[] };
  real: { players: number; tier: Tier; label: string; rows: RealLevelStats[] } | null;
  automation: AutomationContent;
}

const label = (d: { levelId: string; variant: string; version: number }): string => `${d.levelId} ${d.variant} v${d.version}`;

export function buildReport(input: ReportInput): ReportModel {
  const { levels, difficulty, difficultyNoCounter, summaries } = input;
  const mechanics = mechanicsPresent(levels);
  const headline = {
    candidates: summaries.reduce((n, s) => n + s.candidates, 0),
    liveLevels: levels.filter((l) => l.status === 'live').length,
    draftLevels: levels.filter((l) => l.status === 'draft').length,
    mechanics,
  };

  const ghost: GhostRow[] = (difficulty?.levels ?? [])
    .filter((d) => (d.metrics?.ghosts ?? 0) > 0)
    .map((d) => ({
      label: label(d),
      index: d.index,
      repositions: d.metrics?.repositions ?? null,
      ghostRequired: d.metrics?.ghostRequired ?? null,
      noisyPass: d.metrics?.simPass?.noisy25 ?? null,
    }));

  const experiments: ExperimentModel[] = [];
  let counterGhost: ReportModel['counterGhost'] = null;
  if (difficulty && difficultyNoCounter) {
    const pairs: CounterPair[] = [];
    for (const l of levels) {
      if (!l.blocks.some((b) => b.ghostCounter !== undefined)) continue;
      const after = findDifficulty(difficulty, l.levelId, l.variant);
      const before = findDifficulty(difficultyNoCounter, l.levelId, l.variant);
      if (after && before) pairs.push({ label: label(after), before, after });
    }
    if (pairs.length > 0) {
      counterGhost = { pairs };
      const exp: Experiment = { name: 'Sayaçlı Ghost', obstacle: 'counterGhost', pairs };
      experiments.push({ ...exp, summary: discrimination(exp) });
    }
  }
  for (const x of input.experiments ?? []) {
    // Deney dosyaları o deney için üretilir: engelli dosyadaki her level, engelsiz dosyadaki eşiyle çift olur.
    const pairs: ExperimentPair[] = [];
    for (const after of x.with.levels) {
      const before = findDifficulty(x.without, after.levelId, after.variant);
      if (before) pairs.push({ label: label(after), before, after });
    }
    if (pairs.length === 0) continue;
    const exp: Experiment = { name: x.name, obstacle: x.obstacle, pairs };
    experiments.push({ ...exp, summary: discrimination(exp) });
  }

  const obstacles: ObstaclePlan[] = [
    { key: 'flip', name: 'Flip Door', rule: 'Kapı her çıkışta açılır ya da kapanır.', inEngine: true },
    { key: 'arrow', name: 'Arrow Block', rule: 'Ok bloğu yalnız ok yönünde kayar.', inEngine: false },
    { key: 'lockKey', name: 'Lock & Key', rule: 'Anahtarlı bloklar çıkınca kilit açılır.', inEngine: false },
    { key: 'fixed', name: 'Sabit blok', rule: 'Sabit blok yalnız çıkışa kayar.', inEngine: false },
  ];

  let funnel: ReportModel['funnel'] = null;
  if (summaries.length > 0) {
    const highlighted = summaries.reduce((best, s) => (s.candidates > best.candidates ? s : best), summaries[0]!);
    const entries = Object.entries(highlighted.funnel);
    const stages: FunnelStage[] = entries.map(([k, v]) => ({ label: FUNNEL_LABELS[k] ?? k, count: v.in }));
    const last = entries[entries.length - 1]?.[1];
    funnel = { summaries, highlighted, stages, kept: last ? last.in - last.out : 0 };
  }

  const cards = buildCards({ levels, difficulty, real: input.real, heat: null });
  const pack = { cards, curve: curvePoints(cards) };

  let real: ReportModel['real'] = null;
  if (input.real) {
    const rows = [...input.real.values()].sort((a, b) => a.levelId.localeCompare(b.levelId) || a.variant.localeCompare(b.variant));
    const players = rows.reduce((n, r) => Math.max(n, r.players), 0);
    if (players > 0) real = { players, tier: tier(players), label: TIER_LABELS[tier(players)], rows };
  }

  return {
    generatedAt: input.generatedAt,
    gameUrl: input.gameUrl,
    repo: input.repo,
    headline,
    pipeline: ['Sheet', 'levels:pull', 'levels:check', 'levels:difficulty', 'levels:cards', 'deploy', 'analyze'],
    generatorLoop: ['Brief', 'Aday üretimi', 'Çözücü', 'Simülasyon', 'Çeşitlilik', 'Seçim (tasarımcı)'],
    ghost,
    counterGhost,
    experiments,
    obstacles,
    funnel,
    pack,
    real,
    automation: automationContent(input.repo, real?.players ?? 0, mechanics, experiments.map((e) => e.summary)),
  };
}
