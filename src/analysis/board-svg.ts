// Tahta resmi: level tanımından deterministik SVG. Canvas yok, DOM yok; level kartları ve raporlar için.
// Katmanlar: zemin, duvar, çıkışlar (kenar dışında), bloklar (ghost yarı saydam ve kesik çizgili), Shutter, ısı.
import type { Color, LevelDef } from '../core/types';
import { BOARD_COLORS, COLORS } from '../game/palette';

export interface BoardSvgOptions {
  /** Hücre kenarı, piksel. */
  cell?: number;
  /** Blok başına ısı (ör. deneme başına dokunuş); en yüksek değer en koyu. */
  heat?: Record<string, number>;
  title?: string;
  /** Blok kimliklerini yaz. */
  showIds?: boolean;
}

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'font-family="-apple-system, Segoe UI, Roboto, sans-serif"';
const MARGIN = 0.8;
const r = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(2));

export function renderBoardSvg(level: LevelDef, opts: BoardSvgOptions = {}): string {
  const cell = opts.cell ?? 36;
  const showIds = opts.showIds ?? true;
  const titleH = opts.title ? 22 : 0;
  const w = (level.width + 2 * MARGIN) * cell;
  const h = (level.height + 2 * MARGIN) * cell + titleH;
  const px = (x: number): string => r(MARGIN * cell + x * cell);
  const py = (y: number): string => r(titleH + MARGIN * cell + y * cell);
  const walls = new Set(level.walls.map((c) => `${c.x},${c.y}`));
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${r(w)}" height="${r(h)}" viewBox="0 0 ${r(w)} ${r(h)}">`);
  out.push(`<rect width="100%" height="100%" fill="${BOARD_COLORS.tray}"/>`);
  if (opts.title) out.push(`<text x="${r(w / 2)}" y="16" text-anchor="middle" font-size="13" font-weight="600" fill="#e8ebf7" ${FONT}>${esc(opts.title)}</text>`);
  out.push(`<rect class="board" x="${px(-0.15)}" y="${py(-0.15)}" width="${r((level.width + 0.3) * cell)}" height="${r((level.height + 0.3) * cell)}" rx="6" fill="${BOARD_COLORS.trayEdge}"/>`);
  // Zemin ve duvarlar
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const wall = walls.has(`${x},${y}`);
      out.push(`<rect class="${wall ? 'wall' : 'cell'}" data-x="${x}" data-y="${y}" x="${px(x + 0.04)}" y="${py(y + 0.04)}" width="${r(cell * 0.92)}" height="${r(cell * 0.92)}" rx="3" fill="${wall ? BOARD_COLORS.wall : BOARD_COLORS.floor}"/>`);
    }
  }
  // Çıkışlar: kenar dışında ya da iç duvar hücresinde yarım hücre
  for (const exit of level.exits) {
    const len = exit.length;
    let x: number;
    let y: number;
    let ew: number;
    let eh: number;
    if (exit.side === 'left') [x, y, ew, eh] = [exit.x - 0.5, exit.y, 0.42, len];
    else if (exit.side === 'right') [x, y, ew, eh] = [exit.x + 1.08, exit.y, 0.42, len];
    else if (exit.side === 'top') [x, y, ew, eh] = [exit.x, exit.y - 0.5, len, 0.42];
    else [x, y, ew, eh] = [exit.x, exit.y + 1.08, len, 0.42];
    const ice = exit.iceCount !== undefined && exit.iceCount > 0;
    const flip = exit.flip === true;
    const fill = ice ? BOARD_COLORS.ice : flip ? BOARD_COLORS.flip : COLORS[exit.color];
    const stroke = ice || flip ? `stroke="${COLORS[exit.color]}" stroke-width="2"` : '';
    out.push(`<rect class="exit${ice ? ' ice' : flip ? ' flip' : ''}" data-exit="${esc(exit.id)}" data-color="${exit.color}" x="${px(x)}" y="${py(y)}" width="${r(ew * cell)}" height="${r(eh * cell)}" rx="4" fill="${fill}" ${stroke}/>`);
    if (flip) {
      // Flip Door: kapalı başlar; işaret '~'.
      const cx = x + ew / 2;
      const cy = y + eh / 2;
      out.push(`<text class="flip-mark" x="${px(cx)}" y="${r(parseFloat(py(cy)) + 4)}" text-anchor="middle" font-size="${r(cell * 0.36)}" font-weight="700" fill="#ffffff" ${FONT}>~</text>`);
    }
    if (ice) {
      const cx = x + ew / 2;
      const cy = y + eh / 2;
      out.push(`<text class="ice-count" x="${px(cx)}" y="${r(parseFloat(py(cy)) + 4)}" text-anchor="middle" font-size="${r(cell * 0.32)}" font-weight="700" fill="${BOARD_COLORS.wall}" ${FONT}>${exit.iceCount}</text>`);
    }
  }
  // Bloklar
  const heat = opts.heat ?? {};
  const heatMax = Math.max(0, ...Object.values(heat));
  for (const block of level.blocks) {
    const color: Color = block.color;
    const ghost = block.ghost === true;
    const cellSet = new Set(block.cells.map((c) => `${c.x},${c.y}`));
    const counter = ghost && block.ghostCounter !== undefined ? block.ghostCounter : null;
    out.push(`<g class="block${ghost ? ' ghost' : ''}" data-block="${esc(block.id)}" data-color="${color}"${counter !== null ? ` data-counter="${counter}"` : ''}${ghost ? ' fill-opacity="0.45"' : ''}>`);
    for (const c of block.cells) {
      out.push(`<rect x="${px(c.x + 0.08)}" y="${py(c.y + 0.08)}" width="${r(cell * 0.84)}" height="${r(cell * 0.84)}" rx="5" fill="${COLORS[color]}"/>`);
      // Komşu hücre aynı bloksa aradaki boşluğu doldur (tek parça görünüm).
      if (cellSet.has(`${c.x + 1},${c.y}`)) out.push(`<rect x="${px(c.x + 0.8)}" y="${py(c.y + 0.08)}" width="${r(cell * 0.4)}" height="${r(cell * 0.84)}" fill="${COLORS[color]}"/>`);
      if (cellSet.has(`${c.x},${c.y + 1}`)) out.push(`<rect x="${px(c.x + 0.08)}" y="${py(c.y + 0.8)}" width="${r(cell * 0.84)}" height="${r(cell * 0.4)}" fill="${COLORS[color]}"/>`);
    }
    if (ghost) {
      for (const c of block.cells) {
        out.push(`<rect x="${px(c.x + 0.08)}" y="${py(c.y + 0.08)}" width="${r(cell * 0.84)}" height="${r(cell * 0.84)}" rx="5" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="4 3" fill-opacity="1"/>`);
      }
    }
    out.push('</g>');
    const first = block.cells[0];
    if (counter !== null && first) {
      // Sayaçlı ghost: ilk hücrenin üst sağında rozet ve sayı
      out.push(`<rect class="ghost-badge" x="${px(first.x + 0.5)}" y="${py(first.y + 0.08)}" width="${r(cell * 0.4)}" height="${r(cell * 0.34)}" rx="4" fill="${BOARD_COLORS.ice}"/>`);
      out.push(`<text class="ghost-count" x="${px(first.x + 0.7)}" y="${r(parseFloat(py(first.y + 0.25)) + cell * 0.12)}" text-anchor="middle" font-size="${r(cell * 0.28)}" font-weight="700" fill="${BOARD_COLORS.wall}" ${FONT}>${counter}</text>`);
    }
    if (showIds && first) {
      out.push(`<text class="block-id" x="${px(first.x + 0.5)}" y="${r(parseFloat(py(first.y + 0.5)) + cell * 0.12)}" text-anchor="middle" font-size="${r(cell * 0.34)}" font-weight="700" fill="#0f1120" fill-opacity="0.8" ${FONT}>${esc(block.id)}</text>`);
    }
  }
  // Shutter örtüleri
  for (const s of level.shutters ?? []) {
    out.push(`<rect class="shutter" data-shutter="${esc(s.id)}" x="${px(s.x + 0.04)}" y="${py(s.y + 0.04)}" width="${r((s.w - 0.08) * cell)}" height="${r((s.h - 0.08) * cell)}" rx="4" fill="${BOARD_COLORS.shutter}" fill-opacity="0.85" stroke="#e8ebf7" stroke-width="1.5"/>`);
    out.push(`<text class="shutter-count" x="${px(s.x + s.w / 2)}" y="${r(parseFloat(py(s.y + s.h / 2)) + 5)}" text-anchor="middle" font-size="${r(cell * 0.4)}" font-weight="700" fill="#0f1120" ${FONT}>${s.count}</text>`);
  }
  // Isı katmanı
  if (heatMax > 0) {
    for (const block of level.blocks) {
      const v = heat[block.id];
      if (v === undefined) continue;
      const opacity = 0.1 + 0.6 * (v / heatMax);
      for (const c of block.cells) {
        out.push(`<rect class="heat" data-block="${esc(block.id)}" x="${px(c.x + 0.08)}" y="${py(c.y + 0.08)}" width="${r(cell * 0.84)}" height="${r(cell * 0.84)}" rx="5" fill="#ffffff" fill-opacity="${opacity.toFixed(2)}"/>`);
      }
      const first = block.cells[0]!;
      out.push(`<text class="heat-label" x="${px(first.x + 0.5)}" y="${r(parseFloat(py(first.y + 0.5)) + cell * 0.38)}" text-anchor="middle" font-size="${r(cell * 0.26)}" fill="#0f1120" ${FONT}>${v.toFixed(1)}</text>`);
    }
  }
  out.push('</svg>');
  return out.join('');
}
