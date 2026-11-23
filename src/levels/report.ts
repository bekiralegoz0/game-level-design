// levels:check raporu. Çözücü sonuçlarını Markdown tabloya döker.
import type { GateReport } from '../solver/gates';
import type { OptimalResult } from '../solver/optimal';
import type { OrderGraph } from '../solver/orders';
import type { SolveResult } from '../solver/solve';
import type { SimSummary } from '../sim/run';
import type { LevelRecord, ValidationResult } from './schema';

export interface LevelReport {
  levelId: string;
  order: number | null;
  variant: string;
  version: number | null;
  status: string;
  validation: ValidationResult;
  solve: SolveResult | null;
  /** levels:check --difficulty ile dolar. */
  optimal?: OptimalResult | null;
  orders?: OrderGraph | null;
  gates?: GateReport | null;
  /** Simüle oyuncu özetleri (ajan sırası AGENTS). */
  sims?: SimSummary[] | null;
}

const fmtPct = (v: number): string => `${Math.round(v * 100)}%`;
const fmtHist = (h: Record<string, number>, total: number, max = 4): string => {
  const entries = Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, max);
  return entries.length === 0 ? '-' : entries.map(([id, n]) => `${id} ${Math.round((n / total) * 100)}%`).join(', ');
};

const COLOR_TR: Record<string, string> = { red: 'kırmızı', blue: 'mavi', green: 'yeşil', yellow: 'sarı', purple: 'mor' };
const fmtList = (ids: string[]): string => (ids.length === 0 ? 'yok' : ids.join(', '));

/** Sınırsız tam taramada ölü uç: teorem ihlali, motor hatası. */
export function orderLock(r: LevelReport): boolean {
  return !!r.orders && r.orders.fullScan && r.orders.deadEnds.length > 0;
}

/** Açgözlü çözücü ile en kısa çözücü çözülebilirlikte uyuşmuyor (ikisi de kesin sonuç verdiyse). */
export function solverMismatch(r: LevelReport): boolean {
  const o = r.optimal;
  const s = r.solve;
  if (!o || !s) return false;
  if (o.status === 'unverified' || s.status === 'unverified') return false;
  return (o.status === 'solved') !== (s.status === 'solved');
}

const fmtShare = (v: number | null): string => (v === null ? '-' : `${Math.round(v * 100)}%`);
const fmtOrders = (o: OptimalResult): string => {
  if (o.optimalExitOrders === null) return '-';
  const n = o.optimalExitOrders >= 1e12 ? '≥ 1e12' : String(o.optimalExitOrders);
  return `${n}${o.exitOrdersExact ? '' : ' (üst sınır)'} / en fazla ${o.maxExitOrders}`;
};

function optimalCell(o: OptimalResult | null | undefined): string {
  if (!o) return '-';
  switch (o.status) {
    case 'solved':
      return `${o.moves} / ${o.repositions}`;
    case 'unverified':
      return `≥ ${o.lowerBound}`;
    case 'unsolvable':
      return 'ÇÖZÜLEMİYOR';
    case 'invalid':
      return 'HATALI';
  }
}

const yesNo = (v: boolean | null): string => (v === null ? 'doğrulanamadı' : v ? 'evet' : 'hayır');

function statusText(r: LevelReport): string {
  if (r.validation.errors.length > 0) return 'HATALI';
  if (!r.solve) return '-';
  switch (r.solve.status) {
    case 'solved':
      return 'çözülebilir';
    case 'unsolvable':
      return 'ÇÖZÜLEMİYOR';
    case 'unverified':
      return 'doğrulanamadı';
    case 'invalid':
      return 'HATALI';
  }
}

export function renderReport(reports: LevelReport[], generatedAt: Date): string {
  const lines: string[] = [];
  lines.push('# Level raporu');
  lines.push('');
  lines.push(`Üretim: ${generatedAt.toISOString()}`);
  lines.push('');
  const withOptimal = reports.some((r) => r.optimal);
  const withOrders = reports.some((r) => r.orders);
  const withSims = reports.some((r) => r.sims && r.sims.length > 0);
  const simHeader = withSims ? ` Sim geçme (${reports.find((r) => r.sims?.length)!.sims!.map((x) => x.label).join(' / ')}) |` : '';
  lines.push(
    '| Sıra | Level | Varyant | Sürüm | Durum | Sonuç | Hamle | Açılışta çıkabilen | Ghost zorunlu | Taranan durum |' +
      (withOptimal ? ' En kısa (hamle / yer değ.) | Karar adımı |' : '') +
      (withOrders ? ' Sıra serbestliği | Ölü uç |' : '') +
      simHeader,
  );
  lines.push('|---|---|---|---|---|---|---|---|---|---|' + (withOptimal ? '---|---|' : '') + (withOrders ? '---|---|' : '') + (withSims ? '---|' : ''));
  for (const r of reports) {
    const s = r.solve;
    const o = r.optimal;
    const g = r.orders;
    lines.push(
      `| ${r.order ?? '-'} | ${r.levelId} | ${r.variant} | ${r.version ?? '-'} | ${r.status} | ${statusText(r)} | ${
        s?.status === 'solved' ? s.path.length : '-'
      } | ${s ? s.openingExitable : '-'} | ${s ? yesNo(s.ghostRequired) : '-'} | ${s ? s.statesExplored : '-'} |` +
        (withOptimal ? ` ${optimalCell(o)} | ${o?.status === 'solved' ? o.decisionSteps : '-'} |` : '') +
        (withOrders ? ` ${g ? fmtShare(g.orderFreedom) : '-'} | ${g ? (g.status === 'complete' ? g.deadEnds.length : '?') : '-'} |` : '') +
        (withSims ? ` ${r.sims && r.sims.length > 0 ? r.sims.map((x) => fmtPct(x.passRate)).join(' / ') : '-'} |` : ''),
    );
  }
  const fmtStep = (p: { blockId: string; kind: string; x?: number; y?: number }): string => (p.kind === 'exit' ? `${p.blockId}↗` : `${p.blockId}→(${p.x},${p.y})`);
  for (const r of reports) {
    const details: string[] = [];
    for (const e of r.validation.errors) details.push(`- HATA: ${e}`);
    for (const w of r.validation.warnings) details.push(`- uyarı: ${w}`);
    if (solverMismatch(r)) details.push('- HATA: açgözlü çözücü ile en kısa çözücü çözülebilirlikte uyuşmuyor; kural motoru ya da çözücü hatası.');
    if (r.solve?.status === 'solved') {
      details.push(`- Seçenek eğrisi (her hamleden önce çıkabilen blok): ${r.solve.optionCurve.join(' → ')}`);
      details.push(`- Çözüm: ${r.solve.path.map(fmtStep).join(', ')}`);
    }
    if (r.solve?.status === 'unverified') details.push(`- Çözücü sınırı aşıldı (${r.solve.statesExplored} durum). Level doğrulanamadı.`);
    const o = r.optimal;
    if (o?.status === 'solved') {
      const greedy = r.solve?.status === 'solved' ? `; açgözlü çözüm ${r.solve.path.length} hamle` : '';
      details.push(`- En kısa çözüm: ${o.moves} hamle (${o.repositions} yer değiştirme)${greedy}. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.`);
      if (o.scanComplete) {
        details.push(
          `- Karar adımı (çıkış yokken yer değiştirme): ${o.decisionSteps}; zorunlu hamle payı ${fmtShare(o.forcedShare)}; en az ghost geçişi ${o.minGhostPasses ?? '-'}; sıra serbestliği ${fmtShare(o.orderFreedom)} (farklı çıkış sırası ${fmtOrders(o)}); en kısa çözümde kalan durum ${o.optimalStates}.`,
        );
      } else {
        details.push(`- Karar adımı (çıkış yokken yer değiştirme): ${o.decisionSteps}. Optimal DAG taraması tamamlanamadı (${o.scanStates} durum); sıra ve seçenek sayıları yok.`);
      }
      details.push(`- En kısa yol: ${o.path.map(fmtStep).join(', ')}`);
      details.push(`- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): ${o.steps.map((st) => `${st.exitsAvailable}/${st.movesAvailable}/${st.optimalMoves ?? '?'}`).join(' → ')}`);
    }
    if (o?.status === 'unverified') details.push(`- En kısa çözüm doğrulanamadı: en az ${o.lowerBound} hamle (${o.statesExpanded} durum).`);
    if (o?.status === 'invalid') details.push(`- HATA: en kısa çözücü: ${o.error ?? ''}`);
    const g = r.orders;
    if (g && g.status !== 'invalid') {
      const scope = g.fullScan ? 'tam tarama' : `adım başına en fazla ${g.maxRepos} yer değiştirme`;
      const total = g.exitOrdersTotal === null ? 'tarama eksik' : g.exitOrdersTotal >= 1e12 ? '≥ 1e12' : String(g.exitOrdersTotal);
      details.push(
        `- Çıkış sıraları (${scope}): ${total} farklı sıra / en fazla ${g.maxExitOrders}; sıra serbestliği ${fmtShare(g.orderFreedom)}; tek seçenekli adım ${g.forcedSteps}; makro durum ${g.macroStates}, mikro durum ${g.microStates}${g.status === 'partial' ? ' (bütçe aşıldı, sayılar eksik)' : ''}.`,
      );
      if (g.mustPrecede.length > 0) {
        const shown = g.mustPrecede.slice(0, 30).map(([a, b]) => `${a} → ${b}`);
        details.push(`- Zorunlu öncelikler (her sırada): ${shown.join(', ')}${g.mustPrecede.length > 30 ? ` … (${g.mustPrecede.length})` : ''}`);
      }
      const late = g.blockIds
        .map((id, i) => ({ id, e: g.earliestExit[i] ?? null }))
        .filter((x) => x.e === null || x.e > 0)
        .sort((p, q) => (p.e ?? 999) - (q.e ?? 999));
      if (late.length > 0) {
        details.push(`- En erken çıkış (önce kaç blok çıkmalı): ${late.map((x) => `${x.id} ${x.e === null ? 'çıkamıyor' : x.e}`).join(', ')}`);
      }
      if (g.deadEnds.length > 0) {
        const shown = g.deadEnds.slice(0, 5).map((set) => `{${set.join(', ')}}`);
        if (g.fullScan) details.push(`- HATA: kilit (tam taramada ölü uç): ${shown.join(' ')}; teorem gereği olmamalı, kural motoru ya da çözücü hatası.`);
        else details.push(`- uyarı: ${g.deadEnds.length} durumda ${g.maxRepos}'den çok yer değiştirme gerekiyor: ${shown.join(' ')}${g.deadEnds.length > 5 ? ' …' : ''}`);
      }
    }
    if (r.sims && r.sims.length > 0) {
      details.push(`- Simüle oyuncular (${r.sims[0]!.runs} koşu, süre modeli varsayılan):`);
      for (const x of r.sims) {
        const parts = [`geçme ${fmtPct(x.passRate)}`];
        if (x.medianMoves !== null) parts.push(`medyan hamle ${x.medianMoves}${x.medianWastedMoves === null ? '' : ` (en kısadan +${x.medianWastedMoves})`}`);
        if (x.medianTimeSec !== null) parts.push(`medyan süre ${Math.round(x.medianTimeSec)} s`);
        if (x.timeouts > 0) parts.push(`süre aşımı ${x.timeouts}`);
        if (x.limits > 0) parts.push(`hamle sınırı ${x.limits}`);
        if (x.stuckRuns > 0) parts.push(`takılma ${x.stuckRuns}`);
        if (x.medianExitedOnLoss !== null) parts.push(`kayıpta medyan çıkan ${x.medianExitedOnLoss}`);
        details.push(`  - ${x.label}: ${parts.join(', ')}; ilk dokunuş ${fmtHist(x.firstTouch, x.runs)}; ilk çıkış ${fmtHist(x.firstExit, x.runs)}`);
        if (x.stuckPoints.length > 0) details.push(`    takılma noktaları (çıkmışken): ${x.stuckPoints.map((p) => `{${p.exited.length === 0 ? 'başlangıç' : p.exited.join(', ')}} ×${p.count}`).join(', ')}`);
      }
    }
    const gates = r.gates;
    if (gates && gates.gates.length > 0) {
      details.push(`- Kapılar (bölge sayısı ${gates.regions.length}):`);
      for (const k of gates.gates) {
        const name = k.kind === 'ice' ? `Ice Door, ${COLOR_TR[k.color ?? ''] ?? k.color}` : 'Shutter';
        const debt = k.debt > 0 ? `borç ${k.debt} (borçlu sayaç: başka bölgeden en az ${k.debt} çıkış gerekir)` : 'borç 0';
        details.push(
          `  - ${k.id} (${name}, sayaç ${k.count}): bölge ${k.region < 0 ? '?' : k.region + 1}, bölgede arz ${k.regionSupply.length} (${fmtList(k.regionSupply)}), ${debt}, açılabilir: ${k.reachable ? 'evet' : 'HAYIR'}; ardında: ${fmtList(k.blocksBehind)}; açıldığı anda her sırada çıkmış: ${fmtList(k.mustExitBefore)}; çıkmış olabilir: ${fmtList(k.mayExitBefore)}`,
        );
      }
    }
    if (details.length > 0) {
      lines.push('');
      lines.push(`## ${r.levelId} (${r.variant})`);
      lines.push('');
      lines.push(...details);
    }
  }
  lines.push('');
  return lines.join('\n');
}

export function reportHasBlockingProblem(reports: LevelReport[]): boolean {
  return reports.some(
    (r) =>
      r.validation.errors.length > 0 ||
      r.solve?.status === 'unsolvable' ||
      r.solve?.status === 'invalid' ||
      r.optimal?.status === 'unsolvable' ||
      r.optimal?.status === 'invalid' ||
      solverMismatch(r) ||
      orderLock(r),
  );
}

export function recordLabel(level: LevelRecord): string {
  return `${level.levelId}${level.variant ? ` (${level.variant})` : ''}`;
}
