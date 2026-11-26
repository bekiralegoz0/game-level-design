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

export interface CurvePoint {
  order: number;
  label: string;
  section: string | null;
  /** Tahmini zorluk indeksi (0–10). */
  index: number | null;
  /** Hedef medyan deneme. */
  target: number | null;
  /** Gerçek medyan deneme; küçük örneklem soluk. */
  real: number | null;
  faded?: boolean;
}

/** Zorluk eğrisi: x = sıra, bölüm bantları, üç seri (indeks, hedef deneme, gerçek deneme). */
export function curveChart(title: string, points: CurvePoint[]): string {
  const f = frame(720, 340);
  const sorted = [...points].sort((a, b) => a.order - b.order);
  const xMax = Math.max(16, ...sorted.map((p) => p.order));
  const yMax = Math.max(10, ...sorted.map((p) => Math.max(p.target ?? 0, p.real ?? 0))) * 1.1;
  const x0 = f.left;
  const y0 = f.h - f.bottom;
  const plotW = f.w - f.left - f.right;
  const slot = plotW / xMax;
  // Aynı sıradaki varyantlar yan yana küçük kaydırmayla çizilir, etiket sıraya bir kez yazılır.
  const byOrder = new Map<number, CurvePoint[]>();
  for (const p of sorted) byOrder.set(p.order, [...(byOrder.get(p.order) ?? []), p]);
  const offset = (p: CurvePoint): number => {
    const group = byOrder.get(p.order)!;
    return group.length > 1 ? (group.indexOf(p) - (group.length - 1) / 2) * slot * 0.3 : 0;
  };
  const xAt = (order: number): number => x0 + slot * (order - 0.5);
  const yAt = (v: number): number => y0 - ((y0 - f.top) * v) / yMax;
  let body = '';
  // Bölüm bantları
  const bandColors: Record<string, string> = { isinma: '#eef6ff', tanitim: '#eefbf3', nefes: '#fffbe8', normal: '#f3f0ff', hard: '#fff0f0', superHard: '#ffe4e4' };
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1]!.section === sorted[i]!.section) j++;
    const sec = sorted[i]!.section;
    if (sec && bandColors[sec]) {
      const xa = xAt(sorted[i]!.order) - plotW / xMax / 2;
      const xb = xAt(sorted[j]!.order) + plotW / xMax / 2;
      body += `<rect x="${xa}" y="${f.top}" width="${xb - xa}" height="${y0 - f.top}" fill="${bandColors[sec]}"/>`;
      body += `<text x="${(xa + xb) / 2}" y="${f.top + 12}" text-anchor="middle" font-size="10" fill="#777" ${FONT}>${esc(sec)}</text>`;
    }
    i = j + 1;
  }
  body += axes(f, title, yMax, 'indeks / deneme');
  const series: { key: 'index' | 'target' | 'real'; color: string; label: string }[] = [
    { key: 'index', color: '#3e7bfa', label: 'tahmini indeks (0–10)' },
    { key: 'target', color: '#e5484d', label: 'hedef medyan deneme' },
    { key: 'real', color: '#2aa86b', label: 'gerçek medyan deneme' },
  ];
  series.forEach((s, si) => {
    const pts = sorted.filter((p) => p[s.key] !== null).map((p) => ({ x: xAt(p.order) + offset(p), y: yAt(p[s.key] as number), faded: p.faded && s.key === 'real' }));
    if (pts.length > 1) body += `<polyline fill="none" stroke="${s.color}" stroke-width="2" points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}"/>`;
    for (const p of pts) body += `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${s.color}" fill-opacity="${p.faded ? 0.35 : 1}"/>`;
    body += `<rect x="${f.w - 190}" y="${f.top + 6 + si * 14}" width="10" height="10" fill="${s.color}"/><text x="${f.w - 176}" y="${f.top + 15 + si * 14}" font-size="10" fill="#333" ${FONT}>${esc(s.label)}</text>`;
  });
  for (const [order, group] of byOrder) {
    const label = group.length > 1 ? `${group[0]!.label.replace(/[a-z]$/, '')} ${group.map((p) => p.label.slice(-1)).join('')}` : group[0]!.label;
    body += `<text x="${xAt(order)}" y="${y0 + 16}" text-anchor="middle" font-size="10" fill="#333" ${FONT}>${esc(label)}</text>`;
  }
  return wrap(f, body);
}

// Sunum PDF'i grafikleri: huni, önce/sonra ve akış şeması. Aynı çerçeve ve yardımcılar.

export interface FunnelStage {
  label: string;
  count: number;
}

/** Huni: her aşama için giren sayısı, en altta kalan (kept). Çubuk genişliği ilk aşamaya oranlı. */
export function funnelChart(title: string, stages: FunnelStage[], kept: number): string {
  const rowH = 34;
  const f: Frame = { w: 640, h: 60 + rowH * (stages.length + 1), left: 150, right: 70, top: 44, bottom: 16 };
  const plotW = f.w - f.left - f.right;
  const max = Math.max(1, stages[0]?.count ?? 1);
  let body = `<text x="${f.w / 2}" y="24" text-anchor="middle" font-size="15" font-weight="600" ${FONT}>${esc(title)}</text>`;
  stages.forEach((s, i) => {
    const y = f.top + rowH * i;
    const w = Math.max(4, (plotW * s.count) / max);
    const x = f.left + (plotW - w) / 2;
    body += `<rect class="stage" x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${rowH - 8}" fill="#3e7bfa" rx="4"/>`;
    body += `<text x="${f.left - 8}" y="${y + rowH / 2 + 1}" text-anchor="end" font-size="12" fill="#333" ${FONT}>${esc(s.label)}</text>`;
    body += `<text x="${f.w - f.right + 8}" y="${y + rowH / 2 + 1}" font-size="12" fill="#333" ${FONT}>${s.count}</text>`;
  });
  const yk = f.top + rowH * stages.length + rowH / 2;
  body += `<text x="${f.w / 2}" y="${yk}" text-anchor="middle" font-size="14" font-weight="600" fill="#e5484d" ${FONT}>Kalan ${kept}</text>`;
  return wrap(f, body);
}

export interface BeforeAfterItem {
  label: string;
  before: number | null;
  after: number | null;
}

/** Önce/sonra: her metrik için yan yana iki çubuk; null değerde çubuk yerine "–". */
export function beforeAfterChart(title: string, items: BeforeAfterItem[], yLabel = ''): string {
  const f = frame(Math.max(420, 80 + items.length * 110), 320);
  const vals = items.flatMap((i) => [i.before ?? 0, i.after ?? 0]);
  const yMax = Math.max(1, ...vals) * 1.15;
  const x0 = f.left;
  const y0 = f.h - f.bottom;
  const plotW = f.w - f.left - f.right;
  const slot = plotW / Math.max(1, items.length);
  const bw = Math.min(32, slot * 0.3);
  let body = axes(f, title, yMax, yLabel);
  const bar = (cls: string, x: number, v: number | null, fill: string): string => {
    if (v === null) return `<text x="${x + bw / 2}" y="${y0 - 6}" text-anchor="middle" font-size="12" fill="#999" ${FONT}>–</text>`;
    const h = ((y0 - f.top) * v) / yMax;
    const text = Number.isInteger(v) ? String(v) : v.toFixed(v < 1 ? 2 : 1);
    return `<rect class="${cls}" x="${x}" y="${y0 - h}" width="${bw}" height="${h}" fill="${fill}" rx="3"/><text x="${x + bw / 2}" y="${y0 - h - 6}" text-anchor="middle" font-size="11" fill="#333" ${FONT}>${text}</text>`;
  };
  items.forEach((it, i) => {
    const cx = x0 + slot * i + slot / 2;
    body += bar('before', cx - bw - 3, it.before, '#9fc5f5');
    body += bar('after', cx + 3, it.after, '#3e7bfa');
    body += `<text x="${cx}" y="${y0 + 16}" text-anchor="middle" font-size="11" fill="#333" ${FONT}>${esc(it.label)}</text>`;
  });
  body += `<rect x="${f.w - f.right - 150}" y="${f.top - 30}" width="10" height="10" fill="#9fc5f5"/><text x="${f.w - f.right - 136}" y="${f.top - 21}" font-size="11" fill="#555" ${FONT}>önce</text>`;
  body += `<rect x="${f.w - f.right - 80}" y="${f.top - 30}" width="10" height="10" fill="#3e7bfa"/><text x="${f.w - f.right - 66}" y="${f.top - 21}" font-size="11" fill="#555" ${FONT}>sonra</text>`;
  return wrap(f, body);
}

/** Akış şeması: kutular soldan sağa, aralarında ok; 5'ten çok düğüm ikinci satıra sarar. */
export function flowChart(title: string, nodes: string[]): string {
  const perRow = 5;
  const boxW = 104;
  const boxH = 40;
  const gap = 28;
  const rows = Math.max(1, Math.ceil(nodes.length / perRow));
  const cols = Math.min(perRow, nodes.length);
  const f: Frame = { w: 24 + cols * boxW + (cols - 1) * gap + 24, h: 44 + rows * boxH + (rows - 1) * 36 + 16, left: 24, right: 24, top: 44, bottom: 16 };
  let body = `<text x="${f.w / 2}" y="24" text-anchor="middle" font-size="15" font-weight="600" ${FONT}>${esc(title)}</text>`;
  body += `<defs><marker id="arrowhead" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#555"/></marker></defs>`;
  const pos = (i: number): [number, number] => {
    const r = Math.floor(i / perRow);
    const c = i % perRow;
    return [f.left + c * (boxW + gap), f.top + r * (boxH + 36)];
  };
  nodes.forEach((n, i) => {
    const [x, y] = pos(i);
    body += `<rect class="node" x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="8" fill="#eef3ff" stroke="#3e7bfa" stroke-width="1.5"/>`;
    body += `<text x="${x + boxW / 2}" y="${y + boxH / 2 + 4}" text-anchor="middle" font-size="12" fill="#1c2038" ${FONT}>${esc(n)}</text>`;
    if (i < nodes.length - 1) {
      const [nx, ny] = pos(i + 1);
      const sameRow = ny === y;
      const x1 = sameRow ? x + boxW : x + boxW / 2;
      const y1 = sameRow ? y + boxH / 2 : y + boxH;
      const x2 = sameRow ? nx : nx + boxW / 2;
      const y2 = sameRow ? ny + boxH / 2 : ny;
      const d = sameRow ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} L${x1},${y1 + 18} L${x2},${y1 + 18} L${x2},${y2}`;
      body += `<path class="arrow" d="${d}" fill="none" stroke="#555" stroke-width="1.5" marker-end="url(#arrowhead)"/>`;
    }
  });
  return wrap(f, body);
}
