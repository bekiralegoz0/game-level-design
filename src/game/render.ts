// Çizim katmanı: parlak "şeker" tarzı. Kural motoruna dokunmaz, yalnızca durumu çizer.
import { exitCells, exitRemaining, isFlipClosed, sideDelta } from '../core/exits';
import { ghostRemaining, isGhostSolid } from '../core/ghost';
import { isBlockHidden, isShutterOpen, shutterRemaining } from '../core/shutter';
import type { BlockState, Color, ExitDef, GameState, LevelDef, ShutterDef } from '../core/types';
import { COLORS } from './palette';
import type { ExitEvent, Session } from './session';

export { COLORS };

const TRAY = '#2a2f4a';
const TRAY_EDGE = '#3a4066';
const FLOOR = '#1c2038';
const FLOOR_INNER = '#232848';
const ICE = '#cfeeff';
const ICE_DARK = '#7fc4e8';
const ICE_TEXT = '#163a52';
const FLIP = '#3b3f4a';
const FLIP_LIGHT = '#c3c9d6';
const SHUTTER = '#5d6478';
const SHUTTER_DARK = '#3f4556';
const SHUTTER_TEXT = '#f6f7fb';
const FONT = '-apple-system, "Segoe UI", Roboto, sans-serif';

/** Çıkış şeritleri için tahta çevresinde bırakılan pay (hücre). */
export const MARGIN = 0.7;
const EXIT_THICKNESS = 0.42;
const EXIT_ANIM_MS = 260;
const GATE_ANIM_MS = 700;
const CONFETTI_MS = 1800;

export interface Layout {
  cell: number;
  ox: number;
  oy: number;
  cssWidth: number;
  cssHeight: number;
}

export function computeLayout(level: LevelDef, maxW: number, maxH: number): Layout {
  const cols = level.width + 2 * MARGIN;
  const rows = level.height + 2 * MARGIN;
  const cell = Math.floor(Math.min(maxW / cols, maxH / rows));
  return { cell, ox: MARGIN * cell, oy: MARGIN * cell, cssWidth: Math.round(cols * cell), cssHeight: Math.round(rows * cell) };
}

export interface ExitAnim extends ExitEvent {
  startMs: number;
}

export interface GateAnim {
  x: number;
  y: number;
  w: number;
  h: number;
  startMs: number;
}

export interface ConfettiAnim {
  startMs: number;
  seeds: number[];
}

export interface Effects {
  exits: ExitAnim[];
  gates: GateAnim[];
  confetti: ConfettiAnim | null;
}

export function pruneEffects(fx: Effects, nowMs: number): Effects {
  return {
    exits: fx.exits.filter((a) => nowMs - a.startMs < EXIT_ANIM_MS),
    gates: fx.gates.filter((a) => nowMs - a.startMs < GATE_ANIM_MS),
    confetti: fx.confetti && nowMs - fx.confetti.startMs < CONFETTI_MS ? fx.confetti : null,
  };
}

export const effectsPending = (fx: Effects): boolean => fx.exits.length > 0;

// ---------- renk yardımcıları ----------

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, amount: number): string {
  // amount > 0 açar, < 0 koyultur (0..1)
  const [r, g, b] = hexToRgb(hex);
  const f = (c: number): number => Math.round(amount > 0 ? c + (255 - c) * amount : c * (1 + amount));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, weight = 'bold'): void {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${Math.round(size)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---------- tahta ----------

function drawTray(ctx: CanvasRenderingContext2D, level: LevelDef, L: Layout): void {
  const wallSet = new Set(level.walls.map((w) => `${w.x},${w.y}`));
  const floor = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < level.width && y < level.height && !wallSet.has(`${x},${y}`);
  const pad = L.cell * 0.22;
  const rad = L.cell * 0.3;
  const trayPath = (): void => {
    ctx.beginPath();
    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        if (!floor(x, y)) continue;
        const px = L.ox + x * L.cell;
        const py = L.oy + y * L.cell;
        const x0 = px - (floor(x - 1, y) ? 0 : pad);
        const x1 = px + L.cell + (floor(x + 1, y) ? 0 : pad);
        const y0 = py - (floor(x, y - 1) ? 0 : pad);
        const y1 = py + L.cell + (floor(x, y + 1) ? 0 : pad);
        const tl = !floor(x - 1, y) && !floor(x, y - 1) ? rad : 0;
        const tr = !floor(x + 1, y) && !floor(x, y - 1) ? rad : 0;
        const br = !floor(x + 1, y) && !floor(x, y + 1) ? rad : 0;
        const bl = !floor(x - 1, y) && !floor(x, y + 1) ? rad : 0;
        ctx.roundRect(x0, y0, x1 - x0, y1 - y0, [tl, tr, br, bl]);
      }
    }
  };
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = L.cell * 0.5;
  ctx.shadowOffsetY = L.cell * 0.12;
  ctx.fillStyle = TRAY;
  trayPath();
  ctx.fill();
  ctx.restore();
  // Üst kenar ışığı: yalnızca üstü açık hücrelerde
  ctx.save();
  trayPath();
  ctx.clip();
  ctx.fillStyle = TRAY_EDGE;
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (!floor(x, y) || floor(x, y - 1)) continue;
      ctx.fillRect(L.ox + x * L.cell - pad, L.oy + y * L.cell - pad, L.cell + 2 * pad, L.cell * 0.1);
    }
  }
  ctx.restore();
  // Gömülü zemin hücreleri
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (!floor(x, y)) continue;
      const px = L.ox + x * L.cell;
      const py = L.oy + y * L.cell;
      const g = ctx.createLinearGradient(px, py, px, py + L.cell);
      g.addColorStop(0, FLOOR);
      g.addColorStop(1, FLOOR_INNER);
      ctx.fillStyle = g;
      rr(ctx, px + 2, py + 2, L.cell - 4, L.cell - 4, L.cell * 0.16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

// ---------- çıkışlar ----------

interface ExitRect {
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
}

function exitRect(exit: ExitDef, L: Layout): ExitRect {
  const cells = exitCells(exit);
  const d = sideDelta[exit.side];
  const t = EXIT_THICKNESS * L.cell;
  const first = cells[0]!;
  const horizontal = exit.side === 'top' || exit.side === 'bottom';
  const len = exit.length * L.cell;
  const inset = L.cell * 0.1;
  const gap = L.cell * 0.2;
  if (horizontal) {
    return {
      x: L.ox + first.x * L.cell + inset,
      w: len - 2 * inset,
      h: t,
      y: d.y > 0 ? L.oy + (first.y + 1) * L.cell + gap : L.oy + first.y * L.cell - t - gap,
      horizontal,
    };
  }
  return {
    y: L.oy + first.y * L.cell + inset,
    h: len - 2 * inset,
    w: t,
    x: d.x > 0 ? L.ox + (first.x + 1) * L.cell + gap : L.ox + first.x * L.cell - t - gap,
    horizontal,
  };
}

function glossyBar(ctx: CanvasRenderingContext2D, r: ExitRect, color: string, radius: number): void {
  const g = r.horizontal ? ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h) : ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
  g.addColorStop(0, shade(color, 0.35));
  g.addColorStop(0.5, color);
  g.addColorStop(1, shade(color, -0.3));
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = g;
  rr(ctx, r.x, r.y, r.w, r.h, radius);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  if (r.horizontal) rr(ctx, r.x + 3, r.y + 2, r.w - 6, r.h * 0.28, radius);
  else rr(ctx, r.x + 2, r.y + 3, r.w * 0.28, r.h - 6, radius);
  ctx.fill();
}

function drawExit(ctx: CanvasRenderingContext2D, state: GameState, exit: ExitDef, L: Layout): void {
  const r = exitRect(exit, L);
  const remaining = exitRemaining(state, exit);
  const radius = Math.min(r.w, r.h) * 0.4;
  if (remaining > 0) {
    // Ice Door: buz dokusu, renk gizli
    glossyBar(ctx, r, ICE_DARK, radius);
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, radius);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    const step = L.cell * 0.22;
    for (let i = -r.h; i < r.w + r.h; i += step) {
      ctx.beginPath();
      ctx.moveTo(r.x + i, r.y + r.h);
      ctx.lineTo(r.x + i + r.h, r.y);
      ctx.stroke();
    }
    ctx.restore();
    const size = Math.min(r.w, r.h) * 0.85;
    ctx.fillStyle = ICE;
    rr(ctx, r.x + r.w / 2 - size * 0.7, r.y + r.h / 2 - size * 0.55, size * 1.4, size * 1.1, size * 0.3);
    ctx.fill();
    text(ctx, String(remaining), r.x + r.w / 2, r.y + r.h / 2 + 1, size * 0.8, ICE_TEXT);
    return;
  }
  if (isFlipClosed(state, exit)) {
    // Flip Door kapalı: nötr koyu bar, ortada iki yönlü dönüş oku; renk gizli (RULES §14)
    glossyBar(ctx, r, FLIP, radius);
    drawFlipArrow(ctx, r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) * 0.32);
    return;
  }
  glossyBar(ctx, r, COLORS[exit.color], radius);
}

/** İki yönlü dönüş oku: iki yarım yay ve uçları. Kapalı Flip Door'un işareti. */
function drawFlipArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rad: number): void {
  ctx.save();
  ctx.strokeStyle = FLIP_LIGHT;
  ctx.fillStyle = FLIP_LIGHT;
  ctx.lineWidth = Math.max(1.5, rad * 0.28);
  ctx.lineCap = 'round';
  for (const start of [0.15, Math.PI + 0.15]) {
    ctx.beginPath();
    ctx.arc(cx, cy, rad, start, start + Math.PI * 0.7);
    ctx.stroke();
    const end = start + Math.PI * 0.7;
    const tx = cx + Math.cos(end) * rad;
    const ty = cy + Math.sin(end) * rad;
    const dir = end + Math.PI / 2;
    const head = rad * 0.55;
    ctx.beginPath();
    ctx.moveTo(tx + Math.cos(dir) * head, ty + Math.sin(dir) * head);
    ctx.lineTo(tx + Math.cos(dir + 2.4) * head, ty + Math.sin(dir + 2.4) * head);
    ctx.lineTo(tx + Math.cos(dir - 2.4) * head, ty + Math.sin(dir - 2.4) * head);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------- bloklar ----------

/** ghostNow: blok şu an geçilebilir ghost (sayaç dolmamış); counter: üstünde gösterilecek kalan sayı (sayaçlı ghost). */
function drawBlock(ctx: CanvasRenderingContext2D, block: BlockState, fx: number, fy: number, L: Layout, alpha = 1, lift = false, ghostNow = block.ghost, counter: number | null = null): void {
  const inset = L.cell * 0.07;
  const r = L.cell * 0.22;
  const base = COLORS[block.color];
  const cellSet = new Set(block.shape.map((c) => `${c.x},${c.y}`));
  const has = (x: number, y: number): boolean => cellSet.has(`${x},${y}`);
  const minY = Math.min(...block.shape.map((c) => c.y));
  const maxY = Math.max(...block.shape.map((c) => c.y));
  const top = L.oy + (fy + minY) * L.cell;
  const bottom = L.oy + (fy + maxY + 1) * L.cell;
  const scale = lift ? 1.04 : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  if (lift) {
    const cx = L.ox + (fx + (Math.max(...block.shape.map((c) => c.x)) + 1) / 2) * L.cell;
    const cy = (top + bottom) / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = L.cell * 0.45;
    ctx.shadowOffsetY = L.cell * 0.14;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = L.cell * 0.12;
    ctx.shadowOffsetY = L.cell * 0.06;
  }

  // Gövde: bloğun tamamı için tek degrade
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, shade(base, 0.22));
  g.addColorStop(0.55, base);
  g.addColorStop(1, shade(base, -0.28));
  ctx.fillStyle = g;
  const bodyPath = (): void => {
    ctx.beginPath();
    for (const c of block.shape) {
      const px = L.ox + (fx + c.x) * L.cell;
      const py = L.oy + (fy + c.y) * L.cell;
      // Köşe yuvarlama yalnızca dış köşelerde
      const tl = !has(c.x - 1, c.y) && !has(c.x, c.y - 1) ? r : 0;
      const tr = !has(c.x + 1, c.y) && !has(c.x, c.y - 1) ? r : 0;
      const br = !has(c.x + 1, c.y) && !has(c.x, c.y + 1) ? r : 0;
      const bl = !has(c.x - 1, c.y) && !has(c.x, c.y + 1) ? r : 0;
      const x0 = px + (has(c.x - 1, c.y) ? 0 : inset);
      const x1 = px + L.cell - (has(c.x + 1, c.y) ? 0 : inset);
      const y0 = py + (has(c.x, c.y - 1) ? 0 : inset);
      const y1 = py + L.cell - (has(c.x, c.y + 1) ? 0 : inset);
      ctx.roundRect(x0, y0, x1 - x0, y1 - y0, [tl, tr, br, bl]);
    }
  };
  bodyPath();
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Alt dudak (koyu) ve üst parlama
  ctx.save();
  bodyPath();
  ctx.clip();
  for (const c of block.shape) {
    const px = L.ox + (fx + c.x) * L.cell;
    const py = L.oy + (fy + c.y) * L.cell;
    if (!has(c.x, c.y + 1)) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px, py + L.cell - inset - L.cell * 0.12, L.cell, L.cell * 0.12 + inset);
    }
    if (!has(c.x, c.y - 1)) {
      const hg = ctx.createLinearGradient(0, py + inset, 0, py + inset + L.cell * 0.42);
      hg.addColorStop(0, 'rgba(255,255,255,0.55)');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(px, py + inset, L.cell, L.cell * 0.42);
    }
  }
  // Sol üstte küçük parlak nokta
  const first = block.shape.find((c) => !has(c.x, c.y - 1) && !has(c.x - 1, c.y)) ?? block.shape[0]!;
  const sx = L.ox + (fx + first.x) * L.cell + inset + L.cell * 0.2;
  const sy = L.oy + (fy + first.y) * L.cell + inset + L.cell * 0.18;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  rr(ctx, sx, sy, L.cell * 0.22, L.cell * 0.1, L.cell * 0.05);
  ctx.fill();
  ctx.restore();

  if (ghostNow) {
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = '#ffffff';
    bodyPath();
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.setLineDash([L.cell * 0.12, L.cell * 0.08]);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    bodyPath();
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (counter !== null) {
    // Sayaçlı Ghost (RULES §13): ilk hücrenin ortasında Ice Door rozetine benzer sayı; katılaşınca da (0) kalır.
    const c0 = block.shape[0]!;
    const cx = L.ox + (fx + c0.x + 0.5) * L.cell;
    const cy = L.oy + (fy + c0.y + 0.5) * L.cell;
    const size = L.cell * 0.42;
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = ghostNow ? ICE : 'rgba(255,255,255,0.85)';
    rr(ctx, cx - size * 0.7, cy - size * 0.55, size * 1.4, size * 1.1, size * 0.3);
    ctx.fill();
    text(ctx, String(counter), cx, cy + 1, size * 0.8, ICE_TEXT);
  }
  ctx.restore();
}

// ---------- Shutter ----------

function drawShutter(ctx: CanvasRenderingContext2D, state: GameState, s: ShutterDef, L: Layout): void {
  const inset = L.cell * 0.05;
  const x = L.ox + s.x * L.cell + inset;
  const y = L.oy + s.y * L.cell + inset;
  const w = s.w * L.cell - 2 * inset;
  const h = s.h * L.cell - 2 * inset;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, shade(SHUTTER, 0.25));
  g.addColorStop(0.5, SHUTTER);
  g.addColorStop(1, SHUTTER_DARK);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = L.cell * 0.2;
  ctx.shadowOffsetY = L.cell * 0.06;
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, L.cell * 0.16);
  ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, x, y, w, h, L.cell * 0.16);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = L.cell * 0.08;
  for (let yy = y + L.cell * 0.2; yy < y + h; yy += L.cell * 0.3) {
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x + w, yy);
    ctx.stroke();
  }
  ctx.restore();
  const size = L.cell * 0.5;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, x + w / 2 - size * 0.8, y + h / 2 - size * 0.6, size * 1.6, size * 1.2, size * 0.3);
  ctx.fill();
  text(ctx, String(shutterRemaining(state, s)), x + w / 2, y + h / 2 + 1, size, SHUTTER_TEXT);
}

// ---------- efektler ----------

const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);

function drawExitAnim(ctx: CanvasRenderingContext2D, a: ExitAnim, L: Layout, nowMs: number): void {
  const t = Math.min(1, (nowMs - a.startMs) / EXIT_ANIM_MS);
  const e = easeOut(t);
  const d = sideDelta[a.exit.side];
  const dist = Math.max(...a.block.shape.map((c) => c.x + 1), ...a.block.shape.map((c) => c.y + 1)) + MARGIN;
  drawBlock(ctx, a.block, a.fx + d.x * e * dist, a.fy + d.y * e * dist, L, 1 - t * 0.7);
  // Parıltı: çıkış kenarında dağılan noktalar
  const r = exitRect(a.exit, L);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = shade(COLORS[a.exit.color], 0.5);
  for (let i = 0; i < 8; i++) {
    const ang = (Math.PI * 2 * i) / 8 + 0.4;
    const rad = L.cell * (0.3 + e * 0.9);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, L.cell * 0.06 * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGateAnim(ctx: CanvasRenderingContext2D, a: GateAnim, nowMs: number): void {
  const t = Math.min(1, (nowMs - a.startMs) / GATE_ANIM_MS);
  ctx.save();
  ctx.globalAlpha = (1 - t) * 0.9;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3 + 6 * (1 - t);
  const grow = 6 + 18 * easeOut(t);
  rr(ctx, a.x - grow, a.y - grow, a.w + 2 * grow, a.h + 2 * grow, 12);
  ctx.stroke();
  ctx.restore();
}

function drawConfetti(ctx: CanvasRenderingContext2D, c: ConfettiAnim, L: Layout, nowMs: number): void {
  const t = (nowMs - c.startMs) / CONFETTI_MS;
  const palette = Object.values(COLORS);
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - t * t);
  c.seeds.forEach((seed, i) => {
    const x0 = seed * L.cssWidth;
    const vx = (((seed * 7919) % 1) - 0.5) * L.cssWidth * 0.6;
    const vy = -(0.6 + ((seed * 104729) % 1) * 0.8) * L.cssHeight;
    const x = x0 + vx * t;
    const y = L.cssHeight * 0.55 + vy * t + 1.6 * L.cssHeight * t * t;
    const size = L.cell * 0.14;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 6 + seed * 10);
    ctx.fillStyle = palette[i % palette.length]!;
    ctx.fillRect(-size / 2, -size / 4, size, size / 2);
    ctx.restore();
  });
  ctx.restore();
}

export function makeConfetti(nowMs: number, count = 70): ConfettiAnim {
  const seeds: number[] = [];
  let s = 0.37;
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    seeds.push(s / 233280);
  }
  return { startMs: nowMs, seeds };
}

export function gateRects(state: GameState, L: Layout, exitedCount: number): GateAnim[] {
  const out: GateAnim[] = [];
  for (const e of state.level.exits) {
    // Ice Door tam sayısında bir kez, Flip Door her açılışında (tek sayı) parıldar.
    if (e.iceCount === exitedCount || (e.flip && exitedCount % 2 === 1)) {
      const r = exitRect(e, L);
      out.push({ x: r.x, y: r.y, w: r.w, h: r.h, startMs: 0 });
    }
  }
  for (const s of state.level.shutters ?? []) {
    if (s.count === exitedCount) out.push({ x: L.ox + s.x * L.cell, y: L.oy + s.y * L.cell, w: s.w * L.cell, h: s.h * L.cell, startMs: 0 });
  }
  // Sayaçlı ghost katılaşması: bloğun kapladığı kutu
  for (const b of state.blocks) {
    if (b.exited || !b.ghost || b.ghostCounter !== exitedCount) continue;
    const xs = b.shape.map((c) => c.x);
    const ys = b.shape.map((c) => c.y);
    const w = Math.max(...xs) + 1;
    const h = Math.max(...ys) + 1;
    out.push({ x: L.ox + b.x * L.cell, y: L.oy + b.y * L.cell, w: w * L.cell, h: h * L.cell, startMs: 0 });
  }
  return out;
}

// ---------- ana çizim ----------

export function draw(canvas: HTMLCanvasElement, session: Session, L: Layout, fx: Effects, nowMs: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, L.cssWidth, L.cssHeight);
  const { state } = session;
  drawTray(ctx, state.level, L);
  for (const exit of state.level.exits) drawExit(ctx, state, exit, L);
  const dragging = session.drag;
  for (const block of state.blocks) {
    if (block.exited || isBlockHidden(state, block)) continue;
    if (dragging && dragging.blockId === block.id) continue;
    drawBlock(ctx, block, block.x, block.y, L, 1, false, block.ghost && !isGhostSolid(state, block), ghostRemaining(state, block));
  }
  for (const s of state.level.shutters ?? []) if (!isShutterOpen(state, s)) drawShutter(ctx, state, s, L);
  for (const a of fx.exits) drawExitAnim(ctx, a, L, nowMs);
  for (const a of fx.gates) drawGateAnim(ctx, a, nowMs);
  if (dragging) {
    const block = state.blocks.find((b) => b.id === dragging.blockId);
    if (block) drawBlock(ctx, block, dragging.fx, dragging.fy, L, 1, true, block.ghost && !isGhostSolid(state, block), ghostRemaining(state, block));
  }
  if (fx.confetti) drawConfetti(ctx, fx.confetti, L, nowMs);
}
