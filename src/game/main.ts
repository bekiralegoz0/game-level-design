import type { LevelDef } from '../core/types';
import fixture from '../../tests/fixtures/phase1-ice-door.json';
import { computeLayout, draw, pruneAnims, type ExitAnim, type Layout } from './render';
import { Session } from './session';

// 1. aşama: tek test level'ı. 2. aşamada levels/levels.json'dan okunacak.
const level = fixture as LevelDef;

const canvas = document.getElementById('board') as HTMLCanvasElement;
const timerEl = document.getElementById('timer')!;
const restartBtn = document.getElementById('restart') as HTMLButtonElement;
const overlay = document.getElementById('overlay')!;
const overlayTitle = document.getElementById('overlay-title')!;
const overlayText = document.getElementById('overlay-text')!;
const overlayButton = document.getElementById('overlay-button') as HTMLButtonElement;

const session = new Session(level);
let layout: Layout = computeLayout(level, 300, 400);
let anims: ExitAnim[] = [];
let shownOutcome: 'playing' | 'won' | 'lost' = 'playing';
// Sonuç geldiğinde sayaç bu değerde donar.
let frozenRemaining: number | null = null;

function resize(): void {
  const stage = canvas.parentElement!;
  const maxW = Math.min(stage.clientWidth - 32, 480);
  const maxH = stage.clientHeight - 32;
  layout = computeLayout(level, maxW, maxH);
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = `${layout.cssWidth}px`;
  canvas.style.height = `${layout.cssHeight}px`;
  canvas.width = Math.round(layout.cssWidth * dpr);
  canvas.height = Math.round(layout.cssHeight * dpr);
}

function toCell(e: PointerEvent): { cx: number; cy: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    cx: (e.clientX - rect.left - layout.ox) / layout.cell,
    cy: (e.clientY - rect.top - layout.oy) / layout.cell,
  };
}

canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary && session.drag !== null) return;
  const { cx, cy } = toCell(e);
  if (session.pointerDown(e.pointerId, cx, cy, performance.now())) {
    canvas.setPointerCapture(e.pointerId);
  }
  e.preventDefault();
});

canvas.addEventListener('pointermove', (e) => {
  const { cx, cy } = toCell(e);
  session.pointerMove(e.pointerId, cx, cy);
  for (const ev of session.exits.splice(0)) anims.push({ ...ev, startMs: performance.now() });
  e.preventDefault();
});

const release = (e: PointerEvent): void => {
  session.pointerUp(e.pointerId);
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
// iOS Safari'de sayfa kaymasına karşı ek önlem.
canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

function formatTime(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function showOverlay(outcome: 'won' | 'lost'): void {
  overlayTitle.textContent = outcome === 'won' ? 'Tamamlandı' : 'Süre bitti';
  overlayText.textContent =
    outcome === 'won'
      ? `${session.state.moves} hamle, ${formatTime(frozenRemaining ?? 0)} kaldı.`
      : 'Tahtayı tekrar dene.';
  overlayButton.textContent = outcome === 'won' ? 'Tekrar oyna' : 'Yeniden dene';
  overlay.classList.remove('hidden');
}

function restart(): void {
  session.restart();
  anims = [];
  shownOutcome = 'playing';
  frozenRemaining = null;
  overlay.classList.add('hidden');
}

restartBtn.addEventListener('click', restart);
overlayButton.addEventListener('click', restart);

function frame(): void {
  const now = performance.now();
  session.tick(now);
  anims = pruneAnims(anims, now);
  if (session.outcome !== 'playing' && frozenRemaining === null) frozenRemaining = session.remainingMs(now);
  timerEl.textContent = formatTime(frozenRemaining ?? session.remainingMs(now));
  draw(canvas, session, layout, anims, now);
  if (session.outcome !== 'playing' && shownOutcome === 'playing' && anims.length === 0) {
    shownOutcome = session.outcome;
    showOverlay(session.outcome);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
