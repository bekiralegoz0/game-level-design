// levels/difficulty.md, levels/difficulty.json ve grafikler.
import { barChart, lineChart, scatterChart } from '../analysis/charts';
import type { TimeModel } from '../sim/timeModel';
import type { Calibration } from './calibrate';
import { FEATURE_FORMULAS, FEATURE_LABELS, FEATURE_NAMES } from './features';
import type { Weights } from './index';
import type { DifficultyEntry } from './pipeline';

/** Önce/sonra ölçümü: sayaçlı ghost'ların sayacını siler (ghost kalır); girdiyi değiştirmez. */
export function stripCounters<T extends { blocks: { ghostCounter?: number }[] }>(levels: T[]): T[] {
  return levels.map((l) => ({ ...l, blocks: l.blocks.map(({ ghostCounter: _c, ...b }) => ({ ...b })) })) as T[];
}

/** Önce/sonra ölçümü: Flip Door'ları normal çıkışa çevirir; girdiyi değiştirmez. */
export function stripFlips<T extends { exits: { flip?: true }[] }>(levels: T[]): T[] {
  return levels.map((l) => ({ ...l, exits: l.exits.map(({ flip: _f, ...e }) => ({ ...e })) })) as T[];
}

export interface DifficultyMeta {
  generatedAt: Date;
  weights: Weights;
  weightsSource: string;
  timeModel: TimeModel;
  simRuns: number;
  realSource: string | null;
  calibration: { full: Calibration; quick: Calibration; recommended: 'full' | 'quick' } | null;
}

const COLOR_TR: Record<string, string> = { red: 'kırmızı', blue: 'mavi', green: 'yeşil', yellow: 'sarı', purple: 'mor' };
const fmt1 = (v: number | null | undefined): string => (v === null || v === undefined ? '-' : v.toFixed(1));
const fmtPct = (v: number | null | undefined): string => (v === null || v === undefined ? '-' : `${Math.round(v * 100)}%`);
const fmtStep = (p: { blockId: string; kind: string; x?: number; y?: number }): string => (p.kind === 'exit' ? `${p.blockId}↗` : `${p.blockId}→(${p.x},${p.y})`);
const list = (ids: string[]): string => (ids.length === 0 ? 'yok' : ids.join(', '));

function statusOf(e: DifficultyEntry): string {
  const err = e.flags.find((f) => f.startsWith('HATALI'));
  if (err) return 'HATALI';
  if (e.flags.includes('çözümsüz')) return 'ÇÖZÜMSÜZ';
  if (e.flags.includes('doğrulanamadı')) return 'doğrulanamadı';
  if (e.flags.length > 0) return e.flags.join('; ');
  return 'tamam';
}

export function renderDifficultyReport(entries: DifficultyEntry[], meta: DifficultyMeta): string {
  const L: string[] = [];
  L.push('# Zorluk raporu');
  L.push('');
  L.push(`Üretim: ${meta.generatedAt.toISOString()}. Ağırlıklar: ${meta.weightsSource}. Simülasyon: ajan başına ${meta.simRuns} koşu. Gerçek veri: ${meta.realSource ?? 'yok'}.`);
  L.push('');
  L.push(
    'İndeks = 10 × Σ ağırlık × özellik; her özellik 0–1, toplam ağırlık 1. Kilitleyen öğesiz tahtalarda çıkışlar her zaman güvenlidir (bkz. docs/karar-gunlugu.md): zorluk yer değiştirme anlarından, çıkışı fark etmekten ve süreden gelir; sayaçlı Ghost ya da Flip Door olan tahtalarda kilit payı da sayılır. Ağırlıklar ilk tahmindir; `--calibrate` gerçek medyan denemeyle uyarlar.',
  );
  L.push('');
  L.push('| Sıra | Level | Tahmini indeks | Hedef medyan deneme | Gerçek medyan deneme | En kısa (hamle / yer değ.) | Açılışta çıkabilen | Sıra serbestliği | Karar adımı | Ghost | Kilit payı | Süre oranı | Sim geçme (dalgın / rastgele) | Durum |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const e of entries) {
    const m = e.metrics;
    const real = e.real ? `${e.real.medianAttempts ?? '-'}${e.real.smallSample ? '*' : ''} (n=${e.real.players})` : '-';
    const noisy = m ? Object.entries(m.simPass).find(([k]) => k.startsWith('noisy'))?.[1] : undefined;
    L.push(
      `| ${e.order} | ${e.levelId} ${e.variant} v${e.version} | ${fmt1(e.index)} | ${e.brief?.targetMedianAttempts ?? '-'} | ${real} | ${
        m?.optimalMoves !== null && m?.optimalMoves !== undefined ? `${m.optimalMoves} / ${m.repositions}` : m?.lowerBound ? `≥ ${m.lowerBound}` : '-'
      } | ${m?.openers ?? '-'} | ${fmtPct(m?.orderFreedom ?? m?.optimalOrderFreedom)} | ${m?.decisionSteps ?? '-'} | ${
        m ? (m.ghostRequired ? `zorunlu (${m.minGhostPasses ?? '?'} geçiş)` : m.ghosts > 0 ? 'var' : '-') : '-'
      } | ${m ? (m.locksStatus === 'none' || m.locksStatus === undefined ? '-' : m.lockShare === null ? '?' : fmtPct(m.lockShare)) : '-'} | ${m?.timeBudgetRatio ? `${m.timeBudgetRatio.toFixed(1)}×` : '-'} | ${fmtPct(noisy)} / ${fmtPct(m?.simPass['randomValid'])} | ${statusOf(e)} |`,
    );
  }
  L.push('');
  L.push('Gerçek medyan deneme: `analysis/levels.csv` içinden; * küçük örneklem (10 oyuncudan az). Süre oranı = süre limiti / en kısa çözümün süre modeliyle tahmini süresi.');
  L.push('');
  L.push('## Özellikler ve ağırlıklar');
  L.push('');
  L.push('| Özellik | Ağırlık | Tanım | Formül |');
  L.push('|---|---|---|---|');
  for (const k of FEATURE_NAMES) L.push(`| ${k} | ${meta.weights[k].toFixed(2)} | ${FEATURE_LABELS[k]} | ${FEATURE_FORMULAS[k]} |`);
  if (meta.calibration) {
    const c = meta.calibration;
    L.push('');
    L.push('## Kalibrasyon');
    L.push('');
    L.push(`Hedef: 10 × log2(gerçek medyan deneme) / 3 (1 deneme → 0, 8 deneme → 10). ${c.full.rows} level-sürüm satırı. Önerilen: ${c.recommended === 'quick' ? '3 özellikli uyum (30 satırdan az veri)' : 'tam uyum'}.`);
    L.push('');
    L.push('| Uyum | Özellikler | Spearman | RMSE | Ağırlıklar |');
    L.push('|---|---|---|---|---|');
    for (const [name, cal] of [['tam', c.full], ['3 özellik', c.quick]] as const) {
      L.push(`| ${name} | ${cal.featuresUsed.join(', ')} | ${cal.spearman === null ? '-' : cal.spearman.toFixed(2)} | ${cal.rmse.toFixed(2)} | ${FEATURE_NAMES.filter((k) => cal.weights[k] > 0).map((k) => `${k} ${cal.weights[k].toFixed(2)}`).join(', ')} |`);
    }
  }
  for (const e of entries) {
    L.push('');
    L.push(`## ${e.levelId} (${e.variant}) v${e.version} — indeks ${fmt1(e.index)}`);
    L.push('');
    if (e.brief?.section || e.brief?.intent) L.push(`- Bölüm: ${e.brief.section ?? '-'}; niyet: ${e.brief.intent ?? '-'}`);
    for (const f of e.flags) L.push(`- ${f.startsWith('HATALI') ? f : `uyarı: ${f}`}`);
    const m = e.metrics;
    if (!m || !e.features || !e.contributions) continue;
    L.push(`- Özellikler (değer × ağırlık = katkı): ${FEATURE_NAMES.map((k) => `${k} ${e.features![k].toFixed(2)}×${meta.weights[k].toFixed(2)}=${e.contributions![k].toFixed(2)}`).join('; ')}`);
    if (m.optimalMoves !== null) {
      L.push(`- En kısa çözüm: ${m.optimalMoves} hamle (${m.repositions} yer değiştirme), tahmini süre ${m.estimatedOptimalSec === null ? '-' : Math.round(m.estimatedOptimalSec)} s / limit ${m.timeLimitSec} s; zorunlu hamle payı ${fmtPct(m.forcedShare)}; en az ghost geçişi ${m.minGhostPasses ?? '-'}.`);
      L.push(`- En kısa yol: ${e.path.map(fmtStep).join(', ')}`);
      if (m.decisions.length > 0) {
        L.push(`- Karar adımları: ${m.decisions.map((d) => `adım ${d.step} ${d.blockId}: ${d.movesAvailable} seçenekten ${d.optimalMoves ?? '?'} en kısada`).join('; ')}`);
      } else L.push('- Karar adımı yok: her an en az bir blok çıkabiliyor.');
    } else if (m.lowerBound !== null) L.push(`- En kısa çözüm doğrulanamadı: en az ${m.lowerBound} hamle.`);
    if (m.exitOrdersTotal !== null) {
      L.push(`- Çıkış sıraları (adım başına en fazla ${m.orderMaxRepos} yer değiştirme): ${m.exitOrdersTotal >= 1e12 ? '≥ 1e12' : m.exitOrdersTotal} / ${m.maxExitOrders}; serbestlik ${fmtPct(m.orderFreedom)}; zorunlu öncelik ${m.mustPrecede}; ölü uç ${m.deadEnds}.`);
    }
    if (e.gates && e.gates.gates.length > 0) {
      L.push(`- Kapılar (${e.gates.regions.length} bölge):`);
      for (const g of e.gates.gates) {
        const name = g.kind === 'ice' ? `Ice Door, ${COLOR_TR[g.color ?? ''] ?? g.color}` : 'Shutter';
        L.push(`  - ${g.id} (${name}, sayaç ${g.count}): bölgede arz ${g.regionSupply.length}, borç ${g.debt}, açılabilir ${g.reachable ? 'evet' : 'HAYIR'}; ardında ${list(g.blocksBehind)}; açıldığında her sırada çıkmış ${list(g.mustExitBefore)}`);
      }
    }
    if (e.sims && e.sims.length > 0) {
      L.push('- Simüle oyuncular:');
      for (const s of e.sims) {
        const parts = [`geçme ${fmtPct(s.passRate)}`];
        if (s.medianMoves !== null) parts.push(`medyan hamle ${s.medianMoves}${s.medianWastedMoves === null ? '' : ` (+${s.medianWastedMoves})`}`);
        if (s.medianTimeSec !== null) parts.push(`medyan süre ${Math.round(s.medianTimeSec)} s`);
        if (s.timeouts > 0) parts.push(`süre aşımı ${s.timeouts}`);
        if (s.stuckRuns > 0) parts.push(`takılma ${s.stuckRuns}`);
        const touch = Object.entries(s.firstTouch).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => `${id} ${Math.round((n / s.runs) * 100)}%`).join(', ');
        L.push(`  - ${s.label}: ${parts.join(', ')}; ilk dokunuş ${touch || '-'}${s.stuckPoints.length > 0 ? `; takılma noktaları ${s.stuckPoints.slice(0, 3).map((p) => `{${p.exited.length === 0 ? 'başlangıç' : p.exited.join(', ')}}×${p.count}`).join(' ')}` : ''}`);
      }
    }
    if (e.real) {
      L.push(`- Gerçek veri (v${e.real.version}): ${e.real.players} oyuncu, medyan deneme ${e.real.medianAttempts ?? '-'}, ilk denemede geçme ${fmtPct(e.real.firstTryPass)}${e.real.smallSample ? ' (küçük örneklem)' : ''}.`);
    }
    if (e.engine) {
      L.push(`- Motor: en kısa ${e.engine.optimalStatus} (${e.engine.optimalExpanded} durum, tarama ${e.engine.scanComplete ? 'tam' : 'eksik'}, ${Math.round(e.engine.optimalMs)} ms); sıra ${e.engine.ordersStatus} (${e.engine.orderMacro} makro, ${e.engine.orderMicro} mikro, ${Math.round(e.engine.ordersMs)} ms); sim ${Math.round(e.engine.simMs)} ms.`);
    }
  }
  L.push('');
  return L.join('\n');
}

export function toDifficultyJson(entries: DifficultyEntry[], meta: DifficultyMeta): object {
  return {
    generatedAt: meta.generatedAt.toISOString(),
    weights: meta.weights,
    weightsSource: meta.weightsSource,
    timeModel: meta.timeModel,
    simRuns: meta.simRuns,
    realSource: meta.realSource,
    calibration: meta.calibration,
    levels: entries.map((e) => ({
      levelId: e.levelId,
      variant: e.variant,
      version: e.version,
      order: e.order,
      status: e.status,
      index: e.index,
      flags: e.flags,
      features: e.features,
      contributions: e.contributions,
      metrics: e.metrics,
      brief: e.brief,
      real: e.real,
      path: e.path,
      gates: e.gates,
      sims: e.sims?.map((s) => ({ ...s, records: undefined })) ?? null,
      engine: e.engine,
    })),
  };
}

export function difficultyCharts(entries: DifficultyEntry[]): Record<string, string> {
  const sorted = [...entries].sort((a, b) => a.order - b.order);
  const out: Record<string, string> = {};
  out['difficulty-curve.svg'] = lineChart(
    'Tahmini zorluk indeksi (sıraya göre)',
    sorted.map((e) => e.index ?? 0),
    sorted.map((e) => `${e.levelId}${e.variant === 'a' ? '' : e.variant}`).join('  '),
    'indeks 0–10',
  );
  out['sim-pass.svg'] = barChart(
    'Dalgın oyuncu geçme oranı',
    sorted.map((e) => ({ label: `${e.levelId}${e.variant === 'a' ? '' : e.variant}`, value: e.metrics ? Math.round((Object.entries(e.metrics.simPass).find(([k]) => k.startsWith('noisy'))?.[1] ?? 0) * 100) : null })),
    '% geçme',
  );
  const withReal = sorted.filter((e) => e.real && e.real.medianAttempts !== null && e.index !== null);
  if (withReal.length > 0) {
    out['difficulty-vs-attempts.svg'] = scatterChart(
      'Tahmini indeks ve gerçek medyan deneme',
      withReal.map((e) => ({ x: e.index!, y: e.real!.medianAttempts!, label: `${e.levelId}${e.variant === 'a' ? '' : e.variant}`, faded: e.real!.smallSample })),
      'tahmini indeks',
      'gerçek medyan deneme',
    );
  }
  return out;
}
