// Üretici çıktıları: seçilen adaylar → LevelRecord[] (Sheet'e aktarılabilir), kartlar için zorluk dosyası,
// huni özeti ve kartlı Markdown. Dosya yazmaz; araç (tools/levels-generate.ts) yazar.
import { buildCards, renderCardsMarkdown } from '../levels/cards';
import type { DifficultyFile, DifficultyLevel } from '../levels/difficulty';
import type { LevelRecord } from '../levels/schema';
import type { Evaluation } from './evaluate';
import type { FunnelCounts, GenerationResult } from './search';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

/** Mevcut level'lardaki aynı levelId varyantlarından sonra harf verir (a/b/c varsa d, e…); yoksa a'dan. */
export function nextVariants(existing: LevelRecord[], levelId: string, n: number): string[] {
  const used = new Set(existing.filter((l) => l.levelId === levelId).map((l) => l.variant));
  const out: string[] = [];
  for (const ch of ALPHABET) {
    if (out.length >= n) break;
    if (!used.has(ch)) out.push(ch);
  }
  return out;
}

const fmt = (v: number | null | undefined, d = 2): string => (v === null || v === undefined ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(d));

function metricNote(e: Evaluation): string {
  const m = e.entry?.metrics;
  if (!m) return '';
  return `indeks ${fmt(e.entry?.index, 1)}, en kısa ${fmt(m.optimalMoves)} hamle / ${fmt(m.repositions)} yer değiştirme, açıcı ${m.openers}, dalgın geçme ${fmt(m.simPass['noisy25'])}, süre oranı ${fmt(m.timeBudgetRatio, 1)}×${m.locksStatus && m.locksStatus !== 'none' ? `, kilit payı ${fmt(m.lockShare)}` : ''}`;
}

/** kept → LevelRecord[]: levelId/order brief'ten, variant nextVariants, version 1, status draft, brief dolu. */
export function toRecords(result: GenerationResult, existing: LevelRecord[]): LevelRecord[] {
  const { spec } = result;
  const variants = nextVariants(existing, spec.levelId, result.kept.length);
  return result.kept.map((e, i) => ({
    ...e.level,
    levelId: spec.levelId,
    order: spec.order,
    variant: variants[i] ?? ALPHABET[i] ?? 'z',
    version: 1,
    status: 'draft',
    brief: {
      section: spec.section,
      ...(spec.targets.attempts ? { targetMedianAttempts: spec.targets.attempts[0] } : {}),
      intent: `üretici: ${spec.name}, seed ${spec.seed}`,
      notes: `uygunluk ${fmt(e.fitness)}; ${metricNote(e)}`,
    },
  }));
}

/** Kart üreticisinin okuduğu biçim; girişler sıraya göre kayıtlarla eşlenir. */
export function difficultyFileFrom(result: GenerationResult, records: LevelRecord[]): DifficultyFile {
  const levels: DifficultyLevel[] = result.kept.map((e, i) => {
    const r = records[i]!;
    const entry = e.entry;
    return {
      levelId: r.levelId,
      variant: r.variant,
      version: r.version,
      order: r.order,
      status: r.status,
      index: entry?.index ?? null,
      flags: entry?.flags ?? [],
      contributions: entry?.contributions ?? null,
      features: entry?.features ?? null,
      metrics: entry?.metrics ?? null,
      brief: r.brief ?? null,
      real: null,
      gates: entry?.gates ? { gates: entry.gates.gates } : null,
    };
  });
  return { generatedAt: new Date(0).toISOString(), weightsSource: 'default', levels };
}

export interface Summary {
  name: string;
  seed: number;
  generatedAt: string;
  candidates: number;
  unique: number;
  duplicates: number;
  rounds: number;
  funnel: FunnelCounts;
  unverified: number;
  rejections: Record<string, Record<string, number>>;
  kept: { variant: string; fitness: number; index: number | null; repositions: number | null; openers: number | null; simNoisy: number | null; lockShare: number | null }[];
  elapsedMs: number;
}

export function summarize(result: GenerationResult, records: LevelRecord[], generatedAt: string): Summary {
  return {
    name: result.spec.name,
    seed: result.spec.seed,
    generatedAt,
    candidates: result.candidates,
    unique: result.unique,
    duplicates: result.duplicates,
    rounds: result.rounds,
    funnel: result.funnel,
    unverified: result.unverified,
    rejections: result.rejections,
    kept: result.kept.map((e, i) => ({
      variant: records[i]?.variant ?? '?',
      fitness: e.fitness ?? Infinity,
      index: e.entry?.index ?? null,
      repositions: e.entry?.metrics?.repositions ?? null,
      openers: e.entry?.metrics?.openers ?? null,
      simNoisy: e.entry?.metrics?.simPass['noisy25'] ?? null,
      lockShare: e.entry?.metrics?.lockShare ?? null,
    })),
    elapsedMs: result.elapsedMs,
  };
}

const STAGE_LABELS: Record<string, string> = { schema: 'Şema geçerli', solvable: 'Çözülebilir', optimal: 'En kısa çözüm bulundu', locks: 'Kilit / açılamayan kapı yok', bands: 'Bantlar (yer değiştirme, açıcı, ghost, süre, indeks)', sim: 'Simülasyon geçme bandı', diversity: 'Çeşitlilik seçimi' };

export function renderCandidatesMarkdown(records: LevelRecord[], difficulty: DifficultyFile, summary: Summary, svgDir: string): { markdown: string; svgs: { name: string; svg: string }[] } {
  const L: string[] = [`# Üretici adayları: ${summary.name} (seed ${summary.seed})`, ''];
  L.push(`Üretim: ${summary.generatedAt}. ${summary.candidates} aday huniye girdi, ${summary.unique} tekil ölçüldü (${summary.duplicates} yinelenen atlandı), ${summary.rounds} mutasyon turu, ${(summary.elapsedMs / 1000).toFixed(1)} s. Doğrulanamayan ${summary.unverified}.`, '');
  L.push('| Aşama | Giren | Elenen | Geçen |', '|---|---|---|---|');
  for (const [stage, c] of Object.entries(summary.funnel)) L.push(`| ${STAGE_LABELS[stage] ?? stage} | ${c.in} | ${c.out} | ${c.in - c.out} |`);
  L.push('', 'Seçilen adaylar fitness artan sırada; "uygunluk" bant ortasına uzaklıktır (0 en iyi). Seçtiğin adayı Sheet\'e almak için README "Level üretici" bölümü.', '');
  // Adaylar birbirinin A/B varyantı değildir: her biri tek başına kartlanır, kardeş karşılaştırması (variant.diff) yapılmaz.
  const cards = records.flatMap((r) => buildCards({ levels: [r], difficulty, real: null, heat: null }));
  L.push(renderCardsMarkdown(cards, { generatedAt: summary.generatedAt, svgDir, curveFile: null }).replace(/^# Level kartları\n\n[^\n]*\n\n[^\n]*\n\n/, ''));
  const svgs = cards.map((c) => ({ name: `${c.fileBase}.svg`, svg: c.svg }));
  return { markdown: L.join('\n'), svgs };
}
