// Hamle kaydı: oyuncunun bir denemede hangi bloğa ne zaman dokunup nereye bıraktığı.
// Saf veri ve tel biçimi; DOM yok. Oyun (Session) üretir, analiz (src/analysis/movelog.ts) okur.

export type MoveKind = 'move' | 'exit' | 'noop';

export interface MoveLogEntry {
  /** Süre başlangıcından itibaren ms. */
  t: number;
  /** Blok kimliği. */
  b: string;
  k: MoveKind;
  from: [number, number];
  to: [number, number];
  /** Hamle ghost içinden geçti. */
  ghostPass?: boolean;
  /** Çıkışta hangi çıkıştan. */
  exitId?: string;
}

/** Deneme başına en çok giriş; aşınca en eski düşer ve `moveLogDropped` artar. */
export const MOVE_LOG_LIMIT = 200;

/** Tel biçimi: kısa anahtarlar (giriş ≈ 40 bayt). */
export interface WireMove {
  t: number;
  b: string;
  k: 'm' | 'x' | 'n';
  f: [number, number];
  o: [number, number];
  g?: 1;
  e?: string;
}

const KIND_TO_WIRE: Record<MoveKind, WireMove['k']> = { move: 'm', exit: 'x', noop: 'n' };
const WIRE_TO_KIND: Record<string, MoveKind> = { m: 'move', x: 'exit', n: 'noop', move: 'move', exit: 'exit', noop: 'noop' };

export function encodeMoveLog(entries: MoveLogEntry[]): WireMove[] {
  return entries.map((e) => {
    const w: WireMove = { t: e.t, b: e.b, k: KIND_TO_WIRE[e.k], f: e.from, o: e.to };
    if (e.ghostPass) w.g = 1;
    if (e.exitId !== undefined) w.e = e.exitId;
    return w;
  });
}

const pair = (v: unknown): [number, number] | null => {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const x = Number(v[0]);
  const y = Number(v[1]);
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
};

/**
 * Tel ya da uzun biçimden girişleri okur; JSON metni de kabul eder.
 * Biçimi bozuk olan giriş varsa null döner (kayıt yok ve kayıt bozuk ayrı şeylerdir).
 */
export function decodeMoveLog(raw: unknown): MoveLogEntry[] | null {
  let list: unknown = raw;
  if (typeof raw === 'string') {
    if (raw.trim() === '') return null;
    try {
      list = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
  if (!Array.isArray(list)) return null;
  const out: MoveLogEntry[] = [];
  for (const item of list) {
    if (typeof item !== 'object' || item === null) return null;
    const o = item as Record<string, unknown>;
    const t = Number(o.t);
    const kind = WIRE_TO_KIND[String(o.k)];
    const from = pair(o.f ?? o.from);
    const to = pair(o.o ?? o.to);
    if (!Number.isFinite(t) || typeof o.b !== 'string' || !kind || !from || !to) return null;
    const e: MoveLogEntry = { t, b: o.b, k: kind, from, to };
    if (o.g === 1 || o.g === true || o.ghostPass === true) e.ghostPass = true;
    const exitId = o.e ?? o.exitId;
    if (typeof exitId === 'string') e.exitId = exitId;
    out.push(e);
  }
  return out;
}
