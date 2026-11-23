// Tasarımcı modu (?design=1): level'ları canlı olarak Sheet'ten okur, seçici ve brief gösterir,
// çözücü sonucunu yazar. Olay kaydı yapmaz.
import { parseLevels, type IndexRow, type SheetData } from '../levels/parse';
import type { LevelRecord } from '../levels/schema';
import type { OptimalResult } from '../solver/optimal';
import type { GameApp } from './app';
import { bundledDifficulty, sheetUrl } from './levels';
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
    this.solve(level);
  }

  private solve(level: LevelRecord): void {
    this.worker?.terminate();
    this.solverEl.textContent = 'Çözücü çalışıyor…';
    this.optimalEl.textContent = '';
    this.worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<SolverMessage>) => {
      const msg = e.data;
      if (msg.kind === 'optimal') {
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
  return `Zorluk indeksi ${entry.index.toFixed(1)} / 10${target !== undefined ? ` (hedef medyan deneme ${target})` : ''}; en büyük katkılar ${top}${stale}.`;
}

