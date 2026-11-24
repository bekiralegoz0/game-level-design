// Oyun çalışma zamanı: bir level'ı canvas'ta oynatır, süreyi ve sonuç ekranını yönetir.
import type { LevelDef } from '../core/types';
import { computeLayout, draw, effectsPending, gateRects, makeConfetti, pruneEffects, type Effects, type Layout } from './render';
import { Session } from './session';

export type Outcome = 'playing' | 'won' | 'lost';

export interface OverlayButton {
  label: string;
  primary?: boolean;
  onClick: () => void;
}

export interface OverlaySpec {
  title: string;
  text?: string;
  /** Tanıtım resmi: verilen canvas'a çizer. */
  image?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  buttons: OverlayButton[];
}

export interface AppCallbacks {
  /** Sonuç geldiğinde. Verilmezse varsayılan ekran (tekrar oyna) gösterilir. */
  onOutcome?: (outcome: 'won' | 'lost', session: Session) => void;
  /** Yeniden başlat düğmesine basıldığında, tahta sıfırlanmadan önce. */
  onRestart?: (session: Session) => void;
}

export function formatTime(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class GameApp {
  private session: Session | null = null;
  private layout: Layout | null = null;
  private fx: Effects = { exits: [], gates: [], confetti: null };
  private lastExited = 0;
  private shownOutcome: Outcome = 'playing';
  private frozenRemaining: number | null = null;
  private readonly canvas: HTMLCanvasElement;
  private readonly timerEl: HTMLElement;
  private readonly labelEl: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly overlayImage: HTMLCanvasElement;
  private readonly overlayTitle: HTMLElement;
  private readonly overlayText: HTMLElement;
  private readonly overlayButtons: HTMLElement;

  constructor(private readonly callbacks: AppCallbacks = {}) {
    this.canvas = document.getElementById('board') as HTMLCanvasElement;
    this.timerEl = document.getElementById('timer')!;
    this.labelEl = document.getElementById('level-label')!;
    this.overlay = document.getElementById('overlay')!;
    this.overlayImage = document.getElementById('overlay-image') as HTMLCanvasElement;
    this.overlayTitle = document.getElementById('overlay-title')!;
    this.overlayText = document.getElementById('overlay-text')!;
    this.overlayButtons = document.getElementById('overlay-buttons')!;
    this.bindInput();
    (document.getElementById('restart') as HTMLButtonElement).addEventListener('click', () => {
      if (this.session && this.session.outcome === 'playing') this.callbacks.onRestart?.(this.session);
      this.restart();
    });
    window.addEventListener('resize', () => this.resize());
    requestAnimationFrame(() => this.frame());
  }

  get current(): Session | null {
    return this.session;
  }

  /** Üst çubuktaki level etiketi, örn. "Level 3 / 16". */
  setLabel(text: string): void {
    this.labelEl.textContent = text;
  }

  load(level: LevelDef): void {
    this.session = new Session(level);
    this.fx = { exits: [], gates: [], confetti: null };
    this.lastExited = 0;
    this.shownOutcome = 'playing';
    this.frozenRemaining = null;
    this.hideOverlay();
    this.resize();
  }

  restart(): void {
    if (!this.session) return;
    this.session.restart();
    this.fx = { exits: [], gates: [], confetti: null };
    this.lastExited = 0;
    this.shownOutcome = 'playing';
    this.frozenRemaining = null;
    this.hideOverlay();
  }

  get frozenRemainingMs(): number {
    return this.frozenRemaining ?? 0;
  }

  showOverlay(spec: OverlaySpec): void {
    this.overlayTitle.textContent = spec.title;
    this.overlayText.textContent = spec.text ?? '';
    this.overlayText.classList.toggle('hidden', !spec.text);
    if (spec.image) {
      const dpr = window.devicePixelRatio || 1;
      const w = 220;
      const h = 110;
      this.overlayImage.width = w * dpr;
      this.overlayImage.height = h * dpr;
      this.overlayImage.style.width = `${w}px`;
      this.overlayImage.style.height = `${h}px`;
      const ctx = this.overlayImage.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      spec.image(ctx, w, h);
      this.overlayImage.classList.remove('hidden');
    } else {
      this.overlayImage.classList.add('hidden');
    }
    this.overlayButtons.innerHTML = '';
    for (const b of spec.buttons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b.label;
      btn.className = b.primary === false ? 'secondary' : 'primary';
      btn.addEventListener('click', b.onClick);
      this.overlayButtons.appendChild(btn);
    }
    this.overlay.classList.remove('hidden');
  }

  hideOverlay(): void {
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
      this.session.pointerMove(e.pointerId, cx, cy, performance.now());
      for (const ev of this.session.exits.splice(0)) this.fx.exits.push({ ...ev, startMs: performance.now() });
      e.preventDefault();
    });
    const release = (e: PointerEvent): void => {
      this.session?.pointerUp(e.pointerId, performance.now());
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // iOS Safari'de sayfa kaymasına karşı ek önlem.
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }

  private defaultOverlay(outcome: 'won' | 'lost'): void {
    const s = this.session!;
    this.showOverlay({
      title: outcome === 'won' ? 'Tamamlandı' : 'Süre bitti',
      text: outcome === 'won' ? `${s.state.moves} hamle, ${formatTime(this.frozenRemainingMs)} kaldı.` : 'Tahtayı tekrar dene.',
      buttons: [{ label: outcome === 'won' ? 'Tekrar oyna' : 'Yeniden dene', onClick: () => this.restart() }],
    });
  }

  private frame(): void {
    requestAnimationFrame(() => this.frame());
    const s = this.session;
    if (!s || !this.layout) return;
    const now = performance.now();
    s.tick(now);
    this.fx = pruneEffects(this.fx, now);
    if (s.state.exitedCount !== this.lastExited) {
      // Yeni açılan Ice Door ya da Shutter için parıltı
      for (let n = this.lastExited + 1; n <= s.state.exitedCount; n++) {
        for (const g of gateRects(s.state, this.layout, n)) this.fx.gates.push({ ...g, startMs: now });
      }
      this.lastExited = s.state.exitedCount;
    }
    if (s.outcome !== 'playing' && this.frozenRemaining === null) this.frozenRemaining = s.remainingMs(now);
    this.timerEl.textContent = formatTime(this.frozenRemaining ?? s.remainingMs(now));
    draw(this.canvas, s, this.layout, this.fx, now);
    if (s.outcome === 'won' && !this.fx.confetti && this.shownOutcome === 'playing' && !effectsPending(this.fx)) {
      this.fx.confetti = makeConfetti(now);
    }
    if (s.outcome !== 'playing' && this.shownOutcome === 'playing' && !effectsPending(this.fx) && (s.outcome === 'lost' || now - (this.fx.confetti?.startMs ?? now) > 1200)) {
      this.shownOutcome = s.outcome;
      if (this.callbacks.onOutcome) this.callbacks.onOutcome(s.outcome, s);
      else this.defaultOverlay(s.outcome);
    }
  }
}
