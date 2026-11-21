
import { exitCells, exitRemaining, sideDelta } from '../core/exits';
import { isBlockHidden, isShutterOpen, shutterRemaining } from '../core/shutter';
import type { BlockState, Color, ExitDef, GameState, LevelDef } from '../core/types';
import type { ExitEvent, Session } from './session';

export const COLORS: Record<Color, string> = {
  red: '#e5484d',
  blue: '#3e7bfa',
  green: '#30a46c',
  yellow: '#f5b82e',
  purple: '#8e4ec6',
};

const FLOOR = '#ece9e2';
const ICE = '#bfe3f5';
const ICE_TEXT = '#1b3a4b';
const SHUTTER = '#6b7385';
const SHUTTER_TEXT = '#f2f2f2';

/** Çıkış şeritleri için tahta çevresinde bırakılan pay (hücre). */
export const MARGIN = 0.6;
const EXIT_THICKNESS = 0.38;
const EXIT_ANIM_MS = 220;

export interface Layout {
  cell: number;
  /** Tahtanın (0,0) hücresinin canvas içindeki CSS piksel konumu. */
  ox: number;
  oy: number;
  cssWidth: number;
  cssHeight: number;
}

export function computeLayout(level: LevelDef, maxW: number, maxH: number): Layout {
  const cols = level.width + 2 * MARGIN;
  const rows = level.height + 2 * MARGIN;
  const cell = Math.floor(Math.min(maxW / cols, maxH / rows));
  return {
    cell,
    ox: MARGIN * cell,
    oy: MARGIN * cell,
    cssWidth: Math.round(cols * cell),
    cssHeight: Math.round(rows * cell),
  };
}

export interface ExitAnim extends ExitEvent {
  startMs: number;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawFloor(ctx: CanvasRenderingContext2D, level: LevelDef, L: Layout): void {
  const wallSet = new Set(level.walls.map((w) => `${w.x},${w.y}`));
  ctx.fillStyle = FLOOR;
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (wallSet.has(`${x},${y}`)) continue;
      roundRect(ctx, L.ox + x * L.cell + 1, L.oy + y * L.cell + 1, L.cell - 2, L.cell - 2, L.cell * 0.12);
      ctx.fill();
    }
  }
}

function drawExit(ctx: CanvasRenderingContext2D, state: GameState, exit: ExitDef, L: Layout): void {
  const cells = exitCells(exit);
  const d = sideDelta[exit.side];
  const t = EXIT_THICKNESS * L.cell;
  const first = cells[0]!;
  const horizontal = exit.side === 'top' || exit.side === 'bottom';
  const len = exit.length * L.cell;
  const inset = L.cell * 0.08;
  let x: number;
  let y: number;
  let w: number;
  let h: number;
  if (horizontal) {
    x = L.ox + first.x * L.cell + inset;
    w = len - 2 * inset;
    h = t;
    y = d.y > 0 ? L.oy + (first.y + 1) * L.cell + 2 : L.oy + first.y * L.cell - t - 2;
  } else {
    y = L.oy + first.y * L.cell + inset;
    h = len - 2 * inset;
    w = t;
    x = d.x > 0 ? L.ox + (first.x + 1) * L.cell + 2 : L.ox + first.x * L.cell - t - 2;
  }
  const remaining = exitRemaining(state, exit);
  const closed = remaining > 0;
  ctx.fillStyle = closed ? ICE : COLORS[exit.color];
  roundRect(ctx, x, y, w, h, t * 0.35);
  ctx.fill();
  if (closed) {
    ctx.fillStyle = ICE_TEXT;
    ctx.font = `bold ${Math.round(t * 0.8)}px -apple-system, Segoe UI, Roboto, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(remaining), x + w / 2, y + h / 2 + 1);
  }
}

function drawBlock(
  ctx: CanvasRenderingContext2D,
  block: BlockState,
  fx: number,
  fy: number,
  L: Layout,
  alpha = 1,
  lift = false,
): void {
  const inset = L.cell * 0.09;
  const r = L.cell * 0.18;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (lift) {
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = L.cell * 0.3;
    ctx.shadowOffsetY = L.cell * 0.08;
  }
  ctx.fillStyle = COLORS[block.color];
  const cellSet = new Set(block.shape.map((c) => `${c.x},${c.y}`));
  for (const c of block.shape) {
    const px = L.ox + (fx + c.x) * L.cell;
    const py = L.oy + (fy + c.y) * L.cell;
    roundRect(ctx, px + inset, py + inset, L.cell - 2 * inset, L.cell - 2 * inset, r);
    ctx.fill();
    // Komşu hücrelerle birleştir.
    if (cellSet.has(`${c.x + 1},${c.y}`)) ctx.fillRect(px + L.cell - inset - r, py + inset, 2 * inset + 2 * r, L.cell - 2 * inset);
    if (cellSet.has(`${c.x},${c.y + 1}`)) ctx.fillRect(px + inset, py + L.cell - inset - r, L.cell - 2 * inset, 2 * inset + 2 * r);
    // 2x2 ve daha büyük bloklarda dört hücrenin kesiştiği köşe boşluğunu kapat.
    if (cellSet.has(`${c.x + 1},${c.y}`) && cellSet.has(`${c.x},${c.y + 1}`) && cellSet.has(`${c.x + 1},${c.y + 1}`)) {
      ctx.fillRect(px + L.cell - inset - r, py + L.cell - inset - r, 2 * inset + 2 * r, 2 * inset + 2 * r);
    }
  }
  if (block.ghost) {
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = '#ffffff';
    for (const c of block.shape) {
      const px = L.ox + (fx + c.x) * L.cell;
      const py = L.oy + (fy + c.y) * L.cell;
      roundRect(ctx, px + inset, py + inset, L.cell - 2 * inset, L.cell - 2 * inset, r);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawShutters(ctx: CanvasRenderingContext2D, state: GameState, L: Layout): void {
  for (const s of state.level.shutters ?? []) {
    if (isShutterOpen(state, s)) continue;
    const inset = L.cell * 0.04;
    const x = L.ox + s.x * L.cell + inset;
    const y = L.oy + s.y * L.cell + inset;
    const w = s.w * L.cell - 2 * inset;
    const h = s.h * L.cell - 2 * inset;
    ctx.fillStyle = SHUTTER;
    roundRect(ctx, x, y, w, h, L.cell * 0.14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([L.cell * 0.18, L.cell * 0.12]);
    roundRect(ctx, x + 4, y + 4, w - 8, h - 8, L.cell * 0.1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = SHUTTER_TEXT;
    ctx.font = `bold ${Math.round(L.cell * 0.42)}px -apple-system, Segoe UI, Roboto, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(shutterRemaining(state, s)), x + w / 2, y + h / 2 + 1);
  }
}

export function draw(
  canvas: HTMLCanvasElement,
  session: Session,
  L: Layout,
  anims: ExitAnim[],
  nowMs: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, L.cssWidth, L.cssHeight);
  const { state } = session;
  drawFloor(ctx, state.level, L);
  for (const exit of state.level.exits) drawExit(ctx, state, exit, L);
  const dragging = session.drag;
  for (const block of state.blocks) {
    if (block.exited || isBlockHidden(state, block)) continue;
    if (dragging && dragging.blockId === block.id) continue;
    drawBlock(ctx, block, block.x, block.y, L);
  }
  drawShutters(ctx, state, L);
  for (const a of anims) {
    const t = Math.min(1, (nowMs - a.startMs) / EXIT_ANIM_MS);
    const d = sideDelta[a.exit.side];
    const dist = Math.max(...a.block.shape.map((c) => c.x + 1), ...a.block.shape.map((c) => c.y + 1)) + MARGIN;
    drawBlock(ctx, a.block, a.fx + d.x * t * dist, a.fy + d.y * t * dist, L, 1 - t * 0.6);
  }
  if (dragging) {
    const block = state.blocks.find((b) => b.id === dragging.blockId);
    if (block) drawBlock(ctx, block, dragging.fx, dragging.fy, L, 1, true);
  }
}

export function pruneAnims(anims: ExitAnim[], nowMs: number): ExitAnim[] {
  return anims.filter((a) => nowMs - a.startMs < EXIT_ANIM_MS);
}
