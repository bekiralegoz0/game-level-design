// Üretici brief dosyası: ham biçim (GenSpec) → tüm alanları dolu biçim (ResolvedSpec).
// Eksik alanlar bölüm bantlarından (src/levels/sections.ts) dolar; motorda olmayan engel istenirse hata.
import { COLORS } from '../levels/schema';
import { SECTIONS, normalizeSection, type SectionKey } from '../levels/sections';

export type Range = [number, number];
/** Paletteki en büyük şekil (2x2 ve büyük L): blok şekilleri sabittir, birleştirme palet dışına çıkmaz. */
export const MAX_CELLS_PER_BLOCK = 4;

export const OBSTACLE_KEYS = ['ghost', 'counterGhost', 'ice', 'shutter', 'flip', 'arrow', 'lockKey', 'fixed'] as const;
export type ObstacleKey = (typeof OBSTACLE_KEYS)[number];
/** Motorda bugün olan engeller; diğerleri kendi planlarıyla eklenir. */
export const SUPPORTED_OBSTACLES: ReadonlySet<ObstacleKey> = new Set<ObstacleKey>(['ghost', 'counterGhost', 'ice', 'shutter', 'flip']);

export interface GenSpec {
  name: string;
  section: string;
  levelId: string;
  order: number;
  width?: number;
  height?: number;
  blocks?: Range;
  colors?: Range;
  /** 'corridor': yatay duvar satırı, 1 hücrelik geçit. 'bridge': dikey duvar sütunu, alttaki boşluğu sıkışmış bir hayalet doldurur (L05 deseni). */
  walls?: 'none' | 'corridor' | 'bridge';
  singleMax?: number;
  /** Boş hücre bırak (az bloklu tahta); yalnız ısınma, tanıtım ve nefeste (RULES §1). Varsayılan o bölümlerde true. */
  emptyCells?: boolean;
  obstacles?: Partial<Record<ObstacleKey, Range>>;
  targets?: {
    repositions?: Range;
    ghostRequired?: boolean;
    openersMax?: number;
    simNoisyPass?: Range;
    indexBand?: Range;
    timeBand?: Range;
    /** Kilit payı bandı (RULES §5); varsayılan bölümden. */
    lockShare?: Range;
  };
  seed?: number;
  candidates?: number;
  keep?: number;
  rounds?: number;
  /** Aday başına en kısa çözüm bütçesi. */
  maxStates?: number;
  timeLimitMs?: number;
}

export interface ResolvedSpec {
  name: string;
  section: SectionKey;
  levelId: string;
  order: number;
  width: number;
  height: number;
  blocks: Range;
  colors: Range;
  walls: 'none' | 'corridor' | 'bridge';
  singleMax: number;
  emptyCells: boolean;
  obstacles: Record<ObstacleKey, Range>;
  targets: {
    repositions: Range;
    ghostRequired: boolean | null;
    openersMax: number | null;
    simNoisyPass: Range;
    indexBand: Range;
    timeBand: Range;
    lockShare: Range;
    attempts: Range | null;
  };
  seed: number;
  candidates: number;
  keep: number;
  rounds: number;
  maxStates: number;
  timeLimitMs: number;
}

const SIM_BAND: Record<SectionKey, Range> = { isinma: [0.9, 1], tanitim: [0.9, 1], nefes: [0.9, 1], normal: [0.7, 1], hard: [0.3, 0.8], superHard: [0.1, 0.5], reference: [0, 1] };
const INDEX_BAND: Record<SectionKey, Range> = { isinma: [0, 2.5], tanitim: [0, 2.5], nefes: [0, 2.5], normal: [1.5, 4], hard: [4, 6.5], superHard: [6, 10], reference: [0, 10] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

function range(v: unknown, name: string, errors: string[], fallback: Range, intOnly = true): Range {
  if (v === undefined) return fallback;
  const ok = Array.isArray(v) && v.length === 2 && v.every((x) => (intOnly ? isInt(x) : typeof x === 'number' && Number.isFinite(x))) && (v[0] as number) >= 0 && (v[0] as number) <= (v[1] as number);
  if (!ok) {
    errors.push(`${name}: aralık [a, b] olmalı, 0 ≤ a ≤ b`);
    return fallback;
  }
  return [v[0] as number, v[1] as number];
}

export function parseSpec(input: unknown): { spec: ResolvedSpec | null; errors: string[] } {
  const errors: string[] = [];
  if (!isObj(input)) return { spec: null, errors: ['brief bir nesne değil'] };
  const o = input;
  if (typeof o.name !== 'string' || o.name === '') errors.push("'name' boş olamaz");
  if (typeof o.levelId !== 'string' || o.levelId === '') errors.push("'levelId' boş olamaz");
  if (!isInt(o.order)) errors.push("'order' tam sayı olmalı");
  const section = typeof o.section === 'string' ? normalizeSection(o.section) : null;
  if (!section) errors.push(`'section' tanınmadı: ${String(o.section)}`);
  else if (section === 'reference') errors.push("'section' reference olamaz");
  const width = o.width === undefined ? 6 : o.width;
  const height = o.height === undefined ? 8 : o.height;
  if (!isInt(width) || width < 5 || width > 6) errors.push("'width' 5–6 olmalı");
  if (!isInt(height) || height < 6 || height > 9) errors.push("'height' 6–9 olmalı");
  const secEarly = typeof o.section === 'string' ? normalizeSection(o.section) : null;
  const warm = secEarly === 'isinma' || secEarly === 'tanitim' || secEarly === 'nefes';
  const emptyCells = o.emptyCells === undefined ? warm : o.emptyCells === true;
  if (o.emptyCells !== undefined && typeof o.emptyCells !== 'boolean') errors.push("'emptyCells' true/false olmalı");
  if (emptyCells && !warm) errors.push("emptyCells: boş hücre yalnız ısınma, tanıtım ve nefes level'larında olabilir (RULES §1)");
  // Varsayılan blok aralığı: boş hücreli tahtada 3–6; tam dolu tahtada zemin/4 (paletteki en büyük şekil) – zemin/2.
  const wallCount = (w: number, h: number): number => (o.walls === 'corridor' ? w - 1 : o.walls === 'bridge' ? h : 0);
  const floorForDefault = isInt(width) && isInt(height) ? width * height - wallCount(width, height) : 48;
  const blocks = range(o.blocks, 'blocks', errors, emptyCells ? [3, 6] : [Math.ceil(floorForDefault / MAX_CELLS_PER_BLOCK), Math.ceil(floorForDefault / 2)]);
  const colors = range(o.colors, 'colors', errors, [3, 5]);
  if (!emptyCells && isInt(width) && isInt(height)) {
    const floorCells = width * height - wallCount(width, height);
    const minBlocks = Math.ceil(floorCells / MAX_CELLS_PER_BLOCK);
    if (blocks[1] < minBlocks) errors.push(`blocks: ${width}x${height} tahta için en az ${minBlocks} blok gerekir (parça başına en çok ${MAX_CELLS_PER_BLOCK} hücre)`);
  }
  if (colors[1] > COLORS.length) errors.push(`'colors' üst sınırı ${COLORS.length}`);
  if (colors[0] < 1) errors.push("'colors' alt sınırı 1");
  const walls = o.walls === undefined ? 'none' : o.walls;
  if (walls !== 'none' && walls !== 'corridor' && walls !== 'bridge') errors.push("'walls' none, corridor ya da bridge olmalı");
  const singleMax = o.singleMax === undefined ? 0.25 : o.singleMax;
  if (typeof singleMax !== 'number' || singleMax < 0 || singleMax > 1) errors.push("'singleMax' 0–1 olmalı");
  const obstacles = {} as Record<ObstacleKey, Range>;
  const rawObs = isObj(o.obstacles) ? o.obstacles : {};
  for (const key of OBSTACLE_KEYS) obstacles[key] = range(rawObs[key], `obstacles.${key}`, errors, key === 'ghost' ? [0, 1] : [0, 0]);
  for (const key of Object.keys(rawObs)) if (!(OBSTACLE_KEYS as readonly string[]).includes(key)) errors.push(`obstacles.${key}: bilinmeyen engel`);
  for (const key of OBSTACLE_KEYS) {
    if (!SUPPORTED_OBSTACLES.has(key) && (obstacles[key][0] !== 0 || obstacles[key][1] !== 0)) errors.push(`${key}: bu engel henüz motorda yok, aralık [0, 0] olmalı`);
  }
  if (obstacles.ghost[1] > 2) errors.push("obstacles.ghost üst sınırı 2 (RULES §9)");
  if (walls === 'bridge' && obstacles.ghost[1] < 1) errors.push("walls: bridge en az bir ghost ister (köprü hayaleti)");
  if (walls === 'bridge' && (!isInt(width) || width < 5)) errors.push("walls: bridge için genişlik en az 5");
  if (obstacles.counterGhost[1] > obstacles.ghost[1] || obstacles.counterGhost[0] > obstacles.ghost[1]) errors.push("obstacles.counterGhost ghost sayısını aşamaz");
  const t = isObj(o.targets) ? o.targets : {};
  const sec = section && section !== 'reference' ? section : 'normal';
  const band = SECTIONS[sec];
  const targets: ResolvedSpec['targets'] = {
    repositions: range(t.repositions, 'targets.repositions', errors, [0, 2]),
    ghostRequired: typeof t.ghostRequired === 'boolean' ? t.ghostRequired : null,
    openersMax: t.openersMax === undefined ? band.maxOpeners : isInt(t.openersMax) ? t.openersMax : (errors.push("'targets.openersMax' tam sayı olmalı"), band.maxOpeners),
    simNoisyPass: range(t.simNoisyPass, 'targets.simNoisyPass', errors, SIM_BAND[sec], false),
    indexBand: range(t.indexBand, 'targets.indexBand', errors, INDEX_BAND[sec], false),
    timeBand: range(t.timeBand, 'targets.timeBand', errors, band.timeBand ?? [1.8, 4], false),
    lockShare: range(t.lockShare, 'targets.lockShare', errors, band.lockBand ?? [0, 0], false),
    attempts: band.targetAttempts,
  };
  const num = (v: unknown, name: string, fallback: number, min = 0): number => {
    if (v === undefined) return fallback;
    if (!isInt(v) || v < min) {
      errors.push(`'${name}' ${min} ve üstü tam sayı olmalı`);
      return fallback;
    }
    return v;
  };
  const spec: ResolvedSpec = {
    name: String(o.name),
    section: sec,
    levelId: String(o.levelId),
    order: isInt(o.order) ? o.order : 0,
    width: isInt(width) ? width : 6,
    height: isInt(height) ? height : 8,
    blocks,
    colors,
    walls: walls === 'corridor' ? 'corridor' : walls === 'bridge' ? 'bridge' : 'none',
    singleMax: typeof singleMax === 'number' ? singleMax : 0.25,
    emptyCells,
    obstacles,
    targets,
    seed: num(o.seed, 'seed', 1),
    candidates: num(o.candidates, 'candidates', 300, 1),
    keep: num(o.keep, 'keep', 5, 1),
    rounds: num(o.rounds, 'rounds', 3),
    maxStates: num(o.maxStates, 'maxStates', 200_000, 1),
    timeLimitMs: num(o.timeLimitMs, 'timeLimitMs', 2_000, 1),
  };
  return errors.length > 0 ? { spec: null, errors } : { spec, errors };
}
