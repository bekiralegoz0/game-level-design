// Level inceleme kartları: tahta resmi, brief, çözücü metrikleri, gerçek veri ve uyarılar. Markdown ve SVG üretir.
// Yalnız okur; level'ı değiştirmez. Referans level'lar ve sıra 16 üstü kartlara girmez.
import { renderBoardSvg } from '../analysis/board-svg';
import { curveChart, type CurvePoint } from '../analysis/charts';
import { realKey, type RealLevelStats } from '../analysis/csv';
import { tier, TIER_LABELS } from '../analysis/stats';
import { DEFAULT_SEC_PER_MOVE, detectAntiPatterns, type Warning } from './antipatterns';
import { findDifficulty, type DifficultyFile, type DifficultyLevel } from './difficulty';
import type { LevelRecord } from './schema';
import { SECTIONS, normalizeSection } from './sections';

export const MAX_CARD_ORDER = 16;

export interface CardInput {
  levels: LevelRecord[];
  difficulty: DifficultyFile | null;
  /** analysis/levels.csv'den; anahtar realKey(levelId, variant, version). */
  real: Map<string, RealLevelStats> | null;
  /** Blok başına dokunuş ısısı; anahtar `levelId|version|variant` (analysis/analysis.json). */
  heat: Map<string, Record<string, number>> | null;
  cell?: number;
}

export interface Card {
  level: LevelRecord;
  sectionLabel: string;
  difficulty: DifficultyLevel | null;
  /** Zorluk raporu level'ın eski bir sürümüne ait. */
  stale: boolean;
  real: RealLevelStats | null;
  heat: Record<string, number> | null;
  warnings: Warning[];
  fileBase: string;
  svg: string;
  heatSvg: string | null;
}

export const cardFileBase = (l: LevelRecord): string => `${l.levelId}-${l.variant}-v${l.version}`;

export function isCardLevel(l: LevelRecord): boolean {
  return normalizeSection(l.brief?.section) !== 'reference' && l.order <= MAX_CARD_ORDER;
}

export function buildCards(input: CardInput): Card[] {
  const cell = input.cell ?? 32;
  const cards: Card[] = [];
  for (const level of input.levels) {
    if (!isCardLevel(level)) continue;
    const difficulty = findDifficulty(input.difficulty, level.levelId, level.variant);
    const real = input.real?.get(realKey(level.levelId, level.variant, level.version)) ?? null;
    const heat = input.heat?.get(`${level.levelId}|${level.version}|${level.variant}`) ?? null;
    // Hamle başına saniye gerçek veriden, ama yalnız yeterli örneklemde; yoksa varsayılan.
    const secPerMove = real && !real.smallSample && real.winDurationMedianMs && real.winMovesMedian ? Math.round((real.winDurationMedianMs / 100 / real.winMovesMedian)) / 10 : DEFAULT_SEC_PER_MOVE;
    const siblings = input.levels.filter((l) => l.levelId === level.levelId && l.variant !== level.variant);
    const warnings = detectAntiPatterns(level, { difficulty, real, siblings, secPerMove });
    const sec = normalizeSection(level.brief?.section);
    const title = `${level.levelId} ${level.variant} v${level.version}`;
    cards.push({
      level,
      sectionLabel: sec ? SECTIONS[sec].label : level.brief?.section ?? '–',
      difficulty,
      stale: difficulty !== null && difficulty.version !== level.version,
      real,
      heat,
      warnings,
      fileBase: cardFileBase(level),
      svg: renderBoardSvg(level, { cell, title }),
      heatSvg: heat ? renderBoardSvg(level, { cell, title: `${title} — dokunuş / deneme`, heat }) : null,
    });
  }
  return cards.sort((a, b) => a.level.order - b.level.order || a.level.variant.localeCompare(b.level.variant));
}

/** Engelleyici uyarı: kapı açılamıyor ya da çözücü hata işaretli. */
export function cardsHaveBlocking(cards: Card[]): boolean {
  return cards.some((c) => c.warnings.some((w) => w.severity === 'error'));
}

export function curvePoints(cards: Card[]): CurvePoint[] {
  return cards.map((c) => ({
    order: c.level.order,
    label: `${c.level.levelId}${c.level.variant !== 'a' ? c.level.variant : ''}`,
    section: normalizeSection(c.level.brief?.section),
    index: c.difficulty?.index ?? null,
    target: c.level.brief?.targetMedianAttempts ?? null,
    real: c.real?.medianAttempts ?? null,
    faded: c.real?.smallSample ?? false,
  }));
}

export function renderCurveSvg(cards: Card[]): string {
  return curveChart('Zorluk eğrisi: tahmini indeks, hedef ve gerçek medyan deneme', curvePoints(cards));
}

const pct = (v: number | null | undefined): string => (v === null || v === undefined ? '–' : `${Math.round(v * 100)}%`);
const num = (v: number | null | undefined, d = 1): string => (v === null || v === undefined ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(d));
const SEV: Record<Warning['severity'], string> = { error: 'HATA', warn: 'uyarı', info: 'bilgi' };

export interface CardsRenderOptions {
  generatedAt: string;
  /** cards.md'ye göre göreli dosya yolları. */
  svgDir?: string;
  curveFile?: string | null;
}

export function renderCardsMarkdown(cards: Card[], opts: CardsRenderOptions): string {
  const dir = opts.svgDir ?? 'cards';
  const L: string[] = ['# Level kartları', '', `Üretim: ${opts.generatedAt}. ${cards.length} kart; referans level'lar ve sıra ${MAX_CARD_ORDER} üstü dışarıda.`, ''];
  L.push('Uyarılar öneri değil işarettir; tasarım kararı proje sahibinindir. HATA = kapı açılamıyor ya da çözücü hata işaretli (araç 1 ile çıkar). Zorluk metrikleri `levels/difficulty.json`, gerçek veri `analysis/levels.csv`, dokunuş ısısı `analysis/analysis.json` kaynaklıdır.', '');
  if (opts.curveFile) L.push(`![Zorluk eğrisi](${opts.curveFile})`, '');
  L.push('| Sıra | Level | Bölüm | İndeks | Hedef deneme | Gerçek deneme | En kısa | Açıcı | Uyarı |', '|---|---|---|---|---|---|---|---|---|');
  for (const c of cards) {
    const m = c.difficulty?.metrics;
    const warn = c.warnings.filter((w) => w.severity !== 'info').length;
    const err = c.warnings.filter((w) => w.severity === 'error').length;
    L.push(`| ${c.level.order} | ${c.level.levelId} ${c.level.variant} v${c.level.version} | ${c.sectionLabel} | ${num(c.difficulty?.index)}${c.stale ? ' (eski)' : ''} | ${num(c.level.brief?.targetMedianAttempts)} | ${num(c.real?.medianAttempts)}${c.real?.smallSample ? ' *' : ''} | ${m?.optimalMoves ?? '–'}${m?.repositions ? ` (+${m.repositions})` : ''} | ${m?.openers ?? '–'} | ${err ? `**${err} HATA**` : warn ? `${warn} uyarı` : 'temiz'} |`);
  }
  L.push('', '`*` küçük örneklem (10 oyuncudan az).', '');
  for (const c of cards) {
    const l = c.level;
    const b = l.brief ?? {};
    const m = c.difficulty?.metrics ?? null;
    L.push(`## ${l.order}. ${l.levelId} ${l.variant} v${l.version} — ${c.sectionLabel} (${l.status})`, '');
    L.push(`![${l.levelId} ${l.variant}](${dir}/${c.fileBase}.svg)`, '');
    if (c.heatSvg) L.push(`![${l.levelId} ${l.variant} dokunuş ısısı](${dir}/${c.fileBase}-isi.svg)`, '');
    L.push('**Brief**', '');
    L.push(`- Hedef medyan deneme ${num(b.targetMedianAttempts)}, ilk denemede geçme ${pct(b.targetFirstTryPass)}${b.predictedIndex !== undefined ? `, tasarımcı indeksi ${b.predictedIndex}` : ''}.`);
    if (b.intent) L.push(`- Niyet: ${b.intent}`);
    if (b.notes) L.push(`- Not: ${b.notes}`);
    L.push(`- ${l.width}×${l.height}, ${l.blocks.length} blok (${l.blocks.filter((x) => x.ghost).length} ghost), ${l.exits.length} çıkış (${l.exits.filter((e) => (e.iceCount ?? 0) > 0).length} Ice Door, ${l.exits.filter((e) => e.flip).length} Flip Door), ${(l.shutters ?? []).length} Shutter, süre ${l.timeLimitSec} s.`, '');
    L.push('**Çözücü**', '');
    if (!c.difficulty) L.push('Çözücü verisi yok: `npm run levels:difficulty` çalıştır.', '');
    else if (!m) L.push(`Çözücü metrikleri yok (${c.difficulty.flags.join('; ') || 'bilinmeyen neden'}).`, '');
    else {
      if (c.stale) L.push(`> Eski veri: rapor v${c.difficulty.version}, level v${l.version}. \`npm run levels:difficulty\` ile yenile.`, '');
      L.push(`- Zorluk indeksi ${num(c.difficulty.index)} / 10${c.difficulty.flags.length ? ` (${c.difficulty.flags.join('; ')})` : ''}.`);
      L.push(`- En kısa çözüm ${m.optimalMoves ?? '–'} hamle, ${m.repositions ?? '–'} yer değiştirme; karar adımı ${m.decisionSteps}; zorunlu hamle ${pct(m.forcedShare)}.`);
      L.push(`- Açılışta çıkabilen ${m.openers}; sıra serbestliği ${pct(m.orderFreedom)}${m.exitOrdersTotal !== null ? ` (${m.exitOrdersTotal} sıra)` : ''}; ölü uç ${m.deadEnds}.`);
      L.push(`- Ghost zorunlu: ${m.ghostRequired === null ? 'doğrulanamadı' : m.ghostRequired ? `evet, en az ${m.minGhostPasses ?? '–'} geçiş` : 'hayır'}. Kapı ${m.gates}, borç ${m.gateDebt}, açılamayan ${m.gatesUnreachable}.${m.locksStatus && m.locksStatus !== 'none' ? ` Kilit payı ${m.lockShare === null || m.lockShare === undefined ? 'doğrulanamadı' : pct(m.lockShare)}.` : ''}`);
      L.push(`- Süre oranı ${num(m.timeBudgetRatio)}× (tahmini en kısa ${num(m.estimatedOptimalSec, 0)} s). Simüle geçme: dalgın ${pct(m.simPass.noisy25)}, rastgele ${pct(m.simPass.randomValid)}.`, '');
    }
    L.push('**Gerçek veri**', '');
    if (!c.real) L.push('Henüz yok.', '');
    else {
      const t = tier(c.real.players);
      L.push(`- ${c.real.players} oyuncu, ${c.real.attempts} deneme (${TIER_LABELS[t]}). Medyan deneme ${num(c.real.medianAttempts)}, ilk denemede geçme ${pct(c.real.firstTryPass)}.`, '');
    }
    L.push('**Uyarılar**', '');
    if (c.warnings.length === 0) L.push('Temiz.', '');
    else {
      for (const w of c.warnings) L.push(`- ${SEV[w.severity]} \`${w.code}\`: ${w.message}`);
      L.push('');
    }
  }
  return L.join('\n');
}
