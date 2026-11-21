// Bağımlılıksız basit SVG grafikler.

const FONT = 'font-family="-apple-system, Segoe UI, Roboto, sans-serif"';
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

interface Frame {
  w: number;
  h: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function frame(w = 640, h = 320): Frame {
  return { w, h, left: 56, right: 16, top: 40, bottom: 56 };
}

function axes(f: Frame, title: string, yMax: number, yLabel: string): string {
  const x0 = f.left;
  const y0 = f.h - f.bottom;
  const y1 = f.top;
  const ticks = 4;
  let s = `<text x="${f.w / 2}" y="22" text-anchor="middle" font-size="15" font-weight="600" ${FONT}>${esc(title)}</text>`;
  for (let i = 0; i <= ticks; i++) {
    const v = (yMax * i) / ticks;
    const y = y0 - ((y0 - y1) * i) / ticks;
    s += `<line x1="${x0}" x2="${f.w - f.right}" y1="${y}" y2="${y}" stroke="#ddd"/>`;
    s += `<text x="${x0 - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#555" ${FONT}>${Number.isInteger(v) ? v : v.toFixed(1)}</text>`;
  }
  s += `<text x="14" y="${(y0 + y1) / 2}" transform="rotate(-90 14 ${(y0 + y1) / 2})" text-anchor="middle" font-size="11" fill="#555" ${FONT}>${esc(yLabel)}</text>`;
  s += `<line x1="${x0}" x2="${x0}" y1="${y1}" y2="${y0}" stroke="#999"/><line x1="${x0}" x2="${f.w - f.right}" y1="${y0}" y2="${y0}" stroke="#999"/>`;
  return s;
}

function wrap(f: Frame, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
}

export interface BarItem {
  label: string;
  value: number | null;
  /** Küçük örneklem gibi bir uyarı: açık renk ve yıldız. */
  faded?: boolean;
}

export function barChart(title: string, items: BarItem[], yLabel = ''): string {
  const f = frame(Math.max(420, 80 + items.length * 56), 320);
  const vals = items.map((i) => i.value ?? 0);
  const yMax = Math.max(1, ...vals) * 1.15;
  const x0 = f.left;
  const y0 = f.h - f.bottom;
  const plotW = f.w - f.left - f.right;
  const slot = plotW / Math.max(1, items.length);
  let body = axes(f, title, yMax, yLabel);
  items.forEach((it, i) => {
    const v = it.value ?? 0;
    const h = ((y0 - f.top) * v) / yMax;
    const bw = Math.min(40, slot * 0.6);
    const x = x0 + slot * i + (slot - bw) / 2;
    body += `<rect x="${x}" y="${y0 - h}" width="${bw}" height="${h}" fill="${it.faded ? '#9fc5f5' : '#3e7bfa'}" rx="4"/>`;
    const text = it.value === null ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(2);
    body += `<text x="${x + bw / 2}" y="${y0 - h - 6}" text-anchor="middle" font-size="11" fill="#333" ${FONT}>${text}${it.faded ? '*' : ''}</text>`;
    body += `<text x="${x + bw / 2}" y="${y0 + 16}" text-anchor="middle" font-size="11" fill="#333" ${FONT}>${esc(it.label)}</text>`;
  });
  return wrap(f, body);
}

export function lineChart(title: string, values: number[], xLabel = '', yLabel = ''): string {
  const f = frame(640, 300);
  const yMax = Math.max(1, ...values) * 1.15;
  const x0 = f.left;
  const y0 = f.h - f.bottom;
  const plotW = f.w - f.left - f.right;
  const step = values.length > 1 ? plotW / (values.length - 1) : 0;
  let body = axes(f, title, yMax, yLabel);
  const pts = values.map((v, i) => [x0 + step * i, y0 - ((y0 - f.top) * v) / yMax] as const);
  if (pts.length > 1) body += `<polyline fill="none" stroke="#e5484d" stroke-width="2" points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
  pts.forEach(([x, y], i) => {
    body += `<circle cx="${x}" cy="${y}" r="4" fill="#e5484d"/>`;
    body += `<text x="${x}" y="${y0 + 16}" text-anchor="middle" font-size="11" fill="#333" ${FONT}>${i + 1}</text>`;
    const v = values[i]!;
    body += `<text x="${x}" y="${y - 8}" text-anchor="middle" font-size="10" fill="#555" ${FONT}>${Number.isInteger(v) ? v : v.toFixed(1)}</text>`;
  });
  body += `<text x="${f.w / 2}" y="${f.h - 8}" text-anchor="middle" font-size="11" fill="#555" ${FONT}>${esc(xLabel)}</text>`;
  return wrap(f, body);
}

export interface ScatterPoint {
  x: number;
  y: number;
  label: string;
  faded?: boolean;
}

export function scatterChart(title: string, points: ScatterPoint[], xLabel: string, yLabel: string): string {
  const f = frame(560, 360);
  const xMax = Math.max(1, ...points.map((p) => p.x)) * 1.15;
  const yMax = Math.max(1, ...points.map((p) => p.y)) * 1.15;
  const x0 = f.left;
  const y0 = f.h - f.bottom;
  const plotW = f.w - f.left - f.right;
  let body = axes(f, title, yMax, yLabel);
  for (const p of points) {
    const x = x0 + (plotW * p.x) / xMax;
    const y = y0 - ((y0 - f.top) * p.y) / yMax;
    body += `<circle cx="${x}" cy="${y}" r="6" fill="${p.faded ? '#9fc5f5' : '#3e7bfa'}"/>`;
    body += `<text x="${x + 8}" y="${y + 4}" font-size="11" fill="#333" ${FONT}>${esc(p.label)}${p.faded ? '*' : ''}</text>`;
  }
  body += `<text x="${f.w / 2}" y="${f.h - 8}" text-anchor="middle" font-size="11" fill="#555" ${FONT}>${esc(xLabel)}</text>`;
  return wrap(f, body);
}
