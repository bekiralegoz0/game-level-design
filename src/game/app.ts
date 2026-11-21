// Oyun çalışma zamanı: bir level'ı canvas'ta oynatır, süreyi ve sonuç ekranını yönetir.
import type { LevelDef } from '../core/types';
import { computeLayout, draw, pruneAnims, type ExitAnim, type Layout } from './render';
import { Session } from './session';

export type Outcome = 'playing' | 'won' | 'lost';

export interface AppCallbacks {
  onOutcome?: (outcome: 'won' | 'lost', session: Session) => void;
}

function formatTime(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class GameApp {
  private session: Session | null = null;
  private layout: Layout | null = null;
  private anims: ExitAnim[] = [];
  private shownOutcome: Outcome = 'playing';
  private frozenRemaining: number | null = null;
  private readonly canvas: HTMLCanvasElement;
  private readonly timerEl: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly overlayTitle: HTMLElement;
  private readonly overlayText: HTMLElement;
  private readonly overlayButton: HTMLButtonElement;

  constructor(private readonly callbacks: AppCallbacks = {}) {
    this.canvas = document.getElementById('board') as HTMLCanvasElement;
    this.timerEl = document.getElementById('timer')!;
    this.overlay = document.getElementById('overlay')!;
    this.overlayTitle = document.getElementById('overlay-title')!;
    this.overlayText = document.getElementById('overlay-text')!;
    this.overlayButton = document.getElementById('overlay-button') as HTMLButtonElement;
    this.bindInput();
    (document.getElementById('restart') as HTMLButtonElement).addEventListener('click', () => this.restart());
    this.overlayButton.addEventListener('click', () => this.restart());
    window.addEventListener('resize', () => this.resize());
    requestAnimationFrame(() => this.frame());
  }

  get current(): Session | null {
    return this.session;
  }

  load(level: LevelDef): void {
    this.session = new Session(level);
    this.anims = [];
    this.shownOutcome = 'playing';
    this.frozenRemaining = null;
    this.overlay.classList.add('hidden');
    this.resize();
  }

  restart(): void {
    if (!this.session) return;
    this.session.restart();
    this.anims = [];
    this.shownOutcome = 'playing';
    this.frozenRemaining = null;
    this.overlay.classList.add('hidden');
  }

  private resize(): void {
    if (!this.session) return;
    const stage = this.canvas.parentElement!;
    const maxW = Math.min(stage.clientWidth - 32, 480);
    const maxH = stage.clientHeight - 32;
    this.layout = computeLayout(this.session.level, maxW, maxH);
    const dpr = window.devicePixelRatio || 1;
    this.canvas.style.width = `${this.layout.cssWidth}px`;
    this.canvas.style.height = `${this.layout.cssHeight}px`;
    this.canvas.width = Math.round(this.layout.cssWidth * dpr);
    this.canvas.height = Math.round(this.layout.cssHeight * dpr);
  }

  private toCell(e: PointerEvent): { cx: number; cy: number } {
    const rect = this.canvas.getBoundingClientRect();
    const L = this.layout!;
    return { cx: (e.clientX - rect.left - L.ox) / L.cell, cy: (e.clientY - rect.top - L.oy) / L.cell };
  }

  private bindInput(): void {
    const canvas = this.canvas;
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.session || !this.layout) return;
      const { cx, cy } = this.toCell(e);
      if (this.session.pointerDown(e.pointerId, cx, cy, performance.now())) canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.session || !this.layout) return;
      const { cx, cy } = this.toCell(e);
      this.session.pointerMove(e.pointerId, cx, cy);
      for (const ev of this.session.exits.splice(0)) this.anims.push({ ...ev, startMs: performance.now() });
      e.preventDefault();
    });
    const release = (e: PointerEvent): void => {
      this.session?.pointerUp(e.pointerId);
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // iOS Safari'de sayfa kaymasına karşı ek önlem.
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }

  private showOverlay(outcome: 'won' | 'lost'): void {
    const s = this.session!;
    this.overlayTitle.textContent = outcome === 'won' ? 'Tamamlandı' : 'Süre bitti';
    this.overlayText.textContent =
      outcome === 'won' ? `${s.state.moves} hamle, ${formatTime(this.frozenRemaining ?? 0)} kaldı.` : 'Tahtayı tekrar dene.';
    this.overlayButton.textContent = outcome === 'won' ? 'Tekrar oyna' : 'Yeniden dene';
    this.overlay.classList.remove('hidden');
  }

  private frame(): void {
    requestAnimationFrame(() => this.frame());
    const s = this.session;
    if (!s || !this.layout) return;
    const now = performance.now();
    s.tick(now);
    this.anims = pruneAnims(this.anims, now);
    if (s.outcome !== 'playing' && this.frozenRemaining === null) this.frozenRemaining = s.remainingMs(now);
    this.timerEl.textContent = formatTime(this.frozenRemaining ?? s.remainingMs(now));
    draw(this.canvas, s, this.layout, this.anims, now);
    if (s.outcome !== 'playing' && this.shownOutcome === 'playing' && this.anims.length === 0) {
      this.shownOutcome = s.outcome;
      this.showOverlay(s.outcome);
      this.callbacks.onOutcome?.(s.outcome, s);
    }
  }
}
