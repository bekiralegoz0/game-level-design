// Tasarımcı modu (?design=1): level'ları canlı olarak Sheet'ten okur, seçici ve brief gösterir,
// çözücü sonucunu yazar. Olay kaydı yapmaz.
import { attemptStats } from '../analysis/movelog';
import { detectAntiPatterns, type Warning } from '../levels/antipatterns';
import { findDifficulty } from '../levels/difficulty';
import { parseLevels, type IndexRow, type SheetData } from '../levels/parse';
import type { LevelRecord } from '../levels/schema';
import type { OptimalResult } from '../solver/optimal';
import { formatTime, type GameApp } from './app';
import { bundledDifficulty, sheetUrl } from './levels';
import type { Session } from './session';
import type { SolverMessage } from './solver.worker';

interface SheetPayload {
  error?: string;
  index?: IndexRow[];
  sheets?: Record<string, SheetData>;
  fetchedAt?: string;
}

export class Designer {
  private levels: LevelRecord[] = [];
  private worker: Worker | null = null;
  private readonly panel: HTMLElement;
  private readonly select: HTMLSelectElement;
  private readonly brief: HTMLElement;
  private readonly solverEl: HTMLElement;
  private readonly optimalEl: HTMLElement;
  private readonly difficultyEl: HTMLElement;
  private readonly warningsEl: HTMLElement;
  private readonly liveEl: HTMLElement;
  private optimal: OptimalResult | null = null;
  private readonly errorsEl: HTMLElement;
  private readonly statusEl: HTMLElement;
  private readonly url: string | null;

  constructor(private readonly app: GameApp, sourceOverride: string | null) {
    this.url = sourceOverride ?? sheetUrl();
    this.panel = document.getElementById('designer')!;
    this.select = document.getElementById('design-level') as HTMLSelectElement;
    this.brief = document.getElementById('design-brief')!;
    this.solverEl = document.getElementById('design-solver')!;
    this.optimalEl = document.getElementById('design-optimal')!;
    this.difficultyEl = document.getElementById('design-difficulty')!;
    this.warningsEl = document.getElementById('design-warnings')!;
    this.liveEl = document.getElementById('design-live')!;
    this.errorsEl = document.getElementById('design-errors')!;
    this.statusEl = document.getElementById('design-status')!;
    this.panel.classList.remove('hidden');
    document.body.classList.add('design');
    this.select.addEventListener('change', () => this.showSelected());
    document.getElementById('design-reload')!.addEventListener('click', () => void this.reload());
    void this.reload();
  }

  async reload(): Promise<void> {
    this.errorsEl.textContent = '';
    if (!this.url) {
      this.statusEl.textContent = 'levels/source.json içinde Sheet adresi yok.';
      return;
    }
    this.statusEl.textContent = 'Sheet okunuyor…';
    try {
      const sep = this.url.includes('?') ? '&' : '?';
      const res = await fetch(`${this.url}${sep}action=levels&t=${Date.now()}`, { redirect: 'follow' });
      const data = (await res.json()) as SheetPayload;
      if (data.error) throw new Error(data.error);
      const parsed = parseLevels(data.index ?? [], data.sheets ?? {});
      this.levels = parsed.levels;
      const problems = [...parsed.errors.map((e) => `HATA: ${e}`), ...parsed.warnings.map((w) => `uyarı: ${w}`)];
      this.errorsEl.textContent = problems.join('\n');
      this.statusEl.textContent = `${parsed.levels.length} level okundu${parsed.errors.length ? `, ${parsed.errors.length} hata` : ''}. ${new Date().toLocaleTimeString('tr-TR')}`;
      const previous = this.select.value;
      this.select.innerHTML = '';
      for (const lv of parsed.levels) {
        const opt = document.createElement('option');
        opt.value = `${lv.levelId}/${lv.variant}`;
        opt.textContent = `${lv.order}. ${lv.levelId} ${lv.variant} v${lv.version} (${lv.status})`;
        this.select.appendChild(opt);
      }
      if (previous && parsed.levels.some((l) => `${l.levelId}/${l.variant}` === previous)) this.select.value = previous;
      this.showSelected();
    } catch (err) {
      this.statusEl.textContent = `Okunamadı: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  private showSelected(): void {
    const level = this.levels.find((l) => `${l.levelId}/${l.variant}` === this.select.value);
    if (!level) return;
    this.app.load(level);
    this.app.setLabel(`${level.levelId} ${level.variant} v${level.version}`);
    const b = level.brief ?? {};
    const rows: [string, string | number | undefined][] = [
      ['Bölüm', b.section],
      ['Hedef medyan deneme', b.targetMedianAttempts],
      ['Hedef ilk denemede geçme', b.targetFirstTryPass],
      ['Tahmini zorluk', b.predictedIndex],
      ['Niyet', b.intent],
      ['Not', b.notes],
      ['Süre', `${level.timeLimitSec} s, ${level.blocks.length} blok`],
    ];
    this.brief.innerHTML = rows
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => `<div><span>${k}</span>${String(v)}</div>`)
      .join('');
    this.difficultyEl.textContent = difficultySummary(level);
    this.renderWarnings(level);
    this.liveEl.textContent = 'Canlı ölçüm: deneme bitince burada.';
    this.solve(level);
  }

  private renderWarnings(level: LevelRecord): void {
    const difficulty = findDifficulty(bundledDifficulty(), level.levelId, level.variant);
    const siblings = this.levels.filter((l) => l.levelId === level.levelId && l.variant !== level.variant);
    const warnings = detectAntiPatterns(level, { difficulty, siblings });
    this.warningsEl.innerHTML = warnings.length === 0 ? '<div class="ok">Uyarı yok.</div>' : warnings.map((w) => warningHtml(w)).join('');
  }

  /** Bir deneme bitince (kazanç ya da süre) canlı ölçümleri yazar ve sonuç ekranını gösterir. */
  onOutcome(outcome: 'won' | 'lost', session: Session): void {
    const level = this.levels.find((l) => `${l.levelId}/${l.variant}` === this.select.value);
    if (level) this.liveEl.textContent = liveSummary(level, session, outcome, this.optimalMovesFor(level));
    this.app.showOverlay({
      title: outcome === 'won' ? 'Tamamlandı' : 'Süre bitti',
      text: outcome === 'won' ? `${session.state.moves} hamle, ${formatTime(this.app.frozenRemainingMs)} kaldı.` : 'Tahtayı tekrar dene.',
      buttons: [{ label: outcome === 'won' ? 'Tekrar oyna' : 'Yeniden dene', onClick: () => this.app.restart() }],
    });
  }

  /** Yarıda yeniden başlatma: o ana kadarki hamleler. */
  onRestart(session: Session): void {
    if (!session.started) return;
    const level = this.levels.find((l) => `${l.levelId}/${l.variant}` === this.select.value);
    if (level) this.liveEl.textContent = liveSummary(level, session, 'restart', this.optimalMovesFor(level));
  }

  private optimalMovesFor(level: LevelRecord): number | null {
    if (this.optimal && this.optimal.status === 'solved') return this.optimal.moves;
    return findDifficulty(bundledDifficulty(), level.levelId, level.variant)?.metrics?.optimalMoves ?? null;
  }

  private solve(level: LevelRecord): void {
    this.worker?.terminate();
    this.solverEl.textContent = 'Çözücü çalışıyor…';
    this.optimalEl.textContent = '';
    this.optimal = null;
    this.worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<SolverMessage>) => {
      const msg = e.data;
      if (msg.kind === 'optimal') {
        this.optimal = msg.result;
        this.optimalEl.textContent = optimalSummary(msg.result);
        return;
      }
      const r = msg.result;
      const ghost = r.ghostRequired === null ? 'doğrulanamadı' : r.ghostRequired ? 'evet' : 'hayır';
      if (r.status === 'solved') {
        this.solverEl.textContent = `Çözülebilir: ${r.path.length} hamle. Açılışta çıkabilen ${r.openingExitable}. Ghost zorunlu: ${ghost}. Seçenek eğrisi: ${r.optionCurve.join(' → ')}`;
        this.optimalEl.textContent = 'En kısa çözüm aranıyor…';
      } else if (r.status === 'unsolvable') {
        this.solverEl.textContent = 'ÇÖZÜLEMİYOR. Açılışta çıkabilen ' + r.openingExitable + '.';
      } else if (r.status === 'unverified') {
        this.solverEl.textContent = `Doğrulanamadı: çözücü sınırı aşıldı (${r.statesExplored} durum).`;
        this.optimalEl.textContent = 'En kısa çözüm aranıyor…';
      } else {
        this.solverEl.textContent = `Hatalı level: ${r.error ?? ''}`;
      }
    };
    this.worker.postMessage({ level });
  }
}

/** Tasarımcı paneli için tek satırlık en kısa çözüm özeti. */
export function optimalSummary(r: OptimalResult): string {
  if (r.status === 'solved') {
    const parts = [`En kısa: ${r.moves} hamle (${r.repositions} yer değiştirme)`, `karar adımı ${r.decisionSteps}`];
    if (r.scanComplete) {
      parts.push(`zorunlu hamle ${Math.round((r.forcedShare ?? 0) * 100)}%`);
      if (r.minGhostPasses !== null) parts.push(`en az ghost geçişi ${r.minGhostPasses}`);
      if (r.orderFreedom !== null) parts.push(`sıra serbestliği ${Math.round(r.orderFreedom * 100)}%`);
    } else {
      parts.push('tarama eksik');
    }
    return parts.join(', ') + '.';
  }
  if (r.status === 'unverified') return `En kısa: doğrulanamadı, en az ${r.lowerBound} hamle (${r.statesExpanded} durum).`;
  if (r.status === 'unsolvable') return 'En kısa: çözüm yok.';
  return `En kısa: hata (${r.error ?? ''}).`;
}

/** Gömülü levels/difficulty.json'dan seçili level'ın indeks satırı. */
export function difficultySummary(level: LevelRecord): string {
  const data = bundledDifficulty();
  if (!data) return 'Zorluk raporu yok: npm run levels:difficulty';
  const entry = data.levels.find((l) => l.levelId === level.levelId && l.variant === level.variant);
  if (!entry) return 'Zorluk raporunda bu level yok.';
  const stale = entry.version !== level.version ? ` (eski veri: v${entry.version}, şimdi v${level.version})` : '';
  if (entry.index === null) return `Zorluk indeksi: hesaplanamadı${entry.flags.length ? ` (${entry.flags.join('; ')})` : ''}${stale}`;
  const top = Object.entries(entry.contributions ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, v]) => `${k} ${v.toFixed(1)}`)
    .join(', ');
  const target = level.brief?.targetMedianAttempts;
  const m = entry.metrics;
  const lock = m && m.locksStatus && m.locksStatus !== 'none' ? `; kilit payı ${m.lockShare === null || m.lockShare === undefined ? 'doğrulanamadı' : `${Math.round(m.lockShare * 100)}%`}` : '';
  return `Zorluk indeksi ${entry.index.toFixed(1)} / 10${target !== undefined ? ` (hedef medyan deneme ${target})` : ''}; en büyük katkılar ${top}${lock}${stale}.`;
}

const esc = (t: string): string => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SEV_LABEL: Record<Warning['severity'], string> = { error: 'HATA', warn: 'uyarı', info: 'bilgi' };

export function warningHtml(w: Warning): string {
  return `<div class="warn-${w.severity}"><span>${SEV_LABEL[w.severity]}</span> <code>${esc(w.code)}</code> ${esc(w.message)}</div>`;
}

/** Deneme sonu tek satırlık canlı özet: hamle / en kısa, boşa hamle, ilk çıkış, en uzun bekleme. */
export function liveSummary(level: LevelRecord, session: Session, outcome: 'won' | 'lost' | 'restart', optimalMoves: number | null): string {
  const duration = outcome === 'lost' ? level.timeLimitSec * 1000 : null;
  const s = attemptStats(level, session.moveLog, optimalMoves, duration);
  const head = outcome === 'won' ? 'Kazanıldı' : outcome === 'lost' ? 'Süre bitti' : 'Yarıda bırakıldı';
  const parts = [
    `${s.moves} hamle (${s.repositions} yer değiştirme, ${s.exits} çıkış)${s.ratio !== null ? `, en kısanın ${s.ratio.toFixed(2)} katı` : ''}`,
    `boşa hamle ${s.wasted.ratio === null ? '–' : `${Math.round(s.wasted.ratio * 100)}%`} (${s.wasted.noop} yerinde, ${s.wasted.away} uzaklaşma, ${s.wasted.back} geri)`,
    `ilk çıkış ${s.timeToFirstExitMs === null ? '–' : `${(s.timeToFirstExitMs / 1000).toFixed(1)} s`}`,
    `en uzun bekleme ${s.longestWaitMs === null ? '–' : `${(s.longestWaitMs / 1000).toFixed(1)} s${s.longestWaitAt ? ` (${s.longestWaitAt})` : ''}`}`,
  ];
  if (s.ghostPasses > 0) parts.push(`ghost geçişi ${s.ghostPasses}`);
  if (session.moveLogDropped > 0) parts.push(`${session.moveLogDropped} giriş düştü`);
  return `${head}: ${parts.join('; ')}.`;
}

